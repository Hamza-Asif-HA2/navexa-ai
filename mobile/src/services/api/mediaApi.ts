import apiClient, { ApiResponse } from './apiClient';

interface PlayPayload {
  uri?: string;
  contextUri?: string;
  deviceId?: string;
  positionMs?: number;
}

interface Track {
  id: string;
  name: string;
  artist: string;
  album: string;
  albumArt?: string;
  duration: number;
  uri: string;
}

interface PlaybackState {
  track: Track | null;
  isPlaying: boolean;
  progress: number;
  volume: number;
  shuffle: boolean;
  repeat: 'off' | 'track' | 'context';
  devices: Device[];
}

interface Device {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
  volumePercent: number;
}

interface Playlist {
  id: string;
  name: string;
  imageUrl?: string;
  trackCount: number;
}

interface SearchResults {
  tracks: Track[];
  artists: any[];
  albums: any[];
  playlists: Playlist[];
}

export const mediaApi = {
  // Spotify OAuth
  initiateSpotifyAuth: () => 
    apiClient.post<ApiResponse<{ authUrl: string }>>('/media/spotify/auth'),

  handleSpotifyCallback: (code: string) => 
    apiClient.post<ApiResponse>('/media/spotify/callback', { code }),

  disconnect: () => 
    apiClient.get<ApiResponse>('/media/spotify/disconnect'),

  // Playback Control
  play: (payload?: PlayPayload) => 
    apiClient.post<ApiResponse>('/media/play', payload),

  pause: () => 
    apiClient.put<ApiResponse>('/media/pause'),

  resume: () => 
    apiClient.put<ApiResponse>('/media/resume'),

  next: () => 
    apiClient.put<ApiResponse>('/media/next'),

  previous: () => 
    apiClient.put<ApiResponse>('/media/previous'),

  setVolume: (volume: number) => 
    apiClient.put<ApiResponse>('/media/volume', { volume }),

  toggleShuffle: (state: boolean) => 
    apiClient.put<ApiResponse>('/media/shuffle', { state }),

  setRepeat: (mode: 'off' | 'track' | 'context') => 
    apiClient.put<ApiResponse>('/media/repeat', { mode }),

  // Playback State
  getCurrent: () => 
    apiClient.get<ApiResponse<PlaybackState>>('/media/current'),

  // Discovery
  search: (query: string, type = 'track,artist,album') => 
    apiClient.get<ApiResponse<SearchResults>>('/media/search', { params: { query, type } }),

  getRecommendations: (seedTracks?: string[], seedGenres?: string[]) => 
    apiClient.get<ApiResponse<{ tracks: Track[] }>>('/media/recommendations', { 
      params: { seedTracks: seedTracks?.join(','), seedGenres: seedGenres?.join(',') } 
    }),

  getPlaylists: () => 
    apiClient.get<ApiResponse<{ playlists: Playlist[] }>>('/media/playlists'),

  getDevices: () => 
    apiClient.get<ApiResponse<{ devices: Device[] }>>('/media/devices'),
};
