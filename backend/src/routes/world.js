const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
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
 * @route GET /api/world/worlds
 * @desc Get all available virtual worlds
 * @access Public
 */
router.get('/worlds', async (req, res) => {
  try {
    // Mock virtual worlds data
    const worlds = [
      {
        id: 'default',
        name: 'Metaverse Central',
        description: 'The main hub of the metaverse platform',
        owner: '0x0000000000000000000000000000000000000000',
        maxPlayers: 1000,
        currentPlayers: 245,
        isActive: true,
        thumbnail: 'https://example.com/thumbnails/default.jpg',
        settings: {
          gravity: 9.81,
          physics: true,
          voiceChat: true,
          pvp: false
        },
        stats: {
          totalVisits: 50000,
          totalAssets: 1250,
          averageSessionTime: 1800
        }
      },
      {
        id: 'space-station',
        name: 'Space Station Alpha',
        description: 'A futuristic space station in orbit around Earth',
        owner: '0x1234567890123456789012345678901234567890',
        maxPlayers: 500,
        currentPlayers: 89,
        isActive: true,
        thumbnail: 'https://example.com/thumbnails/space-station.jpg',
        settings: {
          gravity: 0,
          physics: true,
          voiceChat: true,
          pvp: true
        },
        stats: {
          totalVisits: 15000,
          totalAssets: 450,
          averageSessionTime: 2400
        }
      },
      {
        id: 'medieval-kingdom',
        name: 'Medieval Kingdom',
        description: 'A fantasy medieval world with castles and dragons',
        owner: '0x0987654321098765432109876543210987654321',
        maxPlayers: 300,
        currentPlayers: 67,
        isActive: true,
        thumbnail: 'https://example.com/thumbnails/medieval.jpg',
        settings: {
          gravity: 9.81,
          physics: true,
          voiceChat: true,
          pvp: true
        },
        stats: {
          totalVisits: 25000,
          totalAssets: 800,
          averageSessionTime: 2100
        }
      }
    ];

    res.json({
      success: true,
      worlds,
      message: 'Virtual worlds retrieved successfully'
    });
  } catch (error) {
    logger.error('Get worlds error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve virtual worlds'
    });
  }
});

/**
 * @route GET /api/world/worlds/:id
 * @desc Get specific world details
 * @access Public
 */
router.get('/worlds/:id', [
  param('id').notEmpty().withMessage('World ID is required')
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

    // Mock world details
    const world = {
      id,
      name: 'Metaverse Central',
      description: 'The main hub of the metaverse platform where users can socialize, trade, and explore',
      owner: '0x0000000000000000000000000000000000000000',
      maxPlayers: 1000,
      currentPlayers: 245,
      isActive: true,
      thumbnail: 'https://example.com/thumbnails/default.jpg',
      backgroundMusic: 'https://example.com/audio/ambient.mp3',
      spawnPoint: {
        x: 0,
        y: 0,
        z: 0
      },
      boundaries: {
        min: { x: -1000, y: -100, z: -1000 },
        max: { x: 1000, y: 200, z: 1000 }
      },
      settings: {
        gravity: 9.81,
        physics: true,
        voiceChat: true,
        pvp: false,
        weather: 'clear',
        timeOfDay: 'day'
      },
      assets: {
        buildings: 45,
        decorations: 120,
        vehicles: 12,
        avatars: 89
      },
      stats: {
        totalVisits: 50000,
        totalAssets: 1250,
        averageSessionTime: 1800,
        peakPlayers: 850,
        createdAt: new Date('2023-01-01')
      }
    };

    res.json({
      success: true,
      world,
      message: 'World details retrieved successfully'
    });
  } catch (error) {
    logger.error('Get world error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve world details'
    });
  }
});

/**
 * @route GET /api/world/worlds/:id/assets
 * @desc Get assets placed in a specific world
 * @access Public
 */
router.get('/worlds/:id/assets', [
  param('id').notEmpty().withMessage('World ID is required'),
  query('type').optional().isIn(['LAND', 'BUILDING', 'AVATAR', 'ITEM', 'WEAPON', 'VEHICLE', 'DECORATION']),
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

    const { id } = req.params;
    const { type, limit = 50, page = 1 } = req.query;

    let query = {
      'location.world': id,
      isActive: true
    };

    if (type) {
      query.type = type;
    }

    const assets = await Asset.find(query)
      .populate('owner', 'username avatar')
      .populate('creator', 'username avatar')
      .sort({ 'location.coordinates.x': 1, 'location.coordinates.z': 1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Asset.countDocuments(query);

    res.json({
      success: true,
      assets,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      },
      message: 'World assets retrieved successfully'
    });
  } catch (error) {
    logger.error('Get world assets error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve world assets'
    });
  }
});

/**
 * @route POST /api/world/worlds/:id/assets/:assetId/place
 * @desc Place asset in world
 * @access Private
 */
router.post('/worlds/:id/assets/:assetId/place', authenticateToken, [
  param('id').notEmpty().withMessage('World ID is required'),
  param('assetId').isMongoId().withMessage('Invalid asset ID'),
  body('coordinates').isObject().withMessage('Coordinates must be an object'),
  body('coordinates.x').isNumeric().withMessage('X coordinate must be numeric'),
  body('coordinates.y').isNumeric().withMessage('Y coordinate must be numeric'),
  body('coordinates.z').isNumeric().withMessage('Z coordinate must be numeric'),
  body('rotation').optional().isObject().withMessage('Rotation must be an object'),
  body('scale').optional().isObject().withMessage('Scale must be an object')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { id: worldId, assetId } = req.params;
    const userId = req.user.id;
    const { coordinates, rotation = { x: 0, y: 0, z: 0 }, scale = { x: 1, y: 1, z: 1 } } = req.body;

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
        message: 'You can only place assets you own'
      });
    }

    // Update asset location
    asset.location = {
      world: worldId,
      coordinates,
      rotation,
      scale
    };

    await asset.save();

    res.json({
      success: true,
      asset,
      message: 'Asset placed in world successfully'
    });
  } catch (error) {
    logger.error('Place asset error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to place asset in world'
    });
  }
});

/**
 * @route DELETE /api/world/worlds/:id/assets/:assetId/remove
 * @desc Remove asset from world
 * @access Private
 */
router.delete('/worlds/:id/assets/:assetId/remove', authenticateToken, [
  param('id').notEmpty().withMessage('World ID is required'),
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

    const { id: worldId, assetId } = req.params;
    const userId = req.user.id;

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
        message: 'You can only remove assets you own'
      });
    }

    // Check if asset is in the specified world
    if (asset.location.world !== worldId) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Asset is not in the specified world'
      });
    }

    // Remove asset from world
    asset.location = {
      world: null,
      coordinates: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 }
    };

    await asset.save();

    res.json({
      success: true,
      asset,
      message: 'Asset removed from world successfully'
    });
  } catch (error) {
    logger.error('Remove asset error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to remove asset from world'
    });
  }
});

/**
 * @route GET /api/world/worlds/:id/players
 * @desc Get players currently in world
 * @access Public
 */
router.get('/worlds/:id/players', [
  param('id').notEmpty().withMessage('World ID is required')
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

    // Mock player data
    const players = [
      {
        id: 'player1',
        username: 'MetaverseExplorer',
        avatar: 'https://example.com/avatars/explorer.jpg',
        position: { x: 10, y: 0, z: 15 },
        status: 'online',
        joinedAt: new Date(Date.now() - 1800000), // 30 minutes ago
        sessionTime: 1800
      },
      {
        id: 'player2',
        username: 'VirtualTrader',
        avatar: 'https://example.com/avatars/trader.jpg',
        position: { x: -5, y: 0, z: 8 },
        status: 'online',
        joinedAt: new Date(Date.now() - 900000), // 15 minutes ago
        sessionTime: 900
      }
    ];

    res.json({
      success: true,
      players,
      totalPlayers: players.length,
      message: 'World players retrieved successfully'
    });
  } catch (error) {
    logger.error('Get world players error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve world players'
    });
  }
});

/**
 * @route POST /api/world/worlds/:id/join
 * @desc Join a virtual world
 * @access Private
 */
router.post('/worlds/:id/join', authenticateToken, [
  param('id').notEmpty().withMessage('World ID is required'),
  body('spawnPoint').optional().isObject().withMessage('Spawn point must be an object')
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
    const { spawnPoint } = req.body;

    // Mock world join logic
    const worldData = {
      id,
      name: 'Metaverse Central',
      settings: {
        gravity: 9.81,
        physics: true,
        voiceChat: true,
        pvp: false
      },
      spawnPoint: spawnPoint || { x: 0, y: 0, z: 0 },
      playerId: `player_${userId}`,
      sessionToken: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    res.json({
      success: true,
      world: worldData,
      message: 'Joined world successfully'
    });
  } catch (error) {
    logger.error('Join world error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to join world'
    });
  }
});

/**
 * @route POST /api/world/worlds/:id/leave
 * @desc Leave a virtual world
 * @access Private
 */
router.post('/worlds/:id/leave', authenticateToken, [
  param('id').notEmpty().withMessage('World ID is required')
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

    // Mock world leave logic
    res.json({
      success: true,
      message: 'Left world successfully',
      sessionStats: {
        worldId: id,
        sessionTime: 1800, // 30 minutes
        assetsViewed: 25,
        playersMet: 8
      }
    });
  } catch (error) {
    logger.error('Leave world error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to leave world'
    });
  }
});

/**
 * @route GET /api/world/search
 * @desc Search for assets or worlds
 * @access Public
 */
router.get('/search', [
  query('q').notEmpty().withMessage('Search query is required'),
  query('type').optional().isIn(['worlds', 'assets', 'all']),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { q: query, type = 'all', limit = 20 } = req.query;

    let results = {
      worlds: [],
      assets: []
    };

    if (type === 'worlds' || type === 'all') {
      // Mock world search results
      results.worlds = [
        {
          id: 'space-station',
          name: 'Space Station Alpha',
          description: 'A futuristic space station in orbit around Earth',
          thumbnail: 'https://example.com/thumbnails/space-station.jpg',
          currentPlayers: 89,
          maxPlayers: 500
        }
      ];
    }

    if (type === 'assets' || type === 'all') {
      // Search assets using text search
      results.assets = await Asset.searchAssets(query, { limit: parseInt(limit) });
    }

    res.json({
      success: true,
      results,
      query,
      totalResults: results.worlds.length + results.assets.length,
      message: 'Search completed successfully'
    });
  } catch (error) {
    logger.error('Search error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Search failed'
    });
  }
});

module.exports = router;
