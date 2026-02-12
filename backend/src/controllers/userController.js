const { User, UserPreferences, Trip } = require('../models');
const { asyncHandler, createError } = require('../middleware/errorHandler.middleware');
const logger = require('../utils/logger');

/**
 * Get user profile
 * GET /api/user/profile
 */
const getProfile = asyncHandler(async (req, res) => {
  const userId = req.userId;

  const user = await User.findOne({ userId });
  if (!user) {
    throw createError.notFound('User not found');
  }

  const preferences = await UserPreferences.findOne({ userId });

  res.json({
    success: true,
    data: {
      user: user.toPublicProfile(),
      preferences: preferences || null,
    },
  });
});

/**
 * Update user profile
 * PUT /api/user/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { name, phoneNumber, profilePicture } = req.body;

  const user = await User.findOne({ userId });
  if (!user) {
    throw createError.notFound('User not found');
  }

  if (name) user.profile.name = name;
  if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
  if (profilePicture !== undefined) user.profile.profilePicture = profilePicture;

  await user.save();

  logger.info(`Profile updated for user: ${userId}`);

  res.json({
    success: true,
    data: {
      user: user.toPublicProfile(),
    },
  });
});

/**
 * Get user preferences
 * GET /api/user/preferences
 */
const getPreferences = asyncHandler(async (req, res) => {
  const userId = req.userId;

  const preferences = await UserPreferences.getOrCreateForUser(userId);

  res.json({
    success: true,
    data: {
      preferences,
    },
  });
});

/**
 * Update user preferences
 * PUT /api/user/preferences
 */
const updatePreferences = asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { navigation, media, proactiveAI, communication, appearance, privacy } = req.body;

  const preferences = await UserPreferences.getOrCreateForUser(userId);

  if (navigation) {
    preferences.navigation = { ...preferences.navigation, ...navigation };
  }
  if (media) {
    preferences.media = { ...preferences.media, ...media };
  }
  if (proactiveAI) {
    preferences.proactiveAI = { ...preferences.proactiveAI, ...proactiveAI };
  }
  if (communication) {
    preferences.communication = { ...preferences.communication, ...communication };
  }
  if (appearance) {
    preferences.appearance = { ...preferences.appearance, ...appearance };
  }
  if (privacy) {
    preferences.privacy = { ...preferences.privacy, ...privacy };
  }

  await preferences.save();

  logger.info(`Preferences updated for user: ${userId}`);

  res.json({
    success: true,
    data: {
      preferences,
    },
  });
});

/**
 * Update user settings (voice, etc.)
 * PUT /api/user/settings
 */
const updateSettings = asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { voiceWakeWord, voiceGender, language, locationPermission, microphonePermission } = req.body;

  const user = await User.findOne({ userId });
  if (!user) {
    throw createError.notFound('User not found');
  }

  if (voiceWakeWord !== undefined) user.settings.voiceWakeWord = voiceWakeWord;
  if (voiceGender !== undefined) user.settings.voiceGender = voiceGender;
  if (language !== undefined) user.settings.language = language;
  if (locationPermission !== undefined) user.settings.locationPermission = locationPermission;
  if (microphonePermission !== undefined) user.settings.microphonePermission = microphonePermission;

  await user.save();

  res.json({
    success: true,
    data: {
      settings: user.settings,
    },
  });
});

/**
 * Get trip history
 * GET /api/user/trips
 */
const getTrips = asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { limit, offset, status } = req.query;

  const options = {
    limit: parseInt(limit) || 50,
    offset: parseInt(offset) || 0,
    status,
  };

  const trips = await Trip.getUserTrips(userId, options);
  const total = await Trip.countDocuments({ userId, ...(status && { status }) });

  res.json({
    success: true,
    data: {
      trips: trips.map(trip => ({
        tripId: trip.tripId,
        startLocation: trip.startLocation,
        endLocation: trip.endLocation,
        totalDistance: trip.totalDistance,
        totalDuration: trip.totalDuration,
        formattedDistance: trip.formattedDistance,
        formattedDuration: trip.formattedDuration,
        startTime: trip.startTime,
        endTime: trip.endTime,
        status: trip.status,
        averageSpeed: trip.averageSpeed,
      })),
      total,
      limit: options.limit,
      offset: options.offset,
    },
  });
});

/**
 * Get single trip details
 * GET /api/user/trips/:tripId
 */
const getTripById = asyncHandler(async (req, res) => {
  const { tripId } = req.params;
  const userId = req.userId;

  const trip = await Trip.findOne({ tripId, userId });
  if (!trip) {
    throw createError.notFound('Trip not found');
  }

  res.json({
    success: true,
    data: {
      trip,
    },
  });
});

/**
 * Get user statistics
 * GET /api/user/stats
 */
const getStats = asyncHandler(async (req, res) => {
  const userId = req.userId;

  const stats = await Trip.getUserStats(userId);

  // Format the stats
  const formattedStats = {
    totalTrips: stats.totalTrips || 0,
    totalDistance: stats.totalDistance || 0,
    totalDistanceFormatted: stats.totalDistance >= 1000 
      ? `${(stats.totalDistance / 1000).toFixed(1)} km` 
      : `${stats.totalDistance || 0} m`,
    totalDuration: stats.totalDuration || 0,
    totalDurationFormatted: formatDuration(stats.totalDuration || 0),
    averageSpeed: Math.round(stats.averageSpeed || 0),
    maxSpeed: Math.round(stats.maxSpeed || 0),
    mostFrequentDestinations: stats.mostFrequentDestinations || [],
  };

  res.json({
    success: true,
    data: formattedStats,
  });
});

/**
 * Change password
 * PUT /api/user/password
 */
const changePassword = asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { currentPassword, newPassword } = req.body;

  const user = await User.findOne({ userId });
  if (!user) {
    throw createError.notFound('User not found');
  }

  // Verify current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw createError.unauthorized('Current password is incorrect');
  }

  // Update password
  user.passwordHash = newPassword;
  await user.save();

  logger.info(`Password changed for user: ${userId}`);

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
});

/**
 * Delete user account
 * DELETE /api/user/account
 */
const deleteAccount = asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { password } = req.body;

  const user = await User.findOne({ userId });
  if (!user) {
    throw createError.notFound('User not found');
  }

  // Verify password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw createError.unauthorized('Password is incorrect');
  }

  // Delete user data
  await Promise.all([
    User.deleteOne({ userId }),
    UserPreferences.deleteOne({ userId }),
    Trip.deleteMany({ userId }),
    // Add other models as needed
  ]);

  logger.info(`Account deleted for user: ${userId}`);

  res.json({
    success: true,
    message: 'Account deleted successfully',
  });
});

/**
 * Format duration helper
 */
function formatDuration(seconds) {
  if (!seconds || seconds < 0) return '0m';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

module.exports = {
  getProfile,
  updateProfile,
  getPreferences,
  updatePreferences,
  updateSettings,
  getTrips,
  getTripById,
  getStats,
  changePassword,
  deleteAccount,
};
