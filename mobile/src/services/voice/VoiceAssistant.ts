/**
 * VoiceAssistant - Main voice interaction controller
 * Coordinates voice input (STT) and output (TTS) with AI conversation
 */

import voiceService, { VoiceRecognitionCallbacks } from './VoiceService';
import ttsService, { TTSCallbacks } from './TextToSpeechService';
import { useConversationStore } from '../../store/conversationStore';

export type AssistantState = 
  | 'idle'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'error';

export interface VoiceAssistantCallbacks {
  onStateChange?: (state: AssistantState) => void;
  onTranscription?: (text: string, isFinal: boolean) => void;
  onResponse?: (response: string) => void;
  onError?: (error: string) => void;
  onWakeWordDetected?: () => void;
}

class VoiceAssistant {
  private state: AssistantState = 'idle';
  private callbacks: VoiceAssistantCallbacks = {};
  private isInitialized: boolean = false;
  private wakeWords: string[] = ['hey navexa', 'hi navexa', 'okay navexa', 'navexa'];
  private wakeWordEnabled: boolean = true;
  private continuousListening: boolean = false;
  private processingPromise: Promise<void> | null = null;

  constructor() {
    this.setupCallbacks();
  }

  private setupCallbacks() {
    // Voice recognition callbacks
    const voiceCallbacks: VoiceRecognitionCallbacks = {
      onSpeechStart: () => {
        this.setState('listening');
      },
      onSpeechEnd: () => {
        // Don't change state here - wait for results
      },
      onSpeechResults: async (results: string[]) => {
        if (results.length > 0) {
          const transcription = results[0];
          this.callbacks.onTranscription?.(transcription, true);
          
          // Check for wake word if enabled and in continuous listening mode
          if (this.continuousListening && this.wakeWordEnabled) {
            if (this.detectWakeWord(transcription)) {
              this.callbacks.onWakeWordDetected?.();
              // Remove wake word from transcription
              const cleanedText = this.removeWakeWord(transcription);
              if (cleanedText.trim()) {
                await this.processTranscription(cleanedText);
              } else {
                // Just wake word, wait for command
                await this.startListening();
              }
            } else {
              // Continue listening if no wake word detected
              await this.startListening();
            }
          } else {
            // Process directly if not in continuous mode
            await this.processTranscription(transcription);
          }
        }
      },
      onSpeechPartialResults: (results: string[]) => {
        if (results.length > 0) {
          this.callbacks.onTranscription?.(results[0], false);
        }
      },
      onSpeechError: (error: string) => {
        this.setState('error');
        this.callbacks.onError?.(error);
        
        // Auto-recover if in continuous listening mode
        if (this.continuousListening) {
          setTimeout(() => this.startListening(), 1000);
        }
      },
    };

    // TTS callbacks
    const ttsCallbacks: TTSCallbacks = {
      onStart: () => {
        this.setState('speaking');
      },
      onFinish: () => {
        this.setState('idle');
        
        // Resume listening after speaking if in continuous mode
        if (this.continuousListening) {
          this.startListening();
        }
      },
      onCancel: () => {
        this.setState('idle');
      },
      onError: (error) => {
        this.setState('error');
        this.callbacks.onError?.(`TTS Error: ${error}`);
      },
    };

    voiceService.setCallbacks(voiceCallbacks);
    ttsService.setCallbacks(ttsCallbacks);
  }

  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    try {
      const voiceInit = await voiceService.initialize();
      const ttsInit = await ttsService.initialize();

      this.isInitialized = voiceInit && ttsInit;
      return this.isInitialized;
    } catch (error) {
      console.error('Failed to initialize voice assistant:', error);
      return false;
    }
  }

  setCallbacks(callbacks: VoiceAssistantCallbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  private setState(state: AssistantState) {
    this.state = state;
    this.callbacks.onStateChange?.(state);
  }

  getState(): AssistantState {
    return this.state;
  }

  private detectWakeWord(text: string): boolean {
    const lowerText = text.toLowerCase();
    return this.wakeWords.some(word => lowerText.includes(word));
  }

  private removeWakeWord(text: string): string {
    let result = text.toLowerCase();
    for (const word of this.wakeWords) {
      result = result.replace(word, '');
    }
    return result.trim();
  }

  async startListening(): Promise<void> {
    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) {
        this.callbacks.onError?.('Voice assistant not initialized');
        return;
      }
    }

    // Stop TTS if speaking
    if (this.state === 'speaking') {
      await ttsService.stop();
    }

    try {
      this.setState('listening');
      await voiceService.startListening();
    } catch (error: any) {
      this.setState('error');
      this.callbacks.onError?.(error.message || 'Failed to start listening');
    }
  }

  async stopListening(): Promise<void> {
    try {
      await voiceService.stopListening();
      this.setState('idle');
    } catch (error: any) {
      this.callbacks.onError?.(error.message || 'Failed to stop listening');
    }
  }

  async speak(text: string): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Stop listening while speaking
    if (this.state === 'listening') {
      await voiceService.stopListening();
    }

    try {
      this.setState('speaking');
      this.callbacks.onResponse?.(text);
      await ttsService.speak(text);
    } catch (error: any) {
      this.setState('error');
      this.callbacks.onError?.(error.message || 'Failed to speak');
    }
  }

  async stopSpeaking(): Promise<void> {
    try {
      await ttsService.stop();
      this.setState('idle');
    } catch (error: any) {
      this.callbacks.onError?.(error.message || 'Failed to stop speaking');
    }
  }

  private async processTranscription(text: string): Promise<void> {
    if (!text.trim()) return;

    this.setState('processing');

    try {
      // Get conversation store
      const { sendMessage } = useConversationStore.getState();
      
      // Send message to AI
      const response = await sendMessage(text);
      
      // Speak the response
      if (response && response.content) {
        await this.speak(response.content);
      }
    } catch (error: any) {
      this.setState('error');
      this.callbacks.onError?.(error.message || 'Failed to process message');
      
      // Speak error message
      await this.speak("Sorry, I couldn't process that request. Please try again.");
    }
  }

  async sendTextMessage(text: string): Promise<void> {
    await this.processTranscription(text);
  }

  // Continuous listening mode (for hands-free operation)
  async enableContinuousListening(): Promise<void> {
    this.continuousListening = true;
    await this.startListening();
  }

  async disableContinuousListening(): Promise<void> {
    this.continuousListening = false;
    await this.stopListening();
  }

  setContinuousListening(enabled: boolean) {
    this.continuousListening = enabled;
  }

  setWakeWordEnabled(enabled: boolean) {
    this.wakeWordEnabled = enabled;
  }

  setWakeWords(words: string[]) {
    this.wakeWords = words.map(w => w.toLowerCase());
  }

  // Voice settings
  async setVoiceLanguage(language: string): Promise<void> {
    voiceService.setLanguage(language);
    await ttsService.setDefaultLanguage(language);
  }

  async setSpeechRate(rate: number): Promise<void> {
    await ttsService.setRate(rate);
  }

  async setSpeechPitch(pitch: number): Promise<void> {
    await ttsService.setPitch(pitch);
  }

  async setVoice(voiceId: string): Promise<void> {
    await ttsService.setVoice(voiceId);
  }

  getAvailableVoices() {
    return ttsService.getAvailableVoices();
  }

  // Cleanup
  async destroy(): Promise<void> {
    this.continuousListening = false;
    await voiceService.destroy();
    await ttsService.destroy();
    this.isInitialized = false;
    this.setState('idle');
  }
}

// Singleton instance
export const voiceAssistant = new VoiceAssistant();
export default voiceAssistant;
