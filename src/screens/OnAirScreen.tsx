import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// On Air - Broadcasting/Streaming screen

interface StreamSettings {
  isLive: boolean;
  title: string;
  category: string;
  platforms: string[];
  realmId?: string;
  viewerCount: number;
  quality: '720p' | '1080p' | '4k';
  recordLocally: boolean;
  enableChat: boolean;
  enableDonations: boolean;
}

interface StreamPlatform {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  connected: boolean;
  streamKey?: string;
}

const OnAirScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [settings, setSettings] = useState<StreamSettings>({
    isLive: false,
    title: '',
    category: 'Gaming',
    platforms: [],
    viewerCount: 0,
    quality: '1080p',
    recordLocally: false,
    enableChat: true,
    enableDonations: true,
  });
  const [platforms, setPlatforms] = useState<StreamPlatform[]>([
    { id: 'twitch', name: 'Twitch', icon: 'logo-twitch', connected: false },
    { id: 'youtube', name: 'YouTube', icon: 'logo-youtube', connected: false },
    { id: 'kick', name: 'Kick', icon: 'play-circle', connected: false },
    { id: 'realm', name: 'Coin Realm', icon: 'planet', connected: true },
  ]);

  const handleGoLive = () => {
    if (settings.platforms.length === 0) {
      Alert.alert('Select Platform', 'Please select at least one streaming platform');
      return;
    }
    if (!settings.title.trim()) {
      Alert.alert('Stream Title', 'Please enter a title for your stream');
      return;
    }
    setSettings({ ...settings, isLive: true });
    Alert.alert('Going Live!', `Streaming to ${settings.platforms.length} platform(s)`);
  };

  const handleStopStream = () => {
    Alert.alert(
      'Stop Stream',
      'Are you sure you want to end your stream?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'End Stream', style: 'destructive', onPress: () => setSettings({ ...settings, isLive: false }) },
      ]
    );
  };

  const togglePlatform = (platformId: string) => {
    const platform = platforms.find(p => p.id === platformId);
    if (!platform?.connected && platformId !== 'realm') {
      Alert.alert('Connect Platform', 'Connect this platform in Settings > OAuth to stream');
      return;
    }
    
    const newPlatforms = settings.platforms.includes(platformId)
      ? settings.platforms.filter(p => p !== platformId)
      : [...settings.platforms, platformId];
    setSettings({ ...settings, platforms: newPlatforms });
  };

  const renderPlatformSelector = () => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Stream To</Text>
      <View style={styles.platformGrid}>
        {platforms.map(platform => (
          <TouchableOpacity
            key={platform.id}
            style={[
              styles.platformCard,
              { 
                backgroundColor: settings.platforms.includes(platform.id) 
                  ? theme.colors.primary + '20' 
                  : theme.colors.background,
                borderColor: settings.platforms.includes(platform.id) 
                  ? theme.colors.primary 
                  : 'transparent',
              },
            ]}
            onPress={() => togglePlatform(platform.id)}
          >
            <Ionicons 
              name={platform.icon} 
              size={32} 
              color={settings.platforms.includes(platform.id) ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Text style={[
              styles.platformName, 
              { color: settings.platforms.includes(platform.id) ? theme.colors.primary : theme.colors.text }
            ]}>
              {platform.name}
            </Text>
            {platform.connected ? (
              <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            ) : (
              <Text style={[styles.connectText, { color: theme.colors.textSecondary }]}>Connect</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStreamSettings = () => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Stream Settings</Text>
      
      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>Quality</Text>
        <View style={styles.qualityButtons}>
          {(['720p', '1080p', '4k'] as const).map(quality => (
            <TouchableOpacity
              key={quality}
              style={[
                styles.qualityButton,
                { 
                  backgroundColor: settings.quality === quality 
                    ? theme.colors.primary 
                    : theme.colors.background,
                },
              ]}
              onPress={() => setSettings({ ...settings, quality })}
            >
              <Text style={[
                styles.qualityText,
                { color: settings.quality === quality ? '#fff' : theme.colors.text },
              ]}>
                {quality}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>Record Locally</Text>
        <Switch
          value={settings.recordLocally}
          onValueChange={(value) => setSettings({ ...settings, recordLocally: value })}
          trackColor={{ false: '#767577', true: theme.colors.primary + '50' }}
          thumbColor={settings.recordLocally ? theme.colors.primary : '#f4f3f4'}
        />
      </View>

      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>Enable Chat</Text>
        <Switch
          value={settings.enableChat}
          onValueChange={(value) => setSettings({ ...settings, enableChat: value })}
          trackColor={{ false: '#767577', true: theme.colors.primary + '50' }}
          thumbColor={settings.enableChat ? theme.colors.primary : '#f4f3f4'}
        />
      </View>

      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>Enable Donations</Text>
        <Switch
          value={settings.enableDonations}
          onValueChange={(value) => setSettings({ ...settings, enableDonations: value })}
          trackColor={{ false: '#767577', true: theme.colors.primary + '50' }}
          thumbColor={settings.enableDonations ? theme.colors.primary : '#f4f3f4'}
        />
      </View>
    </View>
  );

  const renderLiveStats = () => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.liveHeader}>
        <View style={styles.liveIndicator}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
        <Text style={[styles.viewerCount, { color: theme.colors.text }]}>
          <Ionicons name="eye" size={16} /> {settings.viewerCount} viewers
        </Text>
      </View>
      <Text style={[styles.streamTitle, { color: theme.colors.text }]}>{settings.title}</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>00:45:32</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Duration</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>1,234</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Peak Viewers</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>56</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Donations</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="On Air" userPYBalance={0} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Live Status */}
        {settings.isLive && renderLiveStats()}

        {/* Stream Title Input */}
        {!settings.isLive && (
          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Stream Info</Text>
            <View style={[styles.inputContainer, { backgroundColor: theme.colors.background }]}>
              <Ionicons name="text" size={20} color={theme.colors.textSecondary} />
              <View style={styles.inputWrapper}>
                <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Title</Text>
                <Text style={[styles.inputValue, { color: theme.colors.text }]}>
                  {settings.title || 'Enter stream title...'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Platform Selector */}
        {!settings.isLive && renderPlatformSelector()}

        {/* Stream Settings */}
        {!settings.isLive && renderStreamSettings()}

        {/* Go Live / Stop Button */}
        <TouchableOpacity
          style={[
            styles.goLiveButton,
            { backgroundColor: settings.isLive ? '#EF4444' : theme.colors.primary },
          ]}
          onPress={settings.isLive ? handleStopStream : handleGoLive}
        >
          <Ionicons 
            name={settings.isLive ? 'stop-circle' : 'radio'} 
            size={24} 
            color="#fff" 
          />
          <Text style={styles.goLiveText}>
            {settings.isLive ? 'End Stream' : 'Go Live'}
          </Text>
        </TouchableOpacity>

        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.surface }]}>
          <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            Stream to multiple platforms simultaneously. Donations are received directly to your wallet 
            with no platform fees. Enable recording to save streams to your Drive.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  inputWrapper: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  inputValue: {
    fontSize: 16,
  },
  platformGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  platformCard: {
    width: '47%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
  },
  platformName: {
    fontSize: 14,
    fontWeight: '500',
  },
  connectText: {
    fontSize: 12,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  settingLabel: {
    fontSize: 16,
  },
  qualityButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  qualityButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  qualityText: {
    fontSize: 14,
    fontWeight: '500',
  },
  liveHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  liveText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  viewerCount: {
    fontSize: 16,
    fontWeight: '500',
  },
  streamTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  goLiveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 16,
  },
  goLiveText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  infoCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 32,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});

export default OnAirScreen;

