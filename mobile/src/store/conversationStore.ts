import { create } from 'zustand';
import { conversationApi } from '../services/api/conversationApi';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  intent?: string;
  metadata?: {
    navigationData?: any;
    mediaData?: any;
    suggestions?: string[];
  };
}

export interface ConversationState {
  conversationId: string | null;
  messages: Message[];
  isProcessing: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  currentSuggestions: string[];
  error: string | null;

  // Actions
  startConversation: () => Promise<void>;
  sendMessage: (content: string) => Promise<Message>;
  addMessage: (message: Message) => void;
  setListening: (isListening: boolean) => void;
  setSpeaking: (isSpeaking: boolean) => void;
  endConversation: () => Promise<void>;
  clearMessages: () => void;
  clearError: () => void;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  conversationId: null,
  messages: [],
  isProcessing: false,
  isListening: false,
  isSpeaking: false,
  currentSuggestions: [],
  error: null,

  startConversation: async () => {
    try {
      const response = await conversationApi.startConversation();
      set({
        conversationId: response.data.conversationId,
        messages: [],
        error: null,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to start conversation',
      });
      throw error;
    }
  },

  sendMessage: async (content: string) => {
    const { conversationId, messages } = get();
    
    // Create user message
    const userMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date(),
    };

    // Add user message immediately
    set({
      messages: [...messages, userMessage],
      isProcessing: true,
      error: null,
    });

    try {
      // Send to API
      const response = await conversationApi.sendMessage({
        conversationId: conversationId || undefined,
        message: content,
      });

      const { message: aiResponse, intent, suggestions, conversationId: newConvoId } = response.data;

      // Create assistant message
      const assistantMessage: Message = {
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        content: aiResponse.content,
        timestamp: new Date(),
        intent,
        metadata: {
          suggestions,
          navigationData: aiResponse.navigationData,
          mediaData: aiResponse.mediaData,
        },
      };

      set((state) => ({
        conversationId: newConvoId || state.conversationId,
        messages: [...state.messages, assistantMessage],
        currentSuggestions: suggestions || [],
        isProcessing: false,
      }));

      return assistantMessage;
    } catch (error: any) {
      set({
        isProcessing: false,
        error: error.response?.data?.message || 'Failed to send message',
      });
      throw error;
    }
  },

  addMessage: (message: Message) => {
    set((state) => ({
      messages: [...state.messages, message],
    }));
  },

  setListening: (isListening: boolean) => {
    set({ isListening });
  },

  setSpeaking: (isSpeaking: boolean) => {
    set({ isSpeaking });
  },

  endConversation: async () => {
    const { conversationId } = get();
    if (conversationId) {
      try {
        await conversationApi.endConversation(conversationId);
      } catch (error) {
        console.error('Failed to end conversation:', error);
      }
    }
    set({
      conversationId: null,
      messages: [],
      currentSuggestions: [],
    });
  },

  clearMessages: () => {
    set({ messages: [], currentSuggestions: [] });
  },

  clearError: () => {
    set({ error: null });
  },
}));
