const mongoose = require('mongoose');

const userPreferencesSchema = new mongoose.Schema({
  userId: {
    type: String,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },
  navigation: {
    preferredRouteType: {
      type: String,
      enum: ['fastest', 'shortest', 'eco'],
      default: 'fastest',
    },
    avoidTolls: {
      type: Boolean,
      default: false,
    },
    avoidHighways: {
      type: Boolean,
      default: false,
    },
    avoidFerries: {
      type: Boolean,
      default: false,
    },
    trafficAlerts: {
      type: Boolean,
      default: true,
    },
    units: {
      type: String,
      enum: ['metric', 'imperial'],
      default: 'metric',
    },
    voiceGuidance: {
      enabled: {
        type: Boolean,
        default: true,
      },
      volume: {
        type: Number,
        min: 0,
        max: 100,
        default: 80,
      },
      announceDistance: {
        type: Number, // meters before turn to announce
        default: 500,
      },
    },
  },
  media: {
    preferredGenres: [{
      type: String,
    }],
    savedPlaylists: [{
      playlistId: String,
      name: String,
      imageUrl: String,
    }],
    volume: {
      type: Number,
      min: 0,
      max: 100,
      default: 50,
    },
    autoPlay: {
      type: Boolean,
      default: false,
    },
    crossfade: {
      type: Boolean,
      default: false,
    },
    crossfadeDuration: {
      type: Number, // seconds
      default: 5,
    },
    explicitContent: {
      type: Boolean,
      default: true,
    },
  },
  proactiveAI: {
    enableSuggestions: {
      type: Boolean,
      default: true,
    },
    enableTrafficAlerts: {
      type: Boolean,
      default: true,
    },
    enableLandmarkInfo: {
      type: Boolean,
      default: true,
    },
    enableFuelReminders: {
      type: Boolean,
      default: true,
    },
    enableBreakReminders: {
      type: Boolean,
      default: true,
    },
    breakReminderInterval: {
      type: Number, // minutes
      default: 120, // 2 hours
    },
    conversationStyle: {
      type: String,
      enum: ['formal', 'casual', 'friendly'],
      default: 'friendly',
    },
    detailLevel: {
      type: String,
      enum: ['brief', 'normal', 'detailed'],
      default: 'normal',
    },
  },
  communication: {
    readMessages: {
      type: Boolean,
      default: true,
    },
    announceCallerName: {
      type: Boolean,
      default: true,
    },
    autoAnswer: {
      type: Boolean,
      default: false,
    },
    autoAnswerDelay: {
      type: Number, // seconds
      default: 5,
    },
    doNotDisturbWhileDriving: {
      type: Boolean,
      default: false,
    },
  },
  appearance: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'auto',
    },
    mapStyle: {
      type: String,
      enum: ['standard', 'satellite', 'terrain', 'night'],
      default: 'standard',
    },
  },
  privacy: {
    shareLocation: {
      type: Boolean,
      default: false,
    },
    saveTrips: {
      type: Boolean,
      default: true,
    },
    saveConversations: {
      type: Boolean,
      default: true,
    },
    analyticsEnabled: {
      type: Boolean,
      default: true,
    },
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Pre-save middleware to update timestamp
userPreferencesSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Method to update navigation preferences
userPreferencesSchema.methods.updateNavigation = function(preferences) {
  this.navigation = { ...this.navigation, ...preferences };
  return this.save();
};

// Method to update media preferences
userPreferencesSchema.methods.updateMedia = function(preferences) {
  this.media = { ...this.media, ...preferences };
  return this.save();
};

// Method to update proactive AI preferences
userPreferencesSchema.methods.updateProactiveAI = function(preferences) {
  this.proactiveAI = { ...this.proactiveAI, ...preferences };
  return this.save();
};

// Method to update communication preferences
userPreferencesSchema.methods.updateCommunication = function(preferences) {
  this.communication = { ...this.communication, ...preferences };
  return this.save();
};

// Method to add saved playlist
userPreferencesSchema.methods.addSavedPlaylist = function(playlist) {
  const exists = this.media.savedPlaylists.find(p => p.playlistId === playlist.playlistId);
  if (!exists) {
    this.media.savedPlaylists.push(playlist);
  }
  return this.save();
};

// Method to remove saved playlist
userPreferencesSchema.methods.removeSavedPlaylist = function(playlistId) {
  this.media.savedPlaylists = this.media.savedPlaylists.filter(p => p.playlistId !== playlistId);
  return this.save();
};

// Static method to get or create preferences for user
userPreferencesSchema.statics.getOrCreateForUser = async function(userId) {
  let preferences = await this.findOne({ userId });
  if (!preferences) {
    preferences = await this.create({ userId });
  }
  return preferences;
};

// Static method to reset to defaults
userPreferencesSchema.statics.resetToDefaults = async function(userId) {
  await this.findOneAndDelete({ userId });
  return this.create({ userId });
};

const UserPreferences = mongoose.model('UserPreferences', userPreferencesSchema);

module.exports = UserPreferences;
