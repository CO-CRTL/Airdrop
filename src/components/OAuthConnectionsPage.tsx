import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import OAuthService from '../services/OAuthService';
import MiningSystemService from '../services/MiningSystemService';
import OAuthRecoveryModal from './OAuthRecoveryModal';

interface OAuthConnectionsPageProps {
  visible: boolean;
  onClose: () => void;
}

const OAuthConnectionsPage: React.FC<OAuthConnectionsPageProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { currentLanguage } = useLanguage();
  const [connectedProviders, setConnectedProviders] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [canAddProvider, setCanAddProvider] = useState(false);
  const [lastAddedDate, setLastAddedDate] = useState<string | null>(null);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [providerTrophies, setProviderTrophies] = useState<Record<string, number>>({});
  const [providerQP, setProviderQP] = useState<Record<string, number>>({});
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      loadOAuthStatus();
      checkActiveStatus();
      loadProviderTrophies();
    }
  }, [visible]);

  const loadProviderTrophies = async () => {
    try {
      const TrophyNFTService = (await import('../services/TrophyNFTService')).default;
      const trophyService = TrophyNFTService.getInstance();
      const QualityPointsService = (await import('../services/QualityPointsService')).default;
      const qpService = QualityPointsService.getInstance();
      
      const trophies: Record<string, number> = {};
      const qp: Record<string, number> = {};
      
      // Load trophies allocated to each OAuth provider
      for (const provider of oauthProviders) {
        if (provider.id !== 'create') {
          // Get trophies allocated to this provider (as a brand/entity)
          const providerTrophiesList = trophyService.getTrophiesAllocatedTo(provider.id);
          trophies[provider.id] = providerTrophiesList.length;
          
          // Get QP earned from this provider
          // This would come from OAuth action tracking
          const providerQPValue = await (qpService as any).getProviderQP?.(provider.id) || 0;
          qp[provider.id] = providerQPValue;
        }
      }
      
      setProviderTrophies(trophies);
      setProviderQP(qp);
    } catch (error) {
      console.error('Error loading provider trophies:', error);
    }
  };

  const loadOAuthStatus = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const providers = (oauthService as any).getConnectedProviders?.() || [];
      setConnectedProviders(providers);
      
      // Check if user can add a new provider (only one per day when active)
      const lastAdded = (oauthService as any).getLastProviderAddedDate?.() || null;
      setLastAddedDate(lastAdded);
      
      const today = new Date().toDateString();
      setCanAddProvider(lastAdded !== today);
    } catch (error) {
      console.error('Error loading OAuth status:', error);
    }
  };

  const checkActiveStatus = () => {
    try {
      const miningRates = MiningSystemService.getMiningRates();
      const isActiveState = (miningRates?.baseRates?.active || 0) > 0;
      setIsActive(isActiveState);
    } catch (error) {
      console.error('Error checking active status:', error);
    }
  };

  const handleConnectProvider = async (provider: string) => {
    if (!isActive) {
      Alert.alert(
        'Not Active',
        'You must be in Active state to connect OAuth providers. Please complete the on-chain transaction first.',
        [{ text: 'OK' }]
      );
      return;
    }

    if (!canAddProvider) {
      Alert.alert(
        'Daily Limit Reached',
        'You can only add one OAuth provider per day. Please try again tomorrow.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      const oauthService = OAuthService.getInstance();
      await (oauthService as any).connectProvider?.(provider);
      await loadOAuthStatus();
      Alert.alert('Success', `${provider} connected successfully!`);
    } catch (error) {
      Alert.alert('Error', `Failed to connect ${provider}`);
    }
  };

  const handleRecoveryInitiated = async (email: string, phone: string) => {
    try {
      // This would integrate with your recovery service
      console.log('Recovery initiated for:', { email, phone });
      
      // Simulate recovery process
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      Alert.alert(
        'Recovery Instructions Sent',
        'Please check your email/phone for recovery instructions. Follow the link to regain access to your account.'
      );
    } catch (error) {
      throw new Error('Failed to initiate recovery');
    }
  };

  const handleDisconnectProvider = async (provider: string) => {
    Alert.alert(
      'Disconnect Provider',
      `Are you sure you want to disconnect ${provider}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            try {
              const oauthService = OAuthService.getInstance();
              await (oauthService as any).disconnectProvider?.(provider);
              await loadOAuthStatus();
              Alert.alert('Success', `${provider} disconnected successfully!`);
            } catch (error) {
              Alert.alert('Error', `Failed to disconnect ${provider}`);
            }
          },
        },
      ]
    );
  };

  const oauthProviders = [
    {
      id: 'google',
      name: 'Google',
      icon: 'logo-google',
      color: '#4285F4',
      description: 'Connect with Google account',
      category: 'OAuth',
    },
    {
      id: 'discord',
      name: 'Discord',
      icon: 'logo-discord',
      color: '#5865F2',
      description: 'Connect with Discord account',
      category: 'OAuth',
    },
    {
      id: 'huawei',
      name: 'Huawei',
      icon: 'phone-portrait',
      color: '#FF6900',
      description: 'Connect with Huawei account (Parent Provider - Email, Watches, Wearables, Gadgets, Cloud)',
      category: 'OAuth',
    },
    {
      id: 'email',
      name: 'Email',
      icon: 'mail',
      color: '#10B981',
      description: '6-digit code → seed phrase',
      category: 'Traditional',
    },
    {
      id: 'number',
      name: 'Number',
      icon: 'call',
      color: '#F59E0B',
      description: '6-digit code + password/pin',
      category: 'Traditional',
    },
    {
      id: 'seed',
      name: 'Seed Phrase',
      icon: 'key',
      color: '#8B5CF6',
      description: 'Import existing Cardano wallet',
      category: 'Crypto',
    },
    {
      id: 'create',
      name: 'Create Wallet',
      icon: 'add-circle',
      color: '#EF4444',
      description: 'Generate new wallet + password/pin',
      category: 'Crypto',
    },
  ];

  const renderProviderCard = (provider: typeof oauthProviders[0]) => {
    const isConnected = connectedProviders.includes(provider.id);
    const canConnect = isActive && canAddProvider && !isConnected;
    const trophyCount = providerTrophies[provider.id] || 0;
    const qpEarned = providerQP[provider.id] || 0;

    return (
      <TouchableOpacity
        key={provider.id}
        style={[
          styles.providerCard,
          { backgroundColor: theme.colors.surface },
          isConnected && styles.connectedCard,
        ]}
        onPress={() => {
          if (isConnected) {
            setSelectedProvider(provider.id);
          }
        }}
      >
        <View style={styles.providerHeader}>
          <View style={styles.providerInfo}>
            <Ionicons
              name={provider.icon as any}
              size={32}
              color={provider.color}
            />
            <View style={styles.providerDetails}>
              <View style={styles.providerNameRow}>
                <Text style={[styles.providerName, { color: theme.colors.text }]}>
                  {provider.name}
                </Text>
                {trophyCount > 0 && (
                  <View style={[styles.trophyBadge, { backgroundColor: '#F59E0B' + '20' }]}>
                    <Ionicons name="trophy" size={14} color="#F59E0B" />
                    <Text style={[styles.trophyCount, { color: '#F59E0B' }]}>
                      {trophyCount}
                    </Text>
                  </View>
                )}
              </View>
              <Text
                style={[styles.providerDescription, { color: theme.colors.textSecondary }]}
              >
                {provider.description}
              </Text>
              {isConnected && qpEarned > 0 && (
                <Text style={[styles.providerQP, { color: theme.colors.primary }]}>
                  QP Earned: {qpEarned}
                </Text>
              )}
            </View>
          </View>
          <View style={styles.providerStatus}>
            {isConnected ? (
              <View style={styles.connectedStatus}>
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                <Text style={styles.connectedText}>Connected</Text>
              </View>
            ) : (
              <View style={styles.disconnectedStatus}>
                <Ionicons name="close-circle" size={20} color="#6B7280" />
                <Text style={styles.disconnectedText}>Not Connected</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.providerActions}>
          {isConnected ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.disconnectButton]}
              onPress={() => handleDisconnectProvider(provider.id)}
            >
              <Ionicons name="close" size={16} color="#EF4444" />
              <Text style={styles.disconnectButtonText}>Disconnect</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.connectButton,
                !canConnect && styles.disabledButton,
              ]}
              onPress={() => handleConnectProvider(provider.id)}
              disabled={!canConnect}
            >
              <Ionicons
                name="add"
                size={16}
                color={canConnect ? '#FFFFFF' : '#9CA3AF'}
              />
              <Text
                style={[
                  styles.connectButtonText,
                  !canConnect && styles.disabledButtonText,
                ]}
              >
                Connect
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                OAuth Connections
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.content}>
            {/* Status Banner */}
            <View style={[
              styles.statusBanner,
              { backgroundColor: isActive ? '#D1FAE5' : '#FEF3C7' }
            ]}>
              <Ionicons
                name={isActive ? 'checkmark-circle' : 'warning'}
                size={20}
                color={isActive ? '#059669' : '#D97706'}
              />
              <Text style={[
                styles.statusText,
                { color: isActive ? '#059669' : '#D97706' }
              ]}>
                {isActive
                  ? 'Active Status: You can connect OAuth providers'
                  : 'Not Active: Complete on-chain transaction to unlock OAuth connections'
                }
              </Text>
            </View>

            {/* Daily Limit Info */}
            {isActive && (
              <View style={[
                styles.limitBanner,
                { backgroundColor: canAddProvider ? '#D1FAE5' : '#FEE2E2' }
              ]}>
                <Ionicons
                  name={canAddProvider ? 'time' : 'lock-closed'}
                  size={16}
                  color={canAddProvider ? '#059669' : '#DC2626'}
                />
                <Text style={[
                  styles.limitText,
                  { color: canAddProvider ? '#059669' : '#DC2626' }
                ]}>
                  {canAddProvider
                    ? 'You can add one OAuth provider today'
                    : `Daily limit reached. Last added: ${lastAddedDate || 'Unknown'}`
                  }
                </Text>
              </View>
            )}

            {/* Recovery Button */}
            <TouchableOpacity
              style={styles.recoveryButton}
              onPress={() => setShowRecoveryModal(true)}
            >
              <Ionicons name="key" size={20} color="#FFFFFF" />
              <Text style={styles.recoveryButtonText}>Account Recovery</Text>
            </TouchableOpacity>

            {/* Provider List */}
            <View style={styles.providersList}>
              {['OAuth', 'Traditional', 'Crypto'].map((category) => (
                <View key={category} style={styles.categorySection}>
                  <Text style={[styles.categoryTitle, { color: theme.colors.text }]}>
                    {category}
                  </Text>
                  {oauthProviders
                    .filter(provider => provider.category === category)
                    .map(renderProviderCard)}
                </View>
              ))}
            </View>

            {/* Info Section */}
            <View style={[styles.infoSection, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
                About OAuth Connections
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • Connect OAuth providers to enhance your Guild experience
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • You can only add one provider per day when Active
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • Connected providers unlock additional Guild features
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • You can disconnect providers at any time
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>

    <OAuthRecoveryModal
      visible={showRecoveryModal}
      onClose={() => setShowRecoveryModal(false)}
      onRecoveryInitiated={handleRecoveryInitiated}
    />

      {/* Provider Details Modal */}
      {selectedProvider && (() => {
        const provider = oauthProviders.find(p => p.id === selectedProvider);
        if (!provider) return null;

        const trophyCount = providerTrophies[selectedProvider] || 0;
        const qpEarned = providerQP[selectedProvider] || 0;

        return (
          <Modal
            visible={true}
            transparent
            animationType="slide"
            onRequestClose={() => setSelectedProvider(null)}
          >
            <View style={styles.modalOverlay}>
              <View style={[styles.detailsModal, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.detailsHeader}>
                  <View style={styles.detailsProviderInfo}>
                    <Ionicons name={provider.icon as any} size={32} color={provider.color} />
                    <Text style={[styles.detailsProviderName, { color: theme.colors.text }]}>
                      {provider.name}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedProvider(null)}>
                    <Ionicons name="close" size={24} color={theme.colors.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.detailsContent}>
                  <View style={styles.detailsSection}>
                    <Text style={[styles.detailsSectionTitle, { color: theme.colors.text }]}>
                      Quality Points (QP)
                    </Text>
                    <View style={[styles.detailsStatCard, { backgroundColor: theme.colors.background }]}>
                      <Text style={[styles.detailsStatValue, { color: theme.colors.primary }]}>
                        {qpEarned.toLocaleString()}
                      </Text>
                      <Text style={[styles.detailsStatLabel, { color: theme.colors.textSecondary }]}>
                        Total QP Earned
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={[styles.detailsSectionTitle, { color: theme.colors.text }]}>
                      Trophies Allocated
                    </Text>
                    <View style={[styles.detailsStatCard, { backgroundColor: theme.colors.background }]}>
                      <View style={styles.detailsTrophyRow}>
                        <Ionicons name="trophy" size={24} color="#F59E0B" />
                        <Text style={[styles.detailsStatValue, { color: '#F59E0B' }]}>
                          {trophyCount}
                        </Text>
                      </View>
                      <Text style={[styles.detailsStatLabel, { color: theme.colors.textSecondary }]}>
                        Trophies allocated to {provider.name}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={[styles.detailsSectionTitle, { color: theme.colors.text }]}>
                      Provider Information
                    </Text>
                    <Text style={[styles.detailsDescription, { color: theme.colors.textSecondary }]}>
                      {provider.description}
                    </Text>
                    <Text style={[styles.detailsDescription, { color: theme.colors.textSecondary }]}>
                      Trophies allocated to OAuth providers represent community recognition and support for the platform.
                    </Text>
                  </View>
                </ScrollView>
              </View>
            </View>
          </Modal>
        );
      })()}
    </>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
    borderRadius: 16,
    padding: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  statusText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  limitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 6,
    marginBottom: 20,
    gap: 6,
  },
  limitText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  providersList: {
    gap: 12,
    marginBottom: 20,
  },
  categorySection: {
    marginBottom: 20,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#374151',
  },
  providerCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  connectedCard: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  providerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  providerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  providerDetails: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  providerDescription: {
    fontSize: 14,
  },
  providerStatus: {
    alignItems: 'flex-end',
  },
  connectedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  connectedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  disconnectedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  disconnectedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  providerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  connectButton: {
    backgroundColor: '#3154A5',
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  disconnectButton: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  disconnectButtonText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#F3F4F6',
  },
  disabledButtonText: {
    color: '#9CA3AF',
  },
  infoSection: {
    padding: 16,
    borderRadius: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  recoveryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 20,
    gap: 8,
  },
  recoveryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default OAuthConnectionsPage;
