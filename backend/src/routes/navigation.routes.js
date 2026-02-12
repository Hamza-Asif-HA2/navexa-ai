const express = require('express');
const router = express.Router();
const { navigationController } = require('../controllers');
const { verifyToken } = require('../middleware/auth.middleware');
const { navigationLimiter } = require('../middleware/rateLimiter.middleware');
const { validate, validationRules } = require('../middleware/validation.middleware');

// All routes require authentication
router.use(verifyToken);

/**
 * @route   POST /api/navigation/geocode
 * @desc    Convert address to coordinates
 * @access  Private
 */
router.post(
  '/geocode',
  validationRules.geocode,
  validate,
  navigationController.geocode
);

/**
 * @route   POST /api/navigation/reverse-geocode
 * @desc    Convert coordinates to address
 * @access  Private
 */
router.post(
  '/reverse-geocode',
  validationRules.reverseGeocode,
  validate,
  navigationController.reverseGeocode
);

/**
 * @route   POST /api/navigation/search-places
 * @desc    Search for places/POIs
 * @access  Private
 */
router.post(
  '/search-places',
  validationRules.searchPlaces,
  validate,
  navigationController.searchPlaces
);

/**
 * @route   POST /api/navigation/calculate-route
 * @desc    Calculate route between points
 * @access  Private
 */
router.post(
  '/calculate-route',
  validationRules.calculateRoute,
  validate,
  navigationController.calculateRoute
);

/**
 * @route   POST /api/navigation/start-session
 * @desc    Start navigation session
 * @access  Private
 */
router.post('/start-session', navigationController.startSession);

/**
 * @route   GET /api/navigation/session/:sessionId
 * @desc    Get active navigation session
 * @access  Private
 */
router.get('/session/:sessionId', navigationController.getSession);

/**
 * @route   PUT /api/navigation/session/:sessionId/location
 * @desc    Update current location during navigation
 * @access  Private
 */
router.put(
  '/session/:sessionId/location',
  navigationLimiter, // Rate limit for frequent location updates
  validationRules.updateLocation,
  validate,
  navigationController.updateLocation
);

/**
 * @route   POST /api/navigation/session/:sessionId/reroute
 * @desc    Request route recalculation
 * @access  Private
 */
router.post('/session/:sessionId/reroute', navigationController.reroute);

/**
 * @route   DELETE /api/navigation/session/:sessionId
 * @desc    End navigation session
 * @access  Private
 */
router.delete('/session/:sessionId', navigationController.endSession);

/**
 * @route   GET /api/navigation/traffic
 * @desc    Get real-time traffic updates
 * @access  Private
 */
router.get('/traffic', navigationController.getTraffic);

/**
 * @route   GET /api/navigation/nearby
 * @desc    Find nearby POIs
 * @access  Private
 */
router.get('/nearby', navigationController.getNearby);

module.exports = router;
