import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Modal,
  TextInput,
  Alert,
  Linking,
  FlatList,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import ComprehensiveSettingsService, {
  ScreenType,
  UserSettings,
  CallPermission,
  AccessibilityProfile,
} from '../services/ComprehensiveSettingsService';
import { OAUTH_PROVIDERS } from '../config/OAuthProviderConfig';
import ClaudeAIService from '../services/ClaudeAIService';
import DangerZoneSection from './settings/DangerZoneSection';
import CrossPlatformDownloadsSection from './settings/CrossPlatformDownloadsSection';
import ImmutableSection from './settings/ImmutableSection';
import SmartContractsSection from './settings/SmartContractsSection';
import AddOAuthSection from './settings/AddOAuthSection';
import AlgoSection from './settings/AlgoSection';
import HiddenWalletsSection from './settings/HiddenWalletsSection';

interface SearchResult {
  pageId: ScreenType | 'global';
  section: string;
  setting: string;
  description: string;
}

type AccessibilityPickerType = 'language' | 'currency' | 'display' | 'quality' | 'speed';

const ComprehensiveSettingsScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user, signOut } = useAuth();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [selectedPage, setSelectedPage] = useState<ScreenType | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [showPageSelector, setShowPageSelector] = useState(false);
  const [showAISearch, setShowAISearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeOAuthContext, setActiveOAuthContext] = useState<'global' | string>('global');
  const [showOAuthContextModal, setShowOAuthContextModal] = useState(false);
  const [accessibilityPicker, setAccessibilityPicker] = useState<AccessibilityPickerType | null>(null);
  const settingsService = ComprehensiveSettingsService.getInstance();
  const claudeService = ClaudeAIService.getInstance();

  // Get all pages including custom pages
  const getAllPages = (): (ScreenType | 'ALL')[] => {
    if (!settings) return ['ALL'];
    const pages = settingsService.getScreenTypes();
    return ['ALL', ...pages];
  };

  useEffect(() => {
    if (user?.userId) {
      loadSettings();
    }
  }, [user?.userId]);

  useEffect(() => {
    if (settings?.accessibility?.activeContext) {
      setActiveOAuthContext(settings.accessibility.activeContext);
    }
  }, [settings?.accessibility?.activeContext]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const userSettings = await settingsService.getUserSettings(user!.userId);
      setSettings(userSettings);
      setActiveOAuthContext(userSettings.accessibility?.activeContext || 'global');
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAISearch = async () => {
    if (!searchQuery.trim() || !user?.userId) return;

    try {
      setIsSearching(true);
      
      // First, do a local search for quick results
      const localResults = await settingsService.searchSettings(user.userId, searchQuery);
      setSearchResults(localResults.results);

      // Then enhance with AI if needed
      if (searchQuery.length > 10) {
        const aiContext = `User is searching for settings related to: "${searchQuery}". 
        Available settings categories:
        - Page-specific settings for: ${settingsService.getScreenTypes().join(', ')}
        - AI Settings (models, keys, power levels)
        - Call Settings (permissions, OAuth)
        - Wallet Display (on-chain, off-chain, badges)
        - Camera Settings (Instagram, Snapchat features)
        - Security Settings (2FA, password protection)
        - Cloud Compute (backup providers)
        - Chart Provider selection
        - Download file type
        - FREE toggle mode
        - PWA Installation (pin to taskbar, add to favorites, auto-launch)

        Provide a helpful response about what settings might match their query.`;

        const aiResult = await claudeService.processQuery({
          userId: user.userId,
          message: searchQuery,
          context: aiContext,
        });

        if (aiResult && aiResult.content) {
          // Could enhance results with AI suggestions
          console.log('AI search context:', aiResult.content);
        }
      }
    } catch (error) {
      console.error('Error in AI search:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchResultPress = (result: SearchResult) => {
    setShowAISearch(false);
    setSearchQuery('');
    
    if (result.pageId !== 'global') {
      setSelectedPage(result.pageId);
    }
    
    // Scroll to the relevant section
    // This would require refs to sections - simplified for now
    Alert.alert('Navigate to Setting', `Opening ${result.setting} in ${result.section}`);
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  const connectedOAuthProviders = user?.oauthConnections || [];

  const getProviderDisplayName = (providerId: string) => {
    return OAUTH_PROVIDERS.find(provider => provider.id === providerId)?.displayName || providerId;
  };

  const getCurrentAccessibilityProfile = (): AccessibilityProfile | null => {
    if (!settings?.accessibility) return null;
    return settings.accessibility.profiles[activeOAuthContext] || settings.accessibility.profiles.global;
  };

  const cloneProfile = (profile: AccessibilityProfile): AccessibilityProfile => ({
    ...profile,
    quickActions: { ...profile.quickActions },
    content: { ...profile.content },
  });

  const handleSelectOAuthContext = async (contextId: 'global' | string) => {
    if (!settings || !user?.userId) return;
    const existingProfile = settings.accessibility.profiles[contextId];
    const updatedAccessibility = {
      ...settings.accessibility,
      activeContext: contextId,
      profiles: {
        ...settings.accessibility.profiles,
        [contextId]: existingProfile ? existingProfile : cloneProfile(settings.accessibility.profiles.global),
      },
    };
    await settingsService.updateSettings(user.userId, {
      accessibility: updatedAccessibility,
    });
    setActiveOAuthContext(contextId);
    setShowOAuthContextModal(false);
    await loadSettings();
  };

  const applyAccessibilityProfileUpdate = async (
    updates: Partial<AccessibilityProfile> & {
      quickActions?: Partial<AccessibilityProfile['quickActions']>;
      content?: Partial<AccessibilityProfile['content']>;
    }
  ) => {
    if (!settings || !user?.userId) return;
    const contextId = activeOAuthContext || 'global';
    const baseProfile =
      settings.accessibility.profiles[contextId] || settings.accessibility.profiles.global;
    const nextProfile: AccessibilityProfile = {
      ...baseProfile,
      ...updates,
      quickActions: {
        ...baseProfile.quickActions,
        ...(updates.quickActions || {}),
      },
      content: {
        ...baseProfile.content,
        ...(updates.content || {}),
      },
    };
    await settingsService.updateSettings(user.userId, {
      accessibility: {
        ...settings.accessibility,
        profiles: {
          ...settings.accessibility.profiles,
          [contextId]: nextProfile,
        },
      },
    });
    await loadSettings();
  };

  const openAccessibilityPicker = (type: AccessibilityPickerType) => {
    setAccessibilityPicker(type);
  };

  const getAccessibilityPickerOptions = (): Array<{ id: string; label: string; value: string | number }> => {
    switch (accessibilityPicker) {
      case 'language':
        return [
          { id: 'system', label: 'Match Device', value: 'system' },
          { id: 'en', label: 'English', value: 'en' },
          { id: 'es', label: 'Spanish', value: 'es' },
          { id: 'fr', label: 'French', value: 'fr' },
          { id: 'de', label: 'German', value: 'de' },
          { id: 'hi', label: 'Hindi', value: 'hi' },
          { id: 'ja', label: 'Japanese', value: 'ja' },
          { id: 'zh', label: 'Chinese', value: 'zh' },
        ];
      case 'currency':
        return [
          { id: 'USD', label: 'USD • US Dollar', value: 'USD' },
          { id: 'GBP', label: 'GBP • British Pound', value: 'GBP' },
          { id: 'EUR', label: 'EUR • Euro', value: 'EUR' },
          { id: 'JPY', label: 'JPY • Yen', value: 'JPY' },
          { id: 'ADA', label: 'ADA • Cardano', value: 'ADA' },
          { id: 'ERG', label: 'ERG • Ergo', value: 'ERG' },
        ];
      case 'display':
        return [
          { id: 'system', label: 'Match Device', value: 'system' },
          { id: 'light', label: 'Light Mode', value: 'light' },
          { id: 'dark', label: 'Dark Mode', value: 'dark' },
        ];
      case 'quality':
        return [
          { id: 'auto', label: 'Auto (Network aware)', value: 'auto' },
          { id: '720p', label: '720p HD', value: '720p' },
          { id: '1080p', label: '1080p Full HD', value: '1080p' },
          { id: '4k', label: '4K / HDR', value: '4k' },
        ];
      case 'speed':
        return [
          { id: '0.5', label: '0.5x (Detailed)', value: 0.5 },
          { id: '0.75', label: '0.75x', value: 0.75 },
          { id: '1', label: '1x (Default)', value: 1 },
          { id: '1.25', label: '1.25x', value: 1.25 },
          { id: '1.5', label: '1.5x', value: 1.5 },
          { id: '2', label: '2x (Fast review)', value: 2 },
        ];
      default:
        return [];
    }
  };

  const handleAccessibilitySelection = async (value: string | number) => {
    if (!accessibilityPicker) return;
    switch (accessibilityPicker) {
      case 'language':
        await applyAccessibilityProfileUpdate({ language: value as string });
        break;
      case 'currency':
        await applyAccessibilityProfileUpdate({ currency: value as string });
        break;
      case 'display':
        await applyAccessibilityProfileUpdate({ displayMode: value as AccessibilityProfile['displayMode'] });
        break;
      case 'quality':
        await applyAccessibilityProfileUpdate({
          content: { preferredQuality: value as AccessibilityProfile['content']['preferredQuality'] },
        });
        break;
      case 'speed':
        await applyAccessibilityProfileUpdate({
          content: { playbackSpeed: Number(value) },
        });
        break;
      default:
        break;
    }
    setAccessibilityPicker(null);
  };

  const formatLanguageLabel = (code: string) => {
    switch (code) {
      case 'system':
        return 'Match Device';
      case 'en':
        return 'English';
      case 'es':
        return 'Spanish';
      case 'fr':
        return 'French';
      case 'de':
        return 'German';
      case 'hi':
        return 'Hindi';
      case 'ja':
        return 'Japanese';
      case 'zh':
        return 'Chinese';
      default:
        return code.toUpperCase();
    }
  };

  const formatCurrencyLabel = (code: string) => {
    switch (code) {
      case 'USD':
        return 'USD • $';
      case 'GBP':
        return 'GBP • £';
      case 'EUR':
        return 'EUR • €';
      case 'JPY':
        return 'JPY • ¥';
      case 'ADA':
        return 'ADA';
      case 'ERG':
        return 'ERG';
      default:
        return code;
    }
  };

  const formatDisplayModeLabel = (mode: string) => {
    switch (mode) {
      case 'system':
        return 'Match Device';
      case 'light':
        return 'Light';
      case 'dark':
        return 'Dark';
      default:
        return mode;
    }
  };

  const formatQualityLabel = (quality: string) => {
    switch (quality) {
      case 'auto':
        return 'Auto';
      case '720p':
        return '720p';
      case '1080p':
        return '1080p';
      case '4k':
        return '4K';
      default:
        return quality;
    }
  };

  const formatSpeedLabel = (speed: number) => `${speed}x`;

  if (loading || !settings) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={{ color: theme.colors.text }}>Loading settings...</Text>
      </View>
    );
  }

  const pages = getAllPages();
  const accessibilitySettings = settings.accessibility;
  const accessibilityProfile =
    getCurrentAccessibilityProfile() || accessibilitySettings.profiles.global;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header with Page Filter and AI Search */}
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Settings</Text>
        
        <View style={styles.headerActions}>
          {/* AI Search Button */}
          <TouchableOpacity
            style={[styles.searchButton, { backgroundColor: theme.colors.surface }]}
            onPress={() => setShowAISearch(true)}
          >
            <Ionicons name="sparkles" size={20} color={theme.colors.primary} />
          </TouchableOpacity>

          {/* Active OAuth Context */}
          <TouchableOpacity
            style={[styles.contextButton, { backgroundColor: theme.colors.surface }]}
            onPress={() => setShowOAuthContextModal(true)}
          >
            <Ionicons name="person-circle" size={18} color={theme.colors.primary} />
            <Text style={[styles.contextButtonText, { color: theme.colors.text }]}>
              {activeOAuthContext === 'global'
                ? 'All OAuth'
                : getProviderDisplayName(activeOAuthContext)}
            </Text>
            <Ionicons name="chevron-down" size={14} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          {/* Page Filter Dropdown */}
          <TouchableOpacity
            style={[styles.pageFilter, { backgroundColor: theme.colors.surface }]}
            onPress={() => setShowPageSelector(true)}
          >
            <Text style={[styles.pageFilterText, { color: theme.colors.text }]}>
              {selectedPage}
            </Text>
            <Ionicons name="chevron-down" size={16} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* 1. Accessibility - Moved to Top */}
        <View
          style={[
            styles.section,
            styles.accessibilitySection,
            {
              backgroundColor: theme.colors.surface,
              padding: 16,
              borderRadius: 12,
              marginBottom: 24,
            },
          ]}
        >
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Accessibility
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                Text to Speech, Grayscale Mode, Subtitles, Text Size, Voice Activation & Settings Transfer
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.contextButton, { backgroundColor: theme.colors.background }]}
              onPress={() => setShowOAuthContextModal(true)}
            >
              <Ionicons name="swap-horizontal" size={16} color={theme.colors.primary} />
              <Text style={[styles.contextButtonText, { color: theme.colors.text }]}>
                {activeOAuthContext === 'global'
                  ? 'All OAuth'
                  : getProviderDisplayName(activeOAuthContext)}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.infoPill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Ionicons name="information-circle" size={16} color={theme.colors.primary} />
            <Text style={[styles.infoPillText, { color: theme.colors.textSecondary }]}>
              Accessibility settings can be transferred across devices and OAuth providers via cloud save
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.accessibilityRow, { borderColor: theme.colors.border }]}
            onPress={() => openAccessibilityPicker('language')}
          >
            <View>
              <Text style={[styles.rowLabel, { color: theme.colors.text }]}>Language</Text>
              <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                {formatLanguageLabel(accessibilityProfile.language)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.accessibilityRow, { borderColor: theme.colors.border }]}
            onPress={() => openAccessibilityPicker('currency')}
          >
            <View>
              <Text style={[styles.rowLabel, { color: theme.colors.text }]}>Currency</Text>
              <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                {formatCurrencyLabel(accessibilityProfile.currency)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.accessibilityRow, { borderColor: theme.colors.border }]}
            onPress={() => openAccessibilityPicker('display')}
          >
            <View>
              <Text style={[styles.rowLabel, { color: theme.colors.text }]}>Display</Text>
              <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                {formatDisplayModeLabel(accessibilityProfile.displayMode)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          <View style={styles.accessibilityToggleGroup}>
            {([
              {
                key: 'language',
                label: 'Language Quick Action',
                value: accessibilityProfile.quickActions.language,
                onToggle: (value: boolean) =>
                  applyAccessibilityProfileUpdate({ quickActions: { language: value } }),
              },
              {
                key: 'currency',
                label: 'Currency Quick Action',
                value: accessibilityProfile.quickActions.currency,
                onToggle: (value: boolean) =>
                  applyAccessibilityProfileUpdate({ quickActions: { currency: value } }),
              },
              {
                key: 'display',
                label: 'Display Quick Action',
                value: accessibilityProfile.quickActions.display,
                onToggle: (value: boolean) =>
                  applyAccessibilityProfileUpdate({ quickActions: { display: value } }),
              },
            ] as const).map(item => (
              <View key={item.key} style={styles.toggleRow}>
                <View>
                  <Text style={[styles.rowLabel, { color: theme.colors.text }]}>{item.label}</Text>
                  <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                    Show control in header quick actions
                  </Text>
                </View>
                <Switch
                  value={item.value}
                  onValueChange={item.onToggle}
                  trackColor={{ false: '#767577', true: theme.colors.primary }}
                />
              </View>
            ))}
          </View>

          <View style={styles.toggleRow}>
            <View>
              <Text style={[styles.rowLabel, { color: theme.colors.text }]}>High Contrast</Text>
              <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                Boost color contrast for Transport overlays & Watch
              </Text>
            </View>
            <Switch
              value={accessibilityProfile.highContrast}
              onValueChange={(value) => applyAccessibilityProfileUpdate({ highContrast: value })}
              trackColor={{ false: '#767577', true: theme.colors.primary }}
            />
          </View>

          <View style={styles.toggleRow}>
            <View>
              <Text style={[styles.rowLabel, { color: theme.colors.text }]}>Reduce Motion</Text>
              <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                Minimizes autoplaying animations
              </Text>
            </View>
            <Switch
              value={accessibilityProfile.reduceMotion}
              onValueChange={(value) => applyAccessibilityProfileUpdate({ reduceMotion: value })}
              trackColor={{ false: '#767577', true: theme.colors.primary }}
            />
          </View>

          <View>
            <Text style={[styles.rowLabel, { color: theme.colors.text, marginBottom: 8 }]}>
              Text Size
            </Text>
            <View style={styles.chipRow}>
              {(['standard', 'large'] as const).map(scale => (
                <TouchableOpacity
                  key={scale}
                  style={[
                    styles.chip,
                    accessibilityProfile.textScale === scale && styles.chipActive,
                  ]}
                  onPress={() => applyAccessibilityProfileUpdate({ textScale: scale })}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color:
                          accessibilityProfile.textScale === scale
                            ? '#fff'
                            : theme.colors.text,
                      },
                    ]}
                  >
                    {scale === 'standard' ? 'Standard' : 'Large'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.contentControls}>
            <Text style={[styles.rowLabel, { color: theme.colors.text }]}>
              Content Controls
            </Text>
            <Text style={[styles.rowValue, { color: theme.colors.textSecondary, marginBottom: 12 }]}>
              AirPlay, autoplay, quality, playback speed & captions surface on the content cog.
            </Text>

            <View style={styles.toggleRow}>
              <View>
                <Text style={[styles.rowLabel, { color: theme.colors.text }]}>AirPlay</Text>
                <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                  Allow casting to nearby screens
                </Text>
              </View>
              <Switch
                value={accessibilityProfile.content.airplayEnabled}
                onValueChange={(value) =>
                  applyAccessibilityProfileUpdate({ content: { airplayEnabled: value } })
                }
                trackColor={{ false: '#767577', true: theme.colors.primary }}
              />
            </View>

            <View style={styles.toggleRow}>
              <View>
                <Text style={[styles.rowLabel, { color: theme.colors.text }]}>Auto Play</Text>
                <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                  Auto start videos in Transport & Watch
                </Text>
              </View>
              <Switch
                value={accessibilityProfile.content.autoplayEnabled}
                onValueChange={(value) =>
                  applyAccessibilityProfileUpdate({ content: { autoplayEnabled: value } })
                }
                trackColor={{ false: '#767577', true: theme.colors.primary }}
              />
            </View>

            <TouchableOpacity
              style={[styles.accessibilityRow, { borderColor: theme.colors.border }]}
              onPress={() => openAccessibilityPicker('quality')}
            >
              <View>
                <Text style={[styles.rowLabel, { color: theme.colors.text }]}>Quality</Text>
                <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                  {formatQualityLabel(accessibilityProfile.content.preferredQuality)}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.accessibilityRow, { borderColor: theme.colors.border }]}
              onPress={() => openAccessibilityPicker('speed')}
            >
              <View>
                <Text style={[styles.rowLabel, { color: theme.colors.text }]}>Playback Speed</Text>
                <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                  {formatSpeedLabel(accessibilityProfile.content.playbackSpeed)}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.toggleRow}>
              <View>
                <Text style={[styles.rowLabel, { color: theme.colors.text }]}>Captions</Text>
                <Text style={[styles.rowValue, { color: theme.colors.textSecondary }]}>
                  Enable subtitles on supported video
                </Text>
              </View>
              <Switch
                value={accessibilityProfile.content.captionsEnabled}
                onValueChange={(value) =>
                  applyAccessibilityProfileUpdate({ content: { captionsEnabled: value } })
                }
                trackColor={{ false: '#767577', true: theme.colors.primary }}
              />
            </View>

            {accessibilityProfile.content.captionsEnabled && (
              <View>
                <Text style={[styles.rowLabel, { color: theme.colors.text, marginBottom: 8 }]}>
                  Caption Style
                </Text>
                <View style={styles.chipRow}>
                  {(['default', 'large', 'contrast'] as const).map(styleName => (
                    <TouchableOpacity
                      key={styleName}
                      style={[
                        styles.chip,
                        accessibilityProfile.content.captionStyle === styleName && styles.chipActive,
                      ]}
                      onPress={() =>
                        applyAccessibilityProfileUpdate({
                          content: { captionStyle: styleName },
                        })
                      }
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color:
                              accessibilityProfile.content.captionStyle === styleName
                                ? '#fff'
                                : theme.colors.text,
                          },
                        ]}
                      >
                        {styleName === 'default'
                          ? 'Default'
                          : styleName === 'large'
                          ? 'Large'
                          : 'High Contrast'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        </View>

        {/* 2. Downloads */}
        <CrossPlatformDownloadsSection />

        {/* 2. FREE */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, padding: 16, borderRadius: 12, marginBottom: 24 }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                FREE Mode
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                Only show PLAY button when enough ADA/ERG is earned from Tasks
              </Text>
            </View>
            <Switch
              value={settings.freeToggle}
              onValueChange={async (value) => {
                await settingsService.updateSettings(user!.userId, { freeToggle: value });
                await loadSettings();
              }}
              trackColor={{ false: '#767577', true: theme.colors.primary }}
            />
          </View>
        </View>

        {/* 3. CALL */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, padding: 16, borderRadius: 12, marginBottom: 24 }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            CALL
          </Text>
          <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
            Control who can call you and via which platforms
          </Text>
          
          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Who Can Call
            </Text>
            <View style={styles.callOptions}>
              {(['friends', 'anyone', 'none'] as CallPermission[]).map(option => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.callOption,
                    {
                      backgroundColor:
                        settings.callSettings.whoCanCall === option
                          ? theme.colors.primary
                          : theme.colors.background,
                    },
                  ]}
                  onPress={async () => {
                    await settingsService.updateSettings(user!.userId, {
                      callSettings: { ...settings.callSettings, whoCanCall: option },
                    });
                    await loadSettings();
                  }}
                >
                  <Text
                    style={{
                      color: settings.callSettings.whoCanCall === option ? '#fff' : theme.colors.text,
                    }}
                  >
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Show Calls on Wallet
            </Text>
            <Switch
              value={settings.callSettings.showOnWallet}
              onValueChange={async (value) => {
                await settingsService.updateSettings(user!.userId, {
                  callSettings: { ...settings.callSettings, showOnWallet: value },
                });
                await loadSettings();
              }}
            />
          </View>
        </View>

        {/* 4. IMMUTIBLE */}
        <ImmutableSection />

        {/* 5. SMART CONTRACTS */}
        <SmartContractsSection />

        {/* 6. ADD OAUTH */}
        <AddOAuthSection onOAuthAdded={loadSettings} />

        {/* 7. ALGO */}
        <AlgoSection />

        {/* 8. Hidden Wallets (only shows when cloud save is active) */}
        <HiddenWalletsSection />

        {/* 9. Danger Zone */}
        <DangerZoneSection settings={settings} onUpdate={loadSettings} />

        {/* 10. Log Out */}
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: '#EF4444' }]}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Page Selector Modal */}
      <Modal visible={showPageSelector} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowPageSelector(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Select Page</Text>
            <FlatList
              data={pages}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.pageOption,
                    {
                      backgroundColor:
                        selectedPage === item ? theme.colors.primary : theme.colors.surface,
                    },
                  ]}
                  onPress={() => {
                    setSelectedPage(item);
                    setShowPageSelector(false);
                  }}
                >
                  <Text
                    style={{
                      color: selectedPage === item ? '#fff' : theme.colors.text,
                      fontWeight: selectedPage === item ? '600' : '400',
                    }}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* OAuth Context Modal */}
      <Modal visible={showOAuthContextModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowOAuthContextModal(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Active OAuth</Text>
            <FlatList
              data={['global', ...connectedOAuthProviders]}
              keyExtractor={(item) => item}
              renderItem={({ item }) => {
                const isActive = activeOAuthContext === item;
                return (
                  <TouchableOpacity
                    style={[
                      styles.contextOption,
                      {
                        backgroundColor: isActive ? theme.colors.primary : theme.colors.surface,
                      },
                    ]}
                    onPress={() => handleSelectOAuthContext(item)}
                  >
                    <Text
                      style={[
                        styles.contextOptionText,
                        { color: isActive ? '#fff' : theme.colors.text },
                      ]}
                    >
                      {item === 'global' ? 'All OAuth providers' : getProviderDisplayName(item)}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Accessibility Picker */}
      <Modal visible={!!accessibilityPicker} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setAccessibilityPicker(null)}
        >
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              {accessibilityPicker ? accessibilityPicker.toUpperCase() : ''}
            </Text>
            <FlatList
              data={getAccessibilityPickerOptions()}
              keyExtractor={(item) => `${item.id}`}
              renderItem={({ item }) => {
                const currentValue = (() => {
                  switch (accessibilityPicker) {
                    case 'language':
                      return accessibilityProfile.language;
                    case 'currency':
                      return accessibilityProfile.currency;
                    case 'display':
                      return accessibilityProfile.displayMode;
                    case 'quality':
                      return accessibilityProfile.content.preferredQuality;
                    case 'speed':
                      return accessibilityProfile.content.playbackSpeed;
                    default:
                      return null;
                  }
                })();
                const isActive = `${currentValue}` === `${item.value}`;
                return (
                  <TouchableOpacity
                    style={[
                      styles.contextOption,
                      {
                        backgroundColor: isActive ? theme.colors.primary : theme.colors.surface,
                      },
                    ]}
                    onPress={() => handleAccessibilitySelection(item.value)}
                  >
                    <Text
                      style={[
                        styles.contextOptionText,
                        { color: isActive ? '#fff' : theme.colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* AI Search Modal */}
      <Modal visible={showAISearch} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.searchModalContent, { backgroundColor: theme.colors.background }]}>
            <View style={[styles.searchHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.searchTitle, { color: theme.colors.text }]}>
                AI Settings Search
              </Text>
              <TouchableOpacity onPress={() => {
                setShowAISearch(false);
                setSearchQuery('');
                setSearchResults([]);
              }}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <View style={[styles.searchInputContainer, { backgroundColor: theme.colors.surface }]}>
              <Ionicons name="sparkles" size={20} color={theme.colors.primary} />
              <TextInput
                style={[styles.searchInput, { color: theme.colors.text }]}
                placeholder="Search settings with AI..."
                placeholderTextColor={theme.colors.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleAISearch}
                autoFocus
              />
              <TouchableOpacity
                onPress={handleAISearch}
                disabled={isSearching}
              >
                <Ionicons
                  name={isSearching ? 'hourglass' : 'search'}
                  size={20}
                  color={theme.colors.primary}
                />
              </TouchableOpacity>
            </View>

            {searchResults.length > 0 && (
              <FlatList
                data={searchResults}
                keyExtractor={(item, index) => `${item.pageId}-${item.section}-${index}`}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.searchResultItem, { backgroundColor: theme.colors.surface }]}
                    onPress={() => handleSearchResultPress(item)}
                  >
                    <Text style={[styles.searchResultTitle, { color: theme.colors.text }]}>
                      {item.setting}
                    </Text>
                    <Text style={[styles.searchResultSection, { color: theme.colors.textSecondary }]}>
                      {item.section} {item.pageId !== 'global' ? `• ${item.pageId}` : ''}
                    </Text>
                    <Text style={[styles.searchResultDescription, { color: theme.colors.textSecondary }]}>
                      {item.description}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 54,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  contextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  contextButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  searchButton: {
    padding: 8,
    borderRadius: 8,
  },
  pageFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  pageFilterText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    padding: 16,
    gap: 24,
  },
  section: {
    marginBottom: 24,
  },
  accessibilitySection: {
    gap: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  infoPillText: {
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  accessibilityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowValue: {
    fontSize: 12,
    lineHeight: 16,
  },
  accessibilityToggleGroup: {
    gap: 12,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  chipActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  contentControls: {
    marginTop: 8,
    gap: 12,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  textInput: {
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    fontSize: 16,
  },
  chartOptions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  chartOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  callOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  callOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  linkRow: {
    paddingVertical: 16,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '500',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  footerText: {
    fontSize: 12,
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerLink: {
    fontSize: 12,
    fontWeight: '500',
  },
  logoutButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  contextOption: {
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  contextOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  pageOption: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  searchModalContent: {
    flex: 1,
    paddingTop: 54,
  },
  searchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  searchTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    margin: 16,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  searchResultItem: {
    padding: 16,
    borderRadius: 8,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  searchResultTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  searchResultSection: {
    fontSize: 12,
    marginBottom: 4,
  },
  searchResultDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default ComprehensiveSettingsScreen;

