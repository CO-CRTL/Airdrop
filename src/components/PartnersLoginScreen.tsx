/**
 * Partners Login Screen
 * PARTNERS (SECURE OAUTH 2.0)
 * Comprehensive login with OAuth providers and API key input
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import OAuthService from '../services/OAuthService';
import AIProviderService from '../services/AIProviderService';
import WalletStatsService from '../services/WalletStatsService';
import { getProviderConfig } from '../config/OAuthProviderConfig';
import CryptoRiskWarning from './CryptoRiskWarning';

interface PartnersLoginScreenProps {
  onOAuthSuccess: (user: any) => void;
  onRecoveryPhrase: () => void;
  onCreateWallet: () => void;
  onKeyInput?: (providerId: string, apiKey: string) => void;
}

// AI/Cloud providers that support single key input
const KEY_INPUT_PROVIDERS = [
  { id: 'claude', name: 'Claude', icon: 'chatbubbles', color: '#FF6B6B' },
  { id: 'openai', name: 'OpenAI', icon: 'logo-openai', color: '#10A37F' },
  { id: 'github_copilot', name: 'Copilot', icon: 'code', color: '#238636' },
  { id: 'aws_bedrock', name: 'AWS Bedrock', icon: 'cloud', color: '#FF9900' },
  { id: 'gemini', name: 'Gemini', icon: 'logo-google', color: '#4285F4' },
  { id: 'aws', name: 'AWS', icon: 'cloud', color: '#FF9900' },
  { id: 'gcp', name: 'GCP', icon: 'logo-google', color: '#4285F4' },
  { id: 'azure', name: 'Azure', icon: 'logo-microsoft', color: '#0078D4' },
  { id: 'supabase', name: 'Supabase', icon: 'server', color: '#3ECF8E' },
  { id: 'perplexity', name: 'Perplexity', icon: 'search', color: '#000000' },
  { id: 'groq', name: 'Groq', icon: 'flash', color: '#8B5CF6' },
  { id: 'coreweave', name: 'CoreWeave', icon: 'cube', color: '#00D9FF' },
  { id: 'windsurf', name: 'Windsurf', icon: 'code-slash', color: '#000000' },
  { id: 'mongodb', name: 'MongoDB', icon: 'leaf', color: '#47A248' },
  { id: 'netlify', name: 'Netlify', icon: 'cloud', color: '#00AD9F' },
];

// OAuth providers organized by groups
const OAUTH_GROUPS = [
  // Row 1
  ['google', 'discord', 'unity', 'outlook', 'apple'],
  // Row 2
  ['facebook', 'shopify', 'twitter', 'epic'],
  // Row 3
  ['yahoo', 'tradingview', 'robinhood', 'tesla'],
  // Row 4
  ['twitch', 'github', 'gitlab', 'slack'],
  // Row 5
  ['uber', 'zoom', 'notion', 'itch'],
  // Row 6
  ['sage', 'linkedin', 'airtable', 'apple'],
  // Row 7
  ['stripe', 'paypal', 'square', 'indeed'],
  // Row 8
  ['strava', 'oaura', 'monzo', 'starling'],
  // Row 9
  ['wise', 'venmo', 'quickbooks', 'telegram'],
  // Row 10
  ['medium', 'pinterest', 'reddit', 'snapchat'],
  // Row 11
  ['docusign', 'lyft', 'aliexpress', 'sonos'],
  // Row 12
  ['spotify', 'bestbuy', 'giphy', 'soundcloud'],
  // Row 13
  ['zillow'],
];

const PartnersLoginScreen: React.FC<PartnersLoginScreenProps> = ({
  onOAuthSuccess,
  onRecoveryPhrase,
  onCreateWallet,
  onKeyInput,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [showRiskWarning, setShowRiskWarning] = useState(false);
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [walletStats, setWalletStats] = useState<{
    allTime: number;
    last24h: number;
  } | null>(null);

  const oauthService = OAuthService.getInstance();

  // Load wallet statistics
  useEffect(() => {
    const loadStats = async () => {
      try {
        const stats = await WalletStatsService.getInstance().getWalletStats();
        setWalletStats({
          allTime: stats.allTimeWalletsCreated,
          last24h: stats.walletsConnectedLast24h,
        });
      } catch (error) {
        console.error('Error loading wallet stats:', error);
        setWalletStats({ allTime: 0, last24h: 0 });
      }
    };
    loadStats();
    const interval = setInterval(loadStats, 15000);
    return () => clearInterval(interval);
  }, []);

  // Filter providers based on search
  const filteredKeyProviders = KEY_INPUT_PROVIDERS.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredOAuthGroups = OAUTH_GROUPS.map(group =>
    group.filter(id => {
      const config = getProviderConfig(id);
      return config && config.displayName.toLowerCase().includes(searchQuery.toLowerCase());
    })
  ).filter(group => group.length > 0);

  const handleOAuthLogin = async (providerId: string) => {
    // Show risk warning if not acknowledged
    if (!riskAcknowledged) {
      setShowRiskWarning(true);
      return;
    }
    
    setIsLoading(providerId);
    try {
      const methodMap: Record<string, () => Promise<any>> = {
        google: () => oauthService.signInWithGoogle(),
        discord: () => oauthService.signInWithDiscord(),
        unity: () => oauthService.signInWithUnity(),
        outlook: () => oauthService.signInWithOutlook(),
        apple: () => oauthService.signInWithApple(),
        facebook: () => oauthService.signInWithFacebook(),
        shopify: () => oauthService.signInWithShopify(),
        twitter: () => oauthService.signInWithTwitter(),
        epic: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        yahoo: () => oauthService.signInWithYahoo(),
        tradingview: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        robinhood: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        tesla: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        twitch: () => oauthService.signInWithTwitch(),
        github: () => oauthService.signInWithGitHub(),
        gitlab: () => oauthService.signInWithGitLab(),
        slack: () => oauthService.signInWithSlack(),
        uber: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        zoom: () => oauthService.signInWithZoom(),
        notion: () => oauthService.signInWithNotion(),
        itch: () => oauthService.signInWithItch(),
        sage: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        linkedin: () => oauthService.signInWithLinkedIn(),
        airtable: () => oauthService.signInWithAirtable(),
        stripe: () => oauthService.signInWithStripe(),
        paypal: () => oauthService.signInWithPayPal(),
        square: () => oauthService.signInWithSquare(),
        indeed: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        strava: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        oaura: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        monzo: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        starling: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        wise: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        venmo: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        quickbooks: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        telegram: () => oauthService.signInWithTelegram(),
        medium: () => oauthService.signInWithMedium(),
        pinterest: () => oauthService.signInWithPinterest(),
        reddit: () => oauthService.signInWithReddit(),
        snapchat: () => oauthService.signInWithSnapchat(),
        docusign: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        lyft: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        aliexpress: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        sonos: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        spotify: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        bestbuy: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        giphy: () => Promise.resolve({ success: false, error: 'Coming soon' }),
        soundcloud: () => oauthService.signInWithSoundCloud(),
        zillow: () => Promise.resolve({ success: false, error: 'Coming soon' }),
      };

      const method = methodMap[providerId];
      if (!method) {
        Alert.alert('Error', 'Provider not implemented');
        return;
      }

      const result = await method();
      if (result.success && result.user) {
        onOAuthSuccess(result.user);
      } else {
        Alert.alert('Login Failed', result.error || 'Authentication failed');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Login failed');
    } finally {
      setIsLoading(null);
    }
  };

  const handleKeyInput = async () => {
    if (!selectedProvider || !apiKey.trim()) {
      Alert.alert('Error', 'Please enter an API key');
      return;
    }

    setIsLoading(selectedProvider);
    try {
      // Call the callback if provided
      if (onKeyInput) {
        await onKeyInput(selectedProvider, apiKey.trim());
      }

      // Also save to AIProviderService if it's an AI provider
      const aiProviderService = AIProviderService;
      const userId = user?.userId || 'guest';
      const result = await aiProviderService.addProvider(
        userId,
        selectedProvider as any,
        apiKey.trim()
      );

      if (result.success) {
        Alert.alert('Success', 'API key saved successfully');
        setShowKeyInput(false);
        setApiKey('');
        setSelectedProvider(null);
      } else {
        Alert.alert('Error', result.error || 'Failed to save API key');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save API key');
    } finally {
      setIsLoading(null);
    }
  };

  const openKeyInput = (providerId: string) => {
    setSelectedProvider(providerId);
    setShowKeyInput(true);
  };

  const renderProviderButton = (providerId: string, isOAuth: boolean = true) => {
    const config = getProviderConfig(providerId);
    if (!config) return null;

    const provider = isOAuth
      ? config
      : KEY_INPUT_PROVIDERS.find(p => p.id === providerId);

    if (!provider) return null;

    const isLoadingProvider = isLoading === providerId;

    return (
      <TouchableOpacity
        key={providerId}
        style={[
          styles.providerButton,
          { backgroundColor: theme.colors.surface },
          isLoadingProvider && styles.providerButtonLoading,
        ]}
        onPress={() => {
          if (isOAuth) {
            handleOAuthLogin(providerId);
          } else {
            openKeyInput(providerId);
          }
        }}
        disabled={isLoadingProvider}
      >
        {isLoadingProvider ? (
          <ActivityIndicator size="small" color={provider.color || config.color} />
        ) : (
          <>
            <Ionicons
              name={provider.icon as any || config.icon as any}
              size={24}
              color={provider.color || config.color}
            />
            <Text style={[styles.providerName, { color: theme.colors.text }]}>
              {provider.name || config.displayName}
            </Text>
          </>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          PARTNERS (SECURE OAUTH 2.0)
        </Text>
      </View>

      {/* Search */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search providers..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* CREATE WALLET - SEEDPHRASE - KEYS */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            CREATE WALLET - SEEDPHRASE - KEYS →
          </Text>
          <View style={styles.keyInputRow}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
              onPress={onCreateWallet}
            >
              <Ionicons name="wallet" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>CREATE WALLET</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.secondary }]}
              onPress={onRecoveryPhrase}
            >
              <Ionicons name="key" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>SEEDPHRASE</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Key Input Providers */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            &lt;SINGLE KEY INPUT&gt;
          </Text>
          <View style={styles.providersGrid}>
            {filteredKeyProviders.map(provider => renderProviderButton(provider.id, false))}
          </View>
        </View>

        {/* OAuth Providers */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            OAUTH PROVIDERS
          </Text>
          {filteredOAuthGroups.map((group, groupIndex) => (
            <View key={groupIndex} style={styles.providersRow}>
              {group.map(providerId => renderProviderButton(providerId, true))}
            </View>
          ))}
        </View>

        {/* Queue / Stats */}
        <View style={[styles.queueSection, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.queueTitle, { color: theme.colors.text }]}>QUEUE</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {walletStats?.allTime.toLocaleString() || '0'}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                All-time Wallets Created
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {walletStats?.last24h.toLocaleString() || '0'}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                Wallets connected in the last 24 hours
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Key Input Modal */}
      <Modal
        visible={showKeyInput}
        transparent
        animationType="slide"
        onRequestClose={() => setShowKeyInput(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Enter API Key
              </Text>
              <TouchableOpacity onPress={() => setShowKeyInput(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            {selectedProvider && (
              <View style={styles.modalBody}>
                <Text style={[styles.modalLabel, { color: theme.colors.text }]}>
                  {KEY_INPUT_PROVIDERS.find(p => p.id === selectedProvider)?.name || selectedProvider}
                </Text>
                <TextInput
                  style={[
                    styles.keyInput,
                    { backgroundColor: theme.colors.background, color: theme.colors.text },
                  ]}
                  placeholder="Enter API key..."
                  placeholderTextColor={theme.colors.textSecondary}
                  value={apiKey}
                  onChangeText={setApiKey}
                  secureTextEntry
                  multiline
                />
                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    { backgroundColor: theme.colors.primary },
                    isLoading === selectedProvider && styles.submitButtonDisabled,
                  ]}
                  onPress={handleKeyInput}
                  disabled={isLoading === selectedProvider}
                >
                  {isLoading === selectedProvider ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.submitButtonText}>Save Key</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Crypto Risk Warning Modal */}
      <CryptoRiskWarning
        visible={showRiskWarning}
        onAcknowledge={() => {
          setRiskAcknowledged(true);
          setShowRiskWarning(false);
        }}
        required={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 40,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    margin: 16,
    borderRadius: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  keyInputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  providersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  providersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  providerButton: {
    width: '23%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    gap: 4,
    minWidth: 70,
  },
  providerButtonLoading: {
    opacity: 0.6,
  },
  providerName: {
    fontSize: 10,
    textAlign: 'center',
    fontWeight: '500',
  },
  queueSection: {
    margin: 16,
    padding: 16,
    borderRadius: 8,
    marginBottom: 32,
  },
  queueTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  statsRow: {
    gap: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalBody: {
    gap: 12,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  keyInput: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  submitButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default PartnersLoginScreen;

