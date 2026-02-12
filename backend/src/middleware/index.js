const { verifyToken, checkPermissions, optionalAuth, generateToken, generateRefreshToken, verifyRefreshToken } = require('./auth.middleware');
const { standardLimiter, authLimiter, apiLimiter, conversationLimiter, navigationLimiter, mediaLimiter } = require('./rateLimiter.middleware');
const { errorHandler, notFoundHandler, asyncHandler, AppError, createError } = require('./errorHandler.middleware');
const { validate, validationRules, sanitizeInput } = require('./validation.middleware');

module.exports = {
  // Auth
  verifyToken,
  checkPermissions,
  optionalAuth,
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
  
  // Rate limiting
  standardLimiter,
  authLimiter,
  apiLimiter,
  conversationLimiter,
  navigationLimiter,
  mediaLimiter,
  
  // Error handling
  errorHandler,
  notFoundHandler,
  asyncHandler,
  AppError,
  createError,
  
  // Validation
  validate,
  validationRules,
  sanitizeInput,
};
