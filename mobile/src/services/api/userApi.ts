import apiClient, { ApiResponse } from './apiClient';

interface UpdateProfilePayload {
  fullName?: string;
  profilePicture?: string;
}

interface UpdatePreferencesPayload {
  navigation?: {
    avoidTolls?: boolean;
    avoidHighways?: boolean;
    defaultUnits?: 'metric' | 'imperial';
  };
  media?: {
    autoPlay?: boolean;
    defaultVolume?: number;
  };
  ai?: {
    voiceEnabled?: boolean;
    preferredVoice?: string;
    speechRate?: number;
    wakeWordEnabled?: boolean;
  };
}

interface UserStats {
  totalTrips: number;
  totalDistance: number;
  totalDriveTime: number;
  averageTripDistance: number;
}

export const userApi = {
  getProfile: () => 
    apiClient.get<ApiResponse<{ user: any }>>('/user/profile'),

  updateProfile: (payload: UpdateProfilePayload) => 
    apiClient.put<ApiResponse<{ user: any }>>('/user/profile', payload),

  getPreferences: () => 
    apiClient.get<ApiResponse<{ preferences: any }>>('/user/preferences'),

  updatePreferences: (payload: UpdatePreferencesPayload) => 
    apiClient.put<ApiResponse<{ preferences: any }>>('/user/preferences', payload),

  updateSettings: (settings: any) => 
    apiClient.put<ApiResponse>('/user/settings', { settings }),

  getTrips: (page = 1, limit = 20) => 
    apiClient.get<ApiResponse<{ trips: any[]; total: number; page: number }>>('/user/trips', {
      params: { page, limit },
    }),

  getTripById: (tripId: string) => 
    apiClient.get<ApiResponse<{ trip: any }>>(`/user/trips/${tripId}`),

  getStats: () => 
    apiClient.get<ApiResponse<{ stats: UserStats }>>('/user/stats'),

  changePassword: (currentPassword: string, newPassword: string) => 
    apiClient.put<ApiResponse>('/user/password', { currentPassword, newPassword }),

  deleteAccount: (password: string) => 
    apiClient.delete<ApiResponse>('/user/account', { data: { password } }),
};
