const rateLimit = require('express-rate-limit');
const { environment } = require('../config/environment');

/**
 * Standard rate limiter - 100 requests per minute per user (REQ-5.3-004)
 */
const standardLimiter = rateLimit({
  windowMs: environment.rateLimitWindowMs, // 1 minute
  max: environment.rateLimitMaxRequests, // 100 requests
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Use user ID if authenticated, otherwise use IP
    return req.userId || req.ip;
  },
  skip: (req) => {
    // Skip rate limiting for health check endpoint
    return req.path === '/health' || req.path === '/api/health';
  },
});

/**
 * Strict rate limiter for authentication endpoints - 5 requests per 15 minutes
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Use email or IP for auth endpoints
    return req.body?.email || req.ip;
  },
});

/**
 * API rate limiter - More lenient for general API calls
 */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200, // 200 requests per minute
  message: {
    success: false,
    message: 'API rate limit exceeded. Please slow down your requests.',
    code: 'API_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.userId || req.ip;
  },
});

/**
 * Conversation rate limiter - For AI conversation endpoints
 */
const conversationLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 messages per minute
  message: {
    success: false,
    message: 'Too many messages. Please wait before sending more.',
    code: 'CONVERSATION_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.userId || req.ip;
  },
});

/**
 * Navigation rate limiter - For location updates
 */
const navigationLimiter = rateLimit({
  windowMs: 1000, // 1 second
  max: 2, // 2 requests per second (for 1-second location updates)
  message: {
    success: false,
    message: 'Location updates too frequent.',
    code: 'NAVIGATION_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.userId || req.ip;
  },
});

/**
 * Media rate limiter - For media control endpoints
 */
const mediaLimiter = rateLimit({
  windowMs: 1000, // 1 second
  max: 5, // 5 requests per second
  message: {
    success: false,
    message: 'Media control rate limit exceeded.',
    code: 'MEDIA_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.userId || req.ip;
  },
});

module.exports = {
  standardLimiter,
  authLimiter,
  apiLimiter,
  conversationLimiter,
  navigationLimiter,
  mediaLimiter,
};
