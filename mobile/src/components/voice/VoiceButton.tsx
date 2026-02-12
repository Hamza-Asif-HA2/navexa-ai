import React from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { AssistantState } from '../../services/voice/VoiceAssistant';

interface VoiceButtonProps {
  state: AssistantState;
  onPress: () => void;
  isProcessing?: boolean;
  size?: number;
}

const VoiceButton: React.FC<VoiceButtonProps> = ({
  state,
  onPress,
  isProcessing = false,
  size = 72,
}) => {
  const getGradientColors = () => {
    switch (state) {
      case 'listening':
        return ['#FF4757', '#FF6B81'];
      case 'processing':
        return ['#FFA502', '#FFBE4F'];
      case 'speaking':
        return ['#2ED573', '#7BED9F'];
      case 'error':
        return ['#747D8C', '#A4B0BE'];
      default:
        return ['#4F9DFF', '#6366F1'];
    }
  };

  const getIcon = () => {
    switch (state) {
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

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      disabled={isProcessing}
    >
      <LinearGradient
        colors={getGradientColors()}
        style={[
          styles.button,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        {isProcessing || state === 'processing' ? (
          <ActivityIndicator color="#FFFFFF" size="large" />
        ) : (
          <Icon
            name={getIcon()}
            size={size * 0.4}
            color="#FFFFFF"
          />
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default VoiceButton;
