import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  Linking,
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
      const guildService = GuildService.getInstance();
      const friendsService = FriendsService.getInstance();
      const playratService = PlayratService.getInstance();

      const [guild, friends, playrat] = await Promise.all([
        guildService.getGuildStatus(),
        friendsService.getFriendsStats(),
        playratService.getPlayratBreakdown()
      ]);

      setGuildStatus(guild);
      setFriendsStats(friends);
      setPlayratBreakdown(playrat);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleSkipAdvertsToggle = (value: boolean) => {
    setSkipAdverts(value);
    // Save to AsyncStorage
    // This would be implemented based on your existing settings system
  };

  const handleThemeToggle = () => {
    toggleTheme();
  };

  const handleThemeSelect = (themeType: 'light' | 'dark') => {
    setTheme(themeType);
  };

  const handleResetGuild = () => {
    Alert.alert(
      'Reset Guild Status',
      'Are you sure you want to reset your guild status? This will remove all guild rewards and cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              const guildService = GuildService.getInstance();
              await guildService.resetGuildStatus();
              await loadStats();
              Alert.alert('Success', 'Guild status has been reset');
            } catch (error) {
              Alert.alert('Error', 'Failed to reset guild status');
            }
          }
        }
      ]
    );
  };

  const handleClearFriends = () => {
    Alert.alert(
      'Clear Friends List',
      'Are you sure you want to clear your friends list? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              const friendsService = FriendsService.getInstance();
              await friendsService.clearAllFriends();
              await loadStats();
              Alert.alert('Success', 'Friends list has been cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear friends list');
            }
          }
        }
      ]
    );
  };

  const handleOpenDiscord = () => {
    Linking.openURL('https://discord.gg/your-discord-server');
  };

  const handleOpenTelegram = () => {
    Linking.openURL('https://t.me/your-telegram-group');
  };

  const handleOpenTwitter = () => {
    Linking.openURL('https://twitter.com/your-twitter');
  };

  const handleDiscordVoiceCall = async () => {
    try {
      const voiceService = DiscordVoiceService.getInstance();
      const success = await voiceService.startVideoCall('channel_id', 'guild_id');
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
      const voiceService = DiscordVoiceService.getInstance();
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
      const voiceService = DiscordVoiceService.getInstance();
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

  const renderSettingItem = (
    title: string,
    subtitle: string,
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
            {subtitle}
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
    subtitle: string,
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
            {subtitle}
          </Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
        thumbColor={value ? '#FFFFFF' : theme.colors.textSecondary}
      />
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
          <View style={styles.headerRight} />
        </View>

        {/* Language Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Language
          </Text>
          
          <View style={[styles.languageSelector, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.currentLanguage, { color: theme.colors.text }]}>
              Current Language: {getAvailableLanguages().find(lang => lang.code === currentLanguage)?.nativeName || 'English'}
            </Text>
            <View style={styles.languageGrid}>
              {getAvailableLanguages().slice(0, 20).map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.languageOption,
                    { backgroundColor: currentLanguage === lang.code ? theme.colors.primary : theme.colors.card }
                  ]}
                  onPress={() => setLanguage(lang.code)}
                >
                  <Text style={styles.languageFlag}>{lang.flag}</Text>
                  <Text style={[
                    styles.languageCode,
                    { color: currentLanguage === lang.code ? '#FFFFFF' : theme.colors.text }
                  ]}>
                    {lang.code.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Notifications Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Notifications
          </Text>
          
          <TouchableOpacity
            style={[styles.settingItem, { backgroundColor: theme.colors.surface }]}
            onPress={() => setShowNotificationSettings(true)}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="notifications" size={24} color={theme.colors.primary} />
              <View style={styles.settingText}>
                <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                  Notification Settings
                </Text>
                <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                  Manage wallet influx alerts, price alerts, and more
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Theme Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Appearance
          </Text>
          
          {renderSwitchItem(
            'Dark Mode',
            'Switch between light and dark themes',
            isDark,
            handleThemeToggle,
            isDark ? 'moon' : 'sunny'
          )}

          <View style={[styles.themeOptions, { backgroundColor: theme.colors.surface }]}>
            <TouchableOpacity
              style={[
                styles.themeOption,
                { backgroundColor: !isDark ? theme.colors.primary : 'transparent' }
              ]}
              onPress={() => handleThemeSelect('light')}
            >
              <Ionicons 
                name="sunny" 
                size={20} 
                color={!isDark ? '#FFFFFF' : theme.colors.text} 
              />
              <Text style={[
                styles.themeOptionText,
                { color: !isDark ? '#FFFFFF' : theme.colors.text }
              ]}>
                Light
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.themeOption,
                { backgroundColor: isDark ? theme.colors.primary : 'transparent' }
              ]}
              onPress={() => handleThemeSelect('dark')}
            >
              <Ionicons 
                name="moon" 
                size={20} 
                color={isDark ? '#FFFFFF' : theme.colors.text} 
              />
              <Text style={[
                styles.themeOptionText,
                { color: isDark ? '#FFFFFF' : theme.colors.text }
              ]}>
                Dark
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Preferences
          </Text>
          
          {renderSwitchItem(
            'Skip Adverts',
            'Skip video advertisements',
            skipAdverts,
            handleSkipAdvertsToggle,
            'videocam-off'
          )}
        </View>

        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Statistics
          </Text>
          
          {guildStatus && (
            <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.statsTitle, { color: theme.colors.text }]}>
                Guild Status
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>
                Total Claimed: {guildStatus.totalClaimed} Py
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>
                Last Claimed: {guildStatus.lastClaimed ? new Date(guildStatus.lastClaimed).toLocaleDateString() : 'Never'}
              </Text>
            </View>
          )}

          {friendsStats && (
            <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.statsTitle, { color: theme.colors.text }]}>
                Friends Status
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>
                Total Friends: {friendsStats.totalFriends}/{friendsStats.maxFriends}
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>
                Active Friends: {friendsStats.activeFriends}
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>
                Bonus: {friendsStats.bonusPercentage}%
              </Text>
            </View>
          )}

          {playratBreakdown && (
            <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.statsTitle, { color: theme.colors.text }]}>
                Playrat Breakdown
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>
                {playratBreakdown.base}
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>
                {playratBreakdown.buffs}
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>
                {playratBreakdown.benefits}
              </Text>
              <Text style={[styles.statsText, { color: theme.colors.primary, fontWeight: 'bold' }]}>
                {playratBreakdown.total}
              </Text>
            </View>
          )}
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

        {/* Social Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Community
          </Text>
          
          {renderSettingItem(
            'Discord',
            'Join our Discord community',
            handleOpenDiscord,
            'logo-discord'
          )}

          {renderSettingItem(
            'Telegram',
            'Join our Telegram group',
            handleOpenTelegram,
            'logo-telegram'
          )}

          {renderSettingItem(
            'Twitter',
            'Follow us on Twitter',
            handleOpenTwitter,
            'logo-twitter'
          )}
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.error }]}>
            Danger Zone
          </Text>
          
          {renderSettingItem(
            'Reset Guild Status',
            'Reset all guild rewards and status',
            handleResetGuild,
            'refresh',
            <Ionicons name="warning" size={20} color={theme.colors.error} />
          )}

          {renderSettingItem(
            'Clear Friends List',
            'Remove all friends from your list',
            handleClearFriends,
            'trash',
            <Ionicons name="warning" size={20} color={theme.colors.error} />
          )}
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
    width: 40,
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
    padding: 16,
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
    fontWeight: '500',
  },
  settingSubtitle: {
    fontSize: 14,
    marginTop: 2,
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
  statsCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  statsText: {
    fontSize: 14,
    marginBottom: 4,
  },
  infoCard: {
    padding: 16,
    borderRadius: 12,
  },
  infoText: {
    fontSize: 14,
    marginBottom: 4,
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
  settingDescription: {
    fontSize: 14,
    lineHeight: 18,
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
});

export default SettingsScreen;


            </TouchableOpacity>

          </View>

        </View>



        {/* Preferences Section */}

        <View style={styles.section}>

          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>

            Preferences

          </Text>

          

          {renderSwitchItem(

            'Skip Adverts',

            'Skip video advertisements',

            skipAdverts,

            handleSkipAdvertsToggle,

            'videocam-off'

          )}

        </View>



        {/* Stats Section */}

        <View style={styles.section}>

          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>

            Statistics

          </Text>

          

          {guildStatus && (

            <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>

              <Text style={[styles.statsTitle, { color: theme.colors.text }]}>

                Guild Status

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>

                Total Claimed: {guildStatus.totalClaimed} Py

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>

                Last Claimed: {guildStatus.lastClaimed ? new Date(guildStatus.lastClaimed).toLocaleDateString() : 'Never'}

              </Text>

            </View>

          )}



          {friendsStats && (

            <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>

              <Text style={[styles.statsTitle, { color: theme.colors.text }]}>

                Friends Status

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>

                Total Friends: {friendsStats.totalFriends}/{friendsStats.maxFriends}

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>

                Active Friends: {friendsStats.activeFriends}

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>

                Bonus: {friendsStats.bonusPercentage}%

              </Text>

            </View>

          )}



          {playratBreakdown && (

            <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>

              <Text style={[styles.statsTitle, { color: theme.colors.text }]}>

                Playrat Breakdown

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>

                {playratBreakdown.base}

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>

                {playratBreakdown.buffs}

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.textSecondary }]}>

                {playratBreakdown.benefits}

              </Text>

              <Text style={[styles.statsText, { color: theme.colors.primary, fontWeight: 'bold' }]}>

                {playratBreakdown.total}

              </Text>

            </View>

          )}

        </View>



        {/* Social Section */}

        <View style={styles.section}>

          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>

            Community

          </Text>

          

          {renderSettingItem(

            'Discord',

            'Join our Discord community',

            handleOpenDiscord,

            'logo-discord'

          )}



          {renderSettingItem(

            'Telegram',

            'Join our Telegram group',

            handleOpenTelegram,

            'logo-telegram'

          )}



          {renderSettingItem(

            'Twitter',

            'Follow us on Twitter',

            handleOpenTwitter,

            'logo-twitter'

          )}

        </View>



        {/* Danger Zone */}

        <View style={styles.section}>

          <Text style={[styles.sectionTitle, { color: theme.colors.error }]}>

            Danger Zone

          </Text>

          

          {renderSettingItem(

            'Reset Guild Status',

            'Reset all guild rewards and status',

            handleResetGuild,

            'refresh',

            <Ionicons name="warning" size={20} color={theme.colors.error} />

          )}



          {renderSettingItem(

            'Clear Friends List',

            'Remove all friends from your list',

            handleClearFriends,

            'trash',

            <Ionicons name="warning" size={20} color={theme.colors.error} />

          )}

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

    width: 40,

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

    padding: 16,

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

    fontWeight: '500',

  },

  settingSubtitle: {

    fontSize: 14,

    marginTop: 2,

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

  statsCard: {

    padding: 16,

    borderRadius: 12,

    marginBottom: 8,

  },

  statsTitle: {

    fontSize: 16,

    fontWeight: '600',

    marginBottom: 8,

  },

  statsText: {

    fontSize: 14,

    marginBottom: 4,

  },

  infoCard: {

    padding: 16,

    borderRadius: 12,

  },

  infoText: {

    fontSize: 14,

    marginBottom: 4,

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

  settingDescription: {

    fontSize: 14,

    lineHeight: 18,

  },

});



export default SettingsScreen;


