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
  ChartProvider,
} from '../services/ComprehensiveSettingsService';
import ClaudeAIService from '../services/ClaudeAIService';
import DangerZoneSection from './settings/DangerZoneSection';

interface SearchResult {
  pageId: ScreenType | 'global';
  section: string;
  setting: string;
  description: string;
}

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

  const loadSettings = async () => {
    try {
      setLoading(true);
      const userSettings = await settingsService.getUserSettings(user!.userId);
      setSettings(userSettings);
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

  if (loading || !settings) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={{ color: theme.colors.text }}>Loading settings...</Text>
      </View>
    );
  }

  const pages = getAllPages();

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
        {/* Display filtered settings based on selectedPage */}
        {selectedPage === 'ALL' ? (
          <>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              All Settings
            </Text>
            <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
              Use the filter dropdown or AI search to find specific settings
            </Text>
          </>
        ) : (
          <>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              {settings.pageSettings[selectedPage]?.pageName || selectedPage} Settings
            </Text>
            
            {/* Page Name Editor */}
            <View style={styles.section}>
              <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                Page Name
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  { backgroundColor: theme.colors.surface, color: theme.colors.text },
                ]}
                value={settings.pageSettings[selectedPage]?.pageName || selectedPage}
                onChangeText={async (text) => {
                  await settingsService.updatePageName(user!.userId, selectedPage, text);
                  await loadSettings();
                }}
                placeholder="Enter custom page name"
              />
            </View>

            {/* OAuth Configurations for this page */}
            <View style={styles.section}>
              <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                OAuth Configurations
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                Configure OAuth providers and features for this page
              </Text>
            </View>

            {/* Wallet Display Options */}
            <View style={styles.section}>
              <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                Wallet Display Options
              </Text>
              <View style={styles.settingRow}>
                <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                  Show On-chain
                </Text>
                <Switch
                  value={settings.pageSettings[selectedPage]?.walletDisplay.showOnChain ?? true}
                  onValueChange={async (value) => {
                    await settingsService.updatePageSettings(user!.userId, selectedPage, {
                      walletDisplay: {
                        ...settings.pageSettings[selectedPage]?.walletDisplay,
                        showOnChain: value,
                      },
                    });
                    await loadSettings();
                  }}
                />
              </View>
              <View style={styles.settingRow}>
                <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                  Show Off-chain
                </Text>
                <Switch
                  value={settings.pageSettings[selectedPage]?.walletDisplay.showOffChain ?? true}
                  onValueChange={async (value) => {
                    await settingsService.updatePageSettings(user!.userId, selectedPage, {
                      walletDisplay: {
                        ...settings.pageSettings[selectedPage]?.walletDisplay,
                        showOffChain: value,
                      },
                    });
                    await loadSettings();
                  }}
                />
              </View>
              <View style={styles.settingRow}>
                <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                  Show Badges Always (even when not equipped)
                </Text>
                <Switch
                  value={settings.pageSettings[selectedPage]?.walletDisplay.showBadgesAlways ?? true}
                  onValueChange={async (value) => {
                    await settingsService.updatePageSettings(user!.userId, selectedPage, {
                      walletDisplay: {
                        ...settings.pageSettings[selectedPage]?.walletDisplay,
                        showBadgesAlways: value,
                      },
                    });
                    await loadSettings();
                  }}
                />
              </View>
            </View>
          </>
        )}

        {/* Global Settings (shown when ALL or specific page) */}
        {(selectedPage === 'ALL' || selectedPage === 'Wallet') && (
          <>
            {/* Wallet Display Settings */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Wallet Display
              </Text>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                    On-chain Visible
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                    Show on-chain balances
                  </Text>
                </View>
                <Switch
                  value={settings.walletDisplay.onChain.visible}
                  onValueChange={async (value) => {
                    await settingsService.updateSettings(user!.userId, {
                      walletDisplay: {
                        ...settings.walletDisplay,
                        onChain: { ...settings.walletDisplay.onChain, visible: value },
                      },
                    });
                    await loadSettings();
                  }}
                />
              </View>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                    Off-chain Visible
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                    Show off-chain balances
                  </Text>
                </View>
                <Switch
                  value={settings.walletDisplay.offChain.visible}
                  onValueChange={async (value) => {
                    await settingsService.updateSettings(user!.userId, {
                      walletDisplay: {
                        ...settings.walletDisplay,
                        offChain: { ...settings.walletDisplay.offChain, visible: value },
                      },
                    });
                    await loadSettings();
                  }}
                />
              </View>
            </View>

            {/* Call Settings */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Call Settings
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
                              : theme.colors.surface,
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
          </>
        )}

        {/* Chart Selection */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Chart Provider
          </Text>
          <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
            Choose chart provider for coin pages
          </Text>
          <View style={styles.chartOptions}>
            {(['tradingview', 'coingecko', 'custom'] as ChartProvider[]).map(provider => (
              <TouchableOpacity
                key={provider}
                style={[
                  styles.chartOption,
                  {
                    backgroundColor:
                      settings.chartProvider === provider
                        ? theme.colors.primary
                        : theme.colors.surface,
                  },
                ]}
                onPress={async () => {
                  await settingsService.updateSettings(user!.userId, {
                    chartProvider: provider,
                  });
                  await loadSettings();
                }}
              >
                <Text
                  style={{
                    color: settings.chartProvider === provider ? '#fff' : theme.colors.text,
                  }}
                >
                  {provider.charAt(0).toUpperCase() + provider.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Download File Type */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            File Integration
          </Text>
          <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
            Using standard file formats for open integration without friction
          </Text>
          <Text style={[styles.settingDescription, { color: theme.colors.textSecondary, fontStyle: 'italic' }]}>
            {settings.downloadFileType === 'standard' 
              ? 'Standard formats enabled for seamless integration'
              : settings.downloadFileType}
          </Text>
        </View>

        {/* FREE Toggle */}
        <View style={styles.section}>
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

        {/* PWA Installation Prompt Settings (Web Only) */}
        {Platform.OS === 'web' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              App Installation
            </Text>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                  Show Installation Prompt
                </Text>
                <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                  Show prompt to install COHW as an app (pin to taskbar, add to favorites, auto-launch)
                </Text>
              </View>
              <Switch
                value={settings.pwa?.showInstallPrompt ?? true}
                onValueChange={async (value) => {
                  await settingsService.updateSettings(user!.userId, {
                    pwa: {
                      showInstallPrompt: value,
                    },
                  });
                  await loadSettings();
                }}
                trackColor={{ false: '#767577', true: theme.colors.primary }}
              />
            </View>
          </View>
        )}

        {/* Camera Settings */}
        {(selectedPage === 'ALL' || selectedPage === 'Camera') && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Camera Settings
            </Text>
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                Instagram Stickers
              </Text>
              <Switch
                value={settings.cameraSettings.instagramStickers}
                onValueChange={async (value) => {
                  await settingsService.updateSettings(user!.userId, {
                    cameraSettings: { ...settings.cameraSettings, instagramStickers: value },
                  });
                  await loadSettings();
                }}
              />
            </View>
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                Snapchat Lenses
              </Text>
              <Switch
                value={settings.cameraSettings.snapchatLenses}
                onValueChange={async (value) => {
                  await settingsService.updateSettings(user!.userId, {
                    cameraSettings: { ...settings.cameraSettings, snapchatLenses: value },
                  });
                  await loadSettings();
                }}
              />
            </View>
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                All Features Enabled
              </Text>
              <Switch
                value={settings.cameraSettings.allFeaturesEnabled}
                onValueChange={async (value) => {
                  await settingsService.updateSettings(user!.userId, {
                    cameraSettings: { ...settings.cameraSettings, allFeaturesEnabled: value },
                  });
                  await loadSettings();
                }}
              />
            </View>
          </View>
        )}

        {/* Terms of Service */}
        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => Linking.openURL('https://your-terms-url.com')}
        >
          <Text style={[styles.linkText, { color: theme.colors.primary }]}>
            Terms of Service
          </Text>
        </TouchableOpacity>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
            Version 1.0.0
          </Text>
          <View style={styles.footerLinks}>
            <TouchableOpacity onPress={() => Linking.openURL('https://reactnative.dev')}>
              <Text style={[styles.footerLink, { color: theme.colors.primary }]}>
                React Native
              </Text>
            </TouchableOpacity>
            <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}> • </Text>
            <TouchableOpacity onPress={() => Linking.openURL('https://harmoniclabs.io')}>
              <Text style={[styles.footerLink, { color: theme.colors.primary }]}>
                Harmonic Labs
              </Text>
            </TouchableOpacity>
            <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}> • </Text>
            <TouchableOpacity onPress={() => Linking.openURL('https://plu-ts.io')}>
              <Text style={[styles.footerLink, { color: theme.colors.primary }]}>Plu-ts</Text>
            </TouchableOpacity>
            <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}> • </Text>
            <TouchableOpacity onPress={() => Linking.openURL('https://expo.dev')}>
              <Text style={[styles.footerLink, { color: theme.colors.primary }]}>Expo</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Danger Zone */}
        <DangerZoneSection settings={settings} onUpdate={loadSettings} />

        {/* Log Out */}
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

