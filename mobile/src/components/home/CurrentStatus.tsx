import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { Track } from '../../store/mediaStore';

interface CurrentStatusProps {
  isNavigating: boolean;
  destination?: string;
  isPlaying: boolean;
  currentTrack: Track | null;
}

const CurrentStatus: React.FC<CurrentStatusProps> = ({
  isNavigating,
  destination,
  isPlaying,
  currentTrack,
}) => {
  const hasActiveStatus = isNavigating || isPlaying;

  if (!hasActiveStatus) {
    return (
      <View style={styles.emptyContainer}>
        <LinearGradient
          colors={['#2D2D44', '#1A1A2E']}
          style={styles.emptyCard}
        >
          <Icon name="car-connected" size={40} color="#4F9DFF" />
          <Text style={styles.emptyTitle}>Ready to assist</Text>
          <Text style={styles.emptySubtitle}>
            Tap the microphone to start, or say "Hey Navexa"
          </Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Navigation Status */}
      {isNavigating && destination && (
        <TouchableOpacity style={styles.statusCard} activeOpacity={0.8}>
          <LinearGradient
            colors={['#4F9DFF', '#6366F1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.statusGradient}
          >
            <View style={styles.statusIconContainer}>
              <Icon name="navigation" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.statusContent}>
              <Text style={styles.statusLabel}>Navigating to</Text>
              <Text style={styles.statusValue} numberOfLines={1}>
                {destination}
              </Text>
            </View>
            <Icon name="chevron-right" size={24} color="rgba(255,255,255,0.7)" />
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Media Status */}
      {isPlaying && currentTrack && (
        <TouchableOpacity
          style={[styles.statusCard, isNavigating && styles.statusCardSecondary]}
          activeOpacity={0.8}
        >
          <View style={styles.mediaCard}>
            <View style={styles.statusIconContainer}>
              <Icon name="music" size={24} color="#4F9DFF" />
            </View>
            <View style={styles.statusContent}>
              <Text style={styles.statusLabel}>Now Playing</Text>
              <Text style={styles.statusValue} numberOfLines={1}>
                {currentTrack.name}
              </Text>
              <Text style={styles.statusSubvalue} numberOfLines={1}>
                {currentTrack.artist}
              </Text>
            </View>
            <TouchableOpacity style={styles.pauseButton}>
              <Icon name="pause" size={20} color="#4F9DFF" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  emptyContainer: {
    marginBottom: 24,
  },
  emptyCard: {
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#8B8BA7',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  statusCard: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  statusCardSecondary: {
    marginBottom: 0,
  },
  statusGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  mediaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#2D2D44',
    borderRadius: 16,
  },
  statusIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusContent: {
    flex: 1,
    marginLeft: 14,
  },
  statusLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 2,
  },
  statusSubvalue: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
  },
  pauseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(79, 157, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default CurrentStatus;
