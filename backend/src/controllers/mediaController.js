const { User, MediaPlayback } = require('../models');
const { spotifyService } = require('../services');
const { asyncHandler, createError } = require('../middleware/errorHandler.middleware');
const { generateId, generateRandomString } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Check if user has valid Spotify token
 */
const getValidAccessToken = async (user) => {
  if (!user.spotifyAuth.isConnected || !user.spotifyAuth.accessToken) {
    throw createError.badRequest('Spotify account not connected. Please connect your Spotify account first.');
  }

  // Check if token is expired
  if (user.spotifyAuth.expiresAt && new Date() >= user.spotifyAuth.expiresAt) {
    // Refresh the token
    try {
      const newTokens = await spotifyService.refreshAccessToken(user.spotifyAuth.refreshToken);
      user.spotifyAuth.accessToken = newTokens.accessToken;
      user.spotifyAuth.expiresAt = newTokens.expiresAt;
      await user.save();
    } catch (error) {
      // Refresh failed, disconnect Spotify
      user.spotifyAuth.isConnected = false;
      user.spotifyAuth.accessToken = null;
      user.spotifyAuth.refreshToken = null;
      await user.save();
      throw createError.unauthorized('Spotify session expired. Please reconnect your Spotify account.');
    }
  }

  return user.spotifyAuth.accessToken;
};

/**
 * Initiate Spotify OAuth
 * POST /api/media/spotify/auth
 */
const initiateSpotifyAuth = asyncHandler(async (req, res) => {
  const userId = req.userId;
  
  // Generate state for OAuth
  const state = `${userId}_${generateRandomString(16)}`;
  
  const result = spotifyService.initiateAuth(state);

  res.json({
    success: true,
    data: {
      authUrl: result.authUrl,
    },
  });
});

/**
 * Handle Spotify OAuth callback
 * POST /api/media/spotify/callback
 */
const handleSpotifyCallback = asyncHandler(async (req, res) => {
  const { code, state } = req.body;
  const userId = req.userId;

  // Verify state matches user
  if (!state || !state.startsWith(userId)) {
    throw createError.badRequest('Invalid OAuth state');
  }

  const tokens = await spotifyService.handleCallback(code);

  // Get Spotify user profile
  const spotifyUser = await spotifyService.getUserProfile(tokens.accessToken);

  // Update user with Spotify auth
  const user = await User.findOne({ userId });
  user.spotifyAuth = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: tokens.expiresAt,
    isConnected: true,
  };
  await user.save();

  logger.info(`Spotify connected for user: ${userId}`);

  res.json({
    success: true,
    data: {
      isConnected: true,
      spotifyUser: {
        id: spotifyUser.id,
        displayName: spotifyUser.displayName,
        email: spotifyUser.email,
      },
    },
  });
});

/**
 * Disconnect Spotify account
 * GET /api/media/spotify/disconnect
 */
const disconnectSpotify = asyncHandler(async (req, res) => {
  const user = req.user;

  user.spotifyAuth = {
    accessToken: null,
    refreshToken: null,
    expiresAt: null,
    isConnected: false,
  };
  await user.save();

  logger.info(`Spotify disconnected for user: ${req.userId}`);

  res.json({
    success: true,
    message: 'Spotify account disconnected successfully',
  });
});

/**
 * Search Spotify catalog
 * GET /api/media/search
 */
const search = asyncHandler(async (req, res) => {
  const { query, type } = req.query;
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  const results = await spotifyService.search(accessToken, query, type || 'track');

  res.json({
    success: true,
    data: {
      results,
    },
  });
});

/**
 * Start playback
 * POST /api/media/play
 */
const play = asyncHandler(async (req, res) => {
  const { trackId, playlistId, albumId, deviceId } = req.body;
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  await spotifyService.startPlayback(accessToken, { trackId, playlistId, albumId, deviceId });

  // Get current playback state
  const playback = await spotifyService.getCurrentPlayback(accessToken);

  // Update local playback record
  await updatePlaybackRecord(req.userId, playback);

  res.json({
    success: true,
    data: {
      playbackState: 'playing',
      currentTrack: playback.track,
    },
  });
});

/**
 * Pause playback
 * PUT /api/media/pause
 */
const pause = asyncHandler(async (req, res) => {
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  await spotifyService.pausePlayback(accessToken);

  res.json({
    success: true,
    data: {
      playbackState: 'paused',
    },
  });
});

/**
 * Resume playback
 * PUT /api/media/resume
 */
const resume = asyncHandler(async (req, res) => {
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  await spotifyService.startPlayback(accessToken, {});

  res.json({
    success: true,
    data: {
      playbackState: 'playing',
    },
  });
});

/**
 * Skip to next track
 * PUT /api/media/next
 */
const next = asyncHandler(async (req, res) => {
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  await spotifyService.nextTrack(accessToken);

  // Wait a moment for Spotify to update
  await new Promise(resolve => setTimeout(resolve, 500));

  const playback = await spotifyService.getCurrentlyPlaying(accessToken);

  res.json({
    success: true,
    data: {
      currentTrack: playback.track,
    },
  });
});

/**
 * Go to previous track
 * PUT /api/media/previous
 */
const previous = asyncHandler(async (req, res) => {
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  await spotifyService.previousTrack(accessToken);

  // Wait a moment for Spotify to update
  await new Promise(resolve => setTimeout(resolve, 500));

  const playback = await spotifyService.getCurrentlyPlaying(accessToken);

  res.json({
    success: true,
    data: {
      currentTrack: playback.track,
    },
  });
});

/**
 * Adjust volume
 * PUT /api/media/volume
 */
const setVolume = asyncHandler(async (req, res) => {
  const { volume } = req.body;
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  await spotifyService.setVolume(accessToken, volume);

  res.json({
    success: true,
    data: {
      volume,
    },
  });
});

/**
 * Get current playback state
 * GET /api/media/current
 */
const getCurrent = asyncHandler(async (req, res) => {
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  const playback = await spotifyService.getCurrentPlayback(accessToken);

  // Update local record
  if (playback.track) {
    await updatePlaybackRecord(req.userId, playback);
  }

  res.json({
    success: true,
    data: {
      track: playback.track,
      playbackState: playback.isPlaying ? 'playing' : 'paused',
      position: playback.progressMs,
      volume: playback.device?.volumePercent,
      device: playback.device,
      shuffle: playback.shuffle,
      repeat: playback.repeat,
    },
  });
});

/**
 * Get music recommendations
 * GET /api/media/recommendations
 */
const getRecommendations = asyncHandler(async (req, res) => {
  const { context, limit } = req.query;
  const user = req.user;

  const accessToken = await getValidAccessToken(user);

  // Get seeds based on context
  let seedGenres = [];
  switch (context) {
    case 'driving':
      seedGenres = ['road-trip', 'pop', 'rock'];
      break;
    case 'relaxing':
      seedGenres = ['chill', 'ambient', 'acoustic'];
      break;
    case 'energetic':
      seedGenres = ['dance', 'electronic', 'hip-hop'];
      break;
    default:
      seedGenres = ['pop', 'rock', 'indie'];
  }

  const recommendations = await spotifyService.getRecommendations(accessToken, {
    seedGenres,
    limit: parseInt(limit) || 20,
  });

  res.json({
    success: true,
    data: {
      tracks: recommendations.tracks,
    },
  });
});

/**
 * Get user's playlists
 * GET /api/media/playlists
 */
const getPlaylists = asyncHandler(async (req, res) => {
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  const result = await spotifyService.getUserPlaylists(accessToken);

  res.json({
    success: true,
    data: {
      playlists: result.playlists,
    },
  });
});

/**
 * Get available devices
 * GET /api/media/devices
 */
const getDevices = asyncHandler(async (req, res) => {
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  const result = await spotifyService.getDevices(accessToken);

  res.json({
    success: true,
    data: {
      devices: result.devices,
    },
  });
});

/**
 * Toggle shuffle
 * PUT /api/media/shuffle
 */
const toggleShuffle = asyncHandler(async (req, res) => {
  const { state } = req.body;
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  await spotifyService.setShuffle(accessToken, state);

  res.json({
    success: true,
    data: {
      shuffle: state,
    },
  });
});

/**
 * Set repeat mode
 * PUT /api/media/repeat
 */
const setRepeat = asyncHandler(async (req, res) => {
  const { state } = req.body;
  const user = req.user;

  const accessToken = await getValidAccessToken(user);
  await spotifyService.setRepeat(accessToken, state);

  res.json({
    success: true,
    data: {
      repeat: state,
    },
  });
});

/**
 * Update local playback record
 */
async function updatePlaybackRecord(userId, playback) {
  if (!playback.track) return;

  const mediaPlayback = await MediaPlayback.getOrCreateForUser(userId);
  
  mediaPlayback.trackId = playback.track.id;
  mediaPlayback.trackUri = playback.track.uri;
  mediaPlayback.trackName = playback.track.name;
  mediaPlayback.artistName = playback.track.artistName;
  mediaPlayback.artistId = playback.track.artistId;
  mediaPlayback.albumName = playback.track.albumName;
  mediaPlayback.albumId = playback.track.albumId;
  mediaPlayback.albumArt = playback.track.albumArt;
  mediaPlayback.playbackState = playback.isPlaying ? 'playing' : 'paused';
  mediaPlayback.currentPosition = playback.progressMs || 0;
  mediaPlayback.duration = playback.track.duration;
  mediaPlayback.volume = playback.device?.volumePercent || 50;
  mediaPlayback.shuffleEnabled = playback.shuffle || false;
  mediaPlayback.repeatMode = playback.repeat || 'off';
  mediaPlayback.deviceId = playback.device?.id;
  mediaPlayback.deviceName = playback.device?.name;
  mediaPlayback.timestamp = new Date();

  await mediaPlayback.save();
}

module.exports = {
  initiateSpotifyAuth,
  handleSpotifyCallback,
  disconnectSpotify,
  search,
  play,
  pause,
  resume,
  next,
  previous,
  setVolume,
  getCurrent,
  getRecommendations,
  getPlaylists,
  getDevices,
  toggleShuffle,
  setRepeat,
};
