import { create } from 'zustand';
import { mediaApi } from '../services/api/mediaApi';

export interface Track {
  id: string;
  name: string;
  artist: string;
  album: string;
  albumArt?: string;
  duration: number;
  uri: string;
}

export interface Playlist {
  id: string;
  name: string;
  imageUrl?: string;
  trackCount: number;
}

export interface MediaState {
  isConnected: boolean;
  isPlaying: boolean;
  currentTrack: Track | null;
  progress: number;
  volume: number;
  shuffle: boolean;
  repeat: 'off' | 'track' | 'context';
  playlists: Playlist[];
  devices: any[];
  isLoading: boolean;
  error: string | null;

  // Actions
  connectSpotify: () => Promise<string>;
  handleSpotifyCallback: (code: string) => Promise<void>;
  disconnect: () => Promise<void>;
  play: (uri?: string, contextUri?: string) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  toggleShuffle: () => Promise<void>;
  setRepeat: (mode: 'off' | 'track' | 'context') => Promise<void>;
  search: (query: string, type?: string) => Promise<any>;
  getRecommendations: () => Promise<Track[]>;
  loadPlaylists: () => Promise<void>;
  updatePlaybackState: () => Promise<void>;
  clearError: () => void;
}

export const useMediaStore = create<MediaState>((set, get) => ({
  isConnected: false,
  isPlaying: false,
  currentTrack: null,
  progress: 0,
  volume: 50,
  shuffle: false,
  repeat: 'off',
  playlists: [],
  devices: [],
  isLoading: false,
  error: null,

  connectSpotify: async () => {
    set({ isLoading: true, error: null });

    try {
      const response = await mediaApi.initiateSpotifyAuth();
      set({ isLoading: false });
      return response.data.authUrl;
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Failed to connect Spotify',
      });
      throw error;
    }
  },

  handleSpotifyCallback: async (code: string) => {
    set({ isLoading: true, error: null });

    try {
      await mediaApi.handleSpotifyCallback(code);
      set({ isConnected: true, isLoading: false });
      
      // Load initial data
      await get().loadPlaylists();
      await get().updatePlaybackState();
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Failed to complete Spotify auth',
      });
      throw error;
    }
  },

  disconnect: async () => {
    try {
      await mediaApi.disconnect();
      set({
        isConnected: false,
        currentTrack: null,
        isPlaying: false,
        playlists: [],
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to disconnect',
      });
      throw error;
    }
  },

  play: async (uri?: string, contextUri?: string) => {
    set({ isLoading: true, error: null });

    try {
      await mediaApi.play({ uri, contextUri });
      set({ isPlaying: true, isLoading: false });
      await get().updatePlaybackState();
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Failed to play',
      });
      throw error;
    }
  },

  pause: async () => {
    try {
      await mediaApi.pause();
      set({ isPlaying: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to pause',
      });
      throw error;
    }
  },

  resume: async () => {
    try {
      await mediaApi.resume();
      set({ isPlaying: true });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to resume',
      });
      throw error;
    }
  },

  next: async () => {
    try {
      await mediaApi.next();
      await get().updatePlaybackState();
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to skip',
      });
      throw error;
    }
  },

  previous: async () => {
    try {
      await mediaApi.previous();
      await get().updatePlaybackState();
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to go back',
      });
      throw error;
    }
  },

  setVolume: async (volume: number) => {
    try {
      await mediaApi.setVolume(volume);
      set({ volume });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to set volume',
      });
      throw error;
    }
  },

  toggleShuffle: async () => {
    const { shuffle } = get();
    try {
      await mediaApi.toggleShuffle(!shuffle);
      set({ shuffle: !shuffle });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to toggle shuffle',
      });
      throw error;
    }
  },

  setRepeat: async (mode: 'off' | 'track' | 'context') => {
    try {
      await mediaApi.setRepeat(mode);
      set({ repeat: mode });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to set repeat mode',
      });
      throw error;
    }
  },

  search: async (query: string, type = 'track,artist,album') => {
    set({ isLoading: true, error: null });

    try {
      const response = await mediaApi.search(query, type);
      set({ isLoading: false });
      return response.data;
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Search failed',
      });
      throw error;
    }
  },

  getRecommendations: async () => {
    set({ isLoading: true, error: null });

    try {
      const response = await mediaApi.getRecommendations();
      set({ isLoading: false });
      return response.data.tracks;
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Failed to get recommendations',
      });
      throw error;
    }
  },

  loadPlaylists: async () => {
    try {
      const response = await mediaApi.getPlaylists();
      set({ playlists: response.data.playlists });
    } catch (error: any) {
      console.error('Failed to load playlists:', error);
    }
  },

  updatePlaybackState: async () => {
    try {
      const response = await mediaApi.getCurrent();
      const { track, isPlaying, progress, volume, shuffle, repeat, devices } = response.data;
      
      set({
        currentTrack: track,
        isPlaying,
        progress,
        volume,
        shuffle,
        repeat,
        devices,
        isConnected: true,
      });
    } catch (error: any) {
      // Not connected or no active playback
      if (error.response?.status === 404) {
        set({ currentTrack: null, isPlaying: false });
      }
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
