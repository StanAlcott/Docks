const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  walletAddress: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  profile: {
    bio: {
      type: String,
      maxlength: 500
    },
    website: {
      type: String,
      maxlength: 200
    },
    socialLinks: {
      twitter: String,
      discord: String,
      telegram: String
    }
  },
  identity: {
    did: {
      type: String,
      unique: true,
      sparse: true
    },
    verified: {
      type: Boolean,
      default: false
    },
    verificationLevel: {
      type: Number,
      default: 0,
      min: 0,
      max: 3
    }
  },
  assets: {
    owned: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset'
    }],
    created: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset'
    }],
    favorites: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset'
    }]
  },
  stats: {
    totalAssets: {
      type: Number,
      default: 0
    },
    totalValue: {
      type: Number,
      default: 0
    },
    tradesCompleted: {
      type: Number,
      default: 0
    },
    reputation: {
      type: Number,
      default: 0
    }
  },
  preferences: {
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      },
      marketplace: {
        type: Boolean,
        default: true
      }
    },
    privacy: {
      profileVisibility: {
        type: String,
        enum: ['public', 'friends', 'private'],
        default: 'public'
      },
      showAssets: {
        type: Boolean,
        default: true
      }
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better performance
userSchema.index({ walletAddress: 1 });
userSchema.index({ username: 1 });
userSchema.index({ email: 1 });
userSchema.index({ 'identity.did': 1 });
userSchema.index({ createdAt: -1 });

// Virtual for full profile URL
userSchema.virtual('profileUrl').get(function() {
  return `/api/user/profile/${this.username}`;
});

// Pre-save middleware
userSchema.pre('save', async function(next) {
  if (!this.isModified('walletAddress')) return next();
  
  // Update stats when assets change
  if (this.isModified('assets.owned')) {
    this.stats.totalAssets = this.assets.owned.length;
  }
  
  next();
});

// Instance methods
userSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save();
};

userSchema.methods.addAsset = function(assetId) {
  if (!this.assets.owned.includes(assetId)) {
    this.assets.owned.push(assetId);
    this.stats.totalAssets = this.assets.owned.length;
  }
  return this.save();
};

userSchema.methods.removeAsset = function(assetId) {
  this.assets.owned = this.assets.owned.filter(id => !id.equals(assetId));
  this.stats.totalAssets = this.assets.owned.length;
  return this.save();
};

userSchema.methods.addFavorite = function(assetId) {
  if (!this.assets.favorites.includes(assetId)) {
    this.assets.favorites.push(assetId);
  }
  return this.save();
};

userSchema.methods.removeFavorite = function(assetId) {
  this.assets.favorites = this.assets.favorites.filter(id => !id.equals(assetId));
  return this.save();
};

userSchema.methods.updateReputation = function(points) {
  this.stats.reputation += points;
  return this.save();
};

// Static methods
userSchema.statics.findByWalletAddress = function(walletAddress) {
  return this.findOne({ walletAddress: walletAddress.toLowerCase() });
};

userSchema.statics.findByUsername = function(username) {
  return this.findOne({ username: new RegExp(`^${username}$`, 'i') });
};

userSchema.statics.findByDID = function(did) {
  return this.findOne({ 'identity.did': did });
};

userSchema.statics.getTopUsers = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ 'stats.reputation': -1, 'stats.totalValue': -1 })
    .limit(limit)
    .select('username avatar stats.reputation stats.totalAssets');
};

// Transform output
userSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
