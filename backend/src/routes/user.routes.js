const express = require('express');
const router = express.Router();
const { userController } = require('../controllers');
const { verifyToken } = require('../middleware/auth.middleware');
const { validate, validationRules } = require('../middleware/validation.middleware');

// All routes require authentication
router.use(verifyToken);

/**
 * @route   GET /api/user/profile
 * @desc    Get user profile
 * @access  Private
 */
router.get('/profile', userController.getProfile);

/**
 * @route   PUT /api/user/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put(
  '/profile',
  validationRules.updateProfile,
  validate,
  userController.updateProfile
);

/**
 * @route   GET /api/user/preferences
 * @desc    Get user preferences
 * @access  Private
 */
router.get('/preferences', userController.getPreferences);

/**
 * @route   PUT /api/user/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put('/preferences', userController.updatePreferences);

/**
 * @route   PUT /api/user/settings
 * @desc    Update user settings (voice, permissions)
 * @access  Private
 */
router.put('/settings', userController.updateSettings);

/**
 * @route   GET /api/user/trips
 * @desc    Get trip history
 * @access  Private
 */
router.get(
  '/trips',
  validationRules.pagination,
  validate,
  userController.getTrips
);

/**
 * @route   GET /api/user/trips/:tripId
 * @desc    Get single trip details
 * @access  Private
 */
router.get('/trips/:tripId', userController.getTripById);

/**
 * @route   GET /api/user/stats
 * @desc    Get user statistics
 * @access  Private
 */
router.get('/stats', userController.getStats);

/**
 * @route   PUT /api/user/password
 * @desc    Change password
 * @access  Private
 */
router.put(
  '/password',
  validationRules.changePassword,
  validate,
  userController.changePassword
);

/**
 * @route   DELETE /api/user/account
 * @desc    Delete user account
 * @access  Private
 */
router.delete('/account', userController.deleteAccount);

module.exports = router;
