const { NavigationSession, Trip, UserPreferences } = require('../models');
const { mapsService } = require('../services');
const { asyncHandler, createError } = require('../middleware/errorHandler.middleware');
const { generateId, calculateDistance } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Geocode address to coordinates
 * POST /api/navigation/geocode
 */
const geocode = asyncHandler(async (req, res) => {
  const { address } = req.body;

  const result = await mapsService.geocodeAddress(address);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * Reverse geocode coordinates to address
 * POST /api/navigation/reverse-geocode
 */
const reverseGeocode = asyncHandler(async (req, res) => {
  const { latitude, longitude } = req.body;

  const result = await mapsService.reverseGeocode(latitude, longitude);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * Search for places/POIs
 * POST /api/navigation/search-places
 */
const searchPlaces = asyncHandler(async (req, res) => {
  const { query, location, radius } = req.body;

  const result = await mapsService.searchPlaces(query, location, radius);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * Calculate route between points
 * POST /api/navigation/calculate-route
 */
const calculateRoute = asyncHandler(async (req, res) => {
  const { origin, destination, waypoints, preferences } = req.body;
  const userId = req.userId;

  // Get user preferences if not provided
  let routePreferences = preferences || {};
  if (!preferences) {
    const userPrefs = await UserPreferences.findOne({ userId });
    if (userPrefs) {
      routePreferences = {
        avoidTolls: userPrefs.navigation.avoidTolls,
        avoidHighways: userPrefs.navigation.avoidHighways,
        routeType: userPrefs.navigation.preferredRouteType,
      };
    }
  }

  const result = await mapsService.calculateRoute(origin, destination, {
    ...routePreferences,
    waypoints,
  });

  res.json({
    success: true,
    data: result,
  });
});

/**
 * Start navigation session
 * POST /api/navigation/start-session
 */
const startSession = asyncHandler(async (req, res) => {
  const { origin, destination, route } = req.body;
  const userId = req.userId;

  // Check for existing active session
  const existingSession = await NavigationSession.getActiveSession(userId);
  if (existingSession) {
    // End the existing session
    await existingSession.cancelNavigation();
  }

  const sessionId = generateId('nav');
  const estimatedArrival = new Date(Date.now() + (route.duration * 1000));

  // Get user preferences
  const userPrefs = await UserPreferences.findOne({ userId });

  const session = new NavigationSession({
    sessionId,
    userId,
    origin: {
      latitude: origin.lat,
      longitude: origin.lng,
      address: origin.address,
    },
    destination: {
      latitude: destination.lat,
      longitude: destination.lng,
      address: destination.address,
      placeId: destination.placeId,
      name: destination.name,
    },
    route: {
      polyline: route.polyline,
      distance: route.distance,
      duration: route.duration,
      steps: route.steps,
    },
    preferences: {
      avoidTolls: userPrefs?.navigation.avoidTolls || false,
      avoidHighways: userPrefs?.navigation.avoidHighways || false,
      routeType: userPrefs?.navigation.preferredRouteType || 'fastest',
    },
    estimatedArrival,
    status: 'active',
  });

  await session.save();

  // Create trip record
  const tripId = generateId('trip');
  await Trip.create({
    tripId,
    userId,
    navigationSessionId: sessionId,
    startLocation: {
      latitude: origin.lat,
      longitude: origin.lng,
      address: origin.address,
    },
    startTime: new Date(),
    status: 'in-progress',
  });

  logger.info(`Navigation session started: ${sessionId} for user: ${userId}`);

  res.status(201).json({
    success: true,
    data: {
      sessionId,
      estimatedArrival,
    },
  });
});

/**
 * Get active navigation session
 * GET /api/navigation/session/:sessionId
 */
const getSession = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const userId = req.userId;

  const session = await NavigationSession.findOne({ sessionId, userId });
  if (!session) {
    throw createError.notFound('Navigation session not found');
  }

  // Get next turn instruction
  const nextTurn = session.route.steps[session.currentStepIndex];

  res.json({
    success: true,
    data: {
      session: {
        sessionId: session.sessionId,
        status: session.status,
        origin: session.origin,
        destination: session.destination,
        estimatedArrival: session.estimatedArrival,
        preferences: session.preferences,
      },
      currentLocation: session.currentLocation,
      nextTurn,
      route: session.route,
      trafficUpdates: session.trafficUpdates.slice(-5),
    },
  });
});

/**
 * Update current location during navigation
 * PUT /api/navigation/session/:sessionId/location
 */
const updateLocation = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const { latitude, longitude, speed } = req.body;
  const userId = req.userId;

  const session = await NavigationSession.findOne({ sessionId, userId, status: 'active' });
  if (!session) {
    throw createError.notFound('Active navigation session not found');
  }

  // Update current location
  session.currentLocation = {
    latitude,
    longitude,
    updatedAt: new Date(),
  };

  // Calculate distance to next turn
  const currentStep = session.route.steps[session.currentStepIndex];
  let distanceToTurn = null;
  let shouldAdvanceStep = false;

  if (currentStep) {
    distanceToTurn = calculateDistance(
      latitude,
      longitude,
      currentStep.location.latitude,
      currentStep.location.longitude
    );

    // Advance to next step if close enough (within 50 meters)
    if (distanceToTurn < 50) {
      shouldAdvanceStep = true;
      session.currentStepIndex += 1;
    }
  }

  // Check if should reroute (user is off route)
  // Simplified check - in production, would check against route polyline
  const shouldReroute = false; // Placeholder

  await session.save();

  // Update trip speed readings
  if (speed) {
    await Trip.findOneAndUpdate(
      { navigationSessionId: sessionId },
      { 
        $push: { speedReadings: { speed, timestamp: new Date() } },
        $max: { maxSpeed: speed },
      }
    );
  }

  res.json({
    success: true,
    data: {
      nextTurn: session.route.steps[session.currentStepIndex],
      distanceToTurn,
      shouldReroute,
      currentStepIndex: session.currentStepIndex,
    },
  });
});

/**
 * Request route recalculation
 * POST /api/navigation/session/:sessionId/reroute
 */
const reroute = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const { currentLocation, reason } = req.body;
  const userId = req.userId;

  const session = await NavigationSession.findOne({ sessionId, userId, status: 'active' });
  if (!session) {
    throw createError.notFound('Active navigation session not found');
  }

  // Calculate new route from current location
  const newRoute = await mapsService.calculateRoute(
    { lat: currentLocation.latitude, lng: currentLocation.longitude },
    { lat: session.destination.latitude, lng: session.destination.longitude },
    session.preferences
  );

  // Update session with new route
  await session.updateRoute({
    polyline: newRoute.route.polyline,
    distance: newRoute.route.distance,
    duration: newRoute.route.duration,
    steps: newRoute.route.steps,
  });

  // Add traffic update if there was a delay
  if (reason) {
    await session.addTrafficUpdate({
      reason,
      delayMinutes: 0,
      severity: 'low',
    });
  }

  logger.info(`Route recalculated for session: ${sessionId}`);

  res.json({
    success: true,
    data: {
      newRoute: newRoute.route,
      reason: reason || 'Route recalculated',
    },
  });
});

/**
 * End navigation session
 * DELETE /api/navigation/session/:sessionId
 */
const endSession = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const userId = req.userId;

  const session = await NavigationSession.findOne({ sessionId, userId });
  if (!session) {
    throw createError.notFound('Navigation session not found');
  }

  // Determine if completed or cancelled
  const wasCompleted = session.currentLocation && calculateDistance(
    session.currentLocation.latitude,
    session.currentLocation.longitude,
    session.destination.latitude,
    session.destination.longitude
  ) < 100; // Within 100 meters of destination

  if (wasCompleted) {
    await session.completeNavigation();
  } else {
    await session.cancelNavigation();
  }

  // Update trip record
  const trip = await Trip.findOne({ navigationSessionId: sessionId });
  if (trip) {
    trip.endLocation = session.currentLocation ? {
      latitude: session.currentLocation.latitude,
      longitude: session.currentLocation.longitude,
      address: session.destination.address,
    } : session.destination;
    trip.totalDistance = session.route.distance;
    trip.totalDuration = Math.floor((new Date() - trip.startTime) / 1000);
    trip.status = wasCompleted ? 'completed' : 'cancelled';
    trip.endTime = new Date();
    
    // Calculate average speed
    if (trip.speedReadings.length > 0) {
      trip.averageSpeed = trip.speedReadings.reduce((sum, r) => sum + r.speed, 0) / trip.speedReadings.length;
    }
    
    await trip.save();
  }

  logger.info(`Navigation session ended: ${sessionId}, status: ${wasCompleted ? 'completed' : 'cancelled'}`);

  res.json({
    success: true,
    data: {
      tripSummary: trip ? {
        tripId: trip.tripId,
        totalDistance: trip.totalDistance,
        totalDuration: trip.totalDuration,
        averageSpeed: trip.averageSpeed,
        status: trip.status,
      } : null,
    },
  });
});

/**
 * Get real-time traffic updates
 * GET /api/navigation/traffic
 */
const getTraffic = asyncHandler(async (req, res) => {
  const { latitude, longitude, radius } = req.query;

  const location = {
    latitude: parseFloat(latitude),
    longitude: parseFloat(longitude),
  };

  const trafficData = await mapsService.getTrafficData(location, parseInt(radius) || 5000);

  res.json({
    success: true,
    data: trafficData,
  });
});

/**
 * Find nearby POIs
 * GET /api/navigation/nearby
 */
const getNearby = asyncHandler(async (req, res) => {
  const { latitude, longitude, type, radius } = req.query;

  const location = {
    latitude: parseFloat(latitude),
    longitude: parseFloat(longitude),
  };

  const result = await mapsService.findNearbyPOI(location, type, parseInt(radius) || 5000);

  res.json({
    success: true,
    data: result,
  });
});

module.exports = {
  geocode,
  reverseGeocode,
  searchPlaces,
  calculateRoute,
  startSession,
  getSession,
  updateLocation,
  reroute,
  endSession,
  getTraffic,
  getNearby,
};
