const { validationResult, body, param, query } = require('express-validator');

/**
 * Middleware to check validation results
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

/**
 * Common validation rules
 */
const validationRules = {
  // Auth validations
  register: [
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('phoneNumber')
      .optional()
      .isMobilePhone()
      .withMessage('Please provide a valid phone number'),
  ],

  login: [
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email')
      .normalizeEmail(),
    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ],

  // Profile validations
  updateProfile: [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('phoneNumber')
      .optional()
      .isMobilePhone()
      .withMessage('Please provide a valid phone number'),
  ],

  // Password validations
  changePassword: [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  ],

  // Navigation validations
  geocode: [
    body('address')
      .notEmpty()
      .withMessage('Address is required')
      .isLength({ min: 3 })
      .withMessage('Address must be at least 3 characters'),
  ],

  reverseGeocode: [
    body('latitude')
      .isFloat({ min: -90, max: 90 })
      .withMessage('Latitude must be between -90 and 90'),
    body('longitude')
      .isFloat({ min: -180, max: 180 })
      .withMessage('Longitude must be between -180 and 180'),
  ],

  calculateRoute: [
    body('origin.lat')
      .isFloat({ min: -90, max: 90 })
      .withMessage('Origin latitude must be between -90 and 90'),
    body('origin.lng')
      .isFloat({ min: -180, max: 180 })
      .withMessage('Origin longitude must be between -180 and 180'),
    body('destination.lat')
      .isFloat({ min: -90, max: 90 })
      .withMessage('Destination latitude must be between -90 and 90'),
    body('destination.lng')
      .isFloat({ min: -180, max: 180 })
      .withMessage('Destination longitude must be between -180 and 180'),
  ],

  updateLocation: [
    body('latitude')
      .isFloat({ min: -90, max: 90 })
      .withMessage('Latitude must be between -90 and 90'),
    body('longitude')
      .isFloat({ min: -180, max: 180 })
      .withMessage('Longitude must be between -180 and 180'),
  ],

  // Conversation validations
  sendMessage: [
    body('conversationId')
      .notEmpty()
      .withMessage('Conversation ID is required'),
    body('message')
      .notEmpty()
      .withMessage('Message is required')
      .isLength({ max: 5000 })
      .withMessage('Message must not exceed 5000 characters'),
  ],

  // Media validations
  play: [
    body('trackId')
      .optional()
      .isString()
      .withMessage('Track ID must be a string'),
    body('playlistId')
      .optional()
      .isString()
      .withMessage('Playlist ID must be a string'),
    body('albumId')
      .optional()
      .isString()
      .withMessage('Album ID must be a string'),
  ],

  setVolume: [
    body('volume')
      .isInt({ min: 0, max: 100 })
      .withMessage('Volume must be between 0 and 100'),
  ],

  // Search validations
  searchPlaces: [
    body('query')
      .notEmpty()
      .withMessage('Search query is required')
      .isLength({ min: 2, max: 200 })
      .withMessage('Search query must be between 2 and 200 characters'),
    body('location')
      .optional()
      .isObject()
      .withMessage('Location must be an object'),
    body('radius')
      .optional()
      .isInt({ min: 100, max: 50000 })
      .withMessage('Radius must be between 100 and 50000 meters'),
  ],

  // Pagination validations
  pagination: [
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('offset')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Offset must be a positive number'),
  ],

  // ID parameter validation
  idParam: [
    param('id')
      .notEmpty()
      .withMessage('ID is required'),
  ],
};

/**
 * Custom validator for coordinates
 */
const isValidCoordinates = (value) => {
  if (!value) return false;
  const { latitude, longitude } = value;
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
};

/**
 * Sanitize input to prevent XSS
 */
const sanitizeInput = (req, res, next) => {
  const sanitize = (obj) => {
    if (typeof obj === 'string') {
      return obj.replace(/<[^>]*>/g, '').trim();
    }
    if (Array.isArray(obj)) {
      return obj.map(sanitize);
    }
    if (obj && typeof obj === 'object') {
      const sanitized = {};
      for (const key in obj) {
        sanitized[key] = sanitize(obj[key]);
      }
      return sanitized;
    }
    return obj;
  };

  req.body = sanitize(req.body);
  req.query = sanitize(req.query);
  req.params = sanitize(req.params);

  next();
};

module.exports = {
  validate,
  validationRules,
  isValidCoordinates,
  sanitizeInput,
  body,
  param,
  query,
};
