const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const Asset = require('../models/Asset');
const blockchainService = require('../services/blockchainService');
const logger = require('../utils/logger');

const router = express.Router();

// Middleware to authenticate requests
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'No token provided'
      });
    }

    const token = authHeader.substring(7);
    const authService = require('../services/authService');
    const user = await authService.verifyUserToken(token);
    
    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired token'
    });
  }
};

/**
 * @route GET /api/marketplace
 * @desc Get listed assets for sale
 * @access Public
 */
router.get('/', [
  query('type').optional().isIn(['LAND', 'BUILDING', 'AVATAR', 'ITEM', 'WEAPON', 'VEHICLE', 'DECORATION']),
  query('minPrice').optional().isNumeric(),
  query('maxPrice').optional().isNumeric(),
  query('sort').optional().isIn(['newest', 'oldest', 'price_low', 'price_high']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('page').optional().isInt({ min: 1 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const {
      type,
      minPrice,
      maxPrice,
      sort = 'newest',
      limit = 20,
      page = 1
    } = req.query;

    const options = { type, minPrice, maxPrice, limit: parseInt(limit) };

    // Apply sorting
    switch (sort) {
      case 'newest':
        options.sort = { createdAt: -1 };
        break;
      case 'oldest':
        options.sort = { createdAt: 1 };
        break;
      case 'price_low':
        options.sort = { 'market.price': 1 };
        break;
      case 'price_high':
        options.sort = { 'market.price': -1 };
        break;
    }

    const assets = await Asset.findListed(options);
    const total = await Asset.countDocuments({
      'market.isListed': true,
      isActive: true,
      ...(type && { type }),
      ...(minPrice && { 'market.price': { $gte: parseInt(minPrice) } }),
      ...(maxPrice && { 'market.price': { $lte: parseInt(maxPrice) } })
    });

    res.json({
      success: true,
      assets,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      },
      filters: {
        type,
        minPrice,
        maxPrice,
        sort
      },
      message: 'Marketplace assets retrieved successfully'
    });
  } catch (error) {
    logger.error('Get marketplace assets error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve marketplace assets'
    });
  }
});

/**
 * @route GET /api/marketplace/auctions
 * @desc Get active auctions
 * @access Public
 */
router.get('/auctions', async (req, res) => {
  try {
    const { limit = 20, page = 1 } = req.query;

    const assets = await Asset.find({
      'market.auction.isAuction': true,
      'market.auction.endTime': { $gt: new Date() },
      isActive: true
    })
      .populate('owner', 'username avatar')
      .populate('creator', 'username avatar')
      .sort({ 'market.auction.endTime': 1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Asset.countDocuments({
      'market.auction.isAuction': true,
      'market.auction.endTime': { $gt: new Date() },
      isActive: true
    });

    res.json({
      success: true,
      auctions: assets,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      },
      message: 'Active auctions retrieved successfully'
    });
  } catch (error) {
    logger.error('Get auctions error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve auctions'
    });
  }
});

/**
 * @route POST /api/marketplace/list
 * @desc List asset for sale
 * @access Private
 */
router.post('/list', authenticateToken, [
  body('assetId').isMongoId().withMessage('Invalid asset ID'),
  body('price').isNumeric().withMessage('Price must be numeric'),
  body('currency').optional().isIn(['ETH', 'USDC', 'USDT']).withMessage('Invalid currency')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const userId = req.user.id;
    const { assetId, price, currency = 'ETH' } = req.body;

    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    // Check if user owns the asset
    if (asset.owner.toString() !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only list assets you own'
      });
    }

    // Check if asset is already listed
    if (asset.market.isListed) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is already listed for sale'
      });
    }

    // Check if asset is tradeable
    if (!asset.permissions.isTradeable) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is not tradeable'
      });
    }

    // Update asset listing
    asset.market.isListed = true;
    asset.market.price = parseFloat(price);
    asset.market.currency = currency;
    asset.market.listingDate = new Date();

    await asset.save();

    // Add to history
    asset.addToHistory('LISTED', userId, null, parseFloat(price));
    await asset.save();

    // Prepare blockchain transaction
    try {
      const blockchainResult = await blockchainService.listAssetForSale(
        process.env.METAVERSE_ASSETS_ADDRESS,
        asset.tokenId,
        ethers.parseEther(price.toString())
      );
      
      asset.addToHistory(
        'LISTED',
        userId,
        null,
        parseFloat(price),
        blockchainResult.transaction?.hash
      );
      await asset.save();
    } catch (blockchainError) {
      logger.error('Blockchain listing error:', blockchainError);
      // Asset is still listed in database, but blockchain transaction failed
    }

    res.json({
      success: true,
      asset,
      message: 'Asset listed for sale successfully'
    });
  } catch (error) {
    logger.error('List asset error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to list asset for sale'
    });
  }
});

/**
 * @route POST /api/marketplace/buy
 * @desc Buy listed asset
 * @access Private
 */
router.post('/buy', authenticateToken, [
  body('assetId').isMongoId().withMessage('Invalid asset ID'),
  body('price').isNumeric().withMessage('Price must be numeric')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const userId = req.user.id;
    const { assetId, price } = req.body;

    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    // Check if asset is listed
    if (!asset.market.isListed) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is not listed for sale'
      });
    }

    // Check if user is not the seller
    if (asset.owner.toString() === userId) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot buy your own asset'
      });
    }

    // Check if price matches
    if (parseFloat(price) !== asset.market.price) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Price mismatch'
      });
    }

    const previousOwner = asset.owner;

    // Update asset ownership
    asset.owner = userId;
    asset.market.isListed = false;
    asset.market.price = 0;
    asset.market.listingDate = null;

    await asset.save();

    // Add to history
    asset.addToHistory('SOLD', previousOwner, userId, parseFloat(price));
    await asset.save();

    // Prepare blockchain transaction
    try {
      const blockchainResult = await blockchainService.buyAsset(
        asset.market.itemId || 0, // This would be set when listed on blockchain
        ethers.parseEther(price.toString())
      );
      
      asset.addToHistory(
        'SOLD',
        previousOwner,
        userId,
        parseFloat(price),
        blockchainResult.transaction?.hash
      );
      await asset.save();
    } catch (blockchainError) {
      logger.error('Blockchain purchase error:', blockchainError);
      // Asset ownership is still updated in database, but blockchain transaction failed
    }

    res.json({
      success: true,
      asset,
      message: 'Asset purchased successfully'
    });
  } catch (error) {
    logger.error('Buy asset error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to purchase asset'
    });
  }
});

/**
 * @route POST /api/marketplace/cancel
 * @desc Cancel asset listing
 * @access Private
 */
router.post('/cancel', authenticateToken, [
  body('assetId').isMongoId().withMessage('Invalid asset ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const userId = req.user.id;
    const { assetId } = req.body;

    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    // Check if user owns the asset
    if (asset.owner.toString() !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only cancel listings for assets you own'
      });
    }

    // Check if asset is listed
    if (!asset.market.isListed) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is not listed for sale'
      });
    }

    // Cancel listing
    asset.market.isListed = false;
    asset.market.price = 0;
    asset.market.listingDate = null;

    await asset.save();

    // Add to history
    asset.addToHistory('CANCELLED', userId, null, 0);
    await asset.save();

    res.json({
      success: true,
      asset,
      message: 'Asset listing cancelled successfully'
    });
  } catch (error) {
    logger.error('Cancel listing error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to cancel listing'
    });
  }
});

/**
 * @route POST /api/marketplace/auction/create
 * @desc Create auction for asset
 * @access Private
 */
router.post('/auction/create', authenticateToken, [
  body('assetId').isMongoId().withMessage('Invalid asset ID'),
  body('startingBid').isNumeric().withMessage('Starting bid must be numeric'),
  body('reservePrice').optional().isNumeric().withMessage('Reserve price must be numeric'),
  body('duration').optional().isInt({ min: 3600, max: 604800 }).withMessage('Duration must be 1 hour to 7 days')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const userId = req.user.id;
    const { assetId, startingBid, reservePrice, duration = 604800 } = req.body; // 7 days default

    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    // Check if user owns the asset
    if (asset.owner.toString() !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only create auctions for assets you own'
      });
    }

    // Check if asset is already in auction
    if (asset.market.auction.isAuction) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is already in auction'
      });
    }

    // Check if asset is tradeable
    if (!asset.permissions.isTradeable) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is not tradeable'
      });
    }

    // Create auction
    asset.market.auction.isAuction = true;
    asset.market.auction.startPrice = parseFloat(startingBid);
    asset.market.auction.reservePrice = reservePrice ? parseFloat(reservePrice) : parseFloat(startingBid);
    asset.market.auction.endTime = new Date(Date.now() + duration * 1000);
    asset.market.auction.bids = [];
    asset.market.auction.highestBid = null;

    await asset.save();

    // Add to history
    asset.addToHistory('AUCTION_STARTED', userId, null, parseFloat(startingBid));
    await asset.save();

    res.json({
      success: true,
      auction: {
        assetId: asset._id,
        startingBid: asset.market.auction.startPrice,
        reservePrice: asset.market.auction.reservePrice,
        endTime: asset.market.auction.endTime
      },
      message: 'Auction created successfully'
    });
  } catch (error) {
    logger.error('Create auction error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to create auction'
    });
  }
});

/**
 * @route POST /api/marketplace/auction/bid
 * @desc Place bid on auction
 * @access Private
 */
router.post('/auction/bid', authenticateToken, [
  body('assetId').isMongoId().withMessage('Invalid asset ID'),
  body('bidAmount').isNumeric().withMessage('Bid amount must be numeric')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const userId = req.user.id;
    const { assetId, bidAmount } = req.body;

    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    // Check if asset is in auction
    if (!asset.market.auction.isAuction) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is not in auction'
      });
    }

    // Check if auction has ended
    if (new Date() >= asset.market.auction.endTime) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Auction has ended'
      });
    }

    // Check if user is not the seller
    if (asset.owner.toString() === userId) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot bid on your own auction'
      });
    }

    try {
      await asset.addBid(userId, parseFloat(bidAmount));
      
      res.json({
        success: true,
        bid: {
          bidder: userId,
          amount: parseFloat(bidAmount),
          timestamp: new Date()
        },
        message: 'Bid placed successfully'
      });
    } catch (bidError) {
      return res.status(400).json({
        error: 'Bad Request',
        message: bidError.message
      });
    }
  } catch (error) {
    logger.error('Place bid error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to place bid'
    });
  }
});

/**
 * @route POST /api/marketplace/auction/end
 * @desc End auction manually
 * @access Private
 */
router.post('/auction/end', authenticateToken, [
  body('assetId').isMongoId().withMessage('Invalid asset ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const userId = req.user.id;
    const { assetId } = req.body;

    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    // Check if user owns the asset
    if (asset.owner.toString() !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only end auctions for assets you own'
      });
    }

    // Check if asset is in auction
    if (!asset.market.auction.isAuction) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is not in auction'
      });
    }

    // End auction
    await asset.endAuction();

    res.json({
      success: true,
      asset,
      message: 'Auction ended successfully'
    });
  } catch (error) {
    logger.error('End auction error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to end auction'
    });
  }
});

module.exports = router;
