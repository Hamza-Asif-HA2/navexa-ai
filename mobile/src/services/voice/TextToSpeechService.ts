import Tts from 'react-native-tts';
import { Platform } from 'react-native';

export interface TTSCallbacks {
  onStart?: (utteranceId: string) => void;
  onFinish?: (utteranceId: string) => void;
  onCancel?: (utteranceId: string) => void;
  onError?: (error: any) => void;
  onProgress?: (data: { utteranceId: string; location: number; length: number }) => void;
}

interface VoiceOption {
  id: string;
  name: string;
  language: string;
  quality: number;
}

class TextToSpeechService {
  private isInitialized: boolean = false;
  private isSpeaking: boolean = false;
  private callbacks: TTSCallbacks = {};
  private currentUtteranceId: string | null = null;
  private speechRate: number = 0.5;
  private pitch: number = 1.0;
  private language: string = 'en-US';
  private voiceId: string | null = null;
  private availableVoices: VoiceOption[] = [];

  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners() {
    Tts.addEventListener('tts-start', (event: any) => {
      this.isSpeaking = true;
      this.currentUtteranceId = event.utteranceId;
      this.callbacks.onStart?.(event.utteranceId);
    });

    Tts.addEventListener('tts-finish', (event: any) => {
      this.isSpeaking = false;
      this.currentUtteranceId = null;
      this.callbacks.onFinish?.(event.utteranceId);
    });

    Tts.addEventListener('tts-cancel', (event: any) => {
      this.isSpeaking = false;
      this.currentUtteranceId = null;
      this.callbacks.onCancel?.(event.utteranceId);
    });

    Tts.addEventListener('tts-error', (event: any) => {
      this.isSpeaking = false;
      this.callbacks.onError?.(event);
    });

    Tts.addEventListener('tts-progress', (event: any) => {
      this.callbacks.onProgress?.(event);
    });
  }

  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    try {
      // Initialize TTS engine
      await Tts.getInitStatus();
      
      // Load available voices
      await this.loadVoices();

      // Set default settings
      await this.setRate(this.speechRate);
      await this.setPitch(this.pitch);
      await this.setDefaultLanguage(this.language);

      // Set default voice if available
      if (this.availableVoices.length > 0 && Platform.OS === 'android') {
        // Prefer high-quality voices
        const preferredVoice = this.availableVoices.find(
          v => v.language.startsWith('en') && v.quality >= 300
        ) || this.availableVoices[0];
        
        if (preferredVoice) {
          await this.setVoice(preferredVoice.id);
        }
      }

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize TTS:', error);
      
      // Attempt fallback initialization
      try {
        // @ts-ignore
        await Tts.setIgnoreSilentSwitch('ignore');
        this.isInitialized = true;
        return true;
      } catch (fallbackError) {
        console.error('TTS fallback initialization failed:', fallbackError);
        return false;
      }
    }
  }

  async loadVoices(): Promise<VoiceOption[]> {
    try {
      const voices = await Tts.voices();
      this.availableVoices = voices.map((voice: any) => ({
        id: voice.id,
        name: voice.name,
        language: voice.language,
        quality: voice.quality || 200,
      }));
      return this.availableVoices;
    } catch (error) {
      console.error('Failed to load voices:', error);
      return [];
    }
  }

  setCallbacks(callbacks: TTSCallbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  async speak(text: string, options?: { 
    queue?: boolean;
    utteranceId?: string;
  }): Promise<string> {
    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('TTS not initialized');
      }
    }

    // Stop current speech if not queuing
    if (!options?.queue && this.isSpeaking) {
      await this.stop();
    }

    try {
      const utteranceId = options?.utteranceId || `utterance_${Date.now()}`;
      
      // Clean and prepare text for speaking
      const cleanText = this.prepareTextForSpeech(text);
      
      if (options?.queue) {
        await Tts.speak(cleanText, { 
          androidParams: { KEY_PARAM_PAN: 0, KEY_PARAM_VOLUME: 1, KEY_PARAM_STREAM: 'STREAM_MUSIC' }
        });
      } else {
        await Tts.speak(cleanText, {
          androidParams: { KEY_PARAM_PAN: 0, KEY_PARAM_VOLUME: 1, KEY_PARAM_STREAM: 'STREAM_MUSIC' }
        });
      }

      return utteranceId;
    } catch (error) {
      console.error('TTS speak error:', error);
      throw error;
    }
  }

  private prepareTextForSpeech(text: string): string {
    // Remove special characters that might cause issues
    let cleaned = text
      .replace(/[*_~`]/g, '') // Remove markdown formatting
      .replace(/https?:\/\/\S+/g, 'link') // Replace URLs
      .replace(/\n{2,}/g, '. ') // Replace multiple newlines with periods
      .replace(/\n/g, ' ') // Replace single newlines with spaces
      .trim();

    return cleaned;
  }

  async stop(): Promise<void> {
    try {
      await Tts.stop();
      this.isSpeaking = false;
      this.currentUtteranceId = null;
    } catch (error) {
      console.error('TTS stop error:', error);
    }
  }

  async pause(): Promise<void> {
    // Note: Pause is not supported on all platforms
    if (Platform.OS === 'ios') {
      try {
        // @ts-ignore
        await Tts.pause();
      } catch (error) {
        console.warn('TTS pause not supported');
      }
    }
  }

  async resume(): Promise<void> {
    // Note: Resume is not supported on all platforms
    if (Platform.OS === 'ios') {
      try {
        // @ts-ignore
        await Tts.resume();
      } catch (error) {
        console.warn('TTS resume not supported');
      }
    }
  }

  async setRate(rate: number): Promise<void> {
    // Rate should be between 0.1 and 1.0
    const clampedRate = Math.max(0.1, Math.min(1.0, rate));
    this.speechRate = clampedRate;
    try {
      await Tts.setDefaultRate(clampedRate);
    } catch (error) {
      console.error('Failed to set TTS rate:', error);
    }
  }

  async setPitch(pitch: number): Promise<void> {
    // Pitch should be between 0.5 and 2.0
    const clampedPitch = Math.max(0.5, Math.min(2.0, pitch));
    this.pitch = clampedPitch;
    try {
      await Tts.setDefaultPitch(clampedPitch);
    } catch (error) {
      console.error('Failed to set TTS pitch:', error);
    }
  }

  async setDefaultLanguage(language: string): Promise<void> {
    this.language = language;
    try {
      await Tts.setDefaultLanguage(language);
    } catch (error) {
      console.error('Failed to set TTS language:', error);
    }
  }

  async setVoice(voiceId: string): Promise<void> {
    this.voiceId = voiceId;
    try {
      await Tts.setDefaultVoice(voiceId);
    } catch (error) {
      console.error('Failed to set TTS voice:', error);
    }
  }

  getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  getAvailableVoices(): VoiceOption[] {
    return this.availableVoices;
  }

  getVoicesForLanguage(language: string): VoiceOption[] {
    return this.availableVoices.filter(
      voice => voice.language.startsWith(language.split('-')[0])
    );
  }

  async destroy(): Promise<void> {
    await this.stop();
    // @ts-ignore
    Tts.removeAllListeners('tts-start');
    // @ts-ignore
    Tts.removeAllListeners('tts-finish');
    // @ts-ignore
    Tts.removeAllListeners('tts-cancel');
    // @ts-ignore
    Tts.removeAllListeners('tts-error');
    this.isInitialized = false;
  }
}

// Singleton instance
export const ttsService = new TextToSpeechService();
export default ttsService;
