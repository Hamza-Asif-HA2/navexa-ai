import apiClient, { ApiResponse } from './apiClient';

interface LoginPayload {
  email: string;
  password: string;
}

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
}

interface AuthResponse {
  user: {
    userId: string;
    email: string;
    fullName: string;
    profilePicture?: string;
    settings: {
      voiceEnabled: boolean;
      preferredVoice: string;
      language: string;
    };
  };
  token: string;
  refreshToken: string;
}

interface RefreshResponse {
  token: string;
  refreshToken?: string;
}

export const authApi = {
  login: (payload: LoginPayload) => 
    apiClient.post<ApiResponse<AuthResponse>>('/auth/login', payload),

  register: (payload: RegisterPayload) => 
    apiClient.post<ApiResponse<AuthResponse>>('/auth/register', payload),

  logout: () => 
    apiClient.post<ApiResponse>('/auth/logout'),

  refreshToken: (refreshToken: string) => 
    apiClient.post<ApiResponse<RefreshResponse>>('/auth/refresh-token', { refreshToken }),

  getCurrentUser: () => 
    apiClient.get<ApiResponse<{ user: AuthResponse['user'] }>>('/auth/me'),

  forgotPassword: (email: string) => 
    apiClient.post<ApiResponse>('/auth/forgot-password', { email }),

  resetPassword: (resetToken: string, newPassword: string) => 
    apiClient.post<ApiResponse>('/auth/reset-password', { resetToken, newPassword }),

  verifyEmail: (token: string) => 
    apiClient.get<ApiResponse>(`/auth/verify-email/${token}`),
};
