import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useNavigation } from '@react-navigation/native';
import NotificationSettings from '../components/NotificationSettings';
import GuildService from '../services/GuildService';
import FriendsService from '../services/FriendsService';
import PlayratService from '../services/PlayratService';
import DiscordVoiceService from '../services/DiscordVoiceService';
import DownloadsSection from '../components/DownloadsSection';
import ShareButton from '../components/ShareButton';

const SettingsScreen: React.FC = () => {
  const { theme, isDark, toggleTheme, setTheme } = useTheme();
  const { currentLanguage, setLanguage, getAvailableLanguages } = useLanguage();
  const navigation = useNavigation();
  const [skipAdverts, setSkipAdverts] = useState(false);
  const [guildStatus, setGuildStatus] = useState<any>(null);
  const [friendsStats, setFriendsStats] = useState<any>(null);
  const [playratBreakdown, setPlayratBreakdown] = useState<any>(null);
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  const [discordVoiceConnected, setDiscordVoiceConnected] = useState(false);
  const [showDiscordFeatures, setShowDiscordFeatures] = useState(false);

  useEffect(() => {
    loadSettings();
    loadStats();
  }, []);

  const loadSettings = async () => {
    try {
      // Load skip adverts setting from AsyncStorage
      // This would be implemented based on your existing settings system
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadStats = async () => {
    try {
      // Load guild status
      const guildService = GuildService.getInstance();
      const guildData = await guildService.getGuildStatus();
      setGuildStatus(guildData);

      // Load friends stats
      const friendsService = FriendsService.getInstance();
      const friendsData = await friendsService.getFriendsStats();
      setFriendsStats(friendsData);

      // Load playrat breakdown
      const playratService = PlayratService.getInstance();
      const playratData = await playratService.getPlayratBreakdown();
      setPlayratBreakdown(playratData);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleSkipAdvertsToggle = (value: boolean) => {
    setSkipAdverts(value);
    // Save to AsyncStorage
  };

  const handleDiscordVoiceCall = async () => {
    try {
      const voiceService = DiscordVoiceService;
      const success = await voiceService.startVideoCall('channel_id', 'guild_id'); // Using video call for generic voice
      if (success) {
        setDiscordVoiceConnected(true);
        Alert.alert('Success', 'Connected to Discord voice channel!');
      } else {
        Alert.alert('Error', 'Failed to connect to Discord voice channel');
      }
    } catch (error) {
      Alert.alert('Error', 'Discord voice service not available');
    }
  };

  const handleDiscordScreenShare = async () => {
    try {
      const voiceService = DiscordVoiceService;
      const success = await voiceService.startVoiceCallWithScreenShare('channel_id', 'guild_id');
      if (success) {
        Alert.alert('Success', 'Started screen sharing!');
      } else {
        Alert.alert('Error', 'Failed to start screen sharing');
      }
    } catch (error) {
      Alert.alert('Error', 'Screen sharing not available');
    }
  };

  const handleDiscordVideoCall = async () => {
    try {
      const voiceService = DiscordVoiceService;
      const success = await voiceService.startVideoCall('channel_id', 'guild_id');
      if (success) {
        Alert.alert('Success', 'Started video call!');
      } else {
        Alert.alert('Error', 'Failed to start video call');
      }
    } catch (error) {
      Alert.alert('Error', 'Video calling not available');
    }
  };

  const handleToggleDiscordFeatures = () => {
    setShowDiscordFeatures(!showDiscordFeatures);
  };

  const handleOpenDiscord = () => {
    Alert.alert('Discord', 'Opening Discord...');
  };

  const handleOpenTelegram = () => {
    Alert.alert('Telegram', 'Opening Telegram...');
  };

  const handleOpenTwitter = () => {
    Alert.alert('Twitter', 'Opening Twitter...');
  };

  const handleResetGuild = () => {
    Alert.alert(
      'Reset Guild Status',
      'Are you sure you want to reset all guild rewards and status? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: () => console.log('Reset guild') }
      ]
    );
  };

  const handleClearFriends = () => {
    Alert.alert(
      'Clear Friends List',
      'Are you sure you want to remove all friends from your list? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: () => console.log('Clear friends') }
      ]
    );
  };

  const renderSettingItem = (
    title: string,
    description: string,
    onPress: () => void,
    icon: string,
    rightElement?: React.ReactNode
  ) => (
    <TouchableOpacity
      style={[styles.settingItem, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
    >
      <View style={styles.settingLeft}>
        <Ionicons name={icon as any} size={24} color={theme.colors.primary} />
        <View style={styles.settingText}>
          <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
            {title}
          </Text>
          <Text style={[styles.settingSubtitle, { color: theme.colors.textSecondary }]}>
            {description}
          </Text>
        </View>
      </View>
      {rightElement || (
        <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
      )}
    </TouchableOpacity>
  );

  const renderSwitchItem = (
    title: string,
    description: string,
    value: boolean,
    onValueChange: (value: boolean) => void,
    icon: string
  ) => (
    <View style={[styles.settingItem, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.settingLeft}>
        <Ionicons name={icon as any} size={24} color={theme.colors.primary} />
        <View style={styles.settingText}>
          <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
            {title}
          </Text>
          <Text style={[styles.settingSubtitle, { color: theme.colors.textSecondary }]}>
            {description}
          </Text>
        </View>
      </View>
      <View style={[styles.switch, { backgroundColor: value ? theme.colors.primary : '#ccc' }]}>
        <View style={[styles.switchThumb, { backgroundColor: '#fff' }]} />
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Settings
          </Text>
          <View style={styles.headerRight}>
            <ShareButton
              theme={theme}
              size="small"
              style={styles.headerButton}
              onShare={(platform, success) => {
                if (success) {
                  Alert.alert('Success', `Shared on ${platform}!`);
                }
              }}
            />
          </View>
        </View>

        {/* Language Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Language
          </Text>
          
          <View style={[styles.languageSelector, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.currentLanguage, { color: theme.colors.text }]}>
              {currentLanguage}
            </Text>
            <View style={styles.languageGrid}>
              {getAvailableLanguages().map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.languageOption,
                    { backgroundColor: currentLanguage === lang.name ? theme.colors.primary : 'transparent' }
                  ]}
                  onPress={() => setLanguage(lang.name)}
                >
                  <Text style={styles.languageFlag}>{lang.flag}</Text>
                  <Text style={[styles.languageCode, { color: theme.colors.text }]}>
                    {lang.code}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Theme Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Appearance
          </Text>
          
          <View style={[styles.themeOptions, { backgroundColor: theme.colors.surface }]}>
            <TouchableOpacity
              style={[
                styles.themeOption,
                { backgroundColor: !isDark ? theme.colors.primary : 'transparent' }
              ]}
              onPress={() => setTheme('light')}
            >
              <Ionicons name="sunny" size={20} color={theme.colors.text} />
              <Text style={[styles.themeOptionText, { color: theme.colors.text }]}>
                Light
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.themeOption,
                { backgroundColor: isDark ? theme.colors.primary : 'transparent' }
              ]}
              onPress={() => setTheme('dark')}
            >
              <Ionicons name="moon" size={20} color={theme.colors.text} />
              <Text style={[styles.themeOptionText, { color: theme.colors.text }]}>
                Dark
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Discord Features Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Discord Features
          </Text>
          
          <TouchableOpacity
            style={[styles.settingItem, { backgroundColor: theme.colors.surface }]}
            onPress={handleToggleDiscordFeatures}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="logo-discord" size={24} color="#5865F2" />
              <View style={styles.settingText}>
                <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                  Voice & Video Features
                </Text>
                <Text style={[styles.settingSubtitle, { color: theme.colors.textSecondary }]}>
                  Voice calls, screen sharing, and video calls
                </Text>
              </View>
            </View>
            <Ionicons 
              name={showDiscordFeatures ? "chevron-down" : "chevron-forward"} 
              size={20} 
              color={theme.colors.textSecondary} 
            />
          </TouchableOpacity>

          {showDiscordFeatures && (
            <View style={[styles.discordFeaturesContainer, { backgroundColor: theme.colors.surface }]}>
              {renderSettingItem(
                'Voice Call',
                'Start a voice call with Discord',
                handleDiscordVoiceCall,
                'mic'
              )}

              {renderSettingItem(
                'Screen Share',
                'Share your screen with Discord',
                handleDiscordScreenShare,
                'desktop'
              )}

              {renderSettingItem(
                'Video Call',
                'Start a video call with Discord',
                handleDiscordVideoCall,
                'videocam'
              )}

              {discordVoiceConnected && (
                <View style={[styles.connectionStatus, { backgroundColor: '#4CAF50' }]}>
                  <Ionicons name="checkmark-circle" size={16} color="#fff" />
                  <Text style={styles.connectionStatusText}>Connected to Discord Voice</Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Downloads Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Downloads
          </Text>
          <DownloadsSection theme={theme} isCompact={true} />
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            App Information
          </Text>
          
          <View style={[styles.infoCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
              Version: 1.0.0
            </Text>
            <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
              Build: 2024.01.01
            </Text>
            <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
              Platform: React Native
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Notification Settings Modal */}
      <NotificationSettings
        visible={showNotificationSettings}
        onClose={() => setShowNotificationSettings(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerButton: {
    padding: 8,
    borderRadius: 8,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    marginLeft: 12,
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    lineHeight: 18,
  },
  themeOptions: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginTop: 8,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
  },
  themeOptionText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  languageSelector: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  currentLanguage: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  languageOption: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    marginVertical: 4,
    borderRadius: 8,
    minWidth: 50,
  },
  languageFlag: {
    fontSize: 20,
    marginBottom: 4,
  },
  languageCode: {
    fontSize: 10,
    fontWeight: '600',
  },
  discordFeaturesContainer: {
    marginTop: 10,
    padding: 15,
    borderRadius: 12,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  connectionStatusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  infoCard: {
    padding: 16,
    borderRadius: 12,
  },
  infoText: {
    fontSize: 14,
    marginBottom: 4,
  },
  switch: {
    width: 50,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  switchThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignSelf: 'flex-end',
  },
});

export default SettingsScreen;