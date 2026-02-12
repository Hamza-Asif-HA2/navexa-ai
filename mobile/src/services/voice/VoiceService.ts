import Voice, {
  SpeechResultsEvent,
  SpeechErrorEvent,
  SpeechStartEvent,
  SpeechEndEvent,
} from '@react-native-voice/voice';
import { Platform, PermissionsAndroid } from 'react-native';

export interface VoiceRecognitionCallbacks {
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onSpeechResults?: (results: string[]) => void;
  onSpeechPartialResults?: (results: string[]) => void;
  onSpeechError?: (error: string) => void;
  onSpeechVolumeChanged?: (volume: number) => void;
}

class VoiceService {
  private isInitialized: boolean = false;
  private isListening: boolean = false;
  private callbacks: VoiceRecognitionCallbacks = {};
  private language: string = 'en-US';

  constructor() {
    this.setupVoiceHandlers();
  }

  private setupVoiceHandlers() {
    Voice.onSpeechStart = (event: SpeechStartEvent) => {
      this.isListening = true;
      this.callbacks.onSpeechStart?.();
    };

    Voice.onSpeechEnd = (event: SpeechEndEvent) => {
      this.isListening = false;
      this.callbacks.onSpeechEnd?.();
    };

    Voice.onSpeechResults = (event: SpeechResultsEvent) => {
      const results = event.value || [];
      this.callbacks.onSpeechResults?.(results);
    };

    Voice.onSpeechPartialResults = (event: SpeechResultsEvent) => {
      const results = event.value || [];
      this.callbacks.onSpeechPartialResults?.(results);
    };

    Voice.onSpeechError = (event: SpeechErrorEvent) => {
      this.isListening = false;
      const errorMessage = event.error?.message || 'Unknown voice recognition error';
      this.callbacks.onSpeechError?.(errorMessage);
    };

    Voice.onSpeechVolumeChanged = (event: any) => {
      this.callbacks.onSpeechVolumeChanged?.(event.value);
    };
  }

  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    try {
      // Check if voice recognition is available
      const isAvailable = await Voice.isAvailable();
      if (!isAvailable) {
        console.warn('Voice recognition is not available on this device');
        return false;
      }

      // Request microphone permission on Android
      if (Platform.OS === 'android') {
        const granted = await this.requestMicrophonePermission();
        if (!granted) {
          console.warn('Microphone permission denied');
          return false;
        }
      }

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize voice service:', error);
      return false;
    }
  }

  private async requestMicrophonePermission(): Promise<boolean> {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'NavexaAI Voice Permission',
          message: 'NavexaAI needs access to your microphone for voice commands',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (error) {
      console.error('Permission request error:', error);
      return false;
    }
  }

  setCallbacks(callbacks: VoiceRecognitionCallbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  setLanguage(language: string) {
    this.language = language;
  }

  async startListening(): Promise<void> {
    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Voice service not initialized');
      }
    }

    if (this.isListening) {
      await this.stopListening();
    }

    try {
      await Voice.start(this.language);
    } catch (error) {
      console.error('Failed to start voice recognition:', error);
      throw error;
    }
  }

  async stopListening(): Promise<void> {
    try {
      await Voice.stop();
      this.isListening = false;
    } catch (error) {
      console.error('Failed to stop voice recognition:', error);
      throw error;
    }
  }

  async cancelListening(): Promise<void> {
    try {
      await Voice.cancel();
      this.isListening = false;
    } catch (error) {
      console.error('Failed to cancel voice recognition:', error);
      throw error;
    }
  }

  async destroy(): Promise<void> {
    try {
      await Voice.destroy();
      this.isInitialized = false;
      this.isListening = false;
    } catch (error) {
      console.error('Failed to destroy voice service:', error);
    }
  }

  getIsListening(): boolean {
    return this.isListening;
  }

  async getSupportedLocales(): Promise<string[]> {
    try {
      const locales = await Voice.getSpeechRecognitionServices();
      return locales || [];
    } catch (error) {
      console.error('Failed to get supported locales:', error);
      return [];
    }
  }
}

// Singleton instance
export const voiceService = new VoiceService();
export default voiceService;
