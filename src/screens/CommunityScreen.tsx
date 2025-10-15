import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import DiscordWidgetService from '../services/DiscordWidgetService';
import DiscordAnalyticsService from '../services/DiscordAnalyticsService';
import BotPricingService from '../services/BotPricingService';
import MultiPlatformBotService from '../services/MultiPlatformBotService';
import BotStatsService from '../services/BotStatsService';
import OfflineService from '../services/OfflineService';
import BotsPage from '../components/DeveloperScreen/BotsPage';
import LegalAcceptanceCheckbox from '../components/LegalAcceptanceCheckbox';
import { useAuth } from '../context/UnifiedAuthContext';
import DriveService from '../services/DriveService';
import { CloudDrivenFile } from '../types/driveSystem';

interface CommunityScreenProps {
  navigation: any;
}

const CommunityScreen: React.FC<CommunityScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'widgets' | 'bots' | 'extension'>('widgets');
  const [botTab, setBotTab] = useState<'discord' | 'meta' | 'slack' | 'all-for-2'>('discord');
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [walletConnected, setWalletConnected] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [widgetStats, setWidgetStats] = useState({
    totalWidgets: 0,
    activeWidgets: 0,
    totalUsage: 0
  });
  const [pricingTiers, setPricingTiers] = useState<any[]>([]);
  const [platformCompatibility, setPlatformCompatibility] = useState<any>(null);
  const [platformBotStats, setPlatformBotStats] = useState<any>(null);
  const [totalBotStats, setTotalBotStats] = useState<any>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [syncStatus, setSyncStatus] = useState<any>(null);
  const [showConverter, setShowConverter] = useState(false);
  const [cdJson, setCdJson] = useState('');
  const [convertTarget, setConvertTarget] = useState<'type' | 'spread' | 'show'>('type');
  const [convertId, setConvertId] = useState('');
  const [convertDirection, setConvertDirection] = useState<'export' | 'import'>('export');
  const [isConverting, setIsConverting] = useState(false);


  useEffect(() => {
    initializeOfflineService();
    checkVerificationStatus();
    loadStats();
  }, []);

  const initializeOfflineService = async () => {
    try {
      const offlineService = OfflineService.getInstance();
      await offlineService.initialize();
      
      const syncStatus = offlineService.getSyncStatus();
      setSyncStatus(syncStatus);
      setIsOffline(!syncStatus.isOnline);
    } catch (error) {
      console.error('Error initializing offline service:', error);
    }
  };

  const checkVerificationStatus = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const currentUser = await oauthService.getCurrentUser();
      
      if (!currentUser) {
        setIsVerified(false);
        return;
      }

      // Check if user has Active status and spending password
      const apiSubscriptionService = (await import('../services/APISubscriptionService')).default.getInstance();
      const accessCheck = await apiSubscriptionService.canAccessDeveloperFeatures();
      
      setIsVerified(accessCheck.allowed);
      
      if (!accessCheck.allowed) {
        Alert.alert(
          'Community Access Required',
          `You need Active status and spending password to access community features.\n\nReason: ${accessCheck.reason}`,
          [
            { text: 'Get Active Status', onPress: () => navigation.navigate('Playrate' as any) },
            { text: 'Cancel', style: 'cancel' }
          ]
        );
      }
    } catch (error) {
      console.error('Error checking verification:', error);
      setIsVerified(false);
    }
  };

  const loadStats = async () => {
    try {
      setIsLoading(true);
      
      // Load widget statistics
      const widgetService = DiscordWidgetService;
      const widgetData = await widgetService.getWidgetStats();
      setWidgetStats({
        totalWidgets: widgetData.totalWidgets || 0,
        activeWidgets: widgetData.activeWidgets || 0,
        totalUsage: widgetData.totalUsage || 0
      });

      // Bot statistics are now loaded separately via BotStatsService

      // Load pricing tiers
      const pricingService = BotPricingService.getInstance();
      const tiers = pricingService.getPricingTiers();
      setPricingTiers(tiers);

      // Load platform compatibility
      const multiPlatformService = MultiPlatformBotService.getInstance();
      const compatibility = multiPlatformService.getPricingCompatibility();
      setPlatformCompatibility(compatibility);

      // Load bot stats
      const botStatsService = BotStatsService.getInstance();
      const totalStats = await botStatsService.getTotalStats();
      const platformStats = await botStatsService.getPlatformStats(botTab);
      setTotalBotStats(totalStats);
      setPlatformBotStats(platformStats);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayButton = () => {
    if (!isVerified) {
      Alert.alert(
        'Community Access Required',
        'You need Active status and spending password to access community features!\n\n• Complete Connect step (+10 Py)\n• Complete Active step (+10 Py)\n• Set up spending password',
        [
          { text: 'Get Active Status', onPress: () => navigation.navigate('Playrate' as any) },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    }
  };

  const handleConnectWallet = () => {
    // Navigate to wallet connection
    navigation.navigate('Wallet' as any);
  };

  const handleTermsChange = (accepted: boolean) => {
    setTermsAccepted(accepted);
  };

  const loadBotStats = async (platform: 'discord' | 'meta' | 'slack' | 'all-for-2') => {
    try {
      if (platform === 'all-for-2') {
        // For ALL-FOR-2, show combined stats from all platforms
        const botStatsService = BotStatsService.getInstance();
        const totalStats = await botStatsService.getTotalStats();
        setPlatformBotStats({
          platform: 'all-for-2',
          totalBots: totalStats.totalBots,
          activeBots: totalStats.activeBots,
          totalPy: totalStats.totalPy,
          totalPlays: totalStats.totalPlays,
          pyPerBot: totalStats.totalBots > 0 ? totalStats.totalPy / totalStats.totalBots : 0,
          playsPerBot: totalStats.totalBots > 0 ? totalStats.totalPlays / totalStats.totalBots : 0,
          lastUpdated: totalStats.lastUpdated
        });
      } else {
        const botStatsService = BotStatsService.getInstance();
        const platformStats = await botStatsService.getPlatformStats(platform);
        setPlatformBotStats(platformStats);
      }
    } catch (error) {
      console.error(`Error loading ${platform} stats:`, error);
    }
  };

  const canAccessFeatures = () => {
    return isVerified && walletConnected && termsAccepted;
  };

  const canAccessExtension = () => {
    // Extension can be accessed without wallet/terms requirements
    return true;
  };

  const handleCloudDrivenConvert = async () => {
    if (!user?.userId) return;
    const drive = DriveService.getInstance();

    try {
      setIsConverting(true);
      const rate = await drive.checkAndConsumeRate(user.userId, 'convert');
      if (!rate.allowed) {
        Alert.alert('Rate Limit', rate.error || 'Please try again later.');
        return;
      }

      if (convertDirection === 'export') {
        if (!convertId) {
          Alert.alert('Missing ID', 'Enter a document/spreadsheet/presentation ID to export.');
          return;
        }
        const res = await drive.exportToCloudDriven(user.userId, convertId, convertTarget === 'show' ? 'presentation' : convertTarget === 'spread' ? 'spreadsheet' : 'document');
        if (!res.success || !res.file) {
          Alert.alert('Export Failed', res.error || 'Unknown error');
          return;
        }
        setCdJson(JSON.stringify(res.file, null, 2));
        Alert.alert('Exported', '.cd JSON generated below. You can copy/save it.');
      } else {
        if (!cdJson.trim()) {
          Alert.alert('Missing .cd JSON', 'Paste a valid Cloud Driven file JSON.');
          return;
        }
        let parsed: CloudDrivenFile;
        try {
          parsed = JSON.parse(cdJson);
        } catch {
          Alert.alert('Invalid JSON', 'Please provide a valid .cd JSON.');
          return;
        }
        const res = await drive.importFromCloudDriven(user.userId, parsed);
        if (!res.success) {
          Alert.alert('Import Failed', res.error || 'Unknown error');
          return;
        }
        Alert.alert('Imported', `Created new item with id ${res.newId}`);
        setCdJson('');
        setConvertId('');
      }
    } catch (e) {
      Alert.alert('Error', 'Conversion failed.');
    } finally {
      await drive.finishRate(user!.userId, 'convert');
      setIsConverting(false);
    }
  };

  const renderAccessRequired = () => (
    <View style={styles.playContainer}>
      <View style={styles.accessCard}>
        <Ionicons name="lock-closed" size={48} color="#6B7280" />
        <Text style={styles.accessTitle}>Community Access Required</Text>
        <Text style={styles.accessDescription}>
          Access our community features including widgets and bots
        </Text>
        
        <View style={styles.requirementsList}>
          <View style={styles.requirementItem}>
            <Ionicons 
              name={isVerified ? "checkmark-circle" : "ellipse-outline"} 
              size={20} 
              color={isVerified ? "#10B981" : "#6B7280"} 
            />
            <Text style={[styles.requirementText, isVerified && styles.requirementCompleted]}>
              Active Status & Spending Password
            </Text>
          </View>
          
          <View style={styles.requirementItem}>
            <Ionicons 
              name={walletConnected ? "checkmark-circle" : "ellipse-outline"} 
              size={20} 
              color={walletConnected ? "#10B981" : "#6B7280"} 
            />
            <Text style={[styles.requirementText, walletConnected && styles.requirementCompleted]}>
              Wallet Connected
            </Text>
          </View>
          
          <View style={styles.requirementItem}>
            <Ionicons 
              name={termsAccepted ? "checkmark-circle" : "ellipse-outline"} 
              size={20} 
              color={termsAccepted ? "#10B981" : "#6B7280"} 
            />
            <Text style={[styles.requirementText, termsAccepted && styles.requirementCompleted]}>
              Terms & Conditions Accepted
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.playButton} onPress={handlePlayButton}>
          <Ionicons name="play" size={32} color="#FFF" />
          <Text style={styles.playButtonText}>Get Active Status</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.walletButton} onPress={handleConnectWallet}>
          <Ionicons name="wallet" size={20} color="#3B82F6" />
          <Text style={styles.walletButtonText}>Connect Wallet</Text>
        </TouchableOpacity>

        <View style={styles.legalSection}>
          <LegalAcceptanceCheckbox
            onAcceptanceChange={handleTermsChange}
            style={styles.legalCheckbox}
          />
        </View>
      </View>
    </View>
  );

  const renderWidgetsTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.statsHeader}>
        <Text style={styles.statsTitle}>Widget Statistics</Text>
        <Text style={styles.statsSubtitle}>Community widgets in use</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="grid" size={24} color="#3B82F6" />
          <Text style={styles.statValue}>{widgetStats.totalWidgets}</Text>
          <Text style={styles.statLabel}>Total Widgets</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="pulse" size={24} color="#10B981" />
          <Text style={styles.statValue}>{widgetStats.activeWidgets}</Text>
          <Text style={styles.statLabel}>Active Widgets</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="trending-up" size={24} color="#F59E0B" />
          <Text style={styles.statValue}>{widgetStats.totalUsage.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Total Usage</Text>
        </View>
      </View>

      <View style={styles.featureSection}>
        <Text style={styles.sectionTitle}>Widget Features</Text>
        <View style={styles.featureList}>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.featureText}>Portfolio tracking widgets</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.featureText}>Real-time price displays</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.featureText}>Customizable themes</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="heart" size={20} color="#EF4444" />
            <Text style={styles.featureText}>Donation widgets with 0% fees</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.featureText}>API integration</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.actionButton}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.actionButtonText}>Create Widget</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderExtensionTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.statsHeader}>
        <Text style={styles.statsTitle}>Browser Extension</Text>
        <Text style={styles.statsSubtitle}>Connect your wallet to any website</Text>
      </View>

      <View style={styles.extensionFeatures}>
        <Text style={styles.sectionTitle}>Extension Features</Text>
        <View style={styles.featureList}>
          <View style={styles.featureItem}>
            <Ionicons name="wallet" size={20} color="#10B981" />
            <Text style={styles.featureText}>Crypto payments on any website</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="shield-checkmark" size={20} color="#10B981" />
            <Text style={styles.featureText}>Secure transaction signing</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="flash" size={20} color="#10B981" />
            <Text style={styles.featureText}>Instant wallet connections</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="eye" size={20} color="#10B981" />
            <Text style={styles.featureText}>Real-time balance display</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="key" size={20} color="#10B981" />
            <Text style={styles.featureText}>Private key management</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="link" size={20} color="#10B981" />
            <Text style={styles.featureText}>dApp integration</Text>
          </View>
        </View>
      </View>

      <View style={styles.extensionSteps}>
        <Text style={styles.sectionTitle}>How to Install</Text>
        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>1</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Install Extension</Text>
            <Text style={styles.stepDescription}>
              Add the extension to your browser from the store
            </Text>
          </View>
        </View>

        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>2</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Connect Wallet</Text>
            <Text style={styles.stepDescription}>
              Link your existing wallet or create a new one
            </Text>
          </View>
        </View>

        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>3</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Start Using</Text>
            <Text style={styles.stepDescription}>
              Make payments and interact with dApps instantly
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.actionButton}>
        <Ionicons name="download" size={20} color="#FFFFFF" />
        <Text style={styles.actionButtonText}>Install Extension</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderBotsTab = () => (
    <ScrollView style={styles.tabContent}>
      {/* Platform Tabs */}
      <View style={styles.platformTabContainer}>
        {[
          { id: 'discord', label: 'Discord', icon: 'logo-discord' },
          { id: 'meta', label: 'Meta', icon: 'logo-facebook' },
          { id: 'slack', label: 'Slack', icon: 'logo-slack' },
          { id: 'all-for-2', label: 'ALL-FOR-2', icon: 'star' }
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.platformTab,
              botTab === tab.id && styles.platformTabActive
            ]}
            onPress={() => {
              setBotTab(tab.id as any);
              loadBotStats(tab.id as any);
            }}
          >
            <Ionicons 
              name={tab.icon as any} 
              size={20} 
              color={botTab === tab.id ? '#FFFFFF' : '#6B7280'} 
            />
            <Text style={[
              styles.platformTabLabel,
              botTab === tab.id && styles.platformTabLabelActive
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Platform Stats Header */}
      <View style={styles.statsHeader}>
        <Text style={styles.statsTitle}>
          {botTab === 'all-for-2' ? 'ALL-FOR-2 Bundle' : botTab.charAt(0).toUpperCase() + botTab.slice(1)} Bot Statistics
        </Text>
            <Text style={styles.statsSubtitle}>
          {botTab === 'all-for-2' 
            ? `Total ${platformBotStats?.totalBots || 0} bots across Discord + Meta + Slack`
            : `Total ${platformBotStats?.totalBots || 0} ${botTab === 'meta' ? 'Meta (Facebook, WhatsApp, Instagram)' : botTab} bots`
          }
        </Text>
      </View>

      {/* Platform Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="chatbubbles" size={24} color="#8B5CF6" />
          <Text style={styles.statValue}>{platformBotStats?.totalBots || 0}</Text>
          <Text style={styles.statLabel}>Total Bots</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="pulse" size={24} color="#10B981" />
          <Text style={styles.statValue}>{platformBotStats?.activeBots || 0}</Text>
          <Text style={styles.statLabel}>Active Bots</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="diamond" size={24} color="#F59E0B" />
          <Text style={styles.statValue}>{(platformBotStats?.totalPy || 0).toLocaleString()}</Text>
          <Text style={styles.statLabel}>Py</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="play" size={24} color="#3B82F6" />
          <Text style={styles.statValue}>{(platformBotStats?.totalPlays || 0).toLocaleString()}</Text>
          <Text style={styles.statLabel}>Plays</Text>
        </View>
      </View>

      {/* Total Stats Section */}
      {totalBotStats && (
        <View style={styles.totalStatsSection}>
          <Text style={styles.sectionTitle}>Total Across All Platforms</Text>
          <View style={styles.totalStatsGrid}>
            <View style={styles.totalStatCard}>
              <Text style={styles.totalStatValue}>{totalBotStats.totalBots}</Text>
              <Text style={styles.totalStatLabel}>Total Bots</Text>
            </View>
            <View style={styles.totalStatCard}>
              <Text style={styles.totalStatValue}>{totalBotStats.totalPy.toLocaleString()}</Text>
              <Text style={styles.totalStatLabel}>Total Py</Text>
            </View>
            <View style={styles.totalStatCard}>
              <Text style={styles.totalStatValue}>{totalBotStats.totalPlays.toLocaleString()}</Text>
              <Text style={styles.totalStatLabel}>Total Plays</Text>
            </View>
          </View>
        </View>
      )}

      <TouchableOpacity style={styles.actionButton}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.actionButtonText}>Create {botTab.charAt(0).toUpperCase() + botTab.slice(1)} Bot</Text>
      </TouchableOpacity>

      {/* Pricing Tiers */}
      <View style={styles.pricingSection}>
        <Text style={styles.sectionTitle}>
          {botTab === 'all-for-2' ? 'ALL-FOR-2 Bundle Pricing' : 'Bot Pricing'}
        </Text>
        {pricingTiers
          .filter(tier => {
            if (botTab === 'all-for-2') {
              // Show only ALL-FOR-2 related tiers
              return tier.id === 'all_for_2' || tier.id === 'all_for_2_plus';
            }
            // Show all tiers except ALL-FOR-2 specific ones
            return tier.id !== 'all_for_2' && tier.id !== 'all_for_2_plus';
          })
          .map((tier) => (
          <View key={tier.id} style={[styles.pricingCard, tier.popular && styles.popularCard]}>
            <View style={styles.pricingHeader}>
              <Text style={styles.pricingName}>{tier.name}</Text>
              {tier.popular && (
                <View style={styles.popularBadge}>
                  <Text style={styles.popularText}>POPULAR</Text>
                </View>
              )}
            </View>
            <Text style={styles.pricingPrice}>
              {tier.price === 0 ? 'FREE' : `$${tier.price}/${tier.type === 'monthly' ? 'month' : 'year'}`}
            </Text>
            <Text style={styles.pricingDescription}>{tier.description}</Text>
            <View style={styles.pricingFeatures}>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={styles.featureText}>{tier.features.rateLimit} commands/hour</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={styles.featureText}>
                  Donations: {tier.features.donationSplit.botOwner}% Bot Owner, {tier.features.donationSplit.dispenser}% Dispenser
                </Text>
              </View>
              {tier.features.aiSupport && (
                <View style={styles.featureItem}>
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  <Text style={styles.featureText}>Claude AI Support</Text>
                </View>
              )}
            </View>
          </View>
        ))}
      </View>

      {/* Platform Compatibility */}
      {platformCompatibility && (
        <View style={styles.platformSection}>
          <Text style={styles.sectionTitle}>Platform Support</Text>
          <View style={styles.platformGrid}>
            <View style={styles.platformCard}>
              <Ionicons name="logo-discord" size={32} color="#5865F2" />
              <Text style={styles.platformName}>Discord</Text>
              <Text style={styles.platformStatus}>✅ Supported</Text>
              <Text style={styles.platformNotes}>{platformCompatibility.discord.notes}</Text>
            </View>
            <View style={styles.platformCard}>
              <Ionicons name="logo-slack" size={32} color="#4A154B" />
              <Text style={styles.platformName}>Slack</Text>
              <Text style={styles.platformStatus}>✅ Supported</Text>
              <Text style={styles.platformNotes}>{platformCompatibility.slack.notes}</Text>
            </View>
            <View style={styles.platformCard}>
              <Ionicons name="logo-facebook" size={32} color="#1877F2" />
              <Text style={styles.platformName}>Meta</Text>
              <Text style={styles.platformStatus}>✅ Supported</Text>
              <Text style={styles.platformNotes}>Facebook, WhatsApp, Instagram, Messenger</Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading community features...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Community</Text>
        <View style={styles.headerSpacer} />
      </View>

      {!canAccessFeatures() && activeTab !== 'extension' ? (
        renderAccessRequired()
      ) : (
        <>
          <View style={styles.tabContainer}>
            {[
              { id: 'widgets', label: 'Widgets', icon: 'grid' },
              { id: 'bots', label: 'Bots', icon: 'chatbubbles' },
              { id: 'extension', label: 'Extension', icon: 'extension-puzzle' }
            ].map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tab,
                  activeTab === tab.id && styles.tabActive
                ]}
                onPress={() => setActiveTab(tab.id as any)}
              >
                <Ionicons 
                  name={tab.icon as any} 
                  size={20} 
                  color={activeTab === tab.id ? '#007AFF' : '#8E8E93'} 
                />
                <Text style={[
                  styles.tabLabel,
                  activeTab === tab.id && styles.tabLabelActive
                ]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'widgets' && canAccessFeatures() && renderWidgetsTab()}
          {activeTab === 'bots' && canAccessFeatures() && renderBotsTab()}
          {activeTab === 'extension' && canAccessExtension() && renderExtensionTab()}
        </>
      )}

      <View style={{ paddingHorizontal: 16, marginTop: 12 }}>
        <TouchableOpacity style={styles.converterCTA} onPress={() => setShowConverter(true)}>
          <Ionicons name="document-text" size={22} color="#3154A5" />
          <Text style={styles.converterCTAText}>Free Cloud Driven (.cd) Converter</Text>
        </TouchableOpacity>
        <Text style={styles.converterHint}>Fair-use: up to 3 at once, 20 per 5 minutes.</Text>
      </View>

      <Modal visible={showConverter} transparent animationType="fade" onRequestClose={() => setShowConverter(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cloud Driven Converter</Text>
            <Text style={styles.modalSubtitle}>Export your items to .cd or import from .cd JSON.</Text>

            <View style={styles.row}>
              <TouchableOpacity style={[styles.toggle, convertDirection==='export' && styles.toggleActive]} onPress={() => setConvertDirection('export')}>
                <Text style={[styles.toggleText, convertDirection==='export' && styles.toggleTextActive]}>Export</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.toggle, convertDirection==='import' && styles.toggleActive]} onPress={() => setConvertDirection('import')}>
                <Text style={[styles.toggleText, convertDirection==='import' && styles.toggleTextActive]}>Import</Text>
              </TouchableOpacity>
            </View>

            {convertDirection === 'export' && (
              <>
                <View style={styles.row}>
                  {(['type','spread','show'] as const).map(k => (
                    <TouchableOpacity key={k} style={[styles.toggle, convertTarget===k && styles.toggleActive]} onPress={() => setConvertTarget(k)}>
                      <Text style={[styles.toggleText, convertTarget===k && styles.toggleTextActive]}>{k.toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Enter item ID to export"
                  value={convertId}
                  onChangeText={setConvertId}
                />
              </>
            )}

            {convertDirection === 'import' && (
              <ScrollView style={styles.textArea}>
                <TextInput
                  style={styles.inputMultiline}
                  placeholder="Paste .cd JSON here"
                  value={cdJson}
                  onChangeText={setCdJson}
                  multiline
                />
              </ScrollView>
            )}

            <View style={styles.row}>
              <TouchableOpacity style={[styles.primaryButton, isConverting && { opacity: 0.6 }]} onPress={handleCloudDrivenConvert} disabled={isConverting}>
                <Text style={styles.primaryButtonText}>{isConverting ? 'Working...' : (convertDirection==='export' ? 'Export to .cd' : 'Import .cd')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setShowConverter(false)}>
                <Text style={styles.secondaryButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  playContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  accessCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    maxWidth: 400,
    width: '100%',
  },
  accessTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  accessDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  requirementsList: {
    width: '100%',
    marginBottom: 24,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  requirementText: {
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 12,
  },
  requirementCompleted: {
    color: '#10B981',
    fontWeight: '600',
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  playButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  walletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  walletButtonText: {
    color: '#3B82F6',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  legalSection: {
    width: '100%',
  },
  legalCheckbox: {
    marginTop: 0,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  tabActive: {
    backgroundColor: '#F3F4F6',
  },
  tabLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#8E8E93',
    marginLeft: 8,
  },
  tabLabelActive: {
    color: '#007AFF',
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  statsHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  statsTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  statsSubtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  featureSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  featureList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 16,
    color: '#1F2937',
    marginLeft: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  pricingSection: {
    marginTop: 24,
  },
  pricingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  popularCard: {
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  pricingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pricingName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  popularBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  pricingPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3B82F6',
    marginBottom: 8,
  },
  pricingDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  pricingFeatures: {
    gap: 8,
  },
  platformSection: {
    marginTop: 24,
  },
  platformGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  platformCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  platformName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 4,
  },
  platformStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
    marginBottom: 8,
  },
  platformNotes: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 16,
  },
  platformTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginBottom: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  platformTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  platformTabActive: {
    backgroundColor: '#3B82F6',
  },
  platformTabLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 8,
  },
  platformTabLabelActive: {
    color: '#FFFFFF',
  },
  totalStatsSection: {
    marginTop: 24,
  },
  totalStatsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  totalStatCard: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  totalStatValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  totalStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  offlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 8,
    gap: 4,
  },
  offlineText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#D97706',
  },
  extensionFeatures: {
    marginBottom: 24,
  },
  extensionSteps: {
    marginBottom: 24,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  converterCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  converterCTAText: {
    color: '#3154A5',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  converterHint: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '92%',
    maxWidth: 520,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 8,
  },
  toggle: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: '#3154A5',
  },
  toggleText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  toggleTextActive: {
    color: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fff',
  },
  textArea: {
    maxHeight: 240,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  inputMultiline: {
    minHeight: 120,
    padding: 12,
    color: '#111827',
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#374151',
    fontWeight: '700',
  },
});

export default CommunityScreen;
