const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const blockchainService = require('../services/blockchainService');
const User = require('../models/User');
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
 * @route GET /api/dao/proposals
 * @desc Get all governance proposals
 * @access Public
 */
router.get('/proposals', [
  query('status').optional().isIn(['active', 'passed', 'executed', 'defeated']),
  query('type').optional().isIn(['PLATFORM_UPGRADE', 'FEE_CHANGE', 'NEW_FEATURE', 'TREASURY_ALLOCATION', 'COMMUNITY_GRANT']),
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

    const { status, type, limit = 20, page = 1 } = req.query;

    // For demo purposes, return mock proposals
    // In a real implementation, this would query the blockchain
    const mockProposals = [
      {
        id: 1,
        title: "Platform Fee Reduction Proposal",
        description: "Proposal to reduce platform trading fees from 2.5% to 2%",
        type: "FEE_CHANGE",
        proposer: "0x1234...5678",
        startTime: new Date(Date.now() - 86400000), // 1 day ago
        endTime: new Date(Date.now() + 6 * 86400000), // 6 days from now
        status: "active",
        forVotes: 1500000,
        againstVotes: 500000,
        totalVotes: 2000000,
        quorum: 800000,
        executed: false
      },
      {
        id: 2,
        title: "New Metaverse World Launch",
        description: "Proposal to allocate treasury funds for launching a new metaverse world",
        type: "NEW_FEATURE",
        proposer: "0x8765...4321",
        startTime: new Date(Date.now() - 172800000), // 2 days ago
        endTime: new Date(Date.now() + 5 * 86400000), // 5 days from now
        status: "active",
        forVotes: 800000,
        againstVotes: 200000,
        totalVotes: 1000000,
        quorum: 400000,
        executed: false
      }
    ];

    let filteredProposals = mockProposals;

    if (status) {
      filteredProposals = filteredProposals.filter(p => p.status === status);
    }

    if (type) {
      filteredProposals = filteredProposals.filter(p => p.type === type);
    }

    const paginatedProposals = filteredProposals.slice(
      (parseInt(page) - 1) * parseInt(limit),
      parseInt(page) * parseInt(limit)
    );

    res.json({
      success: true,
      proposals: paginatedProposals,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(filteredProposals.length / parseInt(limit)),
        total: filteredProposals.length,
        limit: parseInt(limit)
      },
      message: 'Proposals retrieved successfully'
    });
  } catch (error) {
    logger.error('Get proposals error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve proposals'
    });
  }
});

/**
 * @route GET /api/dao/proposals/:id
 * @desc Get specific proposal details
 * @access Public
 */
router.get('/proposals/:id', [
  param('id').isInt({ min: 1 }).withMessage('Invalid proposal ID')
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

    // Mock proposal details
    const proposal = {
      id: parseInt(id),
      title: "Platform Fee Reduction Proposal",
      description: "This proposal aims to reduce the platform trading fees from 2.5% to 2% to make the marketplace more competitive and attract more users. The fee reduction will be implemented gradually over 3 months.",
      type: "FEE_CHANGE",
      proposer: "0x1234...5678",
      startTime: new Date(Date.now() - 86400000),
      endTime: new Date(Date.now() + 6 * 86400000),
      status: "active",
      forVotes: 1500000,
      againstVotes: 500000,
      totalVotes: 2000000,
      quorum: 800000,
      executed: false,
      votingPower: {
        total: 10000000,
        voted: 2000000,
        remaining: 8000000
      },
      votes: [
        {
          voter: "0x1111...2222",
          support: true,
          votes: 100000,
          timestamp: new Date(Date.now() - 43200000)
        },
        {
          voter: "0x3333...4444",
          support: false,
          votes: 50000,
          timestamp: new Date(Date.now() - 21600000)
        }
      ]
    };

    res.json({
      success: true,
      proposal,
      message: 'Proposal details retrieved successfully'
    });
  } catch (error) {
    logger.error('Get proposal error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve proposal details'
    });
  }
});

/**
 * @route POST /api/dao/proposals
 * @desc Create new governance proposal
 * @access Private
 */
router.post('/proposals', authenticateToken, [
  body('title').isLength({ min: 1, max: 200 }).withMessage('Title must be 1-200 characters'),
  body('description').isLength({ min: 1, max: 2000 }).withMessage('Description must be 1-2000 characters'),
  body('type').isIn(['PLATFORM_UPGRADE', 'FEE_CHANGE', 'NEW_FEATURE', 'TREASURY_ALLOCATION', 'COMMUNITY_GRANT']).withMessage('Invalid proposal type'),
  body('amount').optional().isNumeric().withMessage('Amount must be numeric'),
  body('recipient').optional().isEthereumAddress().withMessage('Invalid recipient address')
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
    const { title, description, type, amount, recipient } = req.body;

    // Check if user has enough voting power to create proposal
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    // Mock check for voting power (in real implementation, check token balance)
    const votingPower = 1000000; // Mock value
    const proposalThreshold = 100000; // Mock threshold

    if (votingPower < proposalThreshold) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient voting power to create proposal'
      });
    }

    // Create proposal on blockchain
    try {
      const proposalData = {
        targets: [process.env.TREASURY_ADDRESS || '0x0000000000000000000000000000000000000000'],
        values: [0],
        calldatas: ['0x'],
        description: `${title}\n\n${description}`,
        type,
        amount: amount || 0,
        recipient: recipient || '0x0000000000000000000000000000000000000000'
      };

      const blockchainResult = await blockchainService.createProposal(proposalData);

      // Mock proposal creation response
      const proposal = {
        id: Math.floor(Math.random() * 1000) + 100,
        title,
        description,
        type,
        proposer: user.walletAddress,
        startTime: new Date(),
        endTime: new Date(Date.now() + 7 * 86400000), // 7 days
        status: "pending",
        forVotes: 0,
        againstVotes: 0,
        totalVotes: 0,
        quorum: 400000,
        executed: false,
        transactionHash: blockchainResult.transaction?.hash
      };

      res.status(201).json({
        success: true,
        proposal,
        message: 'Proposal created successfully'
      });
    } catch (blockchainError) {
      logger.error('Blockchain proposal creation error:', blockchainError);
      res.status(500).json({
        error: 'Blockchain Error',
        message: 'Failed to create proposal on blockchain'
      });
    }
  } catch (error) {
    logger.error('Create proposal error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to create proposal'
    });
  }
});

/**
 * @route POST /api/dao/vote
 * @desc Vote on proposal
 * @access Private
 */
router.post('/vote', authenticateToken, [
  body('proposalId').isInt({ min: 1 }).withMessage('Invalid proposal ID'),
  body('support').isBoolean().withMessage('Support must be boolean'),
  body('reason').optional().isLength({ max: 500 }).withMessage('Reason must be less than 500 characters')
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
    const { proposalId, support, reason } = req.body;

    // Check if user has voting power
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    // Mock voting power (in real implementation, get from blockchain)
    const votingPower = 100000;

    if (votingPower <= 0) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'No voting power available'
      });
    }

    // Vote on blockchain
    try {
      const voteData = {
        proposalId: parseInt(proposalId),
        support: support ? 1 : 0,
        reason: reason || ''
      };

      const blockchainResult = await blockchainService.voteOnProposal(voteData);

      res.json({
        success: true,
        vote: {
          proposalId: parseInt(proposalId),
          voter: user.walletAddress,
          support,
          votes: votingPower,
          reason,
          timestamp: new Date()
        },
        transactionHash: blockchainResult.transaction?.hash,
        message: 'Vote cast successfully'
      });
    } catch (blockchainError) {
      logger.error('Blockchain voting error:', blockchainError);
      res.status(500).json({
        error: 'Blockchain Error',
        message: 'Failed to cast vote on blockchain'
      });
    }
  } catch (error) {
    logger.error('Vote error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to cast vote'
    });
  }
});

/**
 * @route GET /api/dao/voting-power
 * @desc Get user's voting power
 * @access Private
 */
router.get('/voting-power', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    // Get voting power from blockchain
    try {
      const votingPower = await blockchainService.getVotingPower(user.walletAddress);

      res.json({
        success: true,
        votingPower: {
          current: votingPower,
          delegated: 0, // Mock value
          delegating: 0, // Mock value
          total: votingPower
        },
        message: 'Voting power retrieved successfully'
      });
    } catch (blockchainError) {
      logger.error('Get voting power error:', blockchainError);
      res.status(500).json({
        error: 'Blockchain Error',
        message: 'Failed to retrieve voting power from blockchain'
      });
    }
  } catch (error) {
    logger.error('Get voting power error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve voting power'
    });
  }
});

/**
 * @route GET /api/dao/delegates
 * @desc Get delegate information
 * @access Public
 */
router.get('/delegates', async (req, res) => {
  try {
    const { limit = 20, page = 1 } = req.query;

    // Mock delegate data
    const delegates = [
      {
        address: "0x1234...5678",
        name: "Metaverse Foundation",
        description: "Official foundation delegate for community governance",
        votingPower: 5000000,
        proposals: 15,
        successRate: 0.87
      },
      {
        address: "0x8765...4321",
        name: "Community Leader",
        description: "Active community member with strong governance participation",
        votingPower: 2000000,
        proposals: 8,
        successRate: 0.75
      }
    ];

    const paginatedDelegates = delegates.slice(
      (parseInt(page) - 1) * parseInt(limit),
      parseInt(page) * parseInt(limit)
    );

    res.json({
      success: true,
      delegates: paginatedDelegates,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(delegates.length / parseInt(limit)),
        total: delegates.length,
        limit: parseInt(limit)
      },
      message: 'Delegates retrieved successfully'
    });
  } catch (error) {
    logger.error('Get delegates error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve delegates'
    });
  }
});

/**
 * @route POST /api/dao/delegate
 * @desc Delegate voting power
 * @access Private
 */
router.post('/delegate', authenticateToken, [
  body('delegatee').isEthereumAddress().withMessage('Invalid delegatee address')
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
    const { delegatee } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    // Delegate on blockchain
    try {
      const blockchainResult = await blockchainService.delegateVotes(user.walletAddress, delegatee);

      res.json({
        success: true,
        delegation: {
          delegator: user.walletAddress,
          delegatee,
          timestamp: new Date()
        },
        transactionHash: blockchainResult.transaction?.hash,
        message: 'Voting power delegated successfully'
      });
    } catch (blockchainError) {
      logger.error('Blockchain delegation error:', blockchainError);
      res.status(500).json({
        error: 'Blockchain Error',
        message: 'Failed to delegate voting power on blockchain'
      });
    }
  } catch (error) {
    logger.error('Delegate error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to delegate voting power'
    });
  }
});

/**
 * @route GET /api/dao/stats
 * @desc Get DAO statistics
 * @access Public
 */
router.get('/stats', async (req, res) => {
  try {
    // Mock DAO statistics
    const stats = {
      totalProposals: 25,
      activeProposals: 3,
      passedProposals: 18,
      executedProposals: 15,
      totalVoters: 1250,
      totalVotingPower: 10000000,
      quorumThreshold: 400000,
      participationRate: 0.68,
      averageVotingPower: 8000
    };

    res.json({
      success: true,
      stats,
      message: 'DAO statistics retrieved successfully'
    });
  } catch (error) {
    logger.error('Get DAO stats error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve DAO statistics'
    });
  }
});

module.exports = router;
