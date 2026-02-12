const mongoose = require('mongoose');

const mediaPlaybackSchema = new mongoose.Schema({
  playbackId: {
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
  trackId: {
    type: String,
    default: null,
  },
  trackUri: {
    type: String,
    default: null,
  },
  trackName: {
    type: String,
    default: null,
  },
  artistName: {
    type: String,
    default: null,
  },
  artistId: {
    type: String,
    default: null,
  },
  albumName: {
    type: String,
    default: null,
  },
  albumId: {
    type: String,
    default: null,
  },
  albumArt: {
    type: String,
    default: null,
  },
  playbackState: {
    type: String,
    enum: ['playing', 'paused', 'stopped'],
    default: 'stopped',
  },
  currentPosition: {
    type: Number, // milliseconds
    default: 0,
  },
  duration: {
    type: Number, // milliseconds
    default: 0,
  },
  volume: {
    type: Number,
    min: 0,
    max: 100,
    default: 50,
  },
  shuffleEnabled: {
    type: Boolean,
    default: false,
  },
  repeatMode: {
    type: String,
    enum: ['off', 'track', 'context'],
    default: 'off',
  },
  deviceId: {
    type: String,
    default: null,
  },
  deviceName: {
    type: String,
    default: null,
  },
  contextType: {
    type: String,
    enum: ['album', 'artist', 'playlist', 'track', 'show', 'episode'],
    default: null,
  },
  contextUri: {
    type: String,
    default: null,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Indexes
mediaPlaybackSchema.index({ playbackId: 1 });
mediaPlaybackSchema.index({ userId: 1 });
mediaPlaybackSchema.index({ userId: 1, timestamp: -1 });

// Method to update playback state
mediaPlaybackSchema.methods.updatePlaybackState = function(state) {
  this.playbackState = state;
  this.timestamp = new Date();
  return this.save();
};

// Method to update track info
mediaPlaybackSchema.methods.updateTrack = function(trackInfo) {
  Object.assign(this, trackInfo);
  this.timestamp = new Date();
  return this.save();
};

// Method to update position
mediaPlaybackSchema.methods.updatePosition = function(position) {
  this.currentPosition = position;
  this.timestamp = new Date();
  return this.save();
};

// Method to update volume
mediaPlaybackSchema.methods.updateVolume = function(volume) {
  this.volume = Math.max(0, Math.min(100, volume));
  this.timestamp = new Date();
  return this.save();
};

// Static method to get or create playback record for user
mediaPlaybackSchema.statics.getOrCreateForUser = async function(userId) {
  let playback = await this.findOne({ userId });
  if (!playback) {
    const { v4: uuidv4 } = require('uuid');
    playback = await this.create({
      playbackId: uuidv4(),
      userId,
    });
  }
  return playback;
};

// Static method to get current playback for user
mediaPlaybackSchema.statics.getCurrentPlayback = function(userId) {
  return this.findOne({ userId }).sort({ timestamp: -1 });
};

// Virtual for progress percentage
mediaPlaybackSchema.virtual('progressPercent').get(function() {
  if (this.duration === 0) return 0;
  return Math.round((this.currentPosition / this.duration) * 100);
});

// Convert to JSON with virtuals
mediaPlaybackSchema.set('toJSON', { virtuals: true });
mediaPlaybackSchema.set('toObject', { virtuals: true });

const MediaPlayback = mongoose.model('MediaPlayback', mediaPlaybackSchema);

module.exports = MediaPlayback;
