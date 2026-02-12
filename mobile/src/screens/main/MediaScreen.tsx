import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  FlatList,
  ActivityIndicator,
  Dimensions,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import Slider from '@react-native-community/slider';

import { useMediaStore, Track, Playlist } from '../../store/mediaStore';

const { width } = Dimensions.get('window');

const MediaScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [activeTab, setActiveTab] = useState<'player' | 'playlists' | 'search'>('player');

  const {
    isConnected,
    isPlaying,
    currentTrack,
    progress,
    volume,
    shuffle,
    repeat,
    playlists,
    isLoading,
    error,
    connectSpotify,
    play,
    pause,
    resume,
    next,
    previous,
    setVolume,
    toggleShuffle,
    setRepeat,
    search,
    getRecommendations,
    loadPlaylists,
    updatePlaybackState,
    clearError,
  } = useMediaStore();

  // Update playback state periodically
  useEffect(() => {
    if (isConnected) {
      const interval = setInterval(() => {
        updatePlaybackState();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [isConnected]);

  useEffect(() => {
    if (isConnected) {
      loadPlaylists();
    }
  }, [isConnected]);

  const handleConnect = async () => {
    try {
      const authUrl = await connectSpotify();
      // Open Spotify auth in browser
      await Linking.openURL(authUrl);
    } catch (err) {
      console.error('Connect error:', err);
    }
  };

  const handleSearch = async () => {
    if (searchQuery.trim().length < 2) return;

    try {
      const results = await search(searchQuery);
      setSearchResults(results.tracks || []);
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const handlePlayTrack = async (track: Track) => {
    try {
      await play(track.uri);
    } catch (err) {
      console.error('Play error:', err);
    }
  };

  const formatTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getRepeatIcon = () => {
    switch (repeat) {
      case 'track':
        return 'repeat-once';
      case 'context':
        return 'repeat';
      default:
        return 'repeat-off';
    }
  };

  const cycleRepeat = async () => {
    const modes: ('off' | 'context' | 'track')[] = ['off', 'context', 'track'];
    const currentIndex = modes.indexOf(repeat);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    await setRepeat(nextMode);
  };

  // Not connected view
  if (!isConnected) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.connectContainer}>
          <Icon name="spotify" size={80} color="#1DB954" />
          <Text style={styles.connectTitle}>Connect Spotify</Text>
          <Text style={styles.connectSubtitle}>
            Link your Spotify account to control music while driving
          </Text>
          <TouchableOpacity onPress={handleConnect} activeOpacity={0.8}>
            <LinearGradient
              colors={['#1DB954', '#1ED760']}
              style={styles.connectButton}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Icon name="spotify" size={24} color="#FFFFFF" />
                  <Text style={styles.connectButtonText}>Connect with Spotify</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Music</Text>
        <TouchableOpacity onPress={() => setShowSearch(!showSearch)}>
          <Icon name="magnify" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      {showSearch && (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search songs, artists..."
            placeholderTextColor="#8B8BA7"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
          />
        </View>
      )}

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {['player', 'playlists', 'search'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab as any)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Player Tab */}
      {activeTab === 'player' && (
        <View style={styles.playerContainer}>
          {currentTrack ? (
            <>
              {/* Album Art */}
              <View style={styles.albumArtContainer}>
                {currentTrack.albumArt ? (
                  <Image
                    source={{ uri: currentTrack.albumArt }}
                    style={styles.albumArt}
                  />
                ) : (
                  <View style={[styles.albumArt, styles.albumArtPlaceholder]}>
                    <Icon name="music" size={80} color="#8B8BA7" />
                  </View>
                )}
              </View>

              {/* Track Info */}
              <View style={styles.trackInfo}>
                <Text style={styles.trackName} numberOfLines={1}>
                  {currentTrack.name}
                </Text>
                <Text style={styles.artistName} numberOfLines={1}>
                  {currentTrack.artist}
                </Text>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressContainer}>
                <Slider
                  style={styles.progressSlider}
                  minimumValue={0}
                  maximumValue={currentTrack.duration}
                  value={progress}
                  minimumTrackTintColor="#4F9DFF"
                  maximumTrackTintColor="#2D2D44"
                  thumbTintColor="#4F9DFF"
                />
                <View style={styles.progressTimes}>
                  <Text style={styles.progressTime}>{formatTime(progress)}</Text>
                  <Text style={styles.progressTime}>{formatTime(currentTrack.duration)}</Text>
                </View>
              </View>

              {/* Controls */}
              <View style={styles.controls}>
                <TouchableOpacity onPress={toggleShuffle}>
                  <Icon
                    name={shuffle ? 'shuffle' : 'shuffle-disabled'}
                    size={24}
                    color={shuffle ? '#4F9DFF' : '#8B8BA7'}
                  />
                </TouchableOpacity>
                <TouchableOpacity onPress={previous}>
                  <Icon name="skip-previous" size={40} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => isPlaying ? pause() : resume()}
                  style={styles.playButton}
                >
                  <LinearGradient
                    colors={['#4F9DFF', '#6366F1']}
                    style={styles.playButtonGradient}
                  >
                    <Icon
                      name={isPlaying ? 'pause' : 'play'}
                      size={36}
                      color="#FFFFFF"
                    />
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity onPress={next}>
                  <Icon name="skip-next" size={40} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={cycleRepeat}>
                  <Icon
                    name={getRepeatIcon()}
                    size={24}
                    color={repeat !== 'off' ? '#4F9DFF' : '#8B8BA7'}
                  />
                </TouchableOpacity>
              </View>

              {/* Volume */}
              <View style={styles.volumeContainer}>
                <Icon name="volume-low" size={20} color="#8B8BA7" />
                <Slider
                  style={styles.volumeSlider}
                  minimumValue={0}
                  maximumValue={100}
                  value={volume}
                  onSlidingComplete={(value) => setVolume(value)}
                  minimumTrackTintColor="#4F9DFF"
                  maximumTrackTintColor="#2D2D44"
                  thumbTintColor="#4F9DFF"
                />
                <Icon name="volume-high" size={20} color="#8B8BA7" />
              </View>
            </>
          ) : (
            <View style={styles.noTrackContainer}>
              <Icon name="music-off" size={60} color="#8B8BA7" />
              <Text style={styles.noTrackText}>No track playing</Text>
              <Text style={styles.noTrackSubtext}>Search for music or select a playlist</Text>
            </View>
          )}
        </View>
      )}

      {/* Playlists Tab */}
      {activeTab === 'playlists' && (
        <FlatList
          data={playlists}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.playlistsContainer}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.playlistItem}>
              {item.imageUrl ? (
                <Image source={{ uri: item.imageUrl }} style={styles.playlistImage} />
              ) : (
                <View style={[styles.playlistImage, styles.playlistImagePlaceholder]}>
                  <Icon name="playlist-music" size={24} color="#8B8BA7" />
                </View>
              )}
              <View style={styles.playlistInfo}>
                <Text style={styles.playlistName}>{item.name}</Text>
                <Text style={styles.playlistTracks}>{item.trackCount} tracks</Text>
              </View>
              <Icon name="play-circle" size={32} color="#4F9DFF" />
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="playlist-music" size={60} color="#8B8BA7" />
              <Text style={styles.emptyText}>No playlists found</Text>
            </View>
          }
        />
      )}

      {/* Search Tab */}
      {activeTab === 'search' && (
        <>
          <View style={styles.searchTabContainer}>
            <TextInput
              style={styles.searchTabInput}
              placeholder="Search songs, artists, albums..."
              placeholderTextColor="#8B8BA7"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
            />
            <TouchableOpacity onPress={handleSearch} style={styles.searchButton}>
              <Icon name="magnify" size={24} color="#4F9DFF" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.searchResultsContainer}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.searchResultItem}
                onPress={() => handlePlayTrack(item)}
              >
                {item.albumArt ? (
                  <Image source={{ uri: item.albumArt }} style={styles.searchResultImage} />
                ) : (
                  <View style={[styles.searchResultImage, styles.searchResultImagePlaceholder]}>
                    <Icon name="music" size={20} color="#8B8BA7" />
                  </View>
                )}
                <View style={styles.searchResultInfo}>
                  <Text style={styles.searchResultName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.searchResultArtist} numberOfLines={1}>{item.artist}</Text>
                </View>
                <Icon name="play" size={24} color="#8B8BA7" />
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              searchQuery.length > 0 ? (
                <View style={styles.emptyContainer}>
                  <Icon name="magnify" size={60} color="#8B8BA7" />
                  <Text style={styles.emptyText}>No results found</Text>
                </View>
              ) : (
                <View style={styles.emptyContainer}>
                  <Icon name="music-box-outline" size={60} color="#8B8BA7" />
                  <Text style={styles.emptyText}>Search for your favorite music</Text>
                </View>
              )
            }
          />
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A2E',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchInput: {
    backgroundColor: '#2D2D44',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: '#2D2D44',
  },
  activeTab: {
    backgroundColor: '#4F9DFF',
  },
  tabText: {
    color: '#8B8BA7',
    fontSize: 14,
    fontWeight: '500',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  playerContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  albumArtContainer: {
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  albumArt: {
    width: width - 80,
    height: width - 80,
    borderRadius: 16,
  },
  albumArtPlaceholder: {
    backgroundColor: '#2D2D44',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackInfo: {
    alignItems: 'center',
    marginTop: 24,
    width: '100%',
  },
  trackName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  artistName: {
    fontSize: 16,
    color: '#8B8BA7',
    marginTop: 4,
  },
  progressContainer: {
    width: '100%',
    marginTop: 24,
  },
  progressSlider: {
    width: '100%',
    height: 40,
  },
  progressTimes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -8,
  },
  progressTime: {
    color: '#8B8BA7',
    fontSize: 12,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 16,
    paddingHorizontal: 20,
  },
  playButton: {
    marginHorizontal: 20,
  },
  playButtonGradient: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  volumeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 24,
    paddingHorizontal: 10,
  },
  volumeSlider: {
    flex: 1,
    marginHorizontal: 10,
  },
  noTrackContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noTrackText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  noTrackSubtext: {
    color: '#8B8BA7',
    fontSize: 14,
    marginTop: 8,
  },
  connectContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  connectTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 24,
  },
  connectSubtitle: {
    fontSize: 16,
    color: '#8B8BA7',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
    gap: 10,
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  playlistsContainer: {
    paddingHorizontal: 20,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D44',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  playlistImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
  },
  playlistImagePlaceholder: {
    backgroundColor: '#3D3D54',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playlistInfo: {
    flex: 1,
    marginLeft: 12,
  },
  playlistName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  playlistTracks: {
    color: '#8B8BA7',
    fontSize: 13,
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    color: '#8B8BA7',
    fontSize: 16,
    marginTop: 16,
  },
  searchTabContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchTabInput: {
    flex: 1,
    backgroundColor: '#2D2D44',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
  searchButton: {
    marginLeft: 12,
    padding: 12,
    backgroundColor: '#2D2D44',
    borderRadius: 12,
  },
  searchResultsContainer: {
    paddingHorizontal: 20,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D44',
  },
  searchResultImage: {
    width: 48,
    height: 48,
    borderRadius: 4,
  },
  searchResultImagePlaceholder: {
    backgroundColor: '#2D2D44',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchResultInfo: {
    flex: 1,
    marginLeft: 12,
  },
  searchResultName: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  searchResultArtist: {
    color: '#8B8BA7',
    fontSize: 13,
    marginTop: 2,
  },
});

export default MediaScreen;
