import { VALIDATION } from './constants';

export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => string | null;
}

export interface ValidationSchema {
  [key: string]: ValidationRule;
}

export interface ValidationError {
  field: string;
  message: string;
}

export const validateField = (value: any, rules: ValidationRule): string | null => {
  // Check required
  if (rules.required && (!value || (typeof value === 'string' && !value.trim()))) {
    return 'This field is required';
  }

  // If value is empty and not required, it's valid
  if (!value || (typeof value === 'string' && !value.trim())) {
    return null;
  }

  // Check minLength
  if (rules.minLength && value.length < rules.minLength) {
    return `Minimum length is ${rules.minLength} characters`;
  }

  // Check maxLength
  if (rules.maxLength && value.length > rules.maxLength) {
    return `Maximum length is ${rules.maxLength} characters`;
  }

  // Check pattern
  if (rules.pattern && !rules.pattern.test(value)) {
    return 'Invalid format';
  }

  // Check custom validation
  if (rules.custom) {
    return rules.custom(value);
  }

  return null;
};

export const validateSchema = (data: any, schema: ValidationSchema): ValidationError[] => {
  const errors: ValidationError[] = [];

  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];
    const error = validateField(value, rules);
    
    if (error) {
      errors.push({ field, message: error });
    }
  }

  return errors;
};

// Common validation rules
export const validationRules = {
  username: {
    required: true,
    minLength: VALIDATION.USERNAME.MIN_LENGTH,
    maxLength: VALIDATION.USERNAME.MAX_LENGTH,
    pattern: VALIDATION.USERNAME.PATTERN,
  },
  
  password: {
    required: true,
    minLength: VALIDATION.PASSWORD.MIN_LENGTH,
    maxLength: VALIDATION.PASSWORD.MAX_LENGTH,
  },
  
  email: {
    required: true,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  
  walletAddress: {
    required: true,
    pattern: /^0x[a-fA-F0-9]{40}$/,
    custom: (value: string) => {
      if (!value.startsWith('0x')) {
        return 'Wallet address must start with 0x';
      }
      if (value.length !== 42) {
        return 'Wallet address must be 42 characters long';
      }
      return null;
    }
  },
  
  assetName: {
    required: true,
    minLength: VALIDATION.ASSET_NAME.MIN_LENGTH,
    maxLength: VALIDATION.ASSET_NAME.MAX_LENGTH,
  },
  
  assetDescription: {
    maxLength: VALIDATION.ASSET_DESCRIPTION.MAX_LENGTH,
  },
  
  proposalTitle: {
    required: true,
    minLength: VALIDATION.PROPOSAL_TITLE.MIN_LENGTH,
    maxLength: VALIDATION.PROPOSAL_TITLE.MAX_LENGTH,
  },
  
  proposalDescription: {
    required: true,
    minLength: VALIDATION.PROPOSAL_DESCRIPTION.MIN_LENGTH,
    maxLength: VALIDATION.PROPOSAL_DESCRIPTION.MAX_LENGTH,
  },
  
  price: {
    required: true,
    custom: (value: string | number) => {
      const num = Number(value);
      if (isNaN(num) || num <= 0) {
        return 'Price must be a positive number';
      }
      return null;
    }
  },
  
  url: {
    pattern: /^https?:\/\/.+/,
    custom: (value: string) => {
      try {
        new URL(value);
        return null;
      } catch {
        return 'Invalid URL format';
      }
    }
  }
};

// Pre-defined schemas
export const schemas = {
  login: {
    email: validationRules.email,
    password: validationRules.password,
  },
  
  register: {
    username: validationRules.username,
    email: validationRules.email,
    password: validationRules.password,
  },
  
  walletConnect: {
    walletAddress: validationRules.walletAddress,
  },
  
  createAsset: {
    name: validationRules.assetName,
    description: validationRules.assetDescription,
  },
  
  createListing: {
    price: validationRules.price,
  },
  
  createProposal: {
    title: validationRules.proposalTitle,
    description: validationRules.proposalDescription,
  },
  
  updateProfile: {
    username: validationRules.username,
    bio: {
      maxLength: 200,
    },
  }
};

export default {
  validateField,
  validateSchema,
  validationRules,
  schemas
};