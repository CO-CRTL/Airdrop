/**
 * Provider Manager Modal
 * UI for managing cloud providers, OAuth connections, and API keys
 * Supports both OAuth and manual key configuration
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { useOAuthProviderManager } from '../../hooks/useOAuthProviderManager';
import MultiProviderService from '../../services/MultiProviderService';
import ProviderCostWarningService, { ProviderCostWarning } from '../../services/ProviderCostWarningService';
import type { CloudProvider, OAuthProvider } from '../../services/MultiProviderService';

interface ProviderManagerModalProps {
  visible: boolean;
  onClose: () => void;
}

const ProviderManagerModal: React.FC<ProviderManagerModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const {
    providerSetup,
    isSyncing,
    isLoading,
    connectOAuth,
    addManualProvider,
    syncData,
    reload,
  } = useOAuthProviderManager();

  const providerService = MultiProviderService.getInstance();
  const costWarningService = ProviderCostWarningService.getInstance();

  const [showManualKeyInput, setShowManualKeyInput] = useState<string | null>(null);
  const [manualKeys, setManualKeys] = useState({
    apiKey: '',
    clientId: '',
    clientSecret: '',
    endpoint: '',
  });
  const [costWarnings, setCostWarnings] = useState<ProviderCostWarning[]>([]);
  const [showSwapProvider, setShowSwapProvider] = useState<string | null>(null);

  useEffect(() => {
    if (visible && user?.userId) {
      loadCostWarnings();
    }
  }, [visible, user?.userId]);

  const loadCostWarnings = async () => {
    if (!user?.userId) return;
    try {
      const warnings = await costWarningService.checkProviderUsage(user.userId);
      setCostWarnings(warnings);
    } catch (error) {
      console.error('Error loading cost warnings:', error);
    }
  };

  const handleSwapProvider = async (newPrimary: CloudProvider) => {
    if (!user?.userId) return;
    
    Alert.alert(
      'Swap Primary Provider',
      `Are you sure you want to make ${newPrimary.toUpperCase()} your primary provider? Data will be synced to the new primary.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Swap',
          onPress: async () => {
            try {
              await providerService.swapPrimaryProvider(user.userId, newPrimary);
              Alert.alert('Success', `Primary provider changed to ${newPrimary.toUpperCase()}`);
              await reload();
              setShowSwapProvider(null);
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to swap provider');
            }
          },
        },
      ]
    );
  };

  const handleOAuthConnect = async (provider: OAuthProvider) => {
    const result = await connectOAuth(provider);
    if (result.success) {
      Alert.alert('Success', `${provider} connected successfully`);
    } else {
      Alert.alert('Error', result.error || 'Failed to connect OAuth');
    }
  };

  const handleManualKeySave = async (providerId: string) => {
    if (!manualKeys.apiKey && !manualKeys.clientId) {
      Alert.alert('Error', 'Please provide at least an API Key or Client ID');
      return;
    }

    const result = await addManualProvider(
      providerId as any,
      {
        apiKey: manualKeys.apiKey || undefined,
        clientId: manualKeys.clientId || undefined,
        clientSecret: manualKeys.clientSecret || undefined,
        endpoint: manualKeys.endpoint || undefined,
      }
    );

    if (result.success) {
      Alert.alert('Success', `${providerId} configured successfully`);
      setShowManualKeyInput(null);
      setManualKeys({ apiKey: '', clientId: '', clientSecret: '', endpoint: '' });
    } else {
      Alert.alert('Error', result.error || 'Failed to configure provider');
    }
  };

  const getProviderIcon = (providerId: string) => {
    const icons: Record<string, string> = {
      aws: 'cloud',
      gcp: 'logo-google',
      azure: 'logo-microsoft',
      supabase: 'server',
      groq: 'flash',
      mongodb: 'server',
      netlify: 'globe',
    };
    return icons[providerId] || 'cloud';
  };

  const getProviderColor = (providerId: string) => {
    const colors: Record<string, string> = {
      aws: '#FF9900',
      gcp: '#4285F4',
      azure: '#0078D4',
      supabase: '#3ECF8E',
      groq: '#8B5CF6',
      mongodb: '#47A248',
      netlify: '#00C7B7',
    };
    return colors[providerId] || theme.colors.primary;
  };

  if (!providerSetup) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Cloud Providers
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Cost Warnings */}
            {costWarnings.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Usage Warnings
                </Text>
                {costWarnings.map((warning) => (
                  <View
                    key={warning.providerId}
                    style={[
                      styles.warningCard,
                      {
                        backgroundColor: 
                          warning.warningLevel === 'critical' 
                            ? '#FEE2E2' 
                            : warning.warningLevel === 'warning'
                            ? '#FEF3C7'
                            : '#EFF6FF',
                        borderColor:
                          warning.warningLevel === 'critical'
                            ? '#EF4444'
                            : warning.warningLevel === 'warning'
                            ? '#F59E0B'
                            : '#3B82F6',
                      },
                    ]}
                  >
                    <View style={styles.warningHeader}>
                      <Ionicons
                        name={
                          warning.warningLevel === 'critical'
                            ? 'alert-circle'
                            : 'warning'
                        }
                        size={24}
                        color={
                          warning.warningLevel === 'critical'
                            ? '#EF4444'
                            : '#F59E0B'
                        }
                      />
                      <View style={styles.warningContent}>
                        <Text
                          style={[
                            styles.warningTitle,
                            {
                              color:
                                warning.warningLevel === 'critical'
                                  ? '#EF4444'
                                  : '#F59E0B',
                            },
                          ]}
                        >
                          {warning.providerId.toUpperCase()} - {Math.max(
                            warning.percentageUsed.storage,
                            warning.percentageUsed.requests,
                            warning.percentageUsed.bandwidth
                          ).toFixed(0)}% Used
                        </Text>
                        <Text style={[styles.warningMessage, { color: theme.colors.text }]}>
                          {warning.message}
                        </Text>
                        {warning.estimatedCost > 0 && (
                          <Text
                            style={[
                              styles.estimatedCost,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Estimated cost: ${warning.estimatedCost.toFixed(2)}/month
                          </Text>
                        )}
                        <TouchableOpacity
                          style={[
                            styles.upgradeButton,
                            {
                              backgroundColor:
                                warning.warningLevel === 'critical'
                                  ? '#EF4444'
                                  : '#3B82F6',
                            },
                          ]}
                          onPress={async () => {
                            // Track referral click
                            await providerService.trackProviderReferral(
                              user!.userId,
                              warning.providerId as CloudProvider
                            );
                            Linking.openURL(warning.upgradeUrl);
                          }}
                        >
                          <Text style={styles.upgradeButtonText}>
                            {warning.actionRequired ? 'Upgrade Now' : 'View Plans'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Active Providers */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Active Providers
                </Text>
                <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
                  {providerSetup?.activeProviders?.filter((p: any) => p.enabled).length || 0} active
                </Text>
              </View>
              
              {providerSetup.activeProviders?.map((provider: any) => (
                <View
                  key={provider.providerId}
                  style={[
                    styles.providerCard,
                    { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
                  ]}
                >
                  <View style={styles.providerHeader}>
                    <View style={styles.providerInfo}>
                      <Ionicons
                        name={getProviderIcon(provider.providerId) as any}
                        size={24}
                        color={getProviderColor(provider.providerId)}
                      />
                      <View style={styles.providerDetails}>
                        <Text style={[styles.providerName, { color: theme.colors.text }]}>
                          {provider.providerId.toUpperCase()}
                        </Text>
                        <Text style={[styles.providerType, { color: theme.colors.textSecondary }]}>
                          {provider.type === 'primary' ? 'Primary' : 'Backup'}
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={provider.enabled}
                      onValueChange={(value) => {
                        // TODO: Implement enable/disable
                        Alert.alert('Info', 'Provider enable/disable coming soon');
                      }}
                    />
                  </View>
                  
                  {provider.connectedVia && (
                    <Text style={[styles.connectedVia, { color: theme.colors.textSecondary }]}>
                      Connected via: {provider.connectedVia}
                    </Text>
                  )}

                  {provider.requiresPayment && provider.paymentTier && (
                    <View style={styles.paymentBadge}>
                      <Text style={[styles.paymentText, { color: theme.colors.text }]}>
                        Tier: {provider.paymentTier}
                      </Text>
                    </View>
                  )}

                  {/* Swap to Primary Button */}
                  {provider.type === 'backup' && provider.enabled && (
                    <TouchableOpacity
                      style={[styles.swapButton, { borderColor: theme.colors.primary }]}
                      onPress={() => setShowSwapProvider(
                        showSwapProvider === provider.providerId ? null : provider.providerId
                      )}
                    >
                      <Ionicons name="swap-horizontal" size={16} color={theme.colors.primary} />
                      <Text style={[styles.swapButtonText, { color: theme.colors.primary }]}>
                        Make Primary
                      </Text>
                    </TouchableOpacity>
                  )}

                  {showSwapProvider === provider.providerId && (
                    <View style={styles.swapConfirm}>
                      <Text style={[styles.swapConfirmText, { color: theme.colors.text }]}>
                        Make {provider.providerId.toUpperCase()} your primary provider?
                      </Text>
                      <View style={styles.swapConfirmButtons}>
                        <TouchableOpacity
                          style={[styles.swapConfirmButton, { borderColor: theme.colors.border }]}
                          onPress={() => setShowSwapProvider(null)}
                        >
                          <Text style={[styles.swapConfirmButtonText, { color: theme.colors.text }]}>
                            Cancel
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.swapConfirmButton, { backgroundColor: theme.colors.primary }]}
                          onPress={() => handleSwapProvider(provider.providerId as CloudProvider)}
                        >
                          <Text style={[styles.swapConfirmButtonText, { color: '#fff' }]}>
                            Confirm
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              ))}
            </View>

            {/* OAuth Connections */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                OAuth Connections
              </Text>
              
              <TouchableOpacity
                style={[
                  styles.oauthButton,
                  { backgroundColor: theme.colors.primary },
                  providerSetup.oauthConnections?.includes('google') && {
                    backgroundColor: '#4285F4',
                  },
                ]}
                onPress={() => handleOAuthConnect('google')}
                disabled={isSyncing || providerSetup.oauthConnections?.includes('google')}
              >
                <Ionicons name="logo-google" size={20} color="#fff" />
                <Text style={styles.oauthButtonText}>
                  {providerSetup.oauthConnections?.includes('google')
                    ? 'Google Connected'
                    : 'Connect Google'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.oauthButton,
                  { backgroundColor: theme.colors.primary },
                  providerSetup.oauthConnections?.includes('twitter') && {
                    backgroundColor: '#000000',
                  },
                ]}
                onPress={() => handleOAuthConnect('twitter')}
                disabled={isSyncing || providerSetup.oauthConnections?.includes('twitter')}
              >
                <Ionicons name="logo-twitter" size={20} color="#fff" />
                <Text style={styles.oauthButtonText}>
                  {providerSetup.oauthConnections?.includes('twitter')
                    ? 'Twitter Connected'
                    : 'Connect Twitter'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Manual API Key Providers */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Add Provider via API Keys
              </Text>
              
              {['groq', 'mongodb', 'netlify'].map((providerId) => (
                <View key={providerId}>
                  <TouchableOpacity
                    style={[
                      styles.manualProviderButton,
                      { borderColor: theme.colors.border },
                      showManualKeyInput === providerId && {
                        borderColor: theme.colors.primary,
                      },
                    ]}
                    onPress={() =>
                      setShowManualKeyInput(
                        showManualKeyInput === providerId ? null : providerId
                      )
                    }
                  >
                    <Ionicons
                      name={getProviderIcon(providerId) as any}
                      size={20}
                      color={getProviderColor(providerId)}
                    />
                    <Text style={[styles.manualProviderText, { color: theme.colors.text }]}>
                      {providerId.toUpperCase()}
                    </Text>
                    <Ionicons
                      name={showManualKeyInput === providerId ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={theme.colors.text}
                    />
                  </TouchableOpacity>

                  {showManualKeyInput === providerId && (
                    <View style={styles.keyInputContainer}>
                      <TextInput
                        style={[
                          styles.keyInput,
                          { backgroundColor: theme.colors.background, color: theme.colors.text },
                        ]}
                        placeholder="API Key"
                        placeholderTextColor={theme.colors.textSecondary}
                        value={manualKeys.apiKey}
                        onChangeText={(text) => setManualKeys({ ...manualKeys, apiKey: text })}
                        secureTextEntry
                      />
                      <TextInput
                        style={[
                          styles.keyInput,
                          { backgroundColor: theme.colors.background, color: theme.colors.text },
                        ]}
                        placeholder="Client ID (optional)"
                        placeholderTextColor={theme.colors.textSecondary}
                        value={manualKeys.clientId}
                        onChangeText={(text) => setManualKeys({ ...manualKeys, clientId: text })}
                      />
                      <TextInput
                        style={[
                          styles.keyInput,
                          { backgroundColor: theme.colors.background, color: theme.colors.text },
                        ]}
                        placeholder="Client Secret (optional)"
                        placeholderTextColor={theme.colors.textSecondary}
                        value={manualKeys.clientSecret}
                        onChangeText={(text) => setManualKeys({ ...manualKeys, clientSecret: text })}
                        secureTextEntry
                      />
                      <TouchableOpacity
                        style={[styles.saveButton, { backgroundColor: theme.colors.primary }]}
                        onPress={() => handleManualKeySave(providerId)}
                      >
                        <Text style={styles.saveButtonText}>Save</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))}
            </View>

            {/* Sync Button */}
            <TouchableOpacity
              style={[styles.syncButton, { backgroundColor: theme.colors.primary }]}
              onPress={syncData}
              disabled={isSyncing}
            >
              <Ionicons name="sync" size={20} color="#fff" />
              <Text style={styles.syncButtonText}>
                {isSyncing ? 'Syncing...' : 'Sync All Providers'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  providerCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  providerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  providerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  providerDetails: {
    gap: 4,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  providerType: {
    fontSize: 12,
  },
  connectedVia: {
    fontSize: 12,
    marginTop: 8,
  },
  paymentBadge: {
    marginTop: 8,
    padding: 4,
    borderRadius: 4,
  },
  paymentText: {
    fontSize: 12,
    fontWeight: '500',
  },
  oauthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 8,
  },
  oauthButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  manualProviderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
    gap: 8,
  },
  manualProviderText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  keyInputContainer: {
    padding: 12,
    gap: 8,
    marginBottom: 8,
  },
  keyInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  saveButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 16,
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 12,
  },
  warningCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  warningHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  warningContent: {
    flex: 1,
    gap: 4,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  warningMessage: {
    fontSize: 12,
    lineHeight: 16,
  },
  estimatedCost: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  upgradeButton: {
    marginTop: 8,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  upgradeButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  swapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  swapButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  swapConfirm: {
    marginTop: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    gap: 8,
  },
  swapConfirmText: {
    fontSize: 12,
    marginBottom: 8,
  },
  swapConfirmButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  swapConfirmButton: {
    flex: 1,
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  swapConfirmButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ProviderManagerModal;

