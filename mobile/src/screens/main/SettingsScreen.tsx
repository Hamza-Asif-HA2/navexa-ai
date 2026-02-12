import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Slider from '@react-native-community/slider';
import { useNavigation } from '@react-navigation/native';

import { useAuthStore } from '../../store/authStore';

const SettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user, updateUser } = useAuthStore();

  // Voice Settings
  const [voiceEnabled, setVoiceEnabled] = useState(user?.settings?.voiceEnabled ?? true);
  const [speechRate, setSpeechRate] = useState(0.5);
  const [speechPitch, setSpeechPitch] = useState(1.0);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(true);

  // Navigation Settings
  const [trafficAlerts, setTrafficAlerts] = useState(true);
  const [speedWarnings, setSpeedWarnings] = useState(true);
  const [avoidTolls, setAvoidTolls] = useState(false);
  const [avoidHighways, setAvoidHighways] = useState(false);

  // Media Settings
  const [autoPlayMusic, setAutoPlayMusic] = useState(false);
  const [drivingMode, setDrivingMode] = useState(true);

  // Notifications
  const [pushNotifications, setPushNotifications] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const handleVoiceToggle = (value: boolean) => {
    setVoiceEnabled(value);
    updateUser({
      settings: {
        ...user?.settings,
        voiceEnabled: value,
      },
    } as any);
  };

  const SettingItem = ({
    icon,
    title,
    subtitle,
    value,
    onValueChange,
    showArrow,
    onPress,
  }: {
    icon: string;
    title: string;
    subtitle?: string;
    value?: boolean;
    onValueChange?: (value: boolean) => void;
    showArrow?: boolean;
    onPress?: () => void;
  }) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingIconContainer}>
        <Icon name={icon} size={22} color="#4F9DFF" />
      </View>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {onValueChange !== undefined && (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: '#3D3D54', true: '#4F9DFF' }}
          thumbColor={value ? '#FFFFFF' : '#8B8BA7'}
        />
      )}
      {showArrow && <Icon name="chevron-right" size={24} color="#8B8BA7" />}
    </TouchableOpacity>
  );

  const SliderSetting = ({
    icon,
    title,
    value,
    onValueChange,
    minimumValue,
    maximumValue,
    step,
    displayValue,
  }: {
    icon: string;
    title: string;
    value: number;
    onValueChange: (value: number) => void;
    minimumValue: number;
    maximumValue: number;
    step: number;
    displayValue: string;
  }) => (
    <View style={styles.sliderSetting}>
      <View style={styles.sliderHeader}>
        <View style={styles.settingIconContainer}>
          <Icon name={icon} size={22} color="#4F9DFF" />
        </View>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.sliderValue}>{displayValue}</Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        step={step}
        value={value}
        onSlidingComplete={onValueChange}
        minimumTrackTintColor="#4F9DFF"
        maximumTrackTintColor="#3D3D54"
        thumbTintColor="#4F9DFF"
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="close" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Voice Assistant Section */}
        <Text style={styles.sectionTitle}>Voice Assistant</Text>
        <View style={styles.section}>
          <SettingItem
            icon="microphone"
            title="Voice Control"
            subtitle="Enable voice commands"
            value={voiceEnabled}
            onValueChange={handleVoiceToggle}
          />
          <SettingItem
            icon="account-voice"
            title="Wake Word"
            subtitle="Say 'Hey Navexa' to activate"
            value={wakeWordEnabled}
            onValueChange={setWakeWordEnabled}
          />
          <SliderSetting
            icon="speedometer"
            title="Speech Rate"
            value={speechRate}
            onValueChange={setSpeechRate}
            minimumValue={0.1}
            maximumValue={1.0}
            step={0.1}
            displayValue={`${Math.round(speechRate * 100)}%`}
          />
          <SliderSetting
            icon="tune-vertical"
            title="Speech Pitch"
            value={speechPitch}
            onValueChange={setSpeechPitch}
            minimumValue={0.5}
            maximumValue={2.0}
            step={0.1}
            displayValue={speechPitch.toFixed(1)}
          />
          <SettingItem
            icon="account-tie-voice"
            title="Voice Selection"
            showArrow
            onPress={() => {}}
          />
        </View>

        {/* Navigation Section */}
        <Text style={styles.sectionTitle}>Navigation</Text>
        <View style={styles.section}>
          <SettingItem
            icon="traffic-light"
            title="Traffic Alerts"
            subtitle="Real-time traffic updates"
            value={trafficAlerts}
            onValueChange={setTrafficAlerts}
          />
          <SettingItem
            icon="speedometer-slow"
            title="Speed Warnings"
            subtitle="Alert when exceeding limit"
            value={speedWarnings}
            onValueChange={setSpeedWarnings}
          />
          <SettingItem
            icon="road-variant"
            title="Avoid Tolls"
            value={avoidTolls}
            onValueChange={setAvoidTolls}
          />
          <SettingItem
            icon="highway"
            title="Avoid Highways"
            value={avoidHighways}
            onValueChange={setAvoidHighways}
          />
          <SettingItem
            icon="map-marker-star"
            title="Saved Places"
            showArrow
            onPress={() => {}}
          />
        </View>

        {/* Media Section */}
        <Text style={styles.sectionTitle}>Media</Text>
        <View style={styles.section}>
          <SettingItem
            icon="play-circle"
            title="Auto-play Music"
            subtitle="Start playing when driving"
            value={autoPlayMusic}
            onValueChange={setAutoPlayMusic}
          />
          <SettingItem
            icon="car"
            title="Driving Mode"
            subtitle="Optimize for hands-free use"
            value={drivingMode}
            onValueChange={setDrivingMode}
          />
          <SettingItem
            icon="spotify"
            title="Spotify Account"
            showArrow
            onPress={() => {}}
          />
        </View>

        {/* Notifications Section */}
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.section}>
          <SettingItem
            icon="bell"
            title="Push Notifications"
            value={pushNotifications}
            onValueChange={setPushNotifications}
          />
          <SettingItem
            icon="volume-high"
            title="Sound Effects"
            value={soundEnabled}
            onValueChange={setSoundEnabled}
          />
        </View>

        {/* About Section */}
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.section}>
          <SettingItem
            icon="information"
            title="App Version"
            subtitle="1.0.0"
          />
          <SettingItem
            icon="file-document"
            title="Terms of Service"
            showArrow
            onPress={() => {}}
          />
          <SettingItem
            icon="shield-check"
            title="Privacy Policy"
            showArrow
            onPress={() => {}}
          />
          <SettingItem
            icon="bug"
            title="Report a Bug"
            showArrow
            onPress={() => {}}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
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
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D44',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8B8BA7',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  section: {
    backgroundColor: '#2D2D44',
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#3D3D54',
  },
  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(79, 157, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingContent: {
    flex: 1,
    marginLeft: 14,
  },
  settingTitle: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  settingSubtitle: {
    fontSize: 13,
    color: '#8B8BA7',
    marginTop: 2,
  },
  sliderSetting: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#3D3D54',
  },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sliderValue: {
    color: '#4F9DFF',
    fontSize: 14,
    fontWeight: '600',
  },
  slider: {
    width: '100%',
    height: 30,
    marginLeft: 50,
  },
});

export default SettingsScreen;
