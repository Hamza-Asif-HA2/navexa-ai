import { create } from 'zustand';
import { MMKV } from 'react-native-mmkv';
import { authApi } from '../services/api/authApi';

// Initialize MMKV storage
const storage = new MMKV();

export interface User {
  userId: string;
  email: string;
  fullName: string;
  profilePicture?: string;
  settings: {
    voiceEnabled: boolean;
    preferredVoice: string;
    language: string;
  };
}

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  initialize: async () => {
    try {
      // Load stored auth data
      const storedToken = storage.getString('auth_token');
      const storedRefreshToken = storage.getString('refresh_token');
      const storedUser = storage.getString('user');

      if (storedToken && storedUser) {
        set({
          token: storedToken,
          refreshToken: storedRefreshToken || null,
          user: JSON.parse(storedUser),
          isAuthenticated: true,
          isLoading: false,
        });

        // Verify token is still valid
        try {
          await get().refreshAuth();
        } catch (error) {
          // Token expired, clear auth
          await get().logout();
        }
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
      set({ isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });

    try {
      const response = await authApi.login({ email, password });
      const { user, token, refreshToken } = response.data;

      // Store auth data
      storage.set('auth_token', token);
      storage.set('refresh_token', refreshToken);
      storage.set('user', JSON.stringify(user));

      set({
        user,
        token,
        refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Login failed',
      });
      throw error;
    }
  },

  register: async (email: string, password: string, fullName: string) => {
    set({ isLoading: true, error: null });

    try {
      const response = await authApi.register({ email, password, fullName });
      const { user, token, refreshToken } = response.data;

      // Store auth data
      storage.set('auth_token', token);
      storage.set('refresh_token', refreshToken);
      storage.set('user', JSON.stringify(user));

      set({
        user,
        token,
        refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Registration failed',
      });
      throw error;
    }
  },

  logout: async () => {
    try {
      const token = get().token;
      if (token) {
        await authApi.logout();
      }
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Clear stored data
      storage.delete('auth_token');
      storage.delete('refresh_token');
      storage.delete('user');

      set({
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        error: null,
      });
    }
  },

  refreshAuth: async () => {
    const { refreshToken } = get();
    if (!refreshToken) {
      throw new Error('No refresh token');
    }

    try {
      const response = await authApi.refreshToken(refreshToken);
      const { token: newToken, refreshToken: newRefreshToken } = response.data;

      storage.set('auth_token', newToken);
      if (newRefreshToken) {
        storage.set('refresh_token', newRefreshToken);
      }

      set({
        token: newToken,
        refreshToken: newRefreshToken || refreshToken,
      });
    } catch (error) {
      throw error;
    }
  },

  updateUser: (userData: Partial<User>) => {
    const currentUser = get().user;
    if (currentUser) {
      const updatedUser = { ...currentUser, ...userData };
      storage.set('user', JSON.stringify(updatedUser));
      set({ user: updatedUser });
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
