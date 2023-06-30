const mongoose = require('mongoose');
const { AssetType } = require('../../utils/constants');

const AssetSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide an asset name'],
    trim: true,
    maxlength: [100, 'Asset name cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide an asset description'],
    trim: true,
    maxlength: [1000, 'Asset description cannot be more than 1000 characters']
  },
  type: {
    type: String,
    enum: Object.values(AssetType),
    required: [true, 'Please provide an asset type']
  },
  owner: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Asset must have an owner']
  },
  creator: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Asset must have a creator']
  },
  image: {
    url: {
      type: String,
      required: [true, 'Please provide an image URL']
    },
    ipfsHash: {
      type: String,
      required: [true, 'Please provide an IPFS hash']
    },
    thumbnail: String,
    metadata: {
      width: Number,
      height: Number,
      size: Number,
      format: String
    }
  },
  metadata: {
    properties: {
      rarity: {
        type: Number,
        min: 1,
        max: 100,
        default: 50
      },
      value: {
        type: Number,
        min: 0,
        default: 0
      },
      durability: {
        type: Number,
        min: 0,
        max: 100,
        default: 100
      },
      power: {
        type: Number,
        min: 0,
        default: 0
      }
    },
    attributes: [{
      trait_type: String,
      value: mongoose.Schema.Types.Mixed
    }],
    external_url: String,
    animation_url: String,
    background_color: String,
    youtube_url: String
  },
  blockchain: {
    contractAddress: String,
    tokenId: String,
    network: {
      type: String,
      enum: ['ethereum', 'polygon', 'bsc', 'arbitrum', 'optimism'],
      default: 'ethereum'
    },
    transactionHash: String,
    blockNumber: Number
  },
  tags: [{
    type: String,
    trim: true
  }],
  isTradable: {
    type: Boolean,
    default: true
  },
  isListed: {
    type: Boolean,
    default: false
  },
  listingPrice: {
    type: Number,
    min: 0
  },
  listingCurrency: {
    type: String,
    enum: ['ETH', 'USDC', 'USDT', 'DAI', 'WETH'],
    default: 'ETH'
  },
  stats: {
    views: {
      type: Number,
      default: 0
    },
    favorites: {
      type: Number,
      default: 0
    },
    trades: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'banned', 'deleted'],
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
AssetSchema.index({ name: 'text', description: 'text', tags: 'text' });
AssetSchema.index({ owner: 1 });
AssetSchema.index({ creator: 1 });
AssetSchema.index({ type: 1 });
AssetSchema.index({ 'blockchain.contractAddress': 1, 'blockchain.tokenId': 1 });
AssetSchema.index({ createdAt: -1 });
AssetSchema.index({ 'stats.views': -1 });
AssetSchema.index({ 'stats.favorites': -1 });
AssetSchema.index({ isListed: 1, listingPrice: 1 });

// Virtual for formatted price
AssetSchema.virtual('formattedPrice').get(function() {
  if (this.isListed && this.listingPrice) {
    return `${this.listingPrice} ${this.listingCurrency}`;
  }
  return null;
});

// Virtual for rarity level
AssetSchema.virtual('rarityLevel').get(function() {
  const rarity = this.metadata.properties.rarity;
  if (rarity >= 90) return 'Legendary';
  if (rarity >= 80) return 'Epic';
  if (rarity >= 70) return 'Rare';
  if (rarity >= 50) return 'Uncommon';
  return 'Common';
});

// Pre-save middleware
AssetSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Static methods
AssetSchema.statics.findByOwner = function(ownerId) {
  return this.find({ owner: ownerId, status: 'active' }).populate('creator', 'username avatar');
};

AssetSchema.statics.findByCreator = function(creatorId) {
  return this.find({ creator: creatorId, status: 'active' }).populate('owner', 'username avatar');
};

AssetSchema.statics.findListed = function(options = {}) {
  const query = { isListed: true, status: 'active' };
  if (options.type) query.type = options.type;
  if (options.minPrice) query.listingPrice = { $gte: options.minPrice };
  if (options.maxPrice) query.listingPrice = { ...query.listingPrice, $lte: options.maxPrice };
  if (options.currency) query.listingCurrency = options.currency;
  
  return this.find(query)
    .populate('owner', 'username avatar')
    .populate('creator', 'username avatar')
    .sort({ createdAt: -1 });
};

AssetSchema.statics.search = function(searchTerm, options = {}) {
  const query = {
    status: 'active',
    $text: { $search: searchTerm }
  };
  
  if (options.type) query.type = options.type;
  if (options.owner) query.owner = options.owner;
  if (options.creator) query.creator = options.creator;
  
  return this.find(query, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .populate('owner', 'username avatar')
    .populate('creator', 'username avatar');
};

// Instance methods
AssetSchema.methods.incrementViews = function() {
  this.stats.views += 1;
  return this.save();
};

AssetSchema.methods.toggleFavorite = async function(userId) {
  const User = mongoose.model('User');
  const user = await User.findById(userId);
  
  if (!user) {
    throw new Error('User not found');
  }
  
  const favoriteIndex = user.favoriteAssets.indexOf(this._id);
  if (favoriteIndex > -1) {
    user.favoriteAssets.splice(favoriteIndex, 1);
    this.stats.favorites = Math.max(0, this.stats.favorites - 1);
  } else {
    user.favoriteAssets.push(this._id);
    this.stats.favorites += 1;
  }
  
  await user.save();
  await this.save();
  
  return favoriteIndex === -1; // true if added to favorites, false if removed
};

AssetSchema.methods.listForSale = function(price, currency = 'ETH') {
  this.isListed = true;
  this.listingPrice = price;
  this.listingCurrency = currency;
  this.updatedAt = Date.now();
  return this.save();
};

AssetSchema.methods.removeFromSale = function() {
  this.isListed = false;
  this.listingPrice = undefined;
  this.listingCurrency = undefined;
  this.updatedAt = Date.now();
  return this.save();
};

AssetSchema.methods.transferOwnership = function(newOwnerId) {
  this.owner = newOwnerId;
  this.isListed = false;
  this.listingPrice = undefined;
  this.listingCurrency = undefined;
  this.updatedAt = Date.now();
  return this.save();
};

module.exports = mongoose.model('Asset', AssetSchema);