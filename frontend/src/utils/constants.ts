// Contract addresses (these would be actual deployed addresses)
export const CONTRACT_ADDRESSES = {
  DIGITAL_IDENTITY: process.env.NEXT_PUBLIC_DIGITAL_IDENTITY_ADDRESS || '0x1234567890123456789012345678901234567890',
  METAVERSE_ASSETS: process.env.NEXT_PUBLIC_METAVERSE_ASSETS_ADDRESS || '0x2345678901234567890123456789012345678901',
  NFT_MARKETPLACE: process.env.NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS || '0x3456789012345678901234567890123456789012',
  METAVERSE_DAO: process.env.NEXT_PUBLIC_METAVERSE_DAO_ADDRESS || '0x4567890123456789012345678901234567890123',
};

// Asset types
export const ASSET_TYPES = {
  LAND: 'LAND',
  BUILDING: 'BUILDING',
  AVATAR: 'AVATAR',
  ITEM: 'ITEM',
  WEAPON: 'WEAPON',
  VEHICLE: 'VEHICLE',
  DECORATION: 'DECORATION',
} as const;

export type AssetType = typeof ASSET_TYPES[keyof typeof ASSET_TYPES];

// Rarity levels
export const RARITY_LEVELS = {
  COMMON: { value: 1, label: 'Common', color: '#9CA3AF' },
  UNCOMMON: { value: 25, label: 'Uncommon', color: '#10B981' },
  RARE: { value: 50, label: 'Rare', color: '#3B82F6' },
  EPIC: { value: 75, label: 'Epic', color: '#8B5CF6' },
  LEGENDARY: { value: 95, label: 'Legendary', color: '#F59E0B' },
} as const;

// Proposal types
export const PROPOSAL_TYPES = {
  PLATFORM_UPGRADE: 'PLATFORM_UPGRADE',
  FEE_CHANGE: 'FEE_CHANGE',
  NEW_FEATURE: 'NEW_FEATURE',
  TREASURY_ALLOCATION: 'TREASURY_ALLOCATION',
  COMMUNITY_GRANT: 'COMMUNITY_GRANT',
} as const;

export type ProposalType = typeof PROPOSAL_TYPES[keyof typeof PROPOSAL_TYPES];

// API endpoints
export const API_ENDPOINTS = {
  AUTH: {
    NONCE: '/auth/nonce',
    WALLET: '/auth/wallet',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    VERIFY: '/auth/verify',
  },
  USER: {
    PROFILE: '/user/profile',
    ASSETS: '/user/assets',
    CREATED: '/user/created',
    FAVORITES: '/user/favorites',
    STATS: '/user/stats',
    LEADERBOARD: '/user/leaderboard',
  },
  ASSETS: {
    LIST: '/assets',
    FEATURED: '/assets/featured',
    DETAIL: '/assets',
    CREATE: '/assets',
    UPDATE: '/assets',
    DELETE: '/assets',
    FAVORITE: '/assets',
  },
  MARKETPLACE: {
    LIST: '/marketplace',
    AUCTIONS: '/marketplace/auctions',
    LIST_ITEM: '/marketplace/list',
    BUY: '/marketplace/buy',
    CANCEL: '/marketplace/cancel',
    AUCTION_CREATE: '/marketplace/auction/create',
    BID: '/marketplace/auction/bid',
    END_AUCTION: '/marketplace/auction/end',
  },
  DAO: {
    PROPOSALS: '/dao/proposals',
    PROPOSAL_DETAIL: '/dao/proposals',
    CREATE_PROPOSAL: '/dao/proposals',
    VOTE: '/dao/vote',
    VOTING_POWER: '/dao/voting-power',
    DELEGATES: '/dao/delegates',
    DELEGATE: '/dao/delegate',
    STATS: '/dao/stats',
  },
  WORLD: {
    WORLDS: '/world/worlds',
    WORLD_DETAIL: '/world/worlds',
    WORLD_ASSETS: '/world/worlds',
    PLACE_ASSET: '/world/worlds',
    REMOVE_ASSET: '/world/worlds',
    PLAYERS: '/world/worlds',
    JOIN: '/world/worlds',
    LEAVE: '/world/worlds',
    SEARCH: '/world/search',
  },
};

// Pagination defaults
export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  DEFAULT_PAGE: 1,
} as const;

// Validation rules
export const VALIDATION = {
  USERNAME: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 30,
    PATTERN: /^[a-zA-Z0-9_]+$/,
  },
  PASSWORD: {
    MIN_LENGTH: 8,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBER: true,
    REQUIRE_SPECIAL: false,
  },
  ASSET_NAME: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 100,
  },
  ASSET_DESCRIPTION: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 1000,
  },
  BIO: {
    MAX_LENGTH: 500,
  },
} as const;

// Error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  WALLET_NOT_CONNECTED: 'Please connect your wallet to continue.',
  INSUFFICIENT_FUNDS: 'Insufficient funds for this transaction.',
  TRANSACTION_FAILED: 'Transaction failed. Please try again.',
  ASSET_NOT_FOUND: 'Asset not found.',
  USER_NOT_FOUND: 'User not found.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  RATE_LIMITED: 'Too many requests. Please try again later.',
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  ASSET_CREATED: 'Asset created successfully!',
  ASSET_UPDATED: 'Asset updated successfully!',
  ASSET_DELETED: 'Asset deleted successfully!',
  TRANSACTION_SUCCESS: 'Transaction completed successfully!',
  PROFILE_UPDATED: 'Profile updated successfully!',
  VOTE_CAST: 'Your vote has been recorded!',
  PROPOSAL_CREATED: 'Proposal created successfully!',
} as const;

// File upload limits
export const FILE_LIMITS = {
  IMAGE: {
    MAX_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  },
  MODEL: {
    MAX_SIZE: 50 * 1024 * 1024, // 50MB
    ALLOWED_TYPES: ['model/gltf-binary', 'application/octet-stream'],
  },
  AUDIO: {
    MAX_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_TYPES: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
  },
} as const;

// Animation durations
export const ANIMATION_DURATION = {
  FAST: 150,
  NORMAL: 300,
  SLOW: 500,
} as const;

// Breakpoints
export const BREAKPOINTS = {
  SM: '640px',
  MD: '768px',
  LG: '1024px',
  XL: '1280px',
  '2XL': '1536px',
} as const;

// Local storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'metaverse_auth_token',
  USER_DATA: 'metaverse_user_data',
  WALLET_ADDRESS: 'metaverse_wallet_address',
  THEME: 'metaverse_theme',
  LANGUAGE: 'metaverse_language',
} as const;

// Default values
export const DEFAULTS = {
  AVATAR: '/images/default-avatar.png',
  THEME: 'light',
  LANGUAGE: 'en',
  CURRENCY: 'ETH',
  DECIMALS: 18,
} as const;
