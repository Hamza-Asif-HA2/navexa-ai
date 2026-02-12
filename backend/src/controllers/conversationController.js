const { ConversationHistory } = require('../models');
const { geminiService, intentClassifier } = require('../services');
const { asyncHandler, createError } = require('../middleware/errorHandler.middleware');
const { generateId } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Start new conversation session
 * POST /api/conversation/start
 */
const startConversation = asyncHandler(async (req, res) => {
  const { initialContext } = req.body;
  const userId = req.userId;

  const conversationId = generateId('conv');
  
  const conversation = new ConversationHistory({
    conversationId,
    userId,
    sessionStartTime: new Date(),
    context: {
      currentLocation: initialContext?.location || null,
      isDriving: initialContext?.isDriving || false,
      activeNavigation: false,
      mediaPlaying: false,
    },
    messages: [],
  });

  await conversation.save();

  logger.info(`Conversation started: ${conversationId} for user: ${userId}`);

  res.status(201).json({
    success: true,
    data: {
      conversationId,
      sessionStartTime: conversation.sessionStartTime,
    },
  });
});

/**
 * Send message to AI
 * POST /api/conversation/message
 */
const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, message, audioData, currentContext } = req.body;
  const userId = req.userId;

  // Find conversation
  const conversation = await ConversationHistory.findOne({ conversationId, userId });
  if (!conversation) {
    throw createError.notFound('Conversation not found');
  }

  // Update context if provided
  if (currentContext) {
    conversation.context = { ...conversation.context, ...currentContext };
  }

  // Generate message ID
  const messageId = generateId('msg');

  // Add user message
  conversation.messages.push({
    messageId,
    timestamp: new Date(),
    role: 'user',
    content: message,
    audioTranscript: audioData ? message : null,
  });

  // Classify intent
  const intentResult = intentClassifier.classify(message);

  // Get conversation history for context
  const recentMessages = conversation.messages.slice(-10);

  // Process with Gemini
  const aiResponse = await geminiService.processMessage(message, {
    ...conversation.context,
    conversationHistory: recentMessages,
  });

  // Generate response message ID
  const responseMessageId = generateId('msg');

  // Add assistant response
  conversation.messages.push({
    messageId: responseMessageId,
    timestamp: new Date(),
    role: 'assistant',
    content: aiResponse.response,
    intent: aiResponse.intent || intentResult.intent,
  });

  await conversation.save();

  // Determine action based on intent
  const action = determineAction(aiResponse.intent || intentResult.intent, aiResponse.parameters || intentResult.parameters);

  logger.info(`Message processed in conversation: ${conversationId}, intent: ${aiResponse.intent || intentResult.intent}`);

  res.json({
    success: true,
    data: {
      messageId: responseMessageId,
      response: {
        text: aiResponse.response,
        audio: null, // TTS would be generated on client side
      },
      intent: aiResponse.intent || intentResult.intent,
      confidence: intentResult.confidence,
      action,
      suggestedActions: aiResponse.suggestedActions || intentClassifier.getSuggestedActions(aiResponse.intent || intentResult.intent),
    },
  });
});

/**
 * Get conversation history
 * GET /api/conversation/history/:conversationId
 */
const getHistory = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const userId = req.userId;

  const conversation = await ConversationHistory.findOne({ conversationId, userId });
  if (!conversation) {
    throw createError.notFound('Conversation not found');
  }

  res.json({
    success: true,
    data: {
      conversationId: conversation.conversationId,
      messages: conversation.messages,
      context: conversation.context,
      sessionStartTime: conversation.sessionStartTime,
      sessionEndTime: conversation.sessionEndTime,
    },
  });
});

/**
 * End conversation session
 * DELETE /api/conversation/:conversationId
 */
const endConversation = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const userId = req.userId;

  const conversation = await ConversationHistory.findOne({ conversationId, userId });
  if (!conversation) {
    throw createError.notFound('Conversation not found');
  }

  conversation.sessionEndTime = new Date();
  await conversation.save();

  logger.info(`Conversation ended: ${conversationId}`);

  res.json({
    success: true,
    message: 'Conversation ended successfully',
  });
});

/**
 * Get recent conversations
 * GET /api/conversation/recent
 */
const getRecentConversations = asyncHandler(async (req, res) => {
  const userId = req.userId;
  const limit = parseInt(req.query.limit) || 10;

  const conversations = await ConversationHistory.getRecentConversations(userId, limit);

  res.json({
    success: true,
    data: {
      conversations: conversations.map(conv => ({
        conversationId: conv.conversationId,
        sessionStartTime: conv.sessionStartTime,
        sessionEndTime: conv.sessionEndTime,
        messageCount: conv.messages?.length || 0,
        context: conv.context,
      })),
    },
  });
});

/**
 * Get AI suggestions based on context
 * POST /api/conversation/suggestions
 */
const getSuggestions = asyncHandler(async (req, res) => {
  const { context } = req.body;

  const suggestions = await geminiService.generateSuggestions(context);

  res.json({
    success: true,
    data: {
      suggestions: suggestions.suggestions,
    },
  });
});

/**
 * Determine action based on intent
 */
function determineAction(intent, parameters) {
  switch (intent) {
    case 'navigation':
      if (parameters.destination) {
        return {
          type: 'NAVIGATE',
          params: {
            destination: parameters.destination,
          },
        };
      }
      if (parameters.placeType) {
        return {
          type: 'SEARCH_NEARBY',
          params: {
            type: parameters.placeType,
          },
        };
      }
      return { type: 'NAVIGATION_QUERY', params: parameters };

    case 'media':
      if (parameters.query) {
        return {
          type: 'PLAY_MEDIA',
          params: {
            query: parameters.query,
          },
        };
      }
      if (parameters.volume) {
        return {
          type: 'SET_VOLUME',
          params: {
            volume: parseInt(parameters.volume),
          },
        };
      }
      return { type: 'MEDIA_CONTROL', params: parameters };

    case 'communication':
      if (parameters.contact) {
        return {
          type: 'CALL_CONTACT',
          params: {
            contact: parameters.contact,
          },
        };
      }
      return { type: 'COMMUNICATION', params: parameters };

    case 'information':
      return { type: 'INFORMATION_QUERY', params: parameters };

    default:
      return { type: 'CONVERSATION', params: {} };
  }
}

module.exports = {
  startConversation,
  sendMessage,
  getHistory,
  endConversation,
  getRecentConversations,
  getSuggestions,
};
