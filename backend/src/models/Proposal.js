const mongoose = require('mongoose');
const { ProposalType, ProposalStatus } = require('../../utils/constants');

const ProposalSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a proposal title'],
    trim: true,
    maxlength: [200, 'Proposal title cannot be more than 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide a proposal description'],
    trim: true,
    maxlength: [5000, 'Proposal description cannot be more than 5000 characters']
  },
  proposer: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Proposal must have a proposer']
  },
  type: {
    type: String,
    enum: Object.values(ProposalType),
    required: [true, 'Please provide a proposal type'],
    default: ProposalType.GOVERNANCE
  },
  category: {
    type: String,
    required: [true, 'Please provide a proposal category'],
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  targets: [{
    type: String,
    required: [true, 'Proposal must have targets']
  }],
  values: [{
    type: String,
    required: [true, 'Proposal must have values']
  }],
  calldatas: [{
    type: String,
    required: [true, 'Proposal must have calldatas']
  }],
  blockchain: {
    proposalId: String,
    network: {
      type: String,
      enum: ['ethereum', 'polygon', 'bsc', 'arbitrum', 'optimism'],
      default: 'ethereum'
    },
    transactionHash: String,
    blockNumber: Number,
    startBlock: Number,
    endBlock: Number
  },
  voting: {
    status: {
      type: String,
      enum: Object.values(ProposalStatus),
      default: ProposalStatus.PENDING
    },
    startTime: Date,
    endTime: Date,
    votesFor: {
      type: Number,
      default: 0
    },
    votesAgainst: {
      type: Number,
      default: 0
    },
    totalVotes: {
      type: Number,
      default: 0
    },
    quorumRequired: {
      type: Number,
      default: 400 // 4%
    },
    quorumReached: {
      type: Boolean,
      default: false
    }
  },
  execution: {
    executed: {
      type: Boolean,
      default: false
    },
    executedAt: Date,
    executedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    executionHash: String
  },
  discussion: {
    comments: [{
      user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User'
      },
      content: String,
      createdAt: {
        type: Date,
        default: Date.now
      },
      likes: [{
        type: mongoose.Schema.ObjectId,
        ref: 'User'
      }],
      replies: [{
        user: {
          type: mongoose.Schema.ObjectId,
          ref: 'User'
        },
        content: String,
        createdAt: {
          type: Date,
          default: Date.now
        },
        likes: [{
          type: mongoose.Schema.ObjectId,
          ref: 'User'
        }]
      }]
    }],
    totalComments: {
      type: Number,
      default: 0
    }
  },
  stats: {
    views: {
      type: Number,
      default: 0
    },
    shares: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'deleted'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
ProposalSchema.index({ title: 'text', description: 'text', tags: 'text' });
ProposalSchema.index({ proposer: 1 });
ProposalSchema.index({ type: 1 });
ProposalSchema.index({ category: 1 });
ProposalSchema.index({ 'voting.status': 1 });
ProposalSchema.index({ 'voting.endTime': 1 });
ProposalSchema.index({ createdAt: -1 });
ProposalSchema.index({ 'blockchain.proposalId': 1 });

// Virtual for voting progress
ProposalSchema.virtual('votingProgress').get(function() {
  if (this.voting.totalVotes === 0) return 0;
  return Math.round((this.voting.votesFor / this.voting.totalVotes) * 100);
});

// Virtual for time remaining
ProposalSchema.virtual('timeRemaining').get(function() {
  if (!this.voting.endTime) return null;
  const now = new Date();
  const endTime = new Date(this.voting.endTime);
  return Math.max(0, endTime.getTime() - now.getTime());
});

// Virtual for is active
ProposalSchema.virtual('isActive').get(function() {
  return this.voting.status === ProposalStatus.ACTIVE;
});

// Virtual for is ended
ProposalSchema.virtual('isEnded').get(function() {
  return this.voting.status === ProposalStatus.SUCCEEDED || 
         this.voting.status === ProposalStatus.DEFEATED ||
         this.voting.status === ProposalStatus.EXPIRED;
});

// Pre-save middleware
ProposalSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Calculate total votes
  this.voting.totalVotes = this.voting.votesFor + this.voting.votesAgainst;
  
  // Check if quorum is reached (assuming 10,000 total tokens for simplicity)
  const totalSupply = 10000;
  const quorumThreshold = (totalSupply * this.voting.quorumRequired) / 10000;
  this.voting.quorumReached = this.voting.totalVotes >= quorumThreshold;
  
  // Update voting status based on conditions
  if (this.voting.status === ProposalStatus.ACTIVE) {
    const now = new Date();
    if (this.voting.endTime && now > this.voting.endTime) {
      if (this.voting.quorumReached && this.voting.votesFor > this.voting.votesAgainst) {
        this.voting.status = ProposalStatus.SUCCEEDED;
      } else {
        this.voting.status = ProposalStatus.DEFEATED;
      }
    }
  }
  
  next();
});

// Static methods
ProposalSchema.statics.findByStatus = function(status) {
  return this.find({ 
    'voting.status': status, 
    status: 'active' 
  }).populate('proposer', 'username avatar');
};

ProposalSchema.statics.findActive = function() {
  return this.find({ 
    'voting.status': ProposalStatus.ACTIVE,
    status: 'active' 
  }).populate('proposer', 'username avatar');
};

ProposalSchema.statics.findByProposer = function(proposerId) {
  return this.find({ 
    proposer: proposerId, 
    status: 'active' 
  }).populate('proposer', 'username avatar');
};

ProposalSchema.statics.search = function(searchTerm, options = {}) {
  const query = {
    status: 'active',
    $text: { $search: searchTerm }
  };
  
  if (options.type) query.type = options.type;
  if (options.category) query.category = options.category;
  if (options.status) query['voting.status'] = options.status;
  
  return this.find(query, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .populate('proposer', 'username avatar');
};

ProposalSchema.statics.getStats = function() {
  return this.aggregate([
    { $match: { status: 'active' } },
    {
      $group: {
        _id: '$voting.status',
        count: { $sum: 1 },
        totalVotes: { $sum: '$voting.totalVotes' }
      }
    }
  ]);
};

// Instance methods
ProposalSchema.methods.incrementViews = function() {
  this.stats.views += 1;
  return this.save();
};

ProposalSchema.methods.addComment = function(userId, content) {
  this.discussion.comments.push({
    user: userId,
    content: content
  });
  this.discussion.totalComments += 1;
  return this.save();
};

ProposalSchema.methods.likeComment = async function(commentId, userId) {
  const comment = this.discussion.comments.id(commentId);
  if (!comment) {
    throw new Error('Comment not found');
  }
  
  const likeIndex = comment.likes.indexOf(userId);
  if (likeIndex === -1) {
    comment.likes.push(userId);
  }
  
  return this.save();
};

ProposalSchema.methods.unlikeComment = async function(commentId, userId) {
  const comment = this.discussion.comments.id(commentId);
  if (!comment) {
    throw new Error('Comment not found');
  }
  
  const likeIndex = comment.likes.indexOf(userId);
  if (likeIndex > -1) {
    comment.likes.splice(likeIndex, 1);
  }
  
  return this.save();
};

ProposalSchema.methods.startVoting = function(startTime, endTime) {
  this.voting.status = ProposalStatus.ACTIVE;
  this.voting.startTime = startTime;
  this.voting.endTime = endTime;
  return this.save();
};

ProposalSchema.methods.endVoting = function() {
  if (this.voting.quorumReached && this.voting.votesFor > this.voting.votesAgainst) {
    this.voting.status = ProposalStatus.SUCCEEDED;
  } else {
    this.voting.status = ProposalStatus.DEFEATED;
  }
  return this.save();
};

ProposalSchema.methods.execute = function(executedBy, executionHash) {
  this.execution.executed = true;
  this.execution.executedAt = new Date();
  this.execution.executedBy = executedBy;
  this.execution.executionHash = executionHash;
  this.voting.status = ProposalStatus.EXECUTED;
  return this.save();
};

module.exports = mongoose.model('Proposal', ProposalSchema);
