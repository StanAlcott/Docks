// Asset types
export enum AssetType {
  LAND = 'LAND',
  ITEM = 'ITEM',
  CHARACTER = 'CHARACTER',
  BUILDING = 'BUILDING',
  VEHICLE = 'VEHICLE',
  WEAPON = 'WEAPON',
  CLOTHING = 'CLOTHING',
  ART = 'ART',
  OTHER = 'OTHER'
}

// User roles
export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
  MODERATOR = 'moderator',
  CREATOR = 'creator'
}

// Marketplace listing types
export enum ListingType {
  FIXED_PRICE = 'fixed_price',
  AUCTION = 'auction',
  DUTCH_AUCTION = 'dutch_auction'
}

// DAO proposal types
export enum ProposalType {
  TREASURY = 'treasury',
  GOVERNANCE = 'governance',
  TECHNICAL = 'technical',
  COMMUNITY = 'community'
}

// Proposal status
export enum ProposalStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  SUCCEEDED = 'succeeded',
  EXECUTED = 'executed',
  DEFEATED = 'defeated',
  EXPIRED = 'expired'
}

// Blockchain networks
export enum Network {
  ETHEREUM = 'ethereum',
  POLYGON = 'polygon',
  BSC = 'bsc',
  ARBITRUM = 'arbitrum',
  OPTIMISM = 'optimism'
}

// Supported currencies
export enum Currency {
  ETH = 'ETH',
  USDC = 'USDC',
  USDT = 'USDT',
  DAI = 'DAI',
  WETH = 'WETH'
}

// API endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    REGISTER: '/api/v1/auth/register',
    REFRESH: '/api/v1/auth/refresh',
    LOGOUT: '/api/v1/auth/logout',
    FORGOT_PASSWORD: '/api/v1/auth/forgot-password',
    RESET_PASSWORD: '/api/v1/auth/reset-password'
  },
  USER: {
    PROFILE: '/api/v1/users/profile',
    UPDATE: '/api/v1/users/update',
    AVATAR: '/api/v1/users/avatar',
    FOLLOW: '/api/v1/users/follow',
    UNFOLLOW: '/api/v1/users/unfollow',
    FOLLOWERS: '/api/v1/users/followers',
    FOLLOWING: '/api/v1/users/following'
  },
  ASSETS: {
    LIST: '/api/v1/assets',
    CREATE: '/api/v1/assets',
    GET: (id: string) => `/api/v1/assets/${id}`,
    UPDATE: (id: string) => `/api/v1/assets/${id}`,
    DELETE: (id: string) => `/api/v1/assets/${id}`,
    UPLOAD: '/api/v1/assets/upload',
    FAVORITE: (id: string) => `/api/v1/assets/${id}/favorite`,
    UNFAVORITE: (id: string) => `/api/v1/assets/${id}/unfavorite`
  },
  MARKETPLACE: {
    LISTINGS: '/api/v1/marketplace/listings',
    CREATE_LISTING: '/api/v1/marketplace/listings',
    GET_LISTING: (id: string) => `/api/v1/marketplace/listings/${id}`,
    UPDATE_LISTING: (id: string) => `/api/v1/marketplace/listings/${id}`,
    CANCEL_LISTING: (id: string) => `/api/v1/marketplace/listings/${id}/cancel`,
    BUY: (id: string) => `/api/v1/marketplace/listings/${id}/buy`,
    BID: (id: string) => `/api/v1/marketplace/listings/${id}/bid`
  },
  DAO: {
    PROPOSALS: '/api/v1/dao/proposals',
    CREATE_PROPOSAL: '/api/v1/dao/proposals',
    GET_PROPOSAL: (id: string) => `/api/v1/dao/proposals/${id}`,
    VOTE: (id: string) => `/api/v1/dao/proposals/${id}/vote`,
    EXECUTE: (id: string) => `/api/v1/dao/proposals/${id}/execute`
  },
  WORLD: {
    SCENES: '/api/v1/world/scenes',
    CREATE_SCENE: '/api/v1/world/scenes',
    GET_SCENE: (id: string) => `/api/v1/world/scenes/${id}`,
    UPDATE_SCENE: (id: string) => `/api/v1/world/scenes/${id}`,
    DELETE_SCENE: (id: string) => `/api/v1/world/scenes/${id}`,
    JOIN_SCENE: (id: string) => `/api/v1/world/scenes/${id}/join`,
    LEAVE_SCENE: (id: string) => `/api/v1/world/scenes/${id}/leave`
  }
} as const;

// Local storage keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'metaverse_access_token',
  REFRESH_TOKEN: 'metaverse_refresh_token',
  USER_DATA: 'metaverse_user_data',
  THEME: 'metaverse_theme',
  LANGUAGE: 'metaverse_language',
  WALLET_CONNECTED: 'metaverse_wallet_connected',
  SELECTED_NETWORK: 'metaverse_selected_network'
} as const;

// Theme configuration
export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
  AUTO: 'auto'
} as const;

// Language options
export const LANGUAGES = {
  EN: 'en',
  ZH: 'zh',
  ES: 'es',
  FR: 'fr',
  DE: 'de',
  JA: 'ja',
  KO: 'ko'
} as const;

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100
} as const;

// File upload limits
export const UPLOAD_LIMITS = {
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_IMAGE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_VIDEO_TYPES: ['video/mp4', 'video/webm', 'video/ogg'],
  ALLOWED_AUDIO_TYPES: ['audio/mp3', 'audio/wav', 'audio/ogg'],
  ALLOWED_3D_TYPES: ['model/gltf+json', 'model/gltf-binary', 'application/octet-stream']
} as const;

// Validation rules
export const VALIDATION = {
  USERNAME: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 30,
    PATTERN: /^[a-zA-Z0-9_]+$/
  },
  PASSWORD: {
    MIN_LENGTH: 6,
    MAX_LENGTH: 128
  },
  ASSET_NAME: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 100
  },
  ASSET_DESCRIPTION: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 1000
  },
  PROPOSAL_TITLE: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 200
  },
  PROPOSAL_DESCRIPTION: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 5000
  }
} as const;

// Error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  FORBIDDEN: 'Access denied.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  SERVER_ERROR: 'An internal server error occurred.',
  WALLET_NOT_CONNECTED: 'Please connect your wallet first.',
  INSUFFICIENT_BALANCE: 'Insufficient balance for this transaction.',
  TRANSACTION_FAILED: 'Transaction failed. Please try again.',
  FILE_TOO_LARGE: 'File size exceeds the maximum limit.',
  INVALID_FILE_TYPE: 'Invalid file type.',
  USER_NOT_FOUND: 'User not found.',
  ASSET_NOT_FOUND: 'Asset not found.',
  PROPOSAL_NOT_FOUND: 'Proposal not found.',
  ALREADY_VOTED: 'You have already voted on this proposal.',
  VOTING_ENDED: 'Voting has ended for this proposal.'
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'Successfully logged in.',
  LOGOUT_SUCCESS: 'Successfully logged out.',
  REGISTRATION_SUCCESS: 'Account created successfully.',
  PROFILE_UPDATED: 'Profile updated successfully.',
  ASSET_CREATED: 'Asset created successfully.',
  ASSET_UPDATED: 'Asset updated successfully.',
  ASSET_DELETED: 'Asset deleted successfully.',
  LISTING_CREATED: 'Listing created successfully.',
  LISTING_UPDATED: 'Listing updated successfully.',
  LISTING_CANCELLED: 'Listing cancelled successfully.',
  PURCHASE_SUCCESS: 'Purchase completed successfully.',
  PROPOSAL_CREATED: 'Proposal created successfully.',
  VOTE_CAST: 'Vote cast successfully.',
  TRANSACTION_SUCCESS: 'Transaction completed successfully.',
  FILE_UPLOADED: 'File uploaded successfully.'
} as const;

// Animation durations
export const ANIMATION = {
  FAST: 150,
  NORMAL: 300,
  SLOW: 500,
  VERY_SLOW: 1000
} as const;

// Breakpoints for responsive design
export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  '2XL': 1536
} as const;

// Z-index values
export const Z_INDEX = {
  DROPDOWN: 1000,
  STICKY: 1020,
  FIXED: 1030,
  MODAL_BACKDROP: 1040,
  MODAL: 1050,
  POPOVER: 1060,
  TOOLTIP: 1070,
  TOAST: 1080
} as const;

export default {
  AssetType,
  UserRole,
  ListingType,
  ProposalType,
  ProposalStatus,
  Network,
  Currency,
  API_ENDPOINTS,
  STORAGE_KEYS,
  THEMES,
  LANGUAGES,
  PAGINATION,
  UPLOAD_LIMITS,
  VALIDATION,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  ANIMATION,
  BREAKPOINTS,
  Z_INDEX
};