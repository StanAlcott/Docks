import { z } from 'zod';
import { VALIDATION, ASSET_TYPES } from './constants';

// Common validation schemas
export const usernameSchema = z
  .string()
  .min(VALIDATION.USERNAME.MIN_LENGTH, `Username must be at least ${VALIDATION.USERNAME.MIN_LENGTH} characters`)
  .max(VALIDATION.USERNAME.MAX_LENGTH, `Username must be at most ${VALIDATION.USERNAME.MAX_LENGTH} characters`)
  .regex(VALIDATION.USERNAME.PATTERN, 'Username can only contain letters, numbers, and underscores');

export const emailSchema = z
  .string()
  .email('Please enter a valid email address');

export const walletAddressSchema = z
  .string()
  .regex(/^0x[a-fA-F0-9]{40}$/, 'Please enter a valid Ethereum address');

export const bioSchema = z
  .string()
  .max(VALIDATION.BIO.MAX_LENGTH, `Bio must be at most ${VALIDATION.BIO.MAX_LENGTH} characters`)
  .optional();

// Asset validation schemas
export const assetNameSchema = z
  .string()
  .min(VALIDATION.ASSET_NAME.MIN_LENGTH, `Name must be at least ${VALIDATION.ASSET_NAME.MIN_LENGTH} character`)
  .max(VALIDATION.ASSET_NAME.MAX_LENGTH, `Name must be at most ${VALIDATION.ASSET_NAME.MAX_LENGTH} characters`);

export const assetDescriptionSchema = z
  .string()
  .min(VALIDATION.ASSET_DESCRIPTION.MIN_LENGTH, `Description must be at least ${VALIDATION.ASSET_DESCRIPTION.MIN_LENGTH} character`)
  .max(VALIDATION.ASSET_DESCRIPTION.MAX_LENGTH, `Description must be at most ${VALIDATION.ASSET_DESCRIPTION.MAX_LENGTH} characters`);

export const assetTypeSchema = z
  .enum(Object.values(ASSET_TYPES) as [string, ...string[]], {
    errorMap: () => ({ message: 'Please select a valid asset type' }),
  });

export const raritySchema = z
  .number()
  .min(1, 'Rarity must be at least 1')
  .max(100, 'Rarity must be at most 100');

export const priceSchema = z
  .number()
  .min(0, 'Price must be positive')
  .max(1000000, 'Price is too high');

export const ipfsHashSchema = z
  .string()
  .regex(/^Qm[a-zA-Z0-9]{44}$/, 'Please enter a valid IPFS hash');

// User profile validation
export const userProfileSchema = z.object({
  username: usernameSchema,
  email: emailSchema.optional(),
  avatar: z.string().url('Please enter a valid URL').optional(),
  bio: bioSchema,
  website: z.string().url('Please enter a valid URL').optional(),
  socialLinks: z.object({
    twitter: z.string().url('Please enter a valid Twitter URL').optional(),
    discord: z.string().optional(),
    telegram: z.string().optional(),
  }).optional(),
});

// Asset creation validation
export const createAssetSchema = z.object({
  name: assetNameSchema,
  description: assetDescriptionSchema,
  type: assetTypeSchema,
  image: z.object({
    ipfsHash: ipfsHashSchema,
    url: z.string().url('Please enter a valid image URL').optional(),
  }),
  metadata: z.object({
    ipfsHash: ipfsHashSchema,
    attributes: z.array(z.object({
      trait_type: z.string(),
      value: z.union([z.string(), z.number(), z.boolean()]),
    })).optional(),
    properties: z.object({
      rarity: raritySchema,
      value: priceSchema.optional(),
      dimensions: z.object({
        width: z.number().positive().optional(),
        height: z.number().positive().optional(),
        depth: z.number().positive().optional(),
      }).optional(),
      colors: z.array(z.string()).optional(),
      materials: z.array(z.string()).optional(),
      animations: z.array(z.string()).optional(),
    }).optional(),
  }),
  permissions: z.object({
    isTradeable: z.boolean().default(true),
    isTransferable: z.boolean().default(true),
    isResellable: z.boolean().default(true),
    royalty: z.number().min(0).max(100).default(0),
  }).optional(),
});

// Asset update validation
export const updateAssetSchema = z.object({
  name: assetNameSchema.optional(),
  description: assetDescriptionSchema.optional(),
  tags: z.array(z.string()).optional(),
  location: z.object({
    world: z.string().optional(),
    coordinates: z.object({
      x: z.number(),
      y: z.number(),
      z: z.number(),
    }).optional(),
    rotation: z.object({
      x: z.number(),
      y: z.number(),
      z: z.number(),
    }).optional(),
    scale: z.object({
      x: z.number(),
      y: z.number(),
      z: z.number(),
    }).optional(),
  }).optional(),
});

// Marketplace validation
export const listAssetSchema = z.object({
  assetId: z.string().min(1, 'Please select an asset'),
  price: priceSchema,
  currency: z.string().default('ETH'),
});

export const buyAssetSchema = z.object({
  assetId: z.string().min(1, 'Please select an asset'),
  price: priceSchema,
});

export const createAuctionSchema = z.object({
  assetId: z.string().min(1, 'Please select an asset'),
  startingBid: priceSchema,
  reservePrice: priceSchema.optional(),
  duration: z.number().min(3600, 'Duration must be at least 1 hour').max(604800, 'Duration must be at most 7 days'),
});

export const placeBidSchema = z.object({
  assetId: z.string().min(1, 'Please select an asset'),
  bidAmount: priceSchema,
});

// DAO validation
export const createProposalSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title must be at most 200 characters'),
  description: z.string().min(1, 'Description is required').max(2000, 'Description must be at most 2000 characters'),
  type: z.enum(['PLATFORM_UPGRADE', 'FEE_CHANGE', 'NEW_FEATURE', 'TREASURY_ALLOCATION', 'COMMUNITY_GRANT']),
  amount: z.number().min(0).optional(),
  recipient: walletAddressSchema.optional(),
});

export const voteSchema = z.object({
  proposalId: z.number().positive('Please select a proposal'),
  support: z.boolean(),
  reason: z.string().max(500, 'Reason must be at most 500 characters').optional(),
});

export const delegateSchema = z.object({
  delegatee: walletAddressSchema,
});

// World validation
export const joinWorldSchema = z.object({
  spawnPoint: z.object({
    x: z.number(),
    y: z.number(),
    z: z.number(),
  }).optional(),
});

export const placeAssetSchema = z.object({
  coordinates: z.object({
    x: z.number(),
    y: z.number(),
    z: z.number(),
  }),
  rotation: z.object({
    x: z.number(),
    y: z.number(),
    z: z.number(),
  }).optional(),
  scale: z.object({
    x: z.number(),
    y: z.number(),
    z: z.number(),
  }).optional(),
});

// Search validation
export const searchSchema = z.object({
  query: z.string().min(1, 'Please enter a search term'),
  type: z.enum(['worlds', 'assets', 'all']).optional(),
  limit: z.number().min(1).max(100).optional(),
});

// Authentication validation
export const walletAuthSchema = z.object({
  walletAddress: walletAddressSchema,
  signature: z.string().min(1, 'Signature is required'),
  nonce: z.string().min(1, 'Nonce is required'),
});

export const registerSchema = z.object({
  walletAddress: walletAddressSchema,
  username: usernameSchema,
  email: emailSchema.optional(),
  avatar: z.string().url('Please enter a valid URL').optional(),
});

// Form validation helpers
export const validateForm = <T>(schema: z.ZodSchema<T>, data: unknown): { success: boolean; data?: T; errors?: Record<string, string> } => {
  try {
    const result = schema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.errors.forEach((err) => {
        const path = err.path.join('.');
        errors[path] = err.message;
      });
      return { success: false, errors };
    }
    return { success: false, errors: { general: 'Validation failed' } };
  }
};

export const getFieldError = (errors: Record<string, string> | undefined, fieldName: string): string | undefined => {
  return errors?.[fieldName];
};

export const hasFieldError = (errors: Record<string, string> | undefined, fieldName: string): boolean => {
  return Boolean(errors?.[fieldName]);
};

// Custom validation functions
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const isValidIpfsHash = (hash: string): boolean => {
  return /^Qm[a-zA-Z0-9]{44}$/.test(hash);
};

export const isValidEthereumAddress = (address: string): boolean => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

export const isValidUsername = (username: string): boolean => {
  return VALIDATION.USERNAME.PATTERN.test(username) && 
         username.length >= VALIDATION.USERNAME.MIN_LENGTH && 
         username.length <= VALIDATION.USERNAME.MAX_LENGTH;
};

export const formatValidationError = (error: string): string => {
  // Convert validation errors to user-friendly messages
  const errorMap: Record<string, string> = {
    'String must contain at least 1 character(s)': 'This field is required',
    'String must contain at most': 'This field is too long',
    'Invalid email': 'Please enter a valid email address',
    'Invalid url': 'Please enter a valid URL',
    'Expected number, received string': 'Please enter a valid number',
    'Expected boolean, received string': 'Please select a valid option',
  };

  for (const [key, value] of Object.entries(errorMap)) {
    if (error.includes(key)) {
      return value;
    }
  }

  return error;
};
