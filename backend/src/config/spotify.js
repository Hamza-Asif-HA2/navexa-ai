const { environment } = require('./environment');

// Spotify OAuth configuration
const spotifyConfig = {
  clientId: environment.spotifyClientId,
  clientSecret: environment.spotifyClientSecret,
  redirectUri: environment.spotifyRedirectUri,
  scopes: [
    'user-read-private',
    'user-read-email',
    'user-read-playback-state',
    'user-modify-playback-state',
    'user-read-currently-playing',
    'playlist-read-private',
    'playlist-read-collaborative',
    'user-library-read',
    'streaming',
    'app-remote-control',
  ].join(' '),
  authUrl: 'https://accounts.spotify.com/authorize',
  tokenUrl: 'https://accounts.spotify.com/api/token',
  apiBaseUrl: 'https://api.spotify.com/v1',
};

// Generate Spotify authorization URL
const getSpotifyAuthUrl = (state) => {
  const params = new URLSearchParams({
    client_id: spotifyConfig.clientId,
    response_type: 'code',
    redirect_uri: spotifyConfig.redirectUri,
    scope: spotifyConfig.scopes,
    state: state,
    show_dialog: 'true',
  });

  return `${spotifyConfig.authUrl}?${params.toString()}`;
};

// Check if Spotify is configured
const isSpotifyConfigured = () => {
  return !!(spotifyConfig.clientId && spotifyConfig.clientSecret);
};

module.exports = {
  spotifyConfig,
  getSpotifyAuthUrl,
  isSpotifyConfigured,
};
