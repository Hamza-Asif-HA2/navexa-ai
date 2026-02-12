const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  messageId: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  intent: {
    type: String,
    enum: ['navigation', 'media', 'communication', 'information', 'conversation'],
    default: 'conversation',
  },
  audioTranscript: {
    type: String,
    default: null,
  },
  responseAudio: {
    type: String,
    default: null,
  },
}, { _id: false });

const conversationHistorySchema = new mongoose.Schema({
  conversationId: {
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
  sessionStartTime: {
    type: Date,
    required: true,
    default: Date.now,
  },
  sessionEndTime: {
    type: Date,
    default: null,
  },
  messages: [messageSchema],
  context: {
    currentLocation: {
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
    },
    isDriving: {
      type: Boolean,
      default: false,
    },
    activeNavigation: {
      type: Boolean,
      default: false,
    },
    mediaPlaying: {
      type: Boolean,
      default: false,
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: '90d', // Auto-delete after 90 days (REQ-5.2 data retention)
  },
}, {
  timestamps: true,
});

// Indexes for efficient querying
conversationHistorySchema.index({ conversationId: 1 });
conversationHistorySchema.index({ userId: 1, sessionStartTime: -1 });
conversationHistorySchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

// Method to add a message to the conversation
conversationHistorySchema.methods.addMessage = function(message) {
  this.messages.push({
    messageId: message.messageId,
    timestamp: new Date(),
    role: message.role,
    content: message.content,
    intent: message.intent || 'conversation',
    audioTranscript: message.audioTranscript,
    responseAudio: message.responseAudio,
  });
  return this.save();
};

// Method to end the session
conversationHistorySchema.methods.endSession = function() {
  this.sessionEndTime = new Date();
  return this.save();
};

// Method to update context
conversationHistorySchema.methods.updateContext = function(newContext) {
  this.context = { ...this.context, ...newContext };
  return this.save();
};

// Static method to get recent conversations for a user
conversationHistorySchema.statics.getRecentConversations = function(userId, limit = 10) {
  return this.find({ userId })
    .sort({ sessionStartTime: -1 })
    .limit(limit)
    .select('-messages');
};

// Static method to get conversation with messages
conversationHistorySchema.statics.getWithMessages = function(conversationId, userId) {
  return this.findOne({ conversationId, userId });
};

const ConversationHistory = mongoose.model('ConversationHistory', conversationHistorySchema);

module.exports = ConversationHistory;
