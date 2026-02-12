import apiClient, { ApiResponse } from './apiClient';

interface SendMessagePayload {
  conversationId?: string;
  message: string;
  context?: {
    location?: { latitude: number; longitude: number };
    isNavigating?: boolean;
    currentRoute?: any;
    mediaPlaying?: boolean;
    currentTrack?: any;
  };
}

interface AIMessage {
  content: string;
  navigationData?: any;
  mediaData?: any;
}

interface MessageResponse {
  conversationId: string;
  message: AIMessage;
  intent: string;
  confidence: number;
  suggestions: string[];
}

interface ConversationHistory {
  conversationId: string;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
    intent?: string;
  }>;
}

export const conversationApi = {
  startConversation: () => 
    apiClient.post<ApiResponse<{ conversationId: string }>>('/conversation/start'),

  sendMessage: (payload: SendMessagePayload) => 
    apiClient.post<ApiResponse<MessageResponse>>('/conversation/message', payload),

  getHistory: (conversationId: string) => 
    apiClient.get<ApiResponse<ConversationHistory>>(`/conversation/history/${conversationId}`),

  endConversation: (conversationId: string) => 
    apiClient.delete<ApiResponse>(`/conversation/${conversationId}`),

  getRecentConversations: () => 
    apiClient.get<ApiResponse<{ conversations: ConversationHistory[] }>>('/conversation/recent'),

  getSuggestions: (context?: any) => 
    apiClient.post<ApiResponse<{ suggestions: string[] }>>('/conversation/suggestions', { context }),
};
