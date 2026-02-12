const { getGeminiModel, SYSTEM_PROMPT } = require('../config/gemini');
const { generateId } = require('../utils/helpers');
const logger = require('../utils/logger');

class GeminiService {
  constructor() {
    this.model = null;
    this.conversationContexts = new Map();
  }

  /**
   * Initialize the Gemini model
   */
  initialize() {
    this.model = getGeminiModel();
    if (!this.model) {
      logger.warn('Gemini model not initialized. AI features will be limited.');
    }
    return this.model !== null;
  }

  /**
   * Process user message and get AI response
   */
  async processMessage(message, conversationContext = {}) {
    if (!this.model) {
      this.initialize();
      if (!this.model) {
        return {
          response: "I'm sorry, but the AI service is currently unavailable. Please try again later.",
          intent: 'error',
          parameters: {},
          suggestedActions: [],
        };
      }
    }

    try {
      // Build context-aware prompt
      const contextPrompt = this.buildContextPrompt(conversationContext);
      const fullPrompt = `${SYSTEM_PROMPT}\n\n${contextPrompt}\n\nUser: ${message}\n\nRespond with a JSON object containing:\n- response: your helpful response text\n- intent: one of [navigation, media, communication, information, conversation]\n- parameters: extracted parameters relevant to the intent\n- suggestedActions: array of suggested follow-up actions (max 3)`;

      // Generate response
      const result = await this.model.generateContent(fullPrompt);
      const responseText = result.response.text();

      // Try to parse as JSON
      const parsed = this.parseAIResponse(responseText);

      return {
        response: parsed.response || responseText,
        intent: parsed.intent || 'conversation',
        parameters: parsed.parameters || {},
        suggestedActions: parsed.suggestedActions || [],
      };
    } catch (error) {
      logger.error('Gemini API error:', error);
      return {
        response: "I apologize, but I encountered an error processing your request. Please try again.",
        intent: 'error',
        parameters: {},
        suggestedActions: ['Try again', 'Ask something else'],
      };
    }
  }

  /**
   * Classify user intent
   */
  async classifyIntent(message) {
    if (!this.model) {
      this.initialize();
      if (!this.model) {
        return { intent: 'unknown', confidence: 0, parameters: {} };
      }
    }

    try {
      const prompt = `Classify the following user message into one of these categories:
- navigation: directions, routes, finding places, traffic
- media: music, songs, playlists, playback control
- communication: calls, messages, contacts
- information: general questions, weather, news
- conversation: casual chat, jokes, small talk

Message: "${message}"

Respond with JSON: { "intent": "category", "confidence": 0.0-1.0, "parameters": {} }`;

      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();
      
      return this.parseIntentResponse(responseText);
    } catch (error) {
      logger.error('Intent classification error:', error);
      return { intent: 'unknown', confidence: 0, parameters: {} };
    }
  }

  /**
   * Generate contextual suggestions
   */
  async generateSuggestions(context) {
    if (!this.model) {
      this.initialize();
      if (!this.model) {
        return { suggestions: [] };
      }
    }

    try {
      const contextPrompt = this.buildContextPrompt(context);
      const prompt = `${SYSTEM_PROMPT}\n\n${contextPrompt}\n\nBased on the current context, suggest 3-5 helpful actions or information the user might want. Keep suggestions brief and actionable.\n\nRespond with JSON: { "suggestions": ["suggestion1", "suggestion2", ...] }`;

      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();
      
      return this.parseSuggestionsResponse(responseText);
    } catch (error) {
      logger.error('Suggestion generation error:', error);
      return { suggestions: [] };
    }
  }

  /**
   * Continue multi-turn conversation
   */
  async continueConversation(conversationHistory, newMessage, context = {}) {
    if (!this.model) {
      this.initialize();
      if (!this.model) {
        return {
          response: "I'm sorry, but the AI service is currently unavailable.",
          updatedContext: context,
        };
      }
    }

    try {
      // Build conversation history string
      const historyPrompt = conversationHistory
        .slice(-10) // Keep last 10 messages for context
        .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n');

      const contextPrompt = this.buildContextPrompt(context);
      const prompt = `${SYSTEM_PROMPT}\n\n${contextPrompt}\n\nConversation history:\n${historyPrompt}\n\nUser: ${newMessage}\n\nAssistant:`;

      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();

      return {
        response: responseText,
        updatedContext: context,
      };
    } catch (error) {
      logger.error('Conversation continuation error:', error);
      return {
        response: "I apologize, but I encountered an error. Please try again.",
        updatedContext: context,
      };
    }
  }

  /**
   * Build context prompt from conversation context
   */
  buildContextPrompt(context) {
    const parts = [];

    if (context.currentLocation) {
      parts.push(`Current location: ${context.currentLocation.address || `${context.currentLocation.latitude}, ${context.currentLocation.longitude}`}`);
    }

    if (context.isDriving !== undefined) {
      parts.push(`User is ${context.isDriving ? 'currently driving' : 'not driving'}`);
    }

    if (context.activeNavigation) {
      parts.push('Navigation is active');
      if (context.destination) {
        parts.push(`Destination: ${context.destination}`);
      }
    }

    if (context.mediaPlaying) {
      parts.push('Music is currently playing');
      if (context.currentTrack) {
        parts.push(`Current track: ${context.currentTrack}`);
      }
    }

    if (context.timeOfDay) {
      parts.push(`Time of day: ${context.timeOfDay}`);
    }

    if (context.weather) {
      parts.push(`Weather: ${context.weather}`);
    }

    return parts.length > 0 ? `Current context:\n${parts.join('\n')}` : '';
  }

  /**
   * Parse AI response to extract JSON
   */
  parseAIResponse(responseText) {
    try {
      // Try to find JSON in the response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { response: responseText };
    } catch {
      return { response: responseText };
    }
  }

  /**
   * Parse intent classification response
   */
  parseIntentResponse(responseText) {
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          intent: parsed.intent || 'unknown',
          confidence: parsed.confidence || 0.5,
          parameters: parsed.parameters || {},
        };
      }
    } catch {
      // Fall back to simple keyword matching
    }

    // Simple keyword-based classification as fallback
    const lowerMessage = responseText.toLowerCase();
    if (lowerMessage.includes('navigation')) return { intent: 'navigation', confidence: 0.7, parameters: {} };
    if (lowerMessage.includes('media') || lowerMessage.includes('music')) return { intent: 'media', confidence: 0.7, parameters: {} };
    if (lowerMessage.includes('call') || lowerMessage.includes('message')) return { intent: 'communication', confidence: 0.7, parameters: {} };
    if (lowerMessage.includes('information')) return { intent: 'information', confidence: 0.7, parameters: {} };
    
    return { intent: 'conversation', confidence: 0.5, parameters: {} };
  }

  /**
   * Parse suggestions response
   */
  parseSuggestionsResponse(responseText) {
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return { suggestions: parsed.suggestions || [] };
      }
    } catch {
      // Ignore parsing errors
    }
    return { suggestions: [] };
  }
}

// Export singleton instance
module.exports = new GeminiService();
