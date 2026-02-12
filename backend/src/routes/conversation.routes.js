const express = require('express');
const router = express.Router();
const { conversationController } = require('../controllers');
const { verifyToken } = require('../middleware/auth.middleware');
const { conversationLimiter } = require('../middleware/rateLimiter.middleware');
const { validate, validationRules, body } = require('../middleware/validation.middleware');

// All routes require authentication
router.use(verifyToken);

/**
 * @route   POST /api/conversation/start
 * @desc    Start new conversation session
 * @access  Private
 */
router.post('/start', conversationController.startConversation);

/**
 * @route   POST /api/conversation/message
 * @desc    Send message to AI
 * @access  Private
 */
router.post(
  '/message',
  conversationLimiter,
  validationRules.sendMessage,
  validate,
  conversationController.sendMessage
);

/**
 * @route   GET /api/conversation/history/:conversationId
 * @desc    Get conversation history
 * @access  Private
 */
router.get('/history/:conversationId', conversationController.getHistory);

/**
 * @route   DELETE /api/conversation/:conversationId
 * @desc    End conversation session
 * @access  Private
 */
router.delete('/:conversationId', conversationController.endConversation);

/**
 * @route   GET /api/conversation/recent
 * @desc    Get recent conversations
 * @access  Private
 */
router.get('/recent', conversationController.getRecentConversations);

/**
 * @route   POST /api/conversation/suggestions
 * @desc    Get AI suggestions based on context
 * @access  Private
 */
router.post('/suggestions', conversationController.getSuggestions);

module.exports = router;
