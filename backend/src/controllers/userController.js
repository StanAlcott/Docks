const User = require('../models/User');
const Asset = require('../models/Asset');
const authService = require('../services/authService');
const { asyncHandler, ValidationError, NotFoundError, ConflictError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * Get user profile by ID or username
 */
const getProfile = asyncHandler(async (req, res) => {
  const { identifier } = req.params;
  const profile = await authService.getProfile(identifier);

  res.json({
    success: true,
    profile,
    message: 'Profile retrieved successfully'
  });
});

/**
 * Update user profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const updateData = req.body;
  
  const user = await authService.updateProfile(userId, updateData);

  res.json({
    success: true,
    user: {
      id: user._id,
      walletAddress: user.walletAddress,
      username: user.username,
      avatar: user.avatar,
      profile: user.profile,
      identity: user.identity,
      stats: user.stats
    },
    message: 'Profile updated successfully'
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
 * Get user's favorite assets
 */
const getUserFavorites = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { limit = 20, page = 1 } = req.query;

  const user = await User.findById(userId).populate({
    path: 'assets.favorites',
    populate: {
      path: 'owner creator',
      select: 'username avatar'
    }
  });

  const favorites = user.assets.favorites.slice(
    (parseInt(page) - 1) * parseInt(limit),
    parseInt(page) * parseInt(limit)
  );

  res.json({
    success: true,
    assets: favorites,
    pagination: {
      current: parseInt(page),
      pages: Math.ceil(user.assets.favorites.length / parseInt(limit)),
      total: user.assets.favorites.length
    },
    message: 'Favorite assets retrieved successfully'
  });
});

/**
 * Add asset to favorites
 */
const addFavorite = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { assetId } = req.params;

  const asset = await Asset.findById(assetId);
  if (!asset) {
    throw new NotFoundError('Asset not found');
  }

  const user = await User.findById(userId);
  await user.addFavorite(assetId);

  res.json({
    success: true,
    message: 'Asset added to favorites'
  });
});

/**
 * Remove asset from favorites
 */
const removeFavorite = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { assetId } = req.params;

  const user = await User.findById(userId);
  await user.removeFavorite(assetId);

  res.json({
    success: true,
    message: 'Asset removed from favorites'
  });
});

/**
 * Get user statistics
 */
const getUserStats = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  
  const user = await User.findById(userId);
  const ownedAssets = await Asset.countDocuments({ owner: userId, isActive: true });
  const createdAssets = await Asset.countDocuments({ creator: userId, isActive: true });
  const listedAssets = await Asset.countDocuments({ 
    owner: userId, 
    'market.isListed': true, 
    isActive: true 
  });

  res.json({
    success: true,
    stats: {
      ...user.stats.toObject(),
      ownedAssets,
      createdAssets,
      listedAssets
    },
    message: 'Statistics retrieved successfully'
  });
});

/**
 * Get leaderboard
 */
const getLeaderboard = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  
  const topUsers = await User.getTopUsers(parseInt(limit));

  res.json({
    success: true,
    users: topUsers,
    message: 'Leaderboard retrieved successfully'
  });
});

/**
 * Search users
 */
const searchUsers = asyncHandler(async (req, res) => {
  const { q: query, limit = 20 } = req.query;

  if (!query) {
    throw new ValidationError('Search query is required');
  }

  const users = await User.find({
    $or: [
      { username: { $regex: query, $options: 'i' } },
      { 'profile.bio': { $regex: query, $options: 'i' } }
    ],
    isActive: true
  })
    .select('username avatar profile.bio stats.reputation stats.totalAssets')
    .limit(parseInt(limit));

  res.json({
    success: true,
    users,
    query,
    totalResults: users.length,
    message: 'User search completed successfully'
  });
});

/**
 * Get user activity feed
 */
const getUserActivity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { limit = 20, page = 1 } = req.query;

  const user = await User.findById(id);
  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Get recent assets created by user
  const recentAssets = await Asset.find({ creator: id, isActive: true })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('owner', 'username avatar');

  // Get recent assets owned by user
  const recentPurchases = await Asset.find({ owner: id, isActive: true })
    .sort({ updatedAt: -1 })
    .limit(5)
    .populate('creator', 'username avatar');

  res.json({
    success: true,
    activity: {
      recentAssets,
      recentPurchases
    },
    message: 'User activity retrieved successfully'
  });
});

/**
 * Follow user
 */
const followUser = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { id: targetUserId } = req.params;

  if (userId === targetUserId) {
    throw new ValidationError('Cannot follow yourself');
  }

  const user = await User.findById(userId);
  const targetUser = await User.findById(targetUserId);

  if (!targetUser) {
    throw new NotFoundError('User not found');
  }

  // Check if already following
  if (user.following && user.following.includes(targetUserId)) {
    throw new ConflictError('Already following this user');
  }

  // Add to following list
  if (!user.following) {
    user.following = [];
  }
  user.following.push(targetUserId);
  await user.save();

  // Add to target user's followers
  if (!targetUser.followers) {
    targetUser.followers = [];
  }
  targetUser.followers.push(userId);
  await targetUser.save();

  res.json({
    success: true,
    message: 'User followed successfully'
  });
});

/**
 * Unfollow user
 */
const unfollowUser = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { id: targetUserId } = req.params;

  const user = await User.findById(userId);
  const targetUser = await User.findById(targetUserId);

  if (!targetUser) {
    throw new NotFoundError('User not found');
  }

  // Remove from following list
  if (user.following) {
    user.following = user.following.filter(id => id.toString() !== targetUserId);
    await user.save();
  }

  // Remove from target user's followers
  if (targetUser.followers) {
    targetUser.followers = targetUser.followers.filter(id => id.toString() !== userId);
    await targetUser.save();
  }

  res.json({
    success: true,
    message: 'User unfollowed successfully'
  });
});

/**
 * Get user's followers
 */
const getUserFollowers = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { limit = 20, page = 1 } = req.query;

  const user = await User.findById(id).populate({
    path: 'followers',
    select: 'username avatar stats.reputation',
    options: {
      limit: parseInt(limit),
      skip: (parseInt(page) - 1) * parseInt(limit)
    }
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  res.json({
    success: true,
    followers: user.followers || [],
    pagination: {
      current: parseInt(page),
      pages: Math.ceil((user.followers?.length || 0) / parseInt(limit)),
      total: user.followers?.length || 0
    },
    message: 'Followers retrieved successfully'
  });
});

/**
 * Get user's following
 */
const getUserFollowing = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { limit = 20, page = 1 } = req.query;

  const user = await User.findById(id).populate({
    path: 'following',
    select: 'username avatar stats.reputation',
    options: {
      limit: parseInt(limit),
      skip: (parseInt(page) - 1) * parseInt(limit)
    }
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  res.json({
    success: true,
    following: user.following || [],
    pagination: {
      current: parseInt(page),
      pages: Math.ceil((user.following?.length || 0) / parseInt(limit)),
      total: user.following?.length || 0
    },
    message: 'Following retrieved successfully'
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getUserAssets,
  getUserCreatedAssets,
  getUserFavorites,
  addFavorite,
  removeFavorite,
  getUserStats,
  getLeaderboard,
  searchUsers,
  getUserActivity,
  followUser,
  unfollowUser,
  getUserFollowers,
  getUserFollowing
};
