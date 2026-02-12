const mongoose = require('mongoose');

const stepSchema = new mongoose.Schema({
  instruction: {
    type: String,
    required: true,
  },
  distance: {
    type: Number, // meters
    required: true,
  },
  duration: {
    type: Number, // seconds
    required: true,
  },
  maneuver: {
    type: String,
    default: null,
  },
  location: {
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
  },
}, { _id: false });

const trafficUpdateSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now,
  },
  delayMinutes: {
    type: Number,
    default: 0,
  },
  reason: {
    type: String,
    default: null,
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'low',
  },
}, { _id: false });

const navigationSessionSchema = new mongoose.Schema({
  sessionId: {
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
  origin: {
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
  },
  destination: {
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
    placeId: {
      type: String,
      default: null,
    },
    name: {
      type: String,
      default: null,
    },
  },
  currentLocation: {
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    updatedAt: {
      type: Date,
      default: null,
    },
  },
  route: {
    polyline: {
      type: String,
      default: null,
    },
    distance: {
      type: Number, // meters
      default: 0,
    },
    duration: {
      type: Number, // seconds
      default: 0,
    },
    steps: [stepSchema],
  },
  currentStepIndex: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled', 'paused'],
    default: 'active',
  },
  trafficUpdates: [trafficUpdateSchema],
  startTime: {
    type: Date,
    default: Date.now,
  },
  endTime: {
    type: Date,
    default: null,
  },
  estimatedArrival: {
    type: Date,
    default: null,
  },
  actualArrival: {
    type: Date,
    default: null,
  },
  preferences: {
    avoidTolls: {
      type: Boolean,
      default: false,
    },
    avoidHighways: {
      type: Boolean,
      default: false,
    },
    routeType: {
      type: String,
      enum: ['fastest', 'shortest', 'eco'],
      default: 'fastest',
    },
  },
  rerouteCount: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Indexes
navigationSessionSchema.index({ sessionId: 1 });
navigationSessionSchema.index({ userId: 1, status: 1 });
navigationSessionSchema.index({ userId: 1, startTime: -1 });

// Method to update current location
navigationSessionSchema.methods.updateLocation = function(latitude, longitude) {
  this.currentLocation = {
    latitude,
    longitude,
    updatedAt: new Date(),
  };
  return this.save();
};

// Method to add traffic update
navigationSessionSchema.methods.addTrafficUpdate = function(update) {
  this.trafficUpdates.push({
    timestamp: new Date(),
    delayMinutes: update.delayMinutes,
    reason: update.reason,
    severity: update.severity,
  });
  return this.save();
};

// Method to complete navigation
navigationSessionSchema.methods.completeNavigation = function() {
  this.status = 'completed';
  this.endTime = new Date();
  this.actualArrival = new Date();
  return this.save();
};

// Method to cancel navigation
navigationSessionSchema.methods.cancelNavigation = function() {
  this.status = 'cancelled';
  this.endTime = new Date();
  return this.save();
};

// Method to update route (for rerouting)
navigationSessionSchema.methods.updateRoute = function(newRoute) {
  this.route = newRoute;
  this.currentStepIndex = 0;
  this.rerouteCount += 1;
  // Update estimated arrival based on new duration
  this.estimatedArrival = new Date(Date.now() + (newRoute.duration * 1000));
  return this.save();
};

// Static method to get active session for user
navigationSessionSchema.statics.getActiveSession = function(userId) {
  return this.findOne({ userId, status: 'active' });
};

// Static method to get recent sessions
navigationSessionSchema.statics.getRecentSessions = function(userId, limit = 10) {
  return this.find({ userId })
    .sort({ startTime: -1 })
    .limit(limit);
};

const NavigationSession = mongoose.model('NavigationSession', navigationSessionSchema);

module.exports = NavigationSession;
