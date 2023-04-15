const express = require('express');
const { body, validationResult } = require('express-validator');
const authService = require('../services/authService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * @route POST /api/auth/nonce
 * @desc Generate nonce for wallet authentication
 * @access Public
 */
router.post('/nonce', [
  body('walletAddress').isEthereumAddress().withMessage('Invalid wallet address')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { walletAddress } = req.body;
    const nonce = authService.generateNonce(walletAddress);

    res.json({
      success: true,
      nonce,
      message: `Please sign this message with your wallet: "Welcome to Metaverse! Please sign this message to authenticate.\\n\\nNonce: ${nonce}"`
    });
  } catch (error) {
    logger.error('Generate nonce error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to generate nonce'
    });
  }
});

/**
 * @route POST /api/auth/wallet
 * @desc Authenticate user with wallet signature
 * @access Public
 */
router.post('/wallet', [
  body('walletAddress').isEthereumAddress().withMessage('Invalid wallet address'),
  body('signature').notEmpty().withMessage('Signature is required'),
  body('nonce').notEmpty().withMessage('Nonce is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { walletAddress, signature, nonce } = req.body;
    
    const result = await authService.authenticateWithWallet(
      walletAddress,
      signature,
      nonce
    );

    res.json({
      success: true,
      user: result.user,
      token: result.token,
      message: 'Authentication successful'
    });
  } catch (error) {
    logger.error('Wallet authentication error:', error);
    
    if (error.message === 'Invalid signature') {
      return res.status(401).json({
        error: 'Authentication Failed',
        message: 'Invalid signature'
      });
    }

    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication failed'
    });
  }
});

/**
 * @route POST /api/auth/register
 * @desc Register new user with additional information
 * @access Public
 */
router.post('/register', [
  body('walletAddress').isEthereumAddress().withMessage('Invalid wallet address'),
  body('username').optional().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('email').optional().isEmail().withMessage('Invalid email format'),
  body('avatar').optional().isURL().withMessage('Invalid avatar URL')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { walletAddress, ...userData } = req.body;
    
    const user = await authService.registerUser(walletAddress, userData);
    const token = authService.generateToken(user);

    res.status(201).json({
      success: true,
      user: {
        id: user._id,
        walletAddress: user.walletAddress,
        username: user.username,
        avatar: user.avatar,
        identity: user.identity,
        stats: user.stats
      },
      token,
      message: 'User registered successfully'
    });
  } catch (error) {
    logger.error('User registration error:', error);
    
    if (error.message === 'User already exists') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'User already exists'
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
      message: 'Registration failed'
    });
  }
});

/**
 * @route POST /api/auth/refresh
 * @desc Refresh JWT token
 * @access Public
 */
router.post('/refresh', [
  body('token').notEmpty().withMessage('Token is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { token } = req.body;
    const newToken = await authService.refreshToken(token);

    res.json({
      success: true,
      token: newToken,
      message: 'Token refreshed successfully'
    });
  } catch (error) {
    logger.error('Token refresh error:', error);
    
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired token'
    });
  }
});

/**
 * @route GET /api/auth/verify
 * @desc Verify JWT token
 * @access Private
 */
router.get('/verify', async (req, res) => {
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

    res.json({
      success: true,
      user,
      message: 'Token is valid'
    });
  } catch (error) {
    logger.error('Token verification error:', error);
    
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired token'
    });
  }
});

module.exports = router;
