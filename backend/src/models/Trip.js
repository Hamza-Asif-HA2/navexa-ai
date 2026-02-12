const mongoose = require('mongoose');

const waypointSchema = new mongoose.Schema({
  latitude: {
    type: Number,
    required: true,
  },
  longitude: {
    type: Number,
    required: true,
  },
  address: {
    type: String,
    default: null,
  },
  name: {
    type: String,
    default: null,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  stopDuration: {
    type: Number, // seconds stopped at this waypoint
    default: 0,
  },
}, { _id: false });

const tripSchema = new mongoose.Schema({
  tripId: {
    type: String,
    unique: true,
    required: true,
  },
  userId: {
    type: String,
    ref: 'User',
    required: true,
    index: true,
  },
  navigationSessionId: {
    type: String,
    ref: 'NavigationSession',
    default: null,
  },
  startLocation: {
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    address: {
      type: String,
      default: null,
    },
    name: {
      type: String,
      default: 'Start',
    },
  },
  endLocation: {
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    address: {
      type: String,
      default: null,
    },
    name: {
      type: String,
      default: 'End',
    },
  },
  waypoints: [waypointSchema],
  routePolyline: {
    type: String,
    default: null,
  },
  totalDistance: {
    type: Number, // meters
    default: 0,
  },
  totalDuration: {
    type: Number, // seconds
    default: 0,
  },
  startTime: {
    type: Date,
    required: true,
    default: Date.now,
  },
  endTime: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ['in-progress', 'completed', 'cancelled'],
    default: 'in-progress',
  },
  averageSpeed: {
    type: Number, // km/h
    default: 0,
  },
  maxSpeed: {
    type: Number, // km/h
    default: 0,
  },
  speedReadings: [{
    speed: Number,
    timestamp: Date,
  }],
  fuelEfficiency: {
    type: Number, // km/L or mpg
    default: null,
  },
  weatherConditions: {
    type: String,
    default: null,
  },
  trafficConditions: {
    type: String,
    enum: ['light', 'moderate', 'heavy', 'unknown'],
    default: 'unknown',
  },
  notes: {
    type: String,
    default: null,
  },
}, {
  timestamps: true,
});

// Indexes
tripSchema.index({ tripId: 1 });
tripSchema.index({ userId: 1, startTime: -1 });
tripSchema.index({ userId: 1, status: 1 });

// Virtual for formatted duration
tripSchema.virtual('formattedDuration').get(function() {
  const hours = Math.floor(this.totalDuration / 3600);
  const minutes = Math.floor((this.totalDuration % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
});

// Virtual for formatted distance
tripSchema.virtual('formattedDistance').get(function() {
  if (this.totalDistance >= 1000) {
    return `${(this.totalDistance / 1000).toFixed(1)} km`;
  }
  return `${this.totalDistance} m`;
});

// Method to add waypoint
tripSchema.methods.addWaypoint = function(waypoint) {
  this.waypoints.push({
    latitude: waypoint.latitude,
    longitude: waypoint.longitude,
    address: waypoint.address,
    name: waypoint.name,
    timestamp: new Date(),
    stopDuration: waypoint.stopDuration || 0,
  });
  return this.save();
};

// Method to update speed readings
tripSchema.methods.addSpeedReading = function(speed) {
  this.speedReadings.push({
    speed,
    timestamp: new Date(),
  });
  // Update max speed
  if (speed > this.maxSpeed) {
    this.maxSpeed = speed;
  }
  return this.save();
};

// Method to complete trip
tripSchema.methods.completeTrip = function(endLocation) {
  this.status = 'completed';
  this.endTime = new Date();
  if (endLocation) {
    this.endLocation = endLocation;
  }
  // Calculate average speed
  if (this.totalDuration > 0 && this.totalDistance > 0) {
    this.averageSpeed = (this.totalDistance / 1000) / (this.totalDuration / 3600);
  }
  return this.save();
};

// Method to cancel trip
tripSchema.methods.cancelTrip = function() {
  this.status = 'cancelled';
  this.endTime = new Date();
  return this.save();
};

// Static method to get trips for user
tripSchema.statics.getUserTrips = function(userId, options = {}) {
  const { limit = 50, offset = 0, status } = options;
  const query = { userId };
  if (status) {
    query.status = status;
  }
  return this.find(query)
    .sort({ startTime: -1 })
    .skip(offset)
    .limit(limit);
};

// Static method to get user statistics
tripSchema.statics.getUserStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { userId, status: 'completed' } },
    {
      $group: {
        _id: null,
        totalTrips: { $sum: 1 },
        totalDistance: { $sum: '$totalDistance' },
        totalDuration: { $sum: '$totalDuration' },
        averageSpeed: { $avg: '$averageSpeed' },
        maxSpeed: { $max: '$maxSpeed' },
      },
    },
  ]);

  // Get most frequent destinations
  const frequentDestinations = await this.aggregate([
    { $match: { userId, status: 'completed', 'endLocation.address': { $ne: null } } },
    {
      $group: {
        _id: '$endLocation.address',
        count: { $sum: 1 },
        name: { $first: '$endLocation.name' },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 5 },
  ]);

  return {
    ...(stats[0] || {
      totalTrips: 0,
      totalDistance: 0,
      totalDuration: 0,
      averageSpeed: 0,
      maxSpeed: 0,
    }),
    mostFrequentDestinations: frequentDestinations,
  };
};

// Convert to JSON with virtuals
tripSchema.set('toJSON', { virtuals: true });
tripSchema.set('toObject', { virtuals: true });

const Trip = mongoose.model('Trip', tripSchema);

module.exports = Trip;
