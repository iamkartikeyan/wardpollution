/**
 * Error Handler Middleware
 * Global error handling for Express
 */

const logger = require('../utils/logger');

/**
 * Custom API Error class
 */
class APIError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Async handler wrapper to catch errors in async route handlers
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.stack = err.stack;

  // Log error
  logger.error({
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip
  });

  // Handle specific error types
  if (err.name === 'ValidationError') {
    error = new APIError(err.message, 400, 'VALIDATION_ERROR');
  }

  if (err.code === '23505') { // PostgreSQL unique violation
    error = new APIError('Resource already exists', 409, 'DUPLICATE_ERROR');
  }

  if (err.code === '23503') { // PostgreSQL foreign key violation
    error = new APIError('Referenced resource does not exist', 400, 'FOREIGN_KEY_ERROR');
  }

  if (err.code === 'ECONNREFUSED') {
    error = new APIError('Database connection failed', 503, 'DATABASE_ERROR');
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = new APIError('Invalid token', 401, 'INVALID_TOKEN');
  }

  if (err.name === 'TokenExpiredError') {
    error = new APIError('Token expired', 401, 'TOKEN_EXPIRED');
  }

  // Send response
  const statusCode = error.statusCode || 500;
  const code = error.code || 'INTERNAL_ERROR';
  
  res.status(statusCode).json({
    success: false,
    message: error.message || 'Internal server error',
    code,
    ...(process.env.NODE_ENV === 'development' && {
      stack: error.stack,
      details: err
    })
  });
};

/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    code: 'NOT_FOUND'
  });
};

module.exports = {
  APIError,
  asyncHandler,
  errorHandler,
  notFoundHandler
};

