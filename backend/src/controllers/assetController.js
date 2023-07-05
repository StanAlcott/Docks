const Asset = require('../models/Asset');
const User = require('../models/User');
const blockchainService = require('../services/blockchainService');
const { asyncHandler, ValidationError, NotFoundError, ForbiddenError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * Get all assets with filtering and pagination
 */
const getAssets = asyncHandler(async (req, res) => {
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
    // Regular query with sorting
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
    filters: { type, search, minPrice, maxPrice, rarity },
    message: 'Assets retrieved successfully'
  });
});

/**
 * Get featured assets
 */
const getFeaturedAssets = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  
  const assets = await Asset.getFeaturedAssets(parseInt(limit));

  res.json({
    success: true,
    assets,
    message: 'Featured assets retrieved successfully'
  });
});

/**
 * Get asset by ID
 */
const getAsset = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const asset = await Asset.findById(id)
    .populate('owner', 'username avatar stats')
    .populate('creator', 'username avatar stats');

  if (!asset) {
    throw new NotFoundError('Asset not found');
  }

  // Increment view count
  await asset.incrementViews();

  res.json({
    success: true,
    asset,
    message: 'Asset retrieved successfully'
  });
});

/**
 * Create new asset
 */
const createAsset = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const assetData = req.body;

  // Get user
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User not found');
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
});

/**
 * Update asset
 */
const updateAsset = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const updateData = req.body;

  const asset = await Asset.findById(id);
  if (!asset) {
    throw new NotFoundError('Asset not found');
  }

  // Check if user owns or created the asset
  if (asset.owner.toString() !== userId && asset.creator.toString() !== userId) {
    throw new ForbiddenError('You can only update assets you own or created');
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
});

/**
 * Delete asset (deactivate)
 */
const deleteAsset = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const asset = await Asset.findById(id);
  if (!asset) {
    throw new NotFoundError('Asset not found');
  }

  // Check if user owns the asset
  if (asset.owner.toString() !== userId) {
    throw new ForbiddenError('You can only delete assets you own');
  }

  // Deactivate asset instead of deleting
  asset.isActive = false;
  await asset.save();

  res.json({
    success: true,
    message: 'Asset deleted successfully'
  });
});

/**
 * Toggle asset favorite status
 */
const toggleFavorite = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const asset = await Asset.findById(id);
  if (!asset) {
    throw new NotFoundError('Asset not found');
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
});

/**
 * Get user's assets
 */
const getUserAssets = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { type, limit = 20, page = 1 } = req.query;
  
  const query = { owner: userId, isActive: true };
  if (type) {
    query.type = type;
  }

  const assets = await Asset.find(query)
    .populate('creator', 'username avatar')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit));

  const total = await Asset.countDocuments(query);

  res.json({
    success: true,
    assets,
    pagination: {
      current: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      total
    },
    message: 'Assets retrieved successfully'
  });
});

/**
 * Get user's created assets
 */
const getUserCreatedAssets = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { limit = 20, page = 1 } = req.query;

  const assets = await Asset.findByCreator(userId)
    .populate('owner', 'username avatar')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit));

  const total = await Asset.countDocuments({ creator: userId, isActive: true });

  res.json({
    success: true,
    assets,
    pagination: {
      current: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      total
    },
    message: 'Created assets retrieved successfully'
  });
});

/**
 * Search assets
 */
const searchAssets = asyncHandler(async (req, res) => {
  const { q: query, type, limit = 20 } = req.query;

  if (!query) {
    throw new ValidationError('Search query is required');
  }

  const assets = await Asset.searchAssets(query, { type, limit: parseInt(limit) });

  res.json({
    success: true,
    assets,
    query,
    totalResults: assets.length,
    message: 'Search completed successfully'
  });
});

/**
 * Get asset statistics
 */
const getAssetStats = asyncHandler(async (req, res) => {
  const totalAssets = await Asset.countDocuments({ isActive: true });
  const totalByType = await Asset.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$type', count: { $sum: 1 } } }
  ]);

  const totalValue = await Asset.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: null, total: { $sum: '$metadata.properties.value' } } }
  ]);

  const recentAssets = await Asset.find({ isActive: true })
    .sort({ createdAt: -1 })
    .limit(10)
    .populate('creator', 'username avatar');

  res.json({
    success: true,
    stats: {
      totalAssets,
      totalByType: totalByType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      totalValue: totalValue[0]?.total || 0,
      recentAssets
    },
    message: 'Asset statistics retrieved successfully'
  });
});

module.exports = {
  getAssets,
  getFeaturedAssets,
  getAsset,
  createAsset,
  updateAsset,
  deleteAsset,
  toggleFavorite,
  getUserAssets,
  getUserCreatedAssets,
  searchAssets,
  getAssetStats
};
