import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import { useAuthStore } from '../../store/authStore';
import { useConversationStore } from '../../store/conversationStore';
import { useNavigationStore } from '../../store/navigationStore';
import { useMediaStore } from '../../store/mediaStore';
import voiceAssistant, { AssistantState } from '../../services/voice/VoiceAssistant';
import VoiceButton from '../../components/voice/VoiceButton';
import MessageBubble from '../../components/chat/MessageBubble';
import QuickActions from '../../components/home/QuickActions';
import CurrentStatus from '../../components/home/CurrentStatus';

const { width } = Dimensions.get('window');

const HomeScreen: React.FC = () => {
  const { user } = useAuthStore();
  const { messages, isProcessing, currentSuggestions } = useConversationStore();
  const { isNavigating, destination } = useNavigationStore();
  const { isPlaying, currentTrack } = useMediaStore();

  const [assistantState, setAssistantState] = useState<AssistantState>('idle');
  const [transcription, setTranscription] = useState('');
  const [pulseAnim] = useState(new Animated.Value(1));

  // Initialize voice assistant
  useEffect(() => {
    const initVoice = async () => {
      await voiceAssistant.initialize();
      
      voiceAssistant.setCallbacks({
        onStateChange: (state) => setAssistantState(state),
        onTranscription: (text, isFinal) => setTranscription(text),
        onResponse: (response) => {
          // Response handled by conversation store
        },
        onError: (error) => {
          console.error('Voice error:', error);
        },
      });
    };

    initVoice();

    return () => {
      voiceAssistant.destroy();
    };
  }, []);

  // Pulse animation for voice button
  useEffect(() => {
    if (assistantState === 'listening') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [assistantState, pulseAnim]);

  const handleVoicePress = useCallback(async () => {
    if (assistantState === 'listening') {
      await voiceAssistant.stopListening();
    } else if (assistantState === 'speaking') {
      await voiceAssistant.stopSpeaking();
    } else {
      await voiceAssistant.startListening();
    }
  }, [assistantState]);

  const handleSuggestionPress = useCallback(async (suggestion: string) => {
    await voiceAssistant.sendTextMessage(suggestion);
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getStatusIcon = () => {
    switch (assistantState) {
      case 'listening':
        return 'microphone';
      case 'processing':
        return 'loading';
      case 'speaking':
        return 'volume-high';
      case 'error':
        return 'alert-circle';
      default:
        return 'microphone-outline';
    }
  };

  const getStatusText = () => {
    switch (assistantState) {
      case 'listening':
        return transcription || 'Listening...';
      case 'processing':
        return 'Thinking...';
      case 'speaking':
        return 'Speaking...';
      case 'error':
        return 'Error occurred';
      default:
        return 'Tap to speak';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.userName}>{user?.fullName || 'Driver'}</Text>
        </View>
        <TouchableOpacity style={styles.settingsButton}>
          <Icon name="cog" size={24} color="#8B8BA7" />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Current Status Card */}
        <CurrentStatus
          isNavigating={isNavigating}
          destination={destination?.address}
          isPlaying={isPlaying}
          currentTrack={currentTrack}
        />

        {/* Conversation Messages */}
        {messages.length > 0 && (
          <View style={styles.messagesContainer}>
            <Text style={styles.sectionTitle}>Conversation</Text>
            {messages.slice(-3).map((message, index) => (
              <MessageBubble
                key={message.id}
                message={message}
                isLast={index === messages.slice(-3).length - 1}
              />
            ))}
          </View>
        )}

        {/* Quick Suggestions */}
        {currentSuggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            <Text style={styles.sectionTitle}>Suggestions</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {currentSuggestions.map((suggestion, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.suggestionChip}
                  onPress={() => handleSuggestionPress(suggestion)}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Quick Actions */}
        <QuickActions />
      </ScrollView>

      {/* Voice Assistant Section */}
      <View style={styles.voiceSection}>
        {/* Status Text */}
        <View style={styles.statusContainer}>
          <Icon
            name={getStatusIcon()}
            size={16}
            color={assistantState === 'listening' ? '#4F9DFF' : '#8B8BA7'}
          />
          <Text
            style={[
              styles.statusText,
              assistantState === 'listening' && styles.statusTextActive,
            ]}
            numberOfLines={1}
          >
            {getStatusText()}
          </Text>
        </View>

        {/* Voice Button */}
        <Animated.View style={[styles.voiceButtonContainer, { transform: [{ scale: pulseAnim }] }]}>
          <VoiceButton
            state={assistantState}
            onPress={handleVoicePress}
            isProcessing={isProcessing}
          />
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A2E',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  greeting: {
    fontSize: 14,
    color: '#8B8BA7',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 4,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2D2D44',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 180,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  messagesContainer: {
    marginBottom: 24,
  },
  suggestionsContainer: {
    marginBottom: 24,
  },
  suggestionChip: {
    backgroundColor: '#2D2D44',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
  },
  suggestionText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  voiceSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 100,
    paddingTop: 20,
    alignItems: 'center',
    backgroundColor: '#1A1A2E',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
    maxWidth: width - 40,
  },
  statusText: {
    fontSize: 14,
    color: '#8B8BA7',
    marginLeft: 8,
    flex: 1,
  },
  statusTextActive: {
    color: '#4F9DFF',
  },
  voiceButtonContainer: {
    shadowColor: '#4F9DFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default HomeScreen;
