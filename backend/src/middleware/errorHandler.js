const logger = require('../utils/logger');

/**
 * Global error handling middleware
 */
const errorHandler = (err, req, res, next) => {
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id
  });

  // Default error response
  let status = 500;
  let message = 'Internal Server Error';
  let details = null;

  // Handle specific error types
  if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation Error';
    details = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message
    }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID format';
  } else if (err.name === 'MongoError' && err.code === 11000) {
    status = 409;
    message = 'Duplicate entry';
    const field = Object.keys(err.keyValue)[0];
    details = `${field} already exists`;
  } else if (err.name === 'JsonWebTokenError') {
    status = 401;
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Token expired';
  } else if (err.name === 'UnauthorizedError') {
    status = 401;
    message = 'Unauthorized';
  } else if (err.name === 'ForbiddenError') {
    status = 403;
    message = 'Forbidden';
  } else if (err.name === 'NotFoundError') {
    status = 404;
    message = 'Not Found';
  } else if (err.name === 'ConflictError') {
    status = 409;
    message = 'Conflict';
  } else if (err.name === 'RateLimitError') {
    status = 429;
    message = 'Too Many Requests';
  } else if (err.name === 'MulterError') {
    status = 400;
    message = 'File upload error';
    if (err.code === 'LIMIT_FILE_SIZE') {
      details = 'File too large';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      details = 'Too many files';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      details = 'Unexpected file field';
    }
  }

  // Handle custom application errors
  if (err.status) {
    status = err.status;
  }
  if (err.message && !message.includes(err.message)) {
    message = err.message;
  }

  // Prepare error response
  const errorResponse = {
    error: message,
    timestamp: new Date().toISOString(),
    path: req.url,
    method: req.method
  };

  // Add details if available
  if (details) {
    errorResponse.details = details;
  }

  // Add stack trace in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
  }

  res.status(status).json(errorResponse);
};

/**
 * 404 handler middleware
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    timestamp: new Date().toISOString()
  });
};

/**
 * Async error wrapper
 * Wraps async route handlers to catch errors
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Custom error classes
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400);
    this.name = 'ValidationError';
    this.details = details;
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Rate limit exceeded') {
    super(message, 429);
    this.name = 'RateLimitError';
  }
}

/**
 * Database error handler
 */
const handleDatabaseError = (error) => {
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map(e => ({
      field: e.path,
      message: e.message
    }));
    throw new ValidationError('Validation failed', details);
  }

  if (error.name === 'CastError') {
    throw new ValidationError('Invalid ID format');
  }

  if (error.name === 'MongoError' && error.code === 11000) {
    const field = Object.keys(error.keyValue)[0];
    throw new ConflictError(`${field} already exists`);
  }

  throw error;
};

/**
 * Blockchain error handler
 */
const handleBlockchainError = (error) => {
  if (error.message.includes('insufficient funds')) {
    throw new AppError('Insufficient funds for transaction', 400);
  }

  if (error.message.includes('user rejected')) {
    throw new AppError('Transaction rejected by user', 400);
  }

  if (error.message.includes('gas limit')) {
    throw new AppError('Gas limit exceeded', 400);
  }

  if (error.message.includes('nonce')) {
    throw new AppError('Invalid transaction nonce', 400);
  }

  throw new AppError('Blockchain transaction failed', 500);
};

/**
 * File upload error handler
 */
const handleUploadError = (error) => {
  if (error.code === 'LIMIT_FILE_SIZE') {
    throw new ValidationError('File size too large');
  }

  if (error.code === 'LIMIT_FILE_COUNT') {
    throw new ValidationError('Too many files uploaded');
  }

  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    throw new ValidationError('Unexpected file field');
  }

  if (error.code === 'LIMIT_PART_COUNT') {
    throw new ValidationError('Too many parts');
  }

  if (error.code === 'LIMIT_FIELD_KEY') {
    throw new ValidationError('Field name too long');
  }

  if (error.code === 'LIMIT_FIELD_VALUE') {
    throw new ValidationError('Field value too long');
  }

  throw new ValidationError('File upload failed');
};

/**
 * Error response formatter
 */
const formatErrorResponse = (error, req) => {
  const response = {
    error: error.message || 'Internal Server Error',
    timestamp: new Date().toISOString(),
    path: req.url,
    method: req.method
  };

  if (error.details) {
    response.details = error.details;
  }

  if (process.env.NODE_ENV === 'development') {
    response.stack = error.stack;
  }

  return response;
};

/**
 * Health check middleware
 */
const healthCheck = (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0'
  });
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  handleDatabaseError,
  handleBlockchainError,
  handleUploadError,
  formatErrorResponse,
  healthCheck
};
