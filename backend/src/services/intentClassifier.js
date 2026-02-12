const logger = require('../utils/logger');

/**
 * Intent classification patterns
 */
const intentPatterns = {
  navigation: {
    keywords: [
      'navigate', 'directions', 'route', 'go to', 'take me', 'how to get',
      'find nearby', 'closest', 'nearest', 'where is', 'locate', 'gas station',
      'restaurant', 'parking', 'hotel', 'hospital', 'traffic', 'eta',
      'estimated time', 'distance to', 'reroute', 'avoid', 'highway', 'toll'
    ],
    patterns: [
      /navigate to (.+)/i,
      /directions to (.+)/i,
      /take me to (.+)/i,
      /how (do|can) i get to (.+)/i,
      /find (.+) nearby/i,
      /nearest (.+)/i,
      /where is (.+)/i,
      /route to (.+)/i,
    ],
    priority: 1,
  },
  media: {
    keywords: [
      'play', 'music', 'song', 'track', 'album', 'playlist', 'artist',
      'pause', 'stop', 'skip', 'next', 'previous', 'shuffle', 'repeat',
      'volume', 'louder', 'quieter', 'spotify', 'listen', 'queue'
    ],
    patterns: [
      /play (.+)/i,
      /play music/i,
      /play some (.+)/i,
      /put on (.+)/i,
      /skip (this )?song/i,
      /next (track|song)/i,
      /pause (the )?(music|song|track)/i,
      /stop (the )?(music|song|track)/i,
      /turn (up|down) (the )?volume/i,
      /volume (up|down|\d+)/i,
    ],
    priority: 2,
  },
  communication: {
    keywords: [
      'call', 'phone', 'dial', 'ring', 'message', 'text', 'sms',
      'read messages', 'voicemail', 'contact', 'send message'
    ],
    patterns: [
      /call (.+)/i,
      /dial (.+)/i,
      /phone (.+)/i,
      /text (.+)/i,
      /send (a )?message to (.+)/i,
      /read (my )?messages/i,
    ],
    priority: 3,
  },
  information: {
    keywords: [
      'weather', 'time', 'date', 'news', 'what is', 'who is', 'when',
      'how many', 'how much', 'tell me about', 'define', 'meaning'
    ],
    patterns: [
      /what('s| is) the weather/i,
      /what time is it/i,
      /what('s| is) the date/i,
      /tell me about (.+)/i,
      /what is (.+)/i,
      /who is (.+)/i,
    ],
    priority: 4,
  },
  conversation: {
    keywords: [
      'hello', 'hi', 'hey', 'thanks', 'thank you', 'goodbye', 'bye',
      'joke', 'story', 'trivia', 'fact', 'help', 'what can you do',
      'how are you', 'nice to meet'
    ],
    patterns: [
      /^(hi|hello|hey)( there)?$/i,
      /tell (me )?(a )?joke/i,
      /what can you do/i,
      /help( me)?$/i,
      /thank you/i,
      /goodbye|bye/i,
    ],
    priority: 5,
  },
};

/**
 * Parameter extraction patterns
 */
const parameterPatterns = {
  navigation: {
    destination: [
      /(?:navigate|directions?|route|go|take me) to (.+)/i,
      /(?:find|search(?: for)?|look(?:ing)? for) (.+?) (?:near|nearby|around|close)/i,
      /(?:nearest|closest) (.+)/i,
      /where is (.+)/i,
    ],
    placeType: [
      /(?:gas station|fuel|petrol)/i,
      /(?:restaurant|food|eat|dining)/i,
      /(?:parking|park)/i,
      /(?:hotel|motel|accommodation)/i,
      /(?:hospital|medical|emergency)/i,
      /(?:atm|bank|cash)/i,
    ],
  },
  media: {
    query: [
      /play (.+)/i,
      /put on (.+)/i,
      /play some (.+)/i,
    ],
    volume: [
      /volume (\d+)/i,
      /set volume to (\d+)/i,
    ],
  },
  communication: {
    contact: [
      /call (.+)/i,
      /dial (.+)/i,
      /text (.+)/i,
      /message (.+)/i,
    ],
  },
};

/**
 * Intent Classifier Service
 */
class IntentClassifier {
  /**
   * Classify user message intent
   */
  classify(message) {
    const normalizedMessage = message.toLowerCase().trim();
    const scores = {};

    // Score each intent based on keyword matches and pattern matches
    for (const [intent, config] of Object.entries(intentPatterns)) {
      let score = 0;

      // Check keywords
      for (const keyword of config.keywords) {
        if (normalizedMessage.includes(keyword.toLowerCase())) {
          score += 1;
        }
      }

      // Check patterns (higher weight)
      for (const pattern of config.patterns) {
        if (pattern.test(message)) {
          score += 3;
        }
      }

      // Normalize by priority (lower priority = more specific)
      scores[intent] = {
        score: score,
        priority: config.priority,
        adjustedScore: score + (score > 0 ? (6 - config.priority) * 0.5 : 0),
      };
    }

    // Find best match
    let bestIntent = 'conversation';
    let bestScore = 0;
    let confidence = 0;

    for (const [intent, data] of Object.entries(scores)) {
      if (data.adjustedScore > bestScore) {
        bestScore = data.adjustedScore;
        bestIntent = intent;
      }
    }

    // Calculate confidence
    if (bestScore > 0) {
      confidence = Math.min(bestScore / 10, 1);
    }

    // Extract parameters
    const parameters = this.extractParameters(message, bestIntent);

    return {
      intent: bestIntent,
      confidence,
      parameters,
      scores, // For debugging
    };
  }

  /**
   * Extract parameters based on intent
   */
  extractParameters(message, intent) {
    const parameters = {};
    const patterns = parameterPatterns[intent];

    if (!patterns) {
      return parameters;
    }

    for (const [paramName, paramPatterns] of Object.entries(patterns)) {
      for (const pattern of paramPatterns) {
        const match = message.match(pattern);
        if (match) {
          // Get the captured group
          const value = match[1] || match[0];
          parameters[paramName] = value.trim();
          break;
        }
      }
    }

    return parameters;
  }

  /**
   * Get suggested actions based on intent
   */
  getSuggestedActions(intent, parameters = {}) {
    const suggestions = {
      navigation: [
        'Show traffic conditions',
        'Find nearby gas stations',
        'Get alternative routes',
      ],
      media: [
        'Skip to next song',
        'Pause music',
        'Show my playlists',
      ],
      communication: [
        'Read my messages',
        'Call recent contact',
        'Send a quick message',
      ],
      information: [
        'Check weather',
        'What time is it?',
        'Tell me a fun fact',
      ],
      conversation: [
        'Tell me a joke',
        'What can you do?',
        'Help me navigate',
      ],
    };

    return suggestions[intent] || suggestions.conversation;
  }

  /**
   * Check if message is a command
   */
  isCommand(message) {
    const commandPatterns = [
      /^(play|pause|stop|skip|next|previous)/i,
      /^(navigate|go|take me)/i,
      /^(call|dial|text|message)/i,
      /^(volume|louder|quieter)/i,
      /^(shuffle|repeat)/i,
    ];

    return commandPatterns.some(pattern => pattern.test(message.trim()));
  }

  /**
   * Get quick response for simple commands
   */
  getQuickResponse(intent, parameters) {
    const responses = {
      media: {
        pause: 'Pausing playback',
        play: 'Starting playback',
        skip: 'Skipping to next track',
        previous: 'Going to previous track',
        volumeUp: 'Turning up the volume',
        volumeDown: 'Turning down the volume',
      },
      navigation: {
        search: `Searching for ${parameters.destination || 'location'}`,
        reroute: 'Calculating new route',
      },
    };

    return responses[intent] || null;
  }
}

// Export singleton instance
module.exports = new IntentClassifier();
