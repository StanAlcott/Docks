const express = require('express');
const { body, validationResult, param } = require('express-validator');
const authService = require('../services/authService');
const User = require('../models/User');
const Asset = require('../models/Asset');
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
 * @route GET /api/user/profile/:identifier
 * @desc Get user profile by ID or username
 * @access Public
 */
router.get('/profile/:identifier', [
  param('identifier').notEmpty().withMessage('User identifier is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { identifier } = req.params;
    const profile = await authService.getProfile(identifier);

    res.json({
      success: true,
      profile,
      message: 'Profile retrieved successfully'
    });
  } catch (error) {
    logger.error('Get profile error:', error);
    
    if (error.message === 'User not found') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve profile'
    });
  }
});

/**
 * @route PUT /api/user/profile
 * @desc Update user profile
 * @access Private
 */
router.put('/profile', authenticateToken, [
  body('username').optional().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('email').optional().isEmail().withMessage('Invalid email format'),
  body('avatar').optional().isURL().withMessage('Invalid avatar URL'),
  body('profile.bio').optional().isLength({ max: 500 }).withMessage('Bio must be less than 500 characters'),
  body('profile.website').optional().isURL().withMessage('Invalid website URL')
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
  } catch (error) {
    logger.error('Update profile error:', error);
    
    if (error.message === 'User not found') {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    if (error.message === 'Username already taken') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Username already taken'
      });
    }

    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to update profile'
    });
  }
});

/**
 * @route GET /api/user/assets
 * @desc Get user's assets
 * @access Private
 */
router.get('/assets', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, limit = 20, page = 1 } = req.query;
    
    const query = { owner: userId, isActive: true };
    if (type) {
      query.type = type.toUpperCase();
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
  } catch (error) {
    logger.error('Get user assets error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve assets'
    });
  }
});

/**
 * @route GET /api/user/created
 * @desc Get user's created assets
 * @access Private
 */
router.get('/created', authenticateToken, async (req, res) => {
  try {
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
  } catch (error) {
    logger.error('Get created assets error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve created assets'
    });
  }
});

/**
 * @route GET /api/user/favorites
 * @desc Get user's favorite assets
 * @access Private
 */
router.get('/favorites', authenticateToken, async (req, res) => {
  try {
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
  } catch (error) {
    logger.error('Get favorites error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve favorites'
    });
  }
});

/**
 * @route POST /api/user/favorites/:assetId
 * @desc Add asset to favorites
 * @access Private
 */
router.post('/favorites/:assetId', authenticateToken, [
  param('assetId').isMongoId().withMessage('Invalid asset ID')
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
    const { assetId } = req.params;

    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Asset not found'
      });
    }

    const user = await User.findById(userId);
    await user.addFavorite(assetId);

    res.json({
      success: true,
      message: 'Asset added to favorites'
    });
  } catch (error) {
    logger.error('Add favorite error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to add favorite'
    });
  }
});

/**
 * @route DELETE /api/user/favorites/:assetId
 * @desc Remove asset from favorites
 * @access Private
 */
router.delete('/favorites/:assetId', authenticateToken, [
  param('assetId').isMongoId().withMessage('Invalid asset ID')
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
    const { assetId } = req.params;

    const user = await User.findById(userId);
    await user.removeFavorite(assetId);

    res.json({
      success: true,
      message: 'Asset removed from favorites'
    });
  } catch (error) {
    logger.error('Remove favorite error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to remove favorite'
    });
  }
});

/**
 * @route GET /api/user/stats
 * @desc Get user statistics
 * @access Private
 */
router.get('/stats', authenticateToken, async (req, res) => {
  try {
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
  } catch (error) {
    logger.error('Get user stats error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve statistics'
    });
  }
});

/**
 * @route GET /api/user/leaderboard
 * @desc Get top users leaderboard
 * @access Public
 */
router.get('/leaderboard', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const topUsers = await User.getTopUsers(parseInt(limit));

    res.json({
      success: true,
      users: topUsers,
      message: 'Leaderboard retrieved successfully'
    });
  } catch (error) {
    logger.error('Get leaderboard error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve leaderboard'
    });
  }
});

module.exports = router;
