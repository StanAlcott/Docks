const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  tokenId: {
    type: Number,
    required: true,
    unique: true
  },
  contractAddress: {
    type: String,
    required: true,
    lowercase: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['LAND', 'BUILDING', 'AVATAR', 'ITEM', 'WEAPON', 'VEHICLE', 'DECORATION'],
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000
  },
  image: {
    url: {
      type: String,
      required: true
    },
    ipfsHash: {
      type: String,
      required: true
    },
    thumbnail: String
  },
  metadata: {
    ipfsHash: {
      type: String,
      required: true
    },
    attributes: [{
      trait_type: String,
      value: mongoose.Schema.Types.Mixed
    }],
    properties: {
      rarity: {
        type: Number,
        min: 1,
        max: 100,
        default: 50
      },
      value: {
        type: Number,
        default: 0
      },
      dimensions: {
        width: Number,
        height: Number,
        depth: Number
      },
      colors: [String],
      materials: [String],
      animations: [String]
    }
  },
  location: {
    world: {
      type: String,
      default: 'default'
    },
    coordinates: {
      x: Number,
      y: Number,
      z: Number
    },
    rotation: {
      x: Number,
      y: Number,
      z: Number
    },
    scale: {
      x: Number,
      y: Number,
      z: Number
    }
  },
  market: {
    isListed: {
      type: Boolean,
      default: false
    },
    price: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'ETH'
    },
    listingDate: Date,
    auction: {
      isAuction: {
        type: Boolean,
        default: false
      },
      startPrice: Number,
      reservePrice: Number,
      endTime: Date,
      bids: [{
        bidder: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        amount: Number,
        timestamp: {
          type: Date,
          default: Date.now
        }
      }],
      highestBid: {
        bidder: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        amount: Number,
        timestamp: Date
      }
    }
  },
  permissions: {
    isTradeable: {
      type: Boolean,
      default: true
    },
    isTransferable: {
      type: Boolean,
      default: true
    },
    isResellable: {
      type: Boolean,
      default: true
    },
    royalty: {
      type: Number,
      default: 0,
      max: 100
    }
  },
  history: [{
    action: {
      type: String,
      enum: ['MINTED', 'TRANSFERRED', 'LISTED', 'SOLD', 'CANCELLED', 'AUCTION_STARTED', 'AUCTION_ENDED']
    },
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    price: Number,
    transactionHash: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  stats: {
    views: {
      type: Number,
      default: 0
    },
    favorites: {
      type: Number,
      default: 0
    },
    shares: {
      type: Number,
      default: 0
    },
    trades: {
      type: Number,
      default: 0
    }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better performance
assetSchema.index({ tokenId: 1, contractAddress: 1 });
assetSchema.index({ owner: 1 });
assetSchema.index({ creator: 1 });
assetSchema.index({ type: 1 });
assetSchema.index({ 'market.isListed': 1 });
assetSchema.index({ 'market.price': 1 });
assetSchema.index({ 'metadata.properties.rarity': -1 });
assetSchema.index({ tags: 1 });
assetSchema.index({ createdAt: -1 });

// Text search index
assetSchema.index({
  name: 'text',
  description: 'text',
  tags: 'text'
});

// Virtual for asset URL
assetSchema.virtual('assetUrl').get(function() {
  return `/api/assets/${this.tokenId}`;
});

// Virtual for market URL
assetSchema.virtual('marketUrl').get(function() {
  return `/api/marketplace/${this._id}`;
});

// Pre-save middleware
assetSchema.pre('save', function(next) {
  // Update listing date when asset is listed
  if (this.isModified('market.isListed') && this.market.isListed) {
    this.market.listingDate = new Date();
  }
  
  // Update auction end time
  if (this.isModified('market.auction.isAuction') && this.market.auction.isAuction) {
    if (!this.market.auction.endTime) {
      this.market.auction.endTime = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days default
    }
  }
  
  next();
});

// Instance methods
assetSchema.methods.addToHistory = function(action, from, to, price, transactionHash) {
  this.history.push({
    action,
    from,
    to,
    price,
    transactionHash,
    timestamp: new Date()
  });
  
  if (action === 'SOLD') {
    this.stats.trades += 1;
  }
  
  return this.save();
};

assetSchema.methods.incrementViews = function() {
  this.stats.views += 1;
  return this.save();
};

assetSchema.methods.incrementFavorites = function() {
  this.stats.favorites += 1;
  return this.save();
};

assetSchema.methods.decrementFavorites = function() {
  this.stats.favorites = Math.max(0, this.stats.favorites - 1);
  return this.save();
};

assetSchema.methods.addBid = function(bidder, amount) {
  if (!this.market.auction.isAuction) {
    throw new Error('Asset is not in auction mode');
  }
  
  if (new Date() >= this.market.auction.endTime) {
    throw new Error('Auction has ended');
  }
  
  if (amount <= this.market.auction.highestBid?.amount || 0) {
    throw new Error('Bid amount must be higher than current highest bid');
  }
  
  this.market.auction.bids.push({
    bidder,
    amount,
    timestamp: new Date()
  });
  
  this.market.auction.highestBid = {
    bidder,
    amount,
    timestamp: new Date()
  };
  
  return this.save();
};

assetSchema.methods.endAuction = function() {
  this.market.auction.isAuction = false;
  if (this.market.auction.highestBid) {
    this.owner = this.market.auction.highestBid.bidder;
    this.market.price = this.market.auction.highestBid.amount;
    this.market.isListed = false;
    
    this.addToHistory(
      'AUCTION_ENDED',
      this.owner,
      this.market.auction.highestBid.bidder,
      this.market.auction.highestBid.amount
    );
  }
  
  return this.save();
};

// Static methods
assetSchema.statics.findByTokenId = function(tokenId, contractAddress) {
  return this.findOne({ tokenId, contractAddress });
};

assetSchema.statics.findByOwner = function(ownerId) {
  return this.find({ owner: ownerId, isActive: true });
};

assetSchema.statics.findByCreator = function(creatorId) {
  return this.find({ creator: creatorId, isActive: true });
};

assetSchema.statics.findListed = function(options = {}) {
  const query = { 'market.isListed': true, isActive: true };
  
  if (options.type) {
    query.type = options.type;
  }
  
  if (options.minPrice) {
    query['market.price'] = { $gte: options.minPrice };
  }
  
  if (options.maxPrice) {
    query['market.price'] = { ...query['market.price'], $lte: options.maxPrice };
  }
  
  return this.find(query)
    .populate('owner', 'username avatar')
    .populate('creator', 'username avatar')
    .sort(options.sort || { createdAt: -1 })
    .limit(options.limit || 20);
};

assetSchema.statics.searchAssets = function(searchTerm, options = {}) {
  const query = {
    $text: { $search: searchTerm },
    isActive: true
  };
  
  if (options.type) {
    query.type = options.type;
  }
  
  return this.find(query, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .populate('owner', 'username avatar')
    .populate('creator', 'username avatar')
    .limit(options.limit || 20);
};

assetSchema.statics.getFeaturedAssets = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ 'stats.views': -1, 'stats.favorites': -1, 'metadata.properties.rarity': -1 })
    .limit(limit)
    .populate('owner', 'username avatar')
    .populate('creator', 'username avatar');
};

// Transform output
assetSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('Asset', assetSchema);
