const { User, UserPreferences } = require('../models');
const { generateToken, generateRefreshToken, verifyRefreshToken } = require('../middleware/auth.middleware');
const { asyncHandler, createError } = require('../middleware/errorHandler.middleware');
const { generateId, generateRandomString } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Register new user
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { email, password, name, phoneNumber } = req.body;

  // Check if user already exists
  const existingUser = await User.findByEmail(email);
  if (existingUser) {
    throw createError.conflict('User with this email already exists');
  }

  // Create user
  const userId = generateId('user');
  const user = new User({
    userId,
    email,
    passwordHash: password, // Will be hashed by pre-save middleware
    phoneNumber,
    profile: {
      name,
      createdAt: new Date(),
    },
  });

  await user.save();

  // Create default preferences
  await UserPreferences.create({ userId });

  // Generate tokens
  const token = generateToken(user);
  const refreshToken = generateRefreshToken(user);

  logger.info(`New user registered: ${userId}`);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      userId: user.userId,
      token,
      refreshToken,
      expiresIn: '24h',
      user: user.toPublicProfile(),
    },
  });
});

/**
 * User login
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user
  const user = await User.findByEmail(email);
  if (!user) {
    throw createError.unauthorized('Invalid email or password');
  }

  // Verify password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw createError.unauthorized('Invalid email or password');
  }

  // Update last active
  user.lastActive = new Date();
  await user.save();

  // Generate tokens
  const token = generateToken(user);
  const refreshToken = generateRefreshToken(user);

  logger.info(`User logged in: ${user.userId}`);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      refreshToken,
      expiresIn: '24h',
      user: user.toPublicProfile(),
    },
  });
});

/**
 * Refresh JWT token
 * POST /api/auth/refresh-token
 */
const refreshTokenHandler = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw createError.badRequest('Refresh token is required');
  }

  // Verify refresh token
  const decoded = verifyRefreshToken(refreshToken);

  // Find user
  const user = await User.findOne({ userId: decoded.userId });
  if (!user) {
    throw createError.unauthorized('Invalid refresh token');
  }

  // Generate new tokens
  const newToken = generateToken(user);
  const newRefreshToken = generateRefreshToken(user);

  res.json({
    success: true,
    data: {
      token: newToken,
      refreshToken: newRefreshToken,
      expiresIn: '24h',
    },
  });
});

/**
 * User logout
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  // In a more complete implementation, you would invalidate the token
  // by adding it to a blacklist or using token versioning

  logger.info(`User logged out: ${req.userId}`);

  res.json({
    success: true,
    message: 'Logout successful',
  });
});

/**
 * Request password reset
 * POST /api/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findByEmail(email);
  
  // Always return success to prevent email enumeration
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  }

  // Generate reset token
  const resetToken = generateRandomString(32);
  const resetExpires = new Date(Date.now() + 3600000); // 1 hour

  user.passwordResetToken = resetToken;
  user.passwordResetExpires = resetExpires;
  await user.save();

  // In production, send email with reset link
  // await sendPasswordResetEmail(user.email, resetToken);

  logger.info(`Password reset requested for: ${user.email}`);

  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
    // Only include token in development for testing
    ...(process.env.NODE_ENV === 'development' && { resetToken }),
  });
});

/**
 * Reset password with token
 * POST /api/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;

  const user = await User.findOne({
    passwordResetToken: resetToken,
    passwordResetExpires: { $gt: new Date() },
  });

  if (!user) {
    throw createError.badRequest('Invalid or expired reset token');
  }

  // Update password
  user.passwordHash = newPassword;
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  await user.save();

  logger.info(`Password reset completed for: ${user.email}`);

  res.json({
    success: true,
    message: 'Password has been reset successfully',
  });
});

/**
 * Verify email address
 * GET /api/auth/verify-email/:token
 */
const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;

  const user = await User.findOne({ emailVerificationToken: token });

  if (!user) {
    throw createError.badRequest('Invalid verification token');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = null;
  await user.save();

  logger.info(`Email verified for: ${user.email}`);

  res.json({
    success: true,
    message: 'Email verified successfully',
  });
});

/**
 * Get current user info
 * GET /api/auth/me
 */
const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({ userId: req.userId });
  
  if (!user) {
    throw createError.notFound('User not found');
  }

  res.json({
    success: true,
    data: {
      user: user.toPublicProfile(),
    },
  });
});

module.exports = {
  register,
  login,
  refreshToken: refreshTokenHandler,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail,
  getCurrentUser,
};
