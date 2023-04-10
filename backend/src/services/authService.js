const jwt = require('jsonwebtoken');
const { ethers } = require('ethers');
const User = require('../models/User');
const logger = require('../utils/logger');

class AuthService {
  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'your-secret-key';
    this.jwtExpiry = process.env.JWT_EXPIRY || '7d';
  }

  /**
   * Generate JWT token for user
   * @param {Object} user - User object
   * @returns {string} JWT token
   */
  generateToken(user) {
    const payload = {
      id: user._id,
      walletAddress: user.walletAddress,
      username: user.username,
      role: user.role || 'user'
    };
    
    return jwt.sign(payload, this.jwtSecret, { expiresIn: this.jwtExpiry });
  }

  /**
   * Verify JWT token
   * @param {string} token - JWT token
   * @returns {Object} Decoded token payload
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, this.jwtSecret);
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  /**
   * Generate nonce for wallet authentication
   * @param {string} walletAddress - User's wallet address
   * @returns {string} Nonce
   */
  generateNonce(walletAddress) {
    const nonce = Math.floor(Math.random() * 1000000).toString();
    logger.info(`Generated nonce for ${walletAddress}: ${nonce}`);
    return nonce;
  }

  /**
   * Verify wallet signature
   * @param {string} walletAddress - Wallet address
   * @param {string} signature - Signature from wallet
   * @param {string} message - Original message
   * @returns {boolean} True if signature is valid
   */
  verifySignature(walletAddress, signature, message) {
    try {
      const recoveredAddress = ethers.verifyMessage(message, signature);
      return recoveredAddress.toLowerCase() === walletAddress.toLowerCase();
    } catch (error) {
      logger.error('Signature verification error:', error);
      return false;
    }
  }

  /**
   * Authenticate user with wallet signature
   * @param {string} walletAddress - Wallet address
   * @param {string} signature - Wallet signature
   * @param {string} nonce - Nonce used for signing
   * @returns {Object} User object and JWT token
   */
  async authenticateWithWallet(walletAddress, signature, nonce) {
    try {
      const message = `Welcome to Metaverse! Please sign this message to authenticate.\n\nNonce: ${nonce}`;
      
      if (!this.verifySignature(walletAddress, signature, message)) {
        throw new Error('Invalid signature');
      }

      let user = await User.findByWalletAddress(walletAddress);
      
      if (!user) {
        // Create new user
        user = new User({
          walletAddress: walletAddress.toLowerCase(),
          username: `User_${walletAddress.slice(0, 8)}`,
          email: `${walletAddress}@metaverse.local`,
          identity: {
            verified: true,
            verificationLevel: 1
          }
        });
        
        await user.save();
        logger.info(`New user created: ${user.username} (${walletAddress})`);
      } else {
        // Update last login
        await user.updateLastLogin();
      }

      const token = this.generateToken(user);
      
      return {
        user: {
          id: user._id,
          walletAddress: user.walletAddress,
          username: user.username,
          avatar: user.avatar,
          identity: user.identity,
          stats: user.stats
        },
        token
      };
    } catch (error) {
      logger.error('Wallet authentication error:', error);
      throw error;
    }
  }

  /**
   * Register new user with additional information
   * @param {string} walletAddress - Wallet address
   * @param {Object} userData - Additional user data
   * @returns {Object} User object
   */
  async registerUser(walletAddress, userData) {
    try {
      const existingUser = await User.findByWalletAddress(walletAddress);
      
      if (existingUser) {
        throw new Error('User already exists');
      }

      // Check if username is available
      if (userData.username) {
        const existingUsername = await User.findByUsername(userData.username);
        if (existingUsername) {
          throw new Error('Username already taken');
        }
      }

      const user = new User({
        walletAddress: walletAddress.toLowerCase(),
        username: userData.username || `User_${walletAddress.slice(0, 8)}`,
        email: userData.email || `${walletAddress}@metaverse.local`,
        avatar: userData.avatar || '',
        profile: userData.profile || {},
        identity: {
          verified: true,
          verificationLevel: 1
        }
      });

      await user.save();
      logger.info(`User registered: ${user.username} (${walletAddress})`);
      
      return user;
    } catch (error) {
      logger.error('User registration error:', error);
      throw error;
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated user object
   */
  async updateProfile(userId, updateData) {
    try {
      const user = await User.findById(userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      // Check username availability if changing
      if (updateData.username && updateData.username !== user.username) {
        const existingUsername = await User.findByUsername(updateData.username);
        if (existingUsername) {
          throw new Error('Username already taken');
        }
      }

      // Update allowed fields
      const allowedFields = ['username', 'email', 'avatar', 'profile', 'preferences'];
      allowedFields.forEach(field => {
        if (updateData[field] !== undefined) {
          user[field] = updateData[field];
        }
      });

      await user.save();
      logger.info(`Profile updated for user: ${user.username}`);
      
      return user;
    } catch (error) {
      logger.error('Profile update error:', error);
      throw error;
    }
  }

  /**
   * Get user profile by ID or username
   * @param {string} identifier - User ID or username
   * @returns {Object} User profile
   */
  async getProfile(identifier) {
    try {
      let user;
      
      // Try to find by ID first, then by username
      if (mongoose.Types.ObjectId.isValid(identifier)) {
        user = await User.findById(identifier);
      } else {
        user = await User.findByUsername(identifier);
      }

      if (!user) {
        throw new Error('User not found');
      }

      return {
        id: user._id,
        walletAddress: user.walletAddress,
        username: user.username,
        avatar: user.avatar,
        profile: user.profile,
        identity: user.identity,
        stats: user.stats,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin
      };
    } catch (error) {
      logger.error('Get profile error:', error);
      throw error;
    }
  }

  /**
   * Verify user token and get user info
   * @param {string} token - JWT token
   * @returns {Object} User info
   */
  async verifyUserToken(token) {
    try {
      const decoded = this.verifyToken(token);
      const user = await User.findById(decoded.id);
      
      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      return {
        id: user._id,
        walletAddress: user.walletAddress,
        username: user.username,
        avatar: user.avatar,
        identity: user.identity,
        role: user.role || 'user'
      };
    } catch (error) {
      logger.error('Token verification error:', error);
      throw error;
    }
  }

  /**
   * Refresh user token
   * @param {string} token - Current JWT token
   * @returns {string} New JWT token
   */
  async refreshToken(token) {
    try {
      const decoded = this.verifyToken(token);
      const user = await User.findById(decoded.id);
      
      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      return this.generateToken(user);
    } catch (error) {
      logger.error('Token refresh error:', error);
      throw error;
    }
  }
}

module.exports = new AuthService();
