const jwt = require('jsonwebtoken');
const { environment } = require('../config/environment');
const User = require('../models/User');

/**
 * Middleware to verify JWT token
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    // Check for Bearer token format
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token format. Use Bearer token.',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    // Verify token
    const decoded = jwt.verify(token, environment.jwtSecret);
    
    // Find user
    const user = await User.findOne({ userId: decoded.userId });
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found.',
      });
    }

    // Attach user to request
    req.user = user;
    req.userId = user.userId;
    
    // Update last active timestamp
    user.lastActive = new Date();
    await user.save();

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please login again.',
        code: 'TOKEN_EXPIRED',
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.',
      });
    }

    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication error.',
    });
  }
};

/**
 * Middleware to check user permissions/roles
 */
const checkPermissions = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    // Check subscription status for premium features
    if (allowedRoles.includes('premium') && req.user.subscriptionStatus !== 'premium') {
      return res.status(403).json({
        success: false,
        message: 'This feature requires a premium subscription.',
        code: 'PREMIUM_REQUIRED',
      });
    }

    next();
  };
};

/**
 * Optional authentication - continues even if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, environment.jwtSecret);
    const user = await User.findOne({ userId: decoded.userId });
    
    if (user) {
      req.user = user;
      req.userId = user.userId;
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};

/**
 * Generate JWT token
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user.userId,
      email: user.email,
    },
    environment.jwtSecret,
    {
      expiresIn: environment.jwtExpiresIn,
    }
  );
};

/**
 * Generate refresh token (longer expiry)
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      userId: user.userId,
      type: 'refresh',
    },
    environment.jwtSecret,
    {
      expiresIn: '7d',
    }
  );
};

/**
 * Verify refresh token
 */
const verifyRefreshToken = (token) => {
  try {
    const decoded = jwt.verify(token, environment.jwtSecret);
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (error) {
    throw error;
  }
};

module.exports = {
  verifyToken,
  checkPermissions,
  optionalAuth,
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
};
