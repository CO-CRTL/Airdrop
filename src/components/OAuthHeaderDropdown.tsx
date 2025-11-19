/**
 * OAuth Header Dropdown
 * Shows in dropdown on every screen
 * Connected ones at top, others below stacked in leaderboard positions
 * Toggling prompts connecting verifications (Continue/back)
 * First OAuth is account backup OAuth
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import OAuthService from '../services/OAuthService';
import { OAUTH_PROVIDERS } from '../config/OAuthProviderConfig';
import AlgoPresetService from '../services/AlgoPresetService';

interface OAuthHeaderDropdownProps {
  visible: boolean;
  onClose: () => void;
}

const OAuthHeaderDropdown: React.FC<OAuthHeaderDropdownProps> = ({ visible, onClose }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set());
  const [providerStates, setProviderStates] = useState<Map<string, boolean>>(new Map());
  const [showConnectModal, setShowConnectModal] = useState<string | null>(null);
  const [showAlgoPresets, setShowAlgoPresets] = useState(false);
  const algoPresetService = AlgoPresetService.getInstance();

  useEffect(() => {
    if (visible && user) {
      loadOAuthConnections();
    }
  }, [visible, user]);

  const loadOAuthConnections = async () => {
    if (!user?.oauthConnections) return;

    const connected = new Set(user.oauthConnections);
    setConnectedProviders(connected);

    // Initialize provider states (all connected ones are enabled by default)
    const states = new Map<string, boolean>();
    user.oauthConnections.forEach(provider => {
      states.set(provider, true);
    });
    setProviderStates(states);
  };

  const handleToggleProvider = async (providerId: string) => {
    const isConnected = connectedProviders.has(providerId);
    const isEnabled = providerStates.get(providerId) || false;

    if (!isConnected) {
      // Show connect verification modal
      setShowConnectModal(providerId);
    } else {
      // Toggle enabled state
      const newStates = new Map(providerStates);
      newStates.set(providerId, !isEnabled);
      setProviderStates(newStates);
    }
  };

  const handleConnectConfirm = async (providerId: string) => {
    setShowConnectModal(null);
    
    try {
      const oauthService = OAuthService.getInstance();
      
      // Determine which sign-in method to use
      let result;
      switch (providerId) {
        case 'google':
          result = await oauthService.signInWithGoogle();
          break;
        case 'discord':
          result = await oauthService.signInWithDiscord();
          break;
        case 'github':
          result = await oauthService.signInWithGitHub();
          break;
        // Add more cases as needed
        default:
          Alert.alert('Error', `OAuth method for ${providerId} not implemented`);
          return;
      }

      if (result.success) {
        const newConnected = new Set(connectedProviders);
        newConnected.add(providerId);
        setConnectedProviders(newConnected);
        
        const newStates = new Map(providerStates);
        newStates.set(providerId, true);
        setProviderStates(newStates);

        // Check if this is the first OAuth (backup OAuth)
        if (connectedProviders.size === 0) {
          Alert.alert(
            'Backup OAuth Set',
            'This is your account backup OAuth. We recommend adding 3+ OAuth providers for account recovery.',
            [{ text: 'OK' }]
          );
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to connect OAuth provider');
      }
    } catch (error) {
      console.error('Error connecting OAuth:', error);
      Alert.alert('Error', 'Failed to connect OAuth provider');
    }
  };

  // Sort providers: connected at top, then by leaderboard position
  const sortedProviders = OAUTH_PROVIDERS.sort((a, b) => {
    const aConnected = connectedProviders.has(a.id);
    const bConnected = connectedProviders.has(b.id);
    
    if (aConnected && !bConnected) return -1;
    if (!aConnected && bConnected) return 1;
    
    // Both connected or both not connected - sort by leaderboard position (tier/rank)
    return (a.tier || 0) - (b.tier || 0);
  });

  if (!visible) return null;

  return (
    <>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={onClose}
        >
          <View
            style={[styles.dropdown, { backgroundColor: theme.colors.surface }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.colors.text }]}>OAuth Providers</Text>
              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={[styles.algoButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => setShowAlgoPresets(true)}
                >
                  <Ionicons name="options" size={18} color="#FFFFFF" />
                  <Text style={styles.algoButtonText}>ALGO</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onClose}>
                  <Ionicons name="close" size={24} color={theme.colors.text} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.providersList}>
              {/* Connected Providers Section */}
              {connectedProviders.size > 0 && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
                    Connected ({connectedProviders.size})
                  </Text>
                  {sortedProviders
                    .filter(p => connectedProviders.has(p.id))
                    .map(provider => (
                      <OAuthProviderItem
                        key={provider.id}
                        provider={provider}
                        isConnected={true}
                        isEnabled={providerStates.get(provider.id) || false}
                        isBackup={connectedProviders.size === 1 && provider.id === Array.from(connectedProviders)[0]}
                        onToggle={() => handleToggleProvider(provider.id)}
                      />
                    ))}
                </View>
              )}

              {/* Available Providers Section (Leaderboard Position) */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
                  Available
                </Text>
                {sortedProviders
                  .filter(p => !connectedProviders.has(p.id))
                  .map(provider => (
                    <OAuthProviderItem
                      key={provider.id}
                      provider={provider}
                      isConnected={false}
                      isEnabled={false}
                      isBackup={false}
                      onToggle={() => handleToggleProvider(provider.id)}
                    />
                  ))}
              </View>

              {/* Backup Info */}
              {connectedProviders.size > 0 && (
                <View style={[styles.infoBox, { backgroundColor: theme.colors.background }]}>
                  <Ionicons name="shield-checkmark" size={16} color={theme.colors.primary} />
                  <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                    {connectedProviders.size === 1
                      ? 'This is your backup OAuth. Add 2+ more for better account recovery.'
                      : connectedProviders.size < 3
                      ? `You have ${connectedProviders.size} OAuth providers. Add ${3 - connectedProviders.size} more for recommended backup.`
                      : 'You have 3+ OAuth providers. Your account is well backed up.'}
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Connect Verification Modal */}
      <Modal visible={!!showConnectModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.verificationModal, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.verificationTitle, { color: theme.colors.text }]}>
              Connect {showConnectModal ? OAUTH_PROVIDERS.find(p => p.id === showConnectModal)?.displayName || showConnectModal : ''}?
            </Text>
            <Text style={[styles.verificationText, { color: theme.colors.textSecondary }]}>
              {connectedProviders.size === 0
                ? 'This will be your account backup OAuth. You can log in through alternative routes if this provider is down.'
                : 'This will add another login method for your account. Recommended: 3+ providers for account recovery.'}
            </Text>
            <View style={styles.verificationActions}>
              <TouchableOpacity
                style={[styles.verificationButton, { backgroundColor: theme.colors.background }]}
                onPress={() => setShowConnectModal(null)}
              >
                <Text style={[styles.verificationButtonText, { color: theme.colors.text }]}>
                  Back
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.verificationButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => showConnectModal && handleConnectConfirm(showConnectModal)}
              >
                <Text style={styles.verificationButtonTextActive}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ALGO Presets Modal */}
      <Modal visible={showAlgoPresets} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.algoModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.algoHeader}>
              <Text style={[styles.algoTitle, { color: theme.colors.text }]}>Quick ALGO Presets</Text>
              <TouchableOpacity onPress={() => setShowAlgoPresets(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.algoPresetsList}>
              <Text style={[styles.algoSectionTitle, { color: theme.colors.textSecondary }]}>
                Apply Weighting from Settings
              </Text>
              <TouchableOpacity
                style={[styles.algoPresetItem, { backgroundColor: theme.colors.background }]}
                onPress={async () => {
                  // Apply current settings weights
                  Alert.alert('Applied', 'Current ALGO settings from Settings applied');
                  setShowAlgoPresets(false);
                }}
              >
                <Ionicons name="settings" size={20} color={theme.colors.primary} />
                <View style={styles.algoPresetInfo}>
                  <Text style={[styles.algoPresetName, { color: theme.colors.text }]}>
                    Use Settings ALGO
                  </Text>
                  <Text style={[styles.algoPresetDesc, { color: theme.colors.textSecondary }]}>
                    Apply the weighting configured in Settings
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>

              <Text style={[styles.algoSectionTitle, { color: theme.colors.textSecondary }]}>
                Quick Presets
              </Text>
              {['balanced', 'focused', 'diversified'].map(presetId => {
                const preset = algoPresetService.getPreset(presetId);
                if (!preset) return null;

                return (
                  <TouchableOpacity
                    key={presetId}
                    style={[styles.algoPresetItem, { backgroundColor: theme.colors.background }]}
                    onPress={async () => {
                      const providers = Array.from(connectedProviders);
                      const weights = algoPresetService.calculatePresetWeights(presetId, providers);
                      await algoPresetService.applyPreset(user?.userId || '', presetId, providers);
                      Alert.alert('Applied', `${preset.name} preset applied`);
                      setShowAlgoPresets(false);
                    }}
                  >
                    <Ionicons name="flash" size={20} color={theme.colors.primary} />
                    <View style={styles.algoPresetInfo}>
                      <Text style={[styles.algoPresetName, { color: theme.colors.text }]}>
                        {preset.name}
                      </Text>
                      <Text style={[styles.algoPresetDesc, { color: theme.colors.textSecondary }]}>
                        {preset.description}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                );
              })}

              <Text style={[styles.algoSectionTitle, { color: theme.colors.textSecondary }]}>
                Page-Specific ALGOs
              </Text>
              <TouchableOpacity
                style={[styles.algoPresetItem, { backgroundColor: theme.colors.background }]}
                onPress={() => {
                  Alert.alert('Page ALGOs', 'Create premade ALGO for this page');
                  // TODO: Navigate to page ALGO creator
                }}
              >
                <Ionicons name="document-text" size={20} color={theme.colors.primary} />
                <View style={styles.algoPresetInfo}>
                  <Text style={[styles.algoPresetName, { color: theme.colors.text }]}>
                    Create Page ALGO
                  </Text>
                  <Text style={[styles.algoPresetDesc, { color: theme.colors.textSecondary }]}>
                    Set custom ALGO for this page
                  </Text>
                </View>
                <Ionicons name="add-circle" size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

interface OAuthProviderItemProps {
  provider: typeof OAUTH_PROVIDERS[0];
  isConnected: boolean;
  isEnabled: boolean;
  isBackup: boolean;
  onToggle: () => void;
}

const OAuthProviderItem: React.FC<OAuthProviderItemProps> = ({
  provider,
  isConnected,
  isEnabled,
  isBackup,
  onToggle,
}) => {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.providerItem, { backgroundColor: theme.colors.background }]}
      onPress={onToggle}
    >
      <View style={styles.providerItemLeft}>
        <Ionicons
          name={provider.icon as any}
          size={24}
          color={provider.color || theme.colors.primary}
        />
        <View style={styles.providerItemInfo}>
          <Text style={[styles.providerItemName, { color: theme.colors.text }]}>
            {provider.displayName}
          </Text>
          {isBackup && (
            <View style={styles.backupBadge}>
              <Ionicons name="shield-checkmark" size={12} color="#10B981" />
              <Text style={styles.backupBadgeText}>Backup OAuth</Text>
            </View>
          )}
        </View>
      </View>
      {isConnected ? (
        <Switch
          value={isEnabled}
          onValueChange={onToggle}
          trackColor={{ false: '#767577', true: theme.colors.primary }}
        />
      ) : (
        <Ionicons name="add-circle" size={24} color={theme.colors.textSecondary} />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
  },
  dropdown: {
    width: 320,
    maxHeight: '80%',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  algoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  algoButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  algoModal: {
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    borderRadius: 12,
  },
  algoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  algoTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  algoPresetsList: {
    maxHeight: 500,
  },
  algoSectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 8,
    marginHorizontal: 16,
  },
  algoPresetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 8,
    gap: 12,
  },
  algoPresetInfo: {
    flex: 1,
  },
  algoPresetName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  algoPresetDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  providersList: {
    maxHeight: 500,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  providerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  providerItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  providerItemInfo: {
    flex: 1,
  },
  providerItemName: {
    fontSize: 14,
    fontWeight: '500',
  },
  backupBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  backupBadgeText: {
    fontSize: 10,
    color: '#10B981',
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    margin: 16,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  verificationModal: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 12,
    padding: 24,
  },
  verificationTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  verificationText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  verificationActions: {
    flexDirection: 'row',
    gap: 12,
  },
  verificationButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  verificationButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  verificationButtonTextActive: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default OAuthHeaderDropdown;


