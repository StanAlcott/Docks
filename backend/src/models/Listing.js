const mongoose = require('mongoose');
const { ListingType } = require('../../utils/constants');

const ListingSchema = new mongoose.Schema({
  asset: {
    type: mongoose.Schema.ObjectId,
    ref: 'Asset',
    required: [true, 'Listing must have an asset']
  },
  seller: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Listing must have a seller']
  },
  type: {
    type: String,
    enum: Object.values(ListingType),
    required: [true, 'Please provide a listing type'],
    default: ListingType.FIXED_PRICE
  },
  price: {
    type: Number,
    required: [true, 'Please provide a listing price'],
    min: [0, 'Price must be non-negative']
  },
  currency: {
    type: String,
    enum: ['ETH', 'USDC', 'USDT', 'DAI', 'WETH'],
    required: [true, 'Please provide a currency'],
    default: 'ETH'
  },
  status: {
    type: String,
    enum: ['active', 'sold', 'cancelled', 'expired'],
    default: 'active'
  },
  auction: {
    startTime: Date,
    endTime: Date,
    minBid: Number,
    currentBid: {
      type: Number,
      default: 0
    },
    highestBidder: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    bids: [{
      bidder: {
        type: mongoose.Schema.ObjectId,
        ref: 'User'
      },
      amount: Number,
      timestamp: {
        type: Date,
        default: Date.now
      }
    }]
  },
  dutchAuction: {
    startPrice: Number,
    endPrice: Number,
    startTime: Date,
    endTime: Date,
    priceDecreaseRate: Number, // Price decrease per minute
    currentPrice: Number
  },
  blockchain: {
    listingId: String,
    network: {
      type: String,
      enum: ['ethereum', 'polygon', 'bsc', 'arbitrum', 'optimism'],
      default: 'ethereum'
    },
    transactionHash: String,
    blockNumber: Number
  },
  stats: {
    views: {
      type: Number,
      default: 0
    },
    watchers: {
      type: Number,
      default: 0
    },
    offers: {
      type: Number,
      default: 0
    }
  },
  metadata: {
    title: String,
    description: String,
    tags: [String],
    featured: {
      type: Boolean,
      default: false
    },
    promoted: {
      type: Boolean,
      default: false
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  soldAt: Date,
  cancelledAt: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
ListingSchema.index({ asset: 1 });
ListingSchema.index({ seller: 1 });
ListingSchema.index({ status: 1 });
ListingSchema.index({ type: 1 });
ListingSchema.index({ price: 1 });
ListingSchema.index({ currency: 1 });
ListingSchema.index({ createdAt: -1 });
ListingSchema.index({ 'auction.endTime': 1 });
ListingSchema.index({ 'dutchAuction.endTime': 1 });

// Virtual for formatted price
ListingSchema.virtual('formattedPrice').get(function() {
  return `${this.price} ${this.currency}`;
});

// Virtual for time remaining (for auctions)
ListingSchema.virtual('timeRemaining').get(function() {
  if (this.type === ListingType.AUCTION && this.auction.endTime) {
    const now = new Date();
    const endTime = new Date(this.auction.endTime);
    return Math.max(0, endTime.getTime() - now.getTime());
  }
  if (this.type === ListingType.DUTCH_AUCTION && this.dutchAuction.endTime) {
    const now = new Date();
    const endTime = new Date(this.dutchAuction.endTime);
    return Math.max(0, endTime.getTime() - now.getTime());
  }
  return null;
});

// Virtual for is active
ListingSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Virtual for is auction
ListingSchema.virtual('isAuction').get(function() {
  return this.type === ListingType.AUCTION;
});

// Virtual for is dutch auction
ListingSchema.virtual('isDutchAuction').get(function() {
  return this.type === ListingType.DUTCH_AUCTION;
});

// Pre-save middleware
ListingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Update current price for Dutch auctions
  if (this.type === ListingType.DUTCH_AUCTION && this.dutchAuction.startTime && this.dutchAuction.endTime) {
    const now = new Date();
    const startTime = new Date(this.dutchAuction.startTime);
    const endTime = new Date(this.dutchAuction.endTime);
    
    if (now >= startTime && now <= endTime) {
      const elapsedMinutes = (now.getTime() - startTime.getTime()) / (1000 * 60);
      const priceDecrease = elapsedMinutes * this.dutchAuction.priceDecreaseRate;
      this.dutchAuction.currentPrice = Math.max(this.dutchAuction.endPrice, this.dutchAuction.startPrice - priceDecrease);
    } else if (now > endTime) {
      this.dutchAuction.currentPrice = this.dutchAuction.endPrice;
    }
  }
  
  // Check if auction has ended
  if (this.type === ListingType.AUCTION && this.auction.endTime) {
    const now = new Date();
    if (now > this.auction.endTime && this.status === 'active') {
      this.status = 'expired';
    }
  }
  
  // Check if Dutch auction has ended
  if (this.type === ListingType.DUTCH_AUCTION && this.dutchAuction.endTime) {
    const now = new Date();
    if (now > this.dutchAuction.endTime && this.status === 'active') {
      this.status = 'expired';
    }
  }
  
  next();
});

// Static methods
ListingSchema.statics.findActive = function() {
  return this.find({ status: 'active' })
    .populate('asset')
    .populate('seller', 'username avatar')
    .populate('auction.highestBidder', 'username avatar');
};

ListingSchema.statics.findBySeller = function(sellerId) {
  return this.find({ seller: sellerId })
    .populate('asset')
    .populate('seller', 'username avatar')
    .sort({ createdAt: -1 });
};

ListingSchema.statics.findByAsset = function(assetId) {
  return this.find({ asset: assetId })
    .populate('asset')
    .populate('seller', 'username avatar')
    .sort({ createdAt: -1 });
};

ListingSchema.statics.findAuctions = function() {
  return this.find({ 
    type: ListingType.AUCTION, 
    status: 'active',
    'auction.endTime': { $gt: new Date() }
  })
    .populate('asset')
    .populate('seller', 'username avatar')
    .populate('auction.highestBidder', 'username avatar')
    .sort({ 'auction.endTime': 1 });
};

ListingSchema.statics.findDutchAuctions = function() {
  return this.find({ 
    type: ListingType.DUTCH_AUCTION, 
    status: 'active',
    'dutchAuction.endTime': { $gt: new Date() }
  })
    .populate('asset')
    .populate('seller', 'username avatar')
    .sort({ 'dutchAuction.endTime': 1 });
};

ListingSchema.statics.search = function(searchTerm, options = {}) {
  const query = {
    status: 'active',
    $or: [
      { 'metadata.title': { $regex: searchTerm, $options: 'i' } },
      { 'metadata.description': { $regex: searchTerm, $options: 'i' } },
      { 'metadata.tags': { $in: [new RegExp(searchTerm, 'i')] } }
    ]
  };
  
  if (options.type) query.type = options.type;
  if (options.currency) query.currency = options.currency;
  if (options.minPrice) query.price = { $gte: options.minPrice };
  if (options.maxPrice) query.price = { ...query.price, $lte: options.maxPrice };
  
  return this.find(query)
    .populate('asset')
    .populate('seller', 'username avatar')
    .sort({ createdAt: -1 });
};

// Instance methods
ListingSchema.methods.incrementViews = function() {
  this.stats.views += 1;
  return this.save();
};

ListingSchema.methods.placeBid = async function(bidderId, amount) {
  if (this.type !== ListingType.AUCTION) {
    throw new Error('Bids can only be placed on auction listings');
  }
  
  if (this.status !== 'active') {
    throw new Error('Cannot bid on inactive listing');
  }
  
  if (amount <= this.auction.currentBid) {
    throw new Error('Bid must be higher than current bid');
  }
  
  if (amount < this.auction.minBid) {
    throw new Error('Bid must be at least the minimum bid');
  }
  
  // Add bid to auction
  this.auction.bids.push({
    bidder: bidderId,
    amount: amount
  });
  
  this.auction.currentBid = amount;
  this.auction.highestBidder = bidderId;
  
  return this.save();
};

ListingSchema.methods.cancelListing = function() {
  this.status = 'cancelled';
  this.cancelledAt = new Date();
  return this.save();
};

ListingSchema.methods.markAsSold = function(buyerId) {
  this.status = 'sold';
  this.soldAt = new Date();
  return this.save();
};

ListingSchema.methods.updateDutchAuctionPrice = function() {
  if (this.type === ListingType.DUTCH_AUCTION) {
    const now = new Date();
    const startTime = new Date(this.dutchAuction.startTime);
    const endTime = new Date(this.dutchAuction.endTime);
    
    if (now >= startTime && now <= endTime) {
      const elapsedMinutes = (now.getTime() - startTime.getTime()) / (1000 * 60);
      const priceDecrease = elapsedMinutes * this.dutchAuction.priceDecreaseRate;
      this.dutchAuction.currentPrice = Math.max(this.dutchAuction.endPrice, this.dutchAuction.startPrice - priceDecrease);
    }
  }
  
  return this.save();
};

module.exports = mongoose.model('Listing', ListingSchema);
