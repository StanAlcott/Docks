const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const Asset = require('../models/Asset');
const User = require('../models/User');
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
 * @route GET /api/assets
 * @desc Get all assets with filtering and pagination
 * @access Public
 */
router.get('/', [
  query('type').optional().isIn(['LAND', 'BUILDING', 'AVATAR', 'ITEM', 'WEAPON', 'VEHICLE', 'DECORATION']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('page').optional().isInt({ min: 1 }),
  query('sort').optional().isIn(['newest', 'oldest', 'price_low', 'price_high', 'rarity']),
  query('search').optional().isLength({ min: 1, max: 100 })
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
      limit = 20,
      page = 1,
      sort = 'newest',
      search,
      minPrice,
      maxPrice,
      rarity
    } = req.query;

    let query = { isActive: true };

    // Apply filters
    if (type) query.type = type;
    if (minPrice) query['market.price'] = { ...query['market.price'], $gte: parseInt(minPrice) };
    if (maxPrice) query['market.price'] = { ...query['market.price'], $lte: parseInt(maxPrice) };
    if (rarity) query['metadata.properties.rarity'] = { $gte: parseInt(rarity) };

    let assets;
    let total;

    if (search) {
      // Text search
      assets = await Asset.searchAssets(search, { type, limit: parseInt(limit) });
      total = assets.length;
    } else {
      // Regular query
      // Apply sorting
      let sortOption = {};
      switch (sort) {
        case 'newest':
          sortOption = { createdAt: -1 };
          break;
        case 'oldest':
          sortOption = { createdAt: 1 };
          break;
        case 'price_low':
          sortOption = { 'market.price': 1 };
          break;
        case 'price_high':
          sortOption = { 'market.price': -1 };
          break;
        case 'rarity':
          sortOption = { 'metadata.properties.rarity': -1 };
          break;
        default:
          sortOption = { createdAt: -1 };
      }

      assets = await Asset.find(query)
        .populate('owner', 'username avatar')
        .populate('creator', 'username avatar')
        .sort(sortOption)
        .limit(parseInt(limit))
        .skip((parseInt(page) - 1) * parseInt(limit));

      total = await Asset.countDocuments(query);
    }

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
        search,
        minPrice,
        maxPrice,
        rarity
      },
      message: 'Assets retrieved successfully'
    });
  } catch (error) {
    logger.error('Get assets error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve assets'
    });
  }
});

/**
 * @route GET /api/assets/featured
 * @desc Get featured assets
 * @access Public
 */
router.get('/featured', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const assets = await Asset.getFeaturedAssets(parseInt(limit));

    res.json({
      success: true,
      assets,
      message: 'Featured assets retrieved successfully'
    });
  } catch (error) {
    logger.error('Get featured assets error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve featured assets'
    });
  }
});

/**
 * @route GET /api/assets/:id
 * @desc Get asset by ID
 * @access Public
 */
router.get('/:id', [
  param('id').isMongoId().withMessage('Invalid asset ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { id } = req.params;
    
    const asset = await Asset.findById(id)
      .populate('owner', 'username avatar stats')
      .populate('creator', 'username avatar stats');

    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    // Increment view count
    await asset.incrementViews();

    res.json({
      success: true,
      asset,
      message: 'Asset retrieved successfully'
    });
  } catch (error) {
    logger.error('Get asset error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve asset'
    });
  }
});

/**
 * @route POST /api/assets
 * @desc Create new asset (mint NFT)
 * @access Private
 */
router.post('/', authenticateToken, [
  body('name').isLength({ min: 1, max: 100 }).withMessage('Name must be 1-100 characters'),
  body('description').isLength({ min: 1, max: 1000 }).withMessage('Description must be 1-1000 characters'),
  body('type').isIn(['LAND', 'BUILDING', 'AVATAR', 'ITEM', 'WEAPON', 'VEHICLE', 'DECORATION']).withMessage('Invalid asset type'),
  body('image.ipfsHash').notEmpty().withMessage('IPFS hash is required'),
  body('metadata.ipfsHash').notEmpty().withMessage('Metadata IPFS hash is required'),
  body('metadata.properties.rarity').optional().isInt({ min: 1, max: 100 }).withMessage('Rarity must be 1-100'),
  body('metadata.properties.value').optional().isNumeric().withMessage('Value must be numeric')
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
    const assetData = req.body;

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    // Create asset in database
    const asset = new Asset({
      ...assetData,
      owner: userId,
      creator: userId,
      metadata: {
        ...assetData.metadata,
        properties: {
          rarity: assetData.metadata.properties.rarity || 50,
          value: assetData.metadata.properties.value || 0,
          ...assetData.metadata.properties
        }
      }
    });

    await asset.save();

    // Add to user's created assets
    user.assets.created.push(asset._id);
    await user.save();

    // Prepare blockchain transaction
    const blockchainData = {
      type: assetData.type,
      name: assetData.name,
      description: assetData.description,
      metadataHash: assetData.metadata.ipfsHash,
      rarity: assetData.metadata.properties.rarity || 50,
      value: assetData.metadata.properties.value || 0,
      isTradeable: assetData.permissions?.isTradeable !== false
    };

    try {
      const blockchainResult = await blockchainService.mintAsset(
        user.walletAddress,
        blockchainData
      );
      
      // Update asset with blockchain transaction info
      asset.addToHistory(
        'MINTED',
        null,
        userId,
        0,
        blockchainResult.transaction?.hash
      );
      
      await asset.save();
    } catch (blockchainError) {
      logger.error('Blockchain minting error:', blockchainError);
      // Asset is still created in database, but blockchain transaction failed
    }

    res.status(201).json({
      success: true,
      asset,
      message: 'Asset created successfully'
    });
  } catch (error) {
    logger.error('Create asset error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to create asset'
    });
  }
});

/**
 * @route PUT /api/assets/:id
 * @desc Update asset
 * @access Private
 */
router.put('/:id', authenticateToken, [
  param('id').isMongoId().withMessage('Invalid asset ID'),
  body('name').optional().isLength({ min: 1, max: 100 }).withMessage('Name must be 1-100 characters'),
  body('description').optional().isLength({ min: 1, max: 1000 }).withMessage('Description must be 1-1000 characters'),
  body('tags').optional().isArray().withMessage('Tags must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.id;
    const updateData = req.body;

    const asset = await Asset.findById(id);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    // Check if user owns or created the asset
    if (asset.owner.toString() !== userId && asset.creator.toString() !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only update assets you own or created'
      });
    }

    // Update allowed fields
    const allowedFields = ['name', 'description', 'tags', 'location'];
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        asset[field] = updateData[field];
      }
    });

    await asset.save();

    res.json({
      success: true,
      asset,
      message: 'Asset updated successfully'
    });
  } catch (error) {
    logger.error('Update asset error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to update asset'
    });
  }
});

/**
 * @route DELETE /api/assets/:id
 * @desc Delete asset (deactivate)
 * @access Private
 */
router.delete('/:id', authenticateToken, [
  param('id').isMongoId().withMessage('Invalid asset ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.id;

    const asset = await Asset.findById(id);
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
        message: 'You can only delete assets you own'
      });
    }

    // Deactivate asset instead of deleting
    asset.isActive = false;
    await asset.save();

    res.json({
      success: true,
      message: 'Asset deleted successfully'
    });
  } catch (error) {
    logger.error('Delete asset error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to delete asset'
    });
  }
});

/**
 * @route POST /api/assets/:id/favorite
 * @desc Toggle asset favorite status
 * @access Private
 */
router.post('/:id/favorite', authenticateToken, [
  param('id').isMongoId().withMessage('Invalid asset ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.id;

    const asset = await Asset.findById(id);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    const user = await User.findById(userId);
    const isFavorite = user.assets.favorites.includes(id);

    if (isFavorite) {
      await user.removeFavorite(id);
      await asset.decrementFavorites();
    } else {
      await user.addFavorite(id);
      await asset.incrementFavorites();
    }

    res.json({
      success: true,
      isFavorite: !isFavorite,
      message: `Asset ${isFavorite ? 'removed from' : 'added to'} favorites`
    });
  } catch (error) {
    logger.error('Toggle favorite error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to toggle favorite status'
    });
  }
});

module.exports = router;
