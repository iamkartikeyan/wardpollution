/**
 * Validation Middleware
 * Request validation using express-validator
 */

const { body, param, query, validationResult } = require('express-validator');
const { APIError, asyncHandler } = require('./errorHandler');

/**
 * Handle validation errors
 */
const handleValidationErrors = asyncHandler(async (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path,
      message: error.msg
    }));

    throw new APIError('Validation failed', 400, 'VALIDATION_ERROR', formattedErrors);
  }

  next();
});

// Auth validations
const validateLogin = [
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  handleValidationErrors
];

const validateRegister = [
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase and number'),
  body('first_name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name must be between 1 and 50 characters'),
  body('last_name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name must be between 1 and 50 characters'),
  handleValidationErrors
];

// Ward validations
const validateWardId = [
  param('id')
    .trim()
    .notEmpty()
    .withMessage('Ward ID is required'),
  handleValidationErrors
];

const validateWardQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('sort')
    .optional()
    .isIn(['name', 'aqi', 'pm25', 'updated_at'])
    .withMessage('Invalid sort field'),
  query('order')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Order must be asc or desc'),
  query('category')
    .optional()
    .isIn(['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe'])
    .withMessage('Invalid AQI category'),
  handleValidationErrors
];

// Alert validations
const validateCreateAlert = [
  body('ward_id')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Ward ID cannot be empty'),
  body('alert_type')
    .trim()
    .notEmpty()
    .withMessage('Alert type is required'),
  body('severity')
    .trim()
    .notEmpty()
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Invalid severity level'),
  body('message')
    .trim()
    .notEmpty()
    .isLength({ max: 500 })
    .withMessage('Message must not exceed 500 characters'),
  body('threshold_value')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Threshold value must be a positive number'),
  handleValidationErrors
];

const validateAlertId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Valid alert ID is required'),
  handleValidationErrors
];

// Report validations
const validateCreateReport = [
  body('report_type')
    .trim()
    .notEmpty()
    .withMessage('Report type is required')
    .isIn(['smoke', 'dust', 'odor', 'fire', 'construction', 'vehicle', 'other'])
    .withMessage('Invalid report type'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  body('latitude')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Valid latitude is required'),
  body('longitude')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Valid longitude is required'),
  body('severity')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Invalid severity level'),
  body('location_details')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Location details must not exceed 500 characters'),
  handleValidationErrors
];

const validateReportId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Valid report ID is required'),
  handleValidationErrors
];

// Pagination validation
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateLogin,
  validateRegister,
  validateWardId,
  validateWardQuery,
  validateCreateAlert,
  validateAlertId,
  validateCreateReport,
  validateReportId,
  validatePagination
};

