const axios = require('axios');
const { spotifyConfig, getSpotifyAuthUrl, isSpotifyConfigured } = require('../config/spotify');
const logger = require('../utils/logger');

class SpotifyService {
  constructor() {
    this.isConfigured = isSpotifyConfigured();
    if (!this.isConfigured) {
      logger.warn('Spotify API not configured. Media features will be limited.');
    }
  }

  /**
   * Initialize OAuth flow
   */
  initiateAuth(state) {
    if (!this.isConfigured) {
      throw new Error('Spotify service not configured');
    }
    return { authUrl: getSpotifyAuthUrl(state) };
  }

  /**
   * Handle OAuth callback
   */
  async handleCallback(code) {
    if (!this.isConfigured) {
      throw new Error('Spotify service not configured');
    }

    try {
      const response = await axios.post(
        spotifyConfig.tokenUrl,
        new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: spotifyConfig.redirectUri,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${Buffer.from(
              `${spotifyConfig.clientId}:${spotifyConfig.clientSecret}`
            ).toString('base64')}`,
          },
        }
      );

      const { access_token, refresh_token, expires_in } = response.data;
      
      return {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresIn: expires_in,
        expiresAt: new Date(Date.now() + expires_in * 1000),
      };
    } catch (error) {
      logger.error('Spotify OAuth callback error:', error);
      throw new Error('Failed to exchange authorization code');
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken) {
    if (!this.isConfigured) {
      throw new Error('Spotify service not configured');
    }

    try {
      const response = await axios.post(
        spotifyConfig.tokenUrl,
        new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${Buffer.from(
              `${spotifyConfig.clientId}:${spotifyConfig.clientSecret}`
            ).toString('base64')}`,
          },
        }
      );

      const { access_token, expires_in } = response.data;
      
      return {
        accessToken: access_token,
        expiresIn: expires_in,
        expiresAt: new Date(Date.now() + expires_in * 1000),
      };
    } catch (error) {
      logger.error('Spotify token refresh error:', error);
      throw new Error('Failed to refresh access token');
    }
  }

  /**
   * Make authenticated API request
   */
  async makeRequest(accessToken, method, endpoint, data = null) {
    try {
      const config = {
        method,
        url: `${spotifyConfig.apiBaseUrl}${endpoint}`,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      };

      if (data && (method === 'POST' || method === 'PUT')) {
        config.data = data;
      }

      const response = await axios(config);
      return response.data;
    } catch (error) {
      logger.error(`Spotify API error (${endpoint}):`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Search Spotify catalog
   */
  async search(accessToken, query, type = 'track', limit = 20) {
    const types = Array.isArray(type) ? type.join(',') : type;
    const results = await this.makeRequest(
      accessToken,
      'GET',
      `/search?q=${encodeURIComponent(query)}&type=${types}&limit=${limit}`
    );

    return {
      tracks: results.tracks?.items.map(this.formatTrack) || [],
      albums: results.albums?.items.map(this.formatAlbum) || [],
      artists: results.artists?.items.map(this.formatArtist) || [],
      playlists: results.playlists?.items.map(this.formatPlaylist) || [],
    };
  }

  /**
   * Get user's available devices
   */
  async getDevices(accessToken) {
    const result = await this.makeRequest(accessToken, 'GET', '/me/player/devices');
    return {
      devices: result.devices.map(device => ({
        id: device.id,
        name: device.name,
        type: device.type,
        isActive: device.is_active,
        isRestricted: device.is_restricted,
        volumePercent: device.volume_percent,
      })),
    };
  }

  /**
   * Start or resume playback
   */
  async startPlayback(accessToken, options = {}) {
    const { trackId, playlistId, albumId, deviceId, position } = options;
    
    let body = {};
    
    if (trackId) {
      body.uris = [`spotify:track:${trackId}`];
    } else if (playlistId) {
      body.context_uri = `spotify:playlist:${playlistId}`;
    } else if (albumId) {
      body.context_uri = `spotify:album:${albumId}`;
    }

    if (position !== undefined) {
      body.position_ms = position;
    }

    const endpoint = deviceId ? `/me/player/play?device_id=${deviceId}` : '/me/player/play';
    
    await this.makeRequest(accessToken, 'PUT', endpoint, body);
    return { success: true };
  }

  /**
   * Pause playback
   */
  async pausePlayback(accessToken, deviceId = null) {
    const endpoint = deviceId ? `/me/player/pause?device_id=${deviceId}` : '/me/player/pause';
    await this.makeRequest(accessToken, 'PUT', endpoint);
    return { success: true };
  }

  /**
   * Skip to next track
   */
  async nextTrack(accessToken, deviceId = null) {
    const endpoint = deviceId ? `/me/player/next?device_id=${deviceId}` : '/me/player/next';
    await this.makeRequest(accessToken, 'POST', endpoint);
    return { success: true };
  }

  /**
   * Skip to previous track
   */
  async previousTrack(accessToken, deviceId = null) {
    const endpoint = deviceId ? `/me/player/previous?device_id=${deviceId}` : '/me/player/previous';
    await this.makeRequest(accessToken, 'POST', endpoint);
    return { success: true };
  }

  /**
   * Set volume
   */
  async setVolume(accessToken, volumePercent, deviceId = null) {
    const volume = Math.max(0, Math.min(100, volumePercent));
    const endpoint = deviceId
      ? `/me/player/volume?volume_percent=${volume}&device_id=${deviceId}`
      : `/me/player/volume?volume_percent=${volume}`;
    await this.makeRequest(accessToken, 'PUT', endpoint);
    return { volume };
  }

  /**
   * Seek to position
   */
  async seekToPosition(accessToken, positionMs, deviceId = null) {
    const endpoint = deviceId
      ? `/me/player/seek?position_ms=${positionMs}&device_id=${deviceId}`
      : `/me/player/seek?position_ms=${positionMs}`;
    await this.makeRequest(accessToken, 'PUT', endpoint);
    return { success: true };
  }

  /**
   * Toggle shuffle
   */
  async setShuffle(accessToken, state, deviceId = null) {
    const endpoint = deviceId
      ? `/me/player/shuffle?state=${state}&device_id=${deviceId}`
      : `/me/player/shuffle?state=${state}`;
    await this.makeRequest(accessToken, 'PUT', endpoint);
    return { shuffle: state };
  }

  /**
   * Set repeat mode
   */
  async setRepeat(accessToken, state, deviceId = null) {
    // state: 'track', 'context', or 'off'
    const endpoint = deviceId
      ? `/me/player/repeat?state=${state}&device_id=${deviceId}`
      : `/me/player/repeat?state=${state}`;
    await this.makeRequest(accessToken, 'PUT', endpoint);
    return { repeat: state };
  }

  /**
   * Get current playback state
   */
  async getCurrentPlayback(accessToken) {
    try {
      const result = await this.makeRequest(accessToken, 'GET', '/me/player');
      
      if (!result) {
        return { isPlaying: false, track: null };
      }

      return {
        isPlaying: result.is_playing,
        track: result.item ? this.formatTrack(result.item) : null,
        progressMs: result.progress_ms,
        device: result.device ? {
          id: result.device.id,
          name: result.device.name,
          type: result.device.type,
          volumePercent: result.device.volume_percent,
        } : null,
        shuffle: result.shuffle_state,
        repeat: result.repeat_state,
        context: result.context ? {
          type: result.context.type,
          uri: result.context.uri,
        } : null,
      };
    } catch (error) {
      if (error.response?.status === 204) {
        return { isPlaying: false, track: null };
      }
      throw error;
    }
  }

  /**
   * Get currently playing track
   */
  async getCurrentlyPlaying(accessToken) {
    try {
      const result = await this.makeRequest(accessToken, 'GET', '/me/player/currently-playing');
      
      if (!result || !result.item) {
        return { track: null, isPlaying: false };
      }

      return {
        track: this.formatTrack(result.item),
        isPlaying: result.is_playing,
        progressMs: result.progress_ms,
      };
    } catch (error) {
      if (error.response?.status === 204) {
        return { track: null, isPlaying: false };
      }
      throw error;
    }
  }

  /**
   * Get recommendations
   */
  async getRecommendations(accessToken, options = {}) {
    const { seedTracks = [], seedArtists = [], seedGenres = [], limit = 20 } = options;
    
    const params = new URLSearchParams();
    params.append('limit', limit);
    
    if (seedTracks.length > 0) {
      params.append('seed_tracks', seedTracks.slice(0, 5).join(','));
    }
    if (seedArtists.length > 0) {
      params.append('seed_artists', seedArtists.slice(0, 5).join(','));
    }
    if (seedGenres.length > 0) {
      params.append('seed_genres', seedGenres.slice(0, 5).join(','));
    }

    const result = await this.makeRequest(
      accessToken,
      'GET',
      `/recommendations?${params.toString()}`
    );

    return {
      tracks: result.tracks.map(this.formatTrack),
    };
  }

  /**
   * Get user's playlists
   */
  async getUserPlaylists(accessToken, limit = 50) {
    const result = await this.makeRequest(
      accessToken,
      'GET',
      `/me/playlists?limit=${limit}`
    );

    return {
      playlists: result.items.map(this.formatPlaylist),
    };
  }

  /**
   * Get user profile
   */
  async getUserProfile(accessToken) {
    const result = await this.makeRequest(accessToken, 'GET', '/me');
    return {
      id: result.id,
      displayName: result.display_name,
      email: result.email,
      images: result.images,
      country: result.country,
      product: result.product,
    };
  }

  /**
   * Format track data
   */
  formatTrack(track) {
    return {
      id: track.id,
      uri: track.uri,
      name: track.name,
      artistName: track.artists.map(a => a.name).join(', '),
      artistId: track.artists[0]?.id,
      albumName: track.album?.name,
      albumId: track.album?.id,
      albumArt: track.album?.images?.[0]?.url,
      duration: track.duration_ms,
      previewUrl: track.preview_url,
      explicit: track.explicit,
      popularity: track.popularity,
    };
  }

  /**
   * Format album data
   */
  formatAlbum(album) {
    return {
      id: album.id,
      uri: album.uri,
      name: album.name,
      artistName: album.artists.map(a => a.name).join(', '),
      artistId: album.artists[0]?.id,
      images: album.images,
      releaseDate: album.release_date,
      totalTracks: album.total_tracks,
    };
  }

  /**
   * Format artist data
   */
  formatArtist(artist) {
    return {
      id: artist.id,
      uri: artist.uri,
      name: artist.name,
      images: artist.images,
      genres: artist.genres,
      popularity: artist.popularity,
      followers: artist.followers?.total,
    };
  }

  /**
   * Format playlist data
   */
  formatPlaylist(playlist) {
    return {
      id: playlist.id,
      uri: playlist.uri,
      name: playlist.name,
      description: playlist.description,
      images: playlist.images,
      owner: playlist.owner?.display_name,
      totalTracks: playlist.tracks?.total,
      isPublic: playlist.public,
    };
  }
}

// Export singleton instance
module.exports = new SpotifyService();
