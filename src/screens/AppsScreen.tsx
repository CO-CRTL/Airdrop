import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import AppHeader from '../components/AppHeader';
import AppsService, {
  type App,
  type AppCategory,
  type AppPricing,
  type AppType,
  type AppPlatform,
  type PopularityTimeFrame,
} from '../services/AppsService';
import TickerVotingService from '../services/TickerVotingService';
import PlatformSDKService from '../services/PlatformSDKService';
import AppStorePostingService from '../services/AppStorePostingService';
import AppPostingAPIService from '../services/AppPostingAPIService';
import OAuthAppVotingService from '../services/OAuthAppVotingService';
import { useAuth } from '../context/UnifiedAuthContext';
import type { RootStackParamList } from '../navigation/types';

const { width } = Dimensions.get('window');

type AppsScreenRouteProp = RouteProp<RootStackParamList, 'Apps'>;

const AppsScreen: React.FC = () => {
  const route = useRoute<AppsScreenRouteProp>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const appsService = AppsService.getInstance();
  const tickerService = TickerVotingService.getInstance();
  const sdkService = PlatformSDKService.getInstance();
  const postingService = AppStorePostingService.getInstance();
  const apiService = AppPostingAPIService.getInstance();
  const oauthVotingService = OAuthAppVotingService.getInstance();

  const initialCategory = route.params?.initialCategory as AppCategory | undefined;
  const initialOAuthProviderId = route.params?.initialOAuthProviderId;

  const [apps, setApps] = useState<App[]>([]);
  const [filteredApps, setFilteredApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<AppCategory | 'all'>(initialCategory || 'all');
  const [selectedPricing, setSelectedPricing] = useState<AppPricing | 'all'>('all');
  const [selectedType, setSelectedType] = useState<AppType | 'all'>('all');
  const [selectedPlatform, setSelectedPlatform] = useState<AppPlatform | 'all'>('all');
  const [timeFrame, setTimeFrame] = useState<PopularityTimeFrame>('all');
  const [isGlobal, setIsGlobal] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<App | null>(null);
  const [showAppModal, setShowAppModal] = useState(false);
  const [sortBy, setSortBy] = useState<'popularity' | 'name' | 'date' | 'downloads' | 'clicks' | 'active'>('popularity');
  const [activeTab, setActiveTab] = useState<'my-apps' | 'store' | 'live' | 'sdks'>('store');
  const [enableMultiPlatform, setEnableMultiPlatform] = useState(true);
  // New filter states
  const [appSource, setAppSource] = useState<'all' | 'web' | 'store'>('all'); // WEB/STORE -> OAuth
  const [crossPlatform, setCrossPlatform] = useState<boolean | null>(null); // Cross-platform No/Yes
  const [selectedDevices, setSelectedDevices] = useState<AppPlatform[]>([]); // Devices filter
  const [isFree, setIsFree] = useState<boolean | null>(null); // Free Yes/No
  const [maxBudget, setMaxBudget] = useState<number | null>(null); // Budget 0+ <-> $100 (null = infinite)
  const [supportsCrypto, setSupportsCrypto] = useState<boolean | null>(null); // Crypto toggle (P2E)
  const [requiresOnline, setRequiresOnline] = useState<boolean | null>(null); // Online/Offline
  const [gameMode, setGameMode] = useState<'singleplayer' | 'multiplayer' | 'both' | 'all'>('all'); // Singleplayer/Multiplayer
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  useEffect(() => {
    loadApps();
  }, [activeTab, enableMultiPlatform]);

  useEffect(() => {
    filterApps();
  }, [
    selectedCategory, selectedPricing, selectedType, selectedPlatform, timeFrame, isGlobal, searchQuery, sortBy, apps, activeTab,
    appSource, crossPlatform, selectedDevices, isFree, maxBudget, supportsCrypto, requiresOnline, gameMode
  ]);

  const loadApps = async () => {
    try {
      setLoading(true);
      
      let loadedApps: App[] = [];
      
      // If initial OAuth provider ID is provided, show that app
      if (initialOAuthProviderId) {
        const oauthApp = appsService.getAppByOAuthProviderId(initialOAuthProviderId);
        if (oauthApp) {
          loadedApps = [oauthApp];
        }
      } else {
        // Load apps based on active tab
        if (activeTab === 'my-apps') {
          // This would load user's apps - for now use all apps
          loadedApps = appsService.getAllApps();
        } else if (activeTab === 'live') {
          loadedApps = appsService.getLiveApps();
        } else {
          // Store tab - use platform-specific counting if enabled
          loadedApps = enableMultiPlatform 
            ? appsService.getAppsWithPlatformCounting(true)
            : appsService.getAllApps();
        }
      }
      
      setApps(loadedApps);
    } catch (error) {
      console.error('Error loading apps:', error);
      Alert.alert('Error', 'Failed to load apps');
    } finally {
      setLoading(false);
    }
  };

  const filterApps = () => {
    let filtered = [...apps];

    // Apply filters
    const filters: any = {};
    if (selectedCategory !== 'all') filters.category = selectedCategory;
    if (selectedPricing !== 'all') filters.pricing = selectedPricing;
    if (selectedType !== 'all') filters.type = selectedType;
    if (selectedPlatform !== 'all') filters.platform = selectedPlatform;
    if (searchQuery) filters.searchQuery = searchQuery;
    
    // New filters
    if (appSource === 'web') {
      filters.isWebApp = true;
      filters.isOAuthProvider = true; // Web apps use OAuth
    } else if (appSource === 'store') {
      filters.isWebApp = false;
    }
    
    if (crossPlatform !== null) {
      filters.crossPlatform = crossPlatform;
    }
    
    if (selectedDevices.length > 0) {
      filters.devices = selectedDevices;
    }
    
    if (isFree === true) {
      filters.pricing = 'free';
    } else if (isFree === false && maxBudget !== null) {
      filters.maxBudget = maxBudget;
    } else if (maxBudget !== null) {
      filters.maxBudget = maxBudget;
    }
    
    if (supportsCrypto !== null) {
      filters.supportsCrypto = supportsCrypto;
    }
    
    if (requiresOnline !== null) {
      filters.requiresOnline = requiresOnline;
    }
    
    if (gameMode !== 'all') {
      filters.gameMode = gameMode;
    }

    filtered = appsService.getFilteredApps(filters);

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'popularity':
          return b.tickerVotes - a.tickerVotes;
        case 'name':
          return a.name.localeCompare(b.name);
        case 'date':
          return b.updatedAt.getTime() - a.updatedAt.getTime();
        case 'downloads':
          return (b.totalDownloads || 0) - (a.totalDownloads || 0);
        case 'clicks':
          return (b.totalClicks || 0) - (a.totalClicks || 0);
        case 'active':
          return (b.activeUsers || 0) - (a.activeUsers || 0);
        default:
          return 0;
      }
    });

    setFilteredApps(filtered);
  };

  const handleVote = async (app: App) => {
    try {
      if (!user?.userId) {
        Alert.alert('Login Required', 'Please login to vote');
        return;
      }

      // Try OAuth voting first (vote with all connected OAuth providers)
      const oauthVoteResult = await oauthVotingService.voteForAppWithAllOAuth(user.userId, app.id);
      
      if (oauthVoteResult.success && oauthVoteResult.votesCreated > 0) {
        // Also do regular ticker vote
        const canVote = await tickerService.canUserVote();
        if (canVote) {
          await appsService.voteForApp(app.id);
        }

        // Update local state
        setApps(prev => prev.map(a => 
          a.id === app.id ? { ...a, tickerVotes: a.tickerVotes + oauthVoteResult.votesCreated } : a
        ));
        
        Alert.alert(
          'Vote Submitted', 
          `Your vote has been recorded with ${oauthVoteResult.votesCreated} OAuth provider(s)!`
        );
        return;
      }

      // Fallback to regular voting
      const canVote = await tickerService.canUserVote();
      if (!canVote) {
        Alert.alert('Daily Vote Limit Reached', 'You can only vote a limited number of times per day.');
        return;
      }

      const result = await appsService.voteForApp(app.id);
      if (result.success) {
        // Update local state
        setApps(prev => prev.map(a => 
          a.id === app.id ? { ...a, tickerVotes: a.tickerVotes + 1 } : a
        ));
        Alert.alert('Vote Submitted', 'Your vote has been recorded!');
      } else {
        Alert.alert('Error', result.error || 'Failed to submit vote');
      }
    } catch (error) {
      console.error('Error voting:', error);
      Alert.alert('Error', 'Failed to submit vote');
    }
  };

  const handleOpenApp = async (app: App, downloadLink?: { platform: AppPlatform; url: string; store?: string }) => {
    if (downloadLink) {
      try {
        const canOpen = await Linking.canOpenURL(downloadLink.url);
        if (canOpen) {
          await Linking.openURL(downloadLink.url);
        } else {
          Alert.alert('Error', 'Cannot open this link on your device');
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to open link');
      }
    } else {
      // Open first available download link
      if (app.downloadLinks.length > 0) {
        await handleOpenApp(app, app.downloadLinks[0]);
      } else {
        Alert.alert('No Downloads', 'No download links available for this app');
      }
    }
  };

  const renderCategoryFilter = () => {
    const categories = ['all', ...appsService.getCategories()] as const;
    
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.filterButton,
              selectedCategory === category && styles.filterButtonActive,
            ]}
            onPress={() => setSelectedCategory(category as any)}
          >
            <Text
              style={[
                styles.filterButtonText,
                selectedCategory === category && styles.filterButtonTextActive,
              ]}
            >
              {category === 'all' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  const renderPricingFilter = () => {
    const pricingOptions: (AppPricing | 'all')[] = ['all', 'free', 'paid', 'freemium'];
    
    return (
      <View style={styles.pricingFilterContainer}>
        {pricingOptions.map((pricing) => (
          <TouchableOpacity
            key={pricing}
            style={[
              styles.pricingButton,
              selectedPricing === pricing && styles.pricingButtonActive,
            ]}
            onPress={() => setSelectedPricing(pricing)}
          >
            <Text
              style={[
                styles.pricingButtonText,
                selectedPricing === pricing && styles.pricingButtonTextActive,
              ]}
            >
              {pricing === 'all' ? 'All' : pricing.charAt(0).toUpperCase() + pricing.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderTypeFilter = () => {
    const types: (AppType | 'all')[] = ['all', 'mobile', 'desktop', 'web'];
    
    return (
      <View style={styles.typeFilterContainer}>
        {types.map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.typeButton,
              selectedType === type && styles.typeButtonActive,
            ]}
            onPress={() => setSelectedType(type)}
          >
            <Ionicons
              name={
                type === 'mobile' ? 'phone-portrait' :
                type === 'desktop' ? 'desktop' :
                type === 'both' ? 'phone-portrait' :
                type === 'web' ? 'globe' : 'grid'
              }
              size={16}
              color={selectedType === type ? '#FFFFFF' : '#6B7280'}
            />
            <Text
              style={[
                styles.typeButtonText,
                selectedType === type && styles.typeButtonTextActive,
              ]}
            >
              {type === 'all' ? 'All' : type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderTimeFrameFilter = () => {
    const timeFrames: { value: PopularityTimeFrame; label: string }[] = [
      { value: 'all', label: 'All Time' },
      { value: '24h', label: '24 Hours' },
      { value: '7d', label: '7 Days' },
      { value: '30d', label: '30 Days' },
      { value: '90d', label: '90 Days' },
      { value: '1y', label: '1 Year' },
    ];
    
    return (
      <View style={styles.timeFrameContainer}>
        <Text style={styles.timeFrameLabel}>Popularity:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {timeFrames.map((tf) => (
            <TouchableOpacity
              key={tf.value}
              style={[
                styles.timeFrameButton,
                timeFrame === tf.value && styles.timeFrameButtonActive,
              ]}
              onPress={() => setTimeFrame(tf.value)}
            >
              <Text
                style={[
                  styles.timeFrameButtonText,
                  timeFrame === tf.value && styles.timeFrameButtonTextActive,
                ]}
              >
                {tf.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderAppCard = ({ item: app }: { item: App }) => {
    const platformIcons: { [key in AppPlatform]?: string } = {
      windows: 'logo-windows',
      macos: 'logo-apple',
      linux: 'logo-tux',
      ios: 'logo-apple',
      android: 'logo-android',
      web: 'globe',
      playstation: 'game-controller',
      xbox: 'game-controller',
      nintendo: 'game-controller',
      steam: 'logo-steam',
    };

    return (
      <TouchableOpacity
        style={[styles.appCard, { backgroundColor: theme.colors.surface }]}
        onPress={() => {
          setSelectedApp(app);
          setShowAppModal(true);
        }}
      >
        <View style={styles.appCardHeader}>
          <View style={[styles.appIcon, { backgroundColor: app.color }]}>
            <Ionicons name={app.icon as any} size={24} color="#FFFFFF" />
          </View>
          <View style={styles.appInfo}>
            <Text style={[styles.appName, { color: theme.colors.text }]}>{app.name}</Text>
            <Text style={[styles.appDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
              {app.description}
            </Text>
          </View>
        </View>

        <View style={styles.appCardFooter}>
          <View style={styles.appBadges}>
            <View style={[styles.badge, { backgroundColor: app.pricing === 'free' ? '#10B981' : '#F59E0B' }]}>
              <Text style={styles.badgeText}>
                {app.pricing === 'free' ? 'FREE' : app.pricing === 'paid' ? 'PAID' : 'FREEMIUM'}
              </Text>
            </View>
            {app.isOAuthProvider && (
              <View style={[styles.badge, { backgroundColor: '#3154A5' }]}>
                <Text style={styles.badgeText}>OAuth</Text>
              </View>
            )}
          </View>

          <View style={styles.appStats}>
            <TouchableOpacity
              style={styles.voteButton}
              onPress={(e) => {
                e.stopPropagation();
                handleVote(app);
              }}
            >
              <Ionicons name="arrow-up" size={16} color="#6B7280" />
              <Text style={styles.voteCount}>{app.tickerVotes}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Row: Downloads, Clicks, Active */}
        {(app.totalDownloads !== undefined || app.totalClicks !== undefined || app.activeUsers !== undefined || app.liveFrom) && (
          <View style={styles.statsRow}>
            {app.totalDownloads !== undefined && (
              <View style={styles.statItem}>
                <Ionicons name="download" size={12} color={theme.colors.textSecondary} />
                <Text style={[styles.statValue, { color: theme.colors.textSecondary }]}>
                  {app.totalDownloads.toLocaleString()}
                </Text>
              </View>
            )}
            {app.totalClicks !== undefined && (
              <View style={styles.statItem}>
                <Ionicons name="hand-left" size={12} color={theme.colors.textSecondary} />
                <Text style={[styles.statValue, { color: theme.colors.textSecondary }]}>
                  {app.totalClicks.toLocaleString()}
                </Text>
              </View>
            )}
            {app.activeUsers !== undefined && (
              <View style={styles.statItem}>
                <Ionicons name="people" size={12} color={theme.colors.textSecondary} />
                <Text style={[styles.statValue, { color: theme.colors.textSecondary }]}>
                  {app.activeUsers.toLocaleString()}
                </Text>
              </View>
            )}
            {app.activeUsersTimeFrame && (
              <View style={styles.statItem}>
                <Ionicons name="time" size={12} color={theme.colors.textSecondary} />
                <Text style={[styles.statValue, { color: theme.colors.textSecondary }]}>
                  {timeFrame !== 'all' && app.activeUsersTimeFrame[timeFrame] 
                    ? `${app.activeUsersTimeFrame[timeFrame]} active`
                    : `${app.activeUsers || 0} active`}
                </Text>
              </View>
            )}
            {app.liveFrom && (
              <View style={[styles.liveFromBadge, { backgroundColor: '#10B981' }]}>
                <Ionicons name="radio" size={10} color="#FFFFFF" />
                <Text style={styles.liveFromText}>Live from {app.liveFrom}</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.platformsRow}>
          {app.platforms.slice(0, 5).map((platform) => (
            <Ionicons
              key={platform}
              name={platformIcons[platform] as any || 'ellipse'}
              size={16}
              color={theme.colors.textSecondary}
            />
          ))}
          {app.platforms.length > 5 && (
            <Text style={[styles.morePlatforms, { color: theme.colors.textSecondary }]}>
              +{app.platforms.length - 5}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderAppModal = () => {
    if (!selectedApp) return null;

    return (
      <Modal
        visible={showAppModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAppModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <View style={[styles.modalAppIcon, { backgroundColor: selectedApp.color }]}>
                <Ionicons name={selectedApp.icon as any} size={32} color="#FFFFFF" />
              </View>
              <View style={styles.modalAppInfo}>
                <Text style={[styles.modalAppName, { color: theme.colors.text }]}>{selectedApp.name}</Text>
                <Text style={[styles.modalAppDescription, { color: theme.colors.textSecondary }]}>
                  {selectedApp.description}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowAppModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: theme.colors.text }]}>Download Options</Text>
                {selectedApp.downloadLinks.map((link, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.downloadButton, { backgroundColor: theme.colors.background }]}
                    onPress={() => handleOpenApp(selectedApp, link)}
                  >
                    <View style={styles.downloadButtonContent}>
                      <Ionicons
                        name={
                          link.platform === 'ios' ? 'logo-apple' :
                          link.platform === 'android' ? 'logo-android' :
                          link.platform === 'windows' ? 'logo-windows' :
                          link.platform === 'macos' ? 'logo-apple' :
                          link.platform === 'web' ? 'globe' :
                          'download'
                        }
                        size={20}
                        color={selectedApp.color}
                      />
                      <View style={styles.downloadButtonInfo}>
                        <Text style={[styles.downloadButtonPlatform, { color: theme.colors.text }]}>
                          {link.platform.charAt(0).toUpperCase() + link.platform.slice(1)}
                        </Text>
                        <Text style={[styles.downloadButtonStore, { color: theme.colors.textSecondary }]}>
                          {link.store === 'app-store' ? 'App Store' :
                           link.store === 'google-play' ? 'Google Play' :
                           link.store === 'microsoft-store' ? 'Microsoft Store' :
                           link.store === 'steam' ? 'Steam' :
                           link.store === 'epic' ? 'Epic Games' :
                           link.store === 'playstation-store' ? 'PlayStation Store' :
                           link.store === 'xbox-store' ? 'Xbox Store' :
                           link.store === 'nintendo-eshop' ? 'Nintendo eShop' :
                           'Direct Download'}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: theme.colors.text }]}>App Details</Text>
                <View style={styles.detailsRow}>
                  <Text style={[styles.detailsLabel, { color: theme.colors.textSecondary }]}>Category:</Text>
                  <Text style={[styles.detailsValue, { color: theme.colors.text }]}>
                    {selectedApp.category.charAt(0).toUpperCase() + selectedApp.category.slice(1)}
                  </Text>
                </View>
                <View style={styles.detailsRow}>
                  <Text style={[styles.detailsLabel, { color: theme.colors.textSecondary }]}>Pricing:</Text>
                  <Text style={[styles.detailsValue, { color: theme.colors.text }]}>
                    {selectedApp.pricing.charAt(0).toUpperCase() + selectedApp.pricing.slice(1)}
                  </Text>
                </View>
                <View style={styles.detailsRow}>
                  <Text style={[styles.detailsLabel, { color: theme.colors.textSecondary }]}>Type:</Text>
                  <Text style={[styles.detailsValue, { color: theme.colors.text }]}>
                    {selectedApp.type.charAt(0).toUpperCase() + selectedApp.type.slice(1)}
                  </Text>
                </View>
                <View style={styles.detailsRow}>
                  <Text style={[styles.detailsLabel, { color: theme.colors.textSecondary }]}>Popularity:</Text>
                  <Text style={[styles.detailsValue, { color: theme.colors.text }]}>
                    {selectedApp.tickerVotes} votes
                  </Text>
                </View>
              </View>

              {selectedApp.isOAuthProvider && (
                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: theme.colors.text }]}>OAuth Integration</Text>
                  <Text style={[styles.oauthInfo, { color: theme.colors.textSecondary }]}>
                    This app supports OAuth authentication. You can connect it in your wallet settings.
                  </Text>
                </View>
              )}

              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: theme.colors.text }]}>App Store Posting</Text>
                <Text style={[styles.oauthInfo, { color: theme.colors.textSecondary, marginBottom: 12 }]}>
                  Post this app to all app stores via API or on-chain wallet transaction.
                </Text>
                <TouchableOpacity
                  style={[styles.postButton, { backgroundColor: theme.colors.primary }]}
                  onPress={async () => {
                    if (!user?.userId) {
                      Alert.alert('Login Required', 'Please login to post apps');
                      return;
                    }
                    Alert.alert(
                      'Post App',
                      'Choose posting method:',
                      [
                        {
                          text: 'Via API',
                          onPress: async () => {
                            const apiKeyResult = await apiService.generateAPIKey(user.userId);
                            if (apiKeyResult.success && apiKeyResult.apiKey) {
                              Alert.alert('API Key Generated', `Your API key: ${apiKeyResult.apiKey}\n\nUse this to post apps via API.`);
                            }
                          },
                        },
                        {
                          text: 'On-Chain (All Stores)',
                          onPress: () => {
                            Alert.alert(
                              'On-Chain Posting',
                              'Posting on-chain will automatically post to all app stores. Please complete the on-chain transaction first.',
                              [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                  text: 'Continue',
                                  onPress: () => {
                                    // In a real implementation, this would trigger wallet connection
                                    // and on-chain transaction
                                    Alert.alert('Info', 'On-chain posting requires wallet connection and transaction. This feature will be available after wallet integration.');
                                  },
                                },
                              ]
                            );
                          },
                        },
                        { text: 'Cancel', style: 'cancel' },
                      ]
                    );
                  }}
                >
                  <Text style={styles.postButtonText}>Post to App Stores</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalVoteButton, { backgroundColor: selectedApp.color }]}
                onPress={() => handleVote(selectedApp)}
              >
                <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
                <Text style={styles.modalVoteButtonText}>Vote ({selectedApp.tickerVotes})</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <AppHeader title="Apps" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>Loading apps...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Apps" />
      
      {/* Tabs: My Apps, Store, Live */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'my-apps' && styles.tabActive]}
          onPress={() => {
            setActiveTab('my-apps');
            loadApps();
          }}
        >
          <Text style={[styles.tabText, activeTab === 'my-apps' && styles.tabTextActive]}>
            My Apps
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'store' && styles.tabActive]}
          onPress={() => {
            setActiveTab('store');
            loadApps();
          }}
        >
          <Text style={[styles.tabText, activeTab === 'store' && styles.tabTextActive]}>
            Store
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'live' && styles.tabActive]}
          onPress={() => {
            setActiveTab('live');
            loadApps();
          }}
        >
          <Text style={[styles.tabText, activeTab === 'live' && styles.tabTextActive]}>
            Live
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'sdks' && styles.tabActive]}
          onPress={() => {
            setActiveTab('sdks');
          }}
        >
          <Text style={[styles.tabText, activeTab === 'sdks' && styles.tabTextActive]}>
            SDKs & APIs
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
        <Text
          style={[styles.searchInput, { color: theme.colors.text }]}
          onPress={() => Alert.alert('Search', 'Search functionality coming soon')}
        >
          Search apps...
        </Text>
      </View>

      {/* Filters */}
      {renderCategoryFilter()}
      {renderPricingFilter()}
      {renderTypeFilter()}
      {renderTimeFrameFilter()}
      
      {/* New Enhanced Filters */}
      {renderAppSourceFilter()}
      {renderCrossPlatformFilter()}
      {renderFreeBudgetFilter()}
      {renderCryptoFilter()}
      {renderOnlineOfflineFilter()}
      {renderGameModeFilter()}
      {renderDevicesFilter()}

      {/* Regional/Global Toggle */}
      <View style={styles.regionalToggleContainer}>
        <TouchableOpacity
          style={[
            styles.regionalToggle,
            !isGlobal && styles.regionalToggleActive,
            { backgroundColor: theme.colors.surface },
          ]}
          onPress={() => setIsGlobal(false)}
        >
          <Text style={[styles.regionalToggleText, { color: theme.colors.text }]}>Regional</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.regionalToggle,
            isGlobal && styles.regionalToggleActive,
            { backgroundColor: theme.colors.surface },
          ]}
          onPress={() => setIsGlobal(true)}
        >
          <Text style={[styles.regionalToggleText, { color: theme.colors.text }]}>Global</Text>
        </TouchableOpacity>
      </View>
        )}

      {/* Sort Options */}
      <View style={styles.sortContainer}>
        <Text style={[styles.sortLabel, { color: theme.colors.text }]}>Sort by:</Text>
        {(['popularity', 'downloads', 'clicks', 'active', 'name', 'date'] as const).map((sort) => (
          <TouchableOpacity
            key={sort}
            style={[
              styles.sortButton,
              sortBy === sort && styles.sortButtonActive,
            ]}
            onPress={() => setSortBy(sort)}
          >
            <Text
              style={[
                styles.sortButtonText,
                sortBy === sort && styles.sortButtonTextActive,
              ]}
            >
              {sort.charAt(0).toUpperCase() + sort.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Apps List */}
      {filteredApps.length > 0 ? (
        <FlatList
          data={filteredApps}
          renderItem={renderAppCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.appsList}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="apps-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>No apps found</Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Try adjusting your filters
          </Text>
        </View>
      )}

      {renderAppModal()}
    </SafeAreaView>
  );
};

const getMethodColor = (method: string): string => {
  switch (method) {
    case 'GET':
      return '#10B981';
    case 'POST':
      return '#3B82F6';
    case 'PUT':
      return '#F59E0B';
    case 'DELETE':
      return '#EF4444';
    case 'PATCH':
      return '#8B5CF6';
    default:
      return '#6B7280';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#3154A5',
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  filterContainer: {
    marginVertical: 8,
  },
  filterContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: '#3154A5',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  pricingFilterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginVertical: 8,
  },
  pricingButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  pricingButtonActive: {
    backgroundColor: '#3154A5',
  },
  pricingButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  pricingButtonTextActive: {
    color: '#FFFFFF',
  },
  typeFilterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginVertical: 8,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    gap: 4,
  },
  typeButtonActive: {
    backgroundColor: '#3154A5',
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  typeButtonTextActive: {
    color: '#FFFFFF',
  },
  timeFrameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginVertical: 8,
    gap: 8,
  },
  timeFrameLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  timeFrameButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  timeFrameButtonActive: {
    backgroundColor: '#3154A5',
  },
  timeFrameButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  timeFrameButtonTextActive: {
    color: '#FFFFFF',
  },
  regionalToggleContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginVertical: 8,
    gap: 8,
  },
  regionalToggle: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  regionalToggleActive: {
    backgroundColor: '#3154A5',
  },
  regionalToggleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginVertical: 8,
    gap: 8,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    minWidth: 100,
  },
  filterButtonRow: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
  },
  budgetSliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingLeft: 100,
  },
  budgetLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  budgetInputButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginVertical: 8,
    gap: 8,
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  sortButtonActive: {
    backgroundColor: '#3154A5',
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  sortButtonTextActive: {
    color: '#FFFFFF',
  },
  appsList: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  appCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  appCardHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  appIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  appInfo: {
    flex: 1,
  },
  appName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  appDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  appCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  appBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  appStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  voteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  voteCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  platformsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  morePlatforms: {
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    marginBottom: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '500',
  },
  liveFromBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  liveFromText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalAppIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  modalAppInfo: {
    flex: 1,
  },
  modalAppName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  modalAppDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  modalBody: {
    padding: 20,
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  downloadButton: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  downloadButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  downloadButtonInfo: {
    flex: 1,
  },
  downloadButtonPlatform: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  downloadButtonStore: {
    fontSize: 12,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  detailsLabel: {
    fontSize: 14,
  },
  detailsValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  oauthInfo: {
    fontSize: 14,
    lineHeight: 20,
  },
  postButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  postButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  modalVoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  modalVoteButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sdkSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16,
  },
  sdkCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sdkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sdkName: {
    fontSize: 18,
    fontWeight: '700',
  },
  sdkVersion: {
    fontSize: 14,
  },
  sdkDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  sdkActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  sdkButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  sdkButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
  sdkButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  sdkButtonTextSecondary: {
    fontWeight: '600',
  },
  codeBlock: {
    backgroundColor: '#1F2937',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  codeLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  codeText: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  apiSection: {
    padding: 16,
    paddingTop: 0,
  },
  apiCategoryCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  categoryIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  endpointCard: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
    backgroundColor: '#F9FAFB',
  },
  endpointHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  methodBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  methodText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  endpointPath: {
    fontSize: 12,
    fontFamily: 'monospace',
    flex: 1,
  },
  endpointName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  endpointDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  parametersContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  parametersLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  parameterText: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 2,
  },
});

const getMethodColor = (method: string): string => {
  switch (method) {
    case 'GET':
      return '#10B981';
    case 'POST':
      return '#3B82F6';
    case 'PUT':
      return '#F59E0B';
    case 'DELETE':
      return '#EF4444';
    case 'PATCH':
      return '#8B5CF6';
    default:
      return '#6B7280';
  }
};

export default AppsScreen;

