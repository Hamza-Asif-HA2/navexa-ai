const express = require('express');
const router = express.Router();
const { mediaController } = require('../controllers');
const { verifyToken } = require('../middleware/auth.middleware');
const { mediaLimiter } = require('../middleware/rateLimiter.middleware');
const { validate, validationRules } = require('../middleware/validation.middleware');

// All routes require authentication
router.use(verifyToken);

/**
 * @route   POST /api/media/spotify/auth
 * @desc    Initiate Spotify OAuth
 * @access  Private
 */
router.post('/spotify/auth', mediaController.initiateSpotifyAuth);

/**
 * @route   POST /api/media/spotify/callback
 * @desc    Handle Spotify OAuth callback
 * @access  Private
 */
router.post('/spotify/callback', mediaController.handleSpotifyCallback);

/**
 * @route   GET /api/media/spotify/disconnect
 * @desc    Disconnect Spotify account
 * @access  Private
 */
router.get('/spotify/disconnect', mediaController.disconnectSpotify);

/**
 * @route   GET /api/media/search
 * @desc    Search Spotify catalog
 * @access  Private
 */
router.get('/search', mediaController.search);

/**
 * @route   POST /api/media/play
 * @desc    Start playback
 * @access  Private
 */
router.post(
  '/play',
  mediaLimiter,
  validationRules.play,
  validate,
  mediaController.play
);

/**
 * @route   PUT /api/media/pause
 * @desc    Pause playback
 * @access  Private
 */
router.put('/pause', mediaLimiter, mediaController.pause);

/**
 * @route   PUT /api/media/resume
 * @desc    Resume playback
 * @access  Private
 */
router.put('/resume', mediaLimiter, mediaController.resume);

/**
 * @route   PUT /api/media/next
 * @desc    Skip to next track
 * @access  Private
 */
router.put('/next', mediaLimiter, mediaController.next);

/**
 * @route   PUT /api/media/previous
 * @desc    Go to previous track
 * @access  Private
 */
router.put('/previous', mediaLimiter, mediaController.previous);

/**
 * @route   PUT /api/media/volume
 * @desc    Adjust volume
 * @access  Private
 */
router.put(
  '/volume',
  mediaLimiter,
  validationRules.setVolume,
  validate,
  mediaController.setVolume
);

/**
 * @route   GET /api/media/current
 * @desc    Get current playback state
 * @access  Private
 */
router.get('/current', mediaController.getCurrent);

/**
 * @route   GET /api/media/recommendations
 * @desc    Get music recommendations
 * @access  Private
 */
router.get('/recommendations', mediaController.getRecommendations);

/**
 * @route   GET /api/media/playlists
 * @desc    Get user's playlists
 * @access  Private
 */
router.get('/playlists', mediaController.getPlaylists);

/**
 * @route   GET /api/media/devices
 * @desc    Get available devices
 * @access  Private
 */
router.get('/devices', mediaController.getDevices);

/**
 * @route   PUT /api/media/shuffle
 * @desc    Toggle shuffle
 * @access  Private
 */
router.put('/shuffle', mediaLimiter, mediaController.toggleShuffle);

/**
 * @route   PUT /api/media/repeat
 * @desc    Set repeat mode
 * @access  Private
 */
router.put('/repeat', mediaLimiter, mediaController.setRepeat);

module.exports = router;
