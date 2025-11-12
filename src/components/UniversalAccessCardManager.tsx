/**
 * Universal Access Card Manager Component
 * 
 * Create and manage universal access cards with 0 fees
 * - On-chain, user-owned data
 * - Support for phone, ring, glasses, card, watch
 * - Multi-OAuth consensus
 * - QP rewards
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import UniversalAccessService from '../services/UniversalAccessService';
import { 
  UniversalAccessCard, 
  AccessDeviceType, 
  AccessType,
  AccessPermissions 
} from '../types/universalAccess';

interface UniversalAccessCardManagerProps {
  onCardCreated?: (card: UniversalAccessCard) => void;
  onCardSelected?: (card: UniversalAccessCard) => void;
  compact?: boolean;
}

const UniversalAccessCardManager: React.FC<UniversalAccessCardManagerProps> = ({
  onCardCreated,
  onCardSelected,
  compact = false
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [accessCards, setAccessCards] = useState<UniversalAccessCard[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [selectedCard, setSelectedCard] = useState<UniversalAccessCard | null>(null);
  const [loading, setLoading] = useState(false);
  const [minting, setMinting] = useState(false);

  // Create card form state
  const [newCard, setNewCard] = useState({
    name: '',
    description: '',
    deviceType: 'phone' as AccessDeviceType,
    deviceId: '',
    capabilities: {
      nfc: true,
      qr: true,
      bluetooth: false,
      rfid: false,
      biometric: false,
    },
    accessTypes: ['ev_charging'] as AccessType[],
    priority: 'security' as 'security' | 'speed', // ADA+IAG for security, ERG+IAG for speed
    addToApplePay: false,
    addToGooglePay: false,
  });

  // Deploy access form state
  const [deployAccess, setDeployAccess] = useState({
    accessType: 'ev_charging' as AccessType,
    oauthProviders: ['google', 'apple'] as string[],
    requiredCount: 1,
    expiry: '',
    maxUses: '',
    allowedUsers: [user?.id || ''],
  });

  const accessService = UniversalAccessService.getInstance();
  const userId = user?.id || 'guest';
  const walletAddress = user?.walletAddress || '';

  useEffect(() => {
    loadAccessCards();
  }, [userId]);

  const loadAccessCards = async () => {
    if (!userId) return;
    try {
      const cards = accessService.getUserAccessCards(userId);
      setAccessCards(cards);
    } catch (error) {
      console.error('Error loading access cards:', error);
    }
  };

  const handleCreateCard = async () => {
    if (!newCard.name || !newCard.deviceId) {
      Alert.alert('Validation', 'Please fill in name and device ID');
      return;
    }

    if (!walletAddress) {
      Alert.alert('Error', 'Wallet address required. Please connect your wallet.');
      return;
    }

    try {
      setMinting(true);
      const result = await accessService.createAccessCard({
        userId,
        walletAddress,
        deviceType: newCard.deviceType,
        deviceId: newCard.deviceId,
        capabilities: newCard.capabilities,
        accessTypes: newCard.accessTypes,
        name: newCard.name,
        description: newCard.description,
        priority: newCard.priority, // ADA+IAG (security) or ERG+IAG (speed)
        addToApplePay: newCard.addToApplePay,
        addToGooglePay: newCard.addToGooglePay,
      });

      if (result.success && result.accessCard) {
        await loadAccessCards();
        setShowCreateModal(false);
        setNewCard({
          name: '',
          description: '',
          deviceType: 'phone',
          deviceId: '',
          capabilities: {
            nfc: true,
            qr: true,
            bluetooth: false,
            rfid: false,
            biometric: false,
          },
          accessTypes: ['ev_charging'],
          priority: 'security',
          addToApplePay: false,
          addToGooglePay: false,
        });
        if (onCardCreated) {
          onCardCreated(result.accessCard);
        }
        Alert.alert('Success', 'Access card created! 0 fees, on-chain, you own your data.');
      } else {
        Alert.alert('Error', result.error || 'Failed to create access card');
      }
    } catch (error) {
      console.error('Error creating access card:', error);
      Alert.alert('Error', 'Failed to create access card');
    } finally {
      setMinting(false);
    }
  };

  const handleDeployAccess = async () => {
    if (!selectedCard) return;

    try {
      setLoading(true);
      const permissions: AccessPermissions = {
        allowedUsers: deployAccess.allowedUsers.filter(Boolean),
      };

      // Add access type specific permissions
      if (deployAccess.accessType === 'ev_charging') {
        permissions.evCharging = {
          allowedPorts: ['CCS1', 'CCS2', 'CHAdeMO', 'Type2', 'Type1', 'Tesla'],
        };
      }

      const result = await accessService.deployAccessLevel({
        userId,
        accessCardId: selectedCard.nftId,
        accessType: deployAccess.accessType,
        permissions,
        oauthRequirement: {
          providers: deployAccess.oauthProviders as any,
          requiredCount: deployAccess.requiredCount,
          consensusMethod: 'majority',
        },
        expiry: deployAccess.expiry ? new Date(deployAccess.expiry) : undefined,
        maxUses: deployAccess.maxUses ? parseInt(deployAccess.maxUses) : undefined,
      });

      if (result.success) {
        await loadAccessCards();
        setShowDeployModal(false);
        Alert.alert('Success', 'Access level deployed! 0 fees, on-chain.');
      } else {
        Alert.alert('Error', result.error || 'Failed to deploy access level');
      }
    } catch (error) {
      console.error('Error deploying access level:', error);
      Alert.alert('Error', 'Failed to deploy access level');
    } finally {
      setLoading(false);
    }
  };

  const getDeviceIcon = (deviceType: AccessDeviceType): string => {
    const icons: Record<AccessDeviceType, string> = {
      phone: 'phone-portrait',
      ring: 'radio-button-on',
      glasses: 'glasses',
      card: 'card',
      watch: 'watch',
    };
    return icons[deviceType] || 'card';
  };

  const getAccessTypeIcon = (accessType: AccessType): string => {
    const icons: Record<AccessType, string> = {
      ev_charging: 'flash',
      door: 'lock-open',
      safe: 'shield',
      tv: 'tv',
      watch: 'watch',
      custom: 'settings',
    };
    return icons[accessType] || 'settings';
  };

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: theme.primary }]}
          onPress={() => setShowCreateModal(true)}
        >
          <Ionicons name="add-circle" size={20} color="#fff" />
          <Text style={styles.createButtonText}>Create Access Card (0 fees)</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Universal Access Cards</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          0 fees • On-chain • You own your data
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.createButton, { backgroundColor: theme.primary }]}
        onPress={() => setShowCreateModal(true)}
      >
        <Ionicons name="add-circle" size={24} color="#fff" />
        <Text style={styles.createButtonText}>Create New Access Card</Text>
        <Text style={styles.createButtonSubtext}>0 fees on ERGO • On-chain • User-owned</Text>
      </TouchableOpacity>

      <ScrollView style={styles.cardsList}>
        {accessCards.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={64} color={theme.textSecondary} />
            <Text style={[styles.emptyStateText, { color: theme.textSecondary }]}>
              No access cards yet
            </Text>
            <Text style={[styles.emptyStateSubtext, { color: theme.textSecondary }]}>
              Create your first access card to get started. 0 fees, on-chain, you own your data.
            </Text>
          </View>
        ) : (
          accessCards.map((card) => (
            <TouchableOpacity
              key={card.nftId}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => {
                setSelectedCard(card);
                if (onCardSelected) {
                  onCardSelected(card);
                }
              }}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.cardIcon, { backgroundColor: theme.primary + '20' }]}>
                  <Ionicons name={getDeviceIcon(card.deviceType)} size={24} color={theme.primary} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.cardName, { color: theme.text }]}>{card.metadata.name}</Text>
                  <Text style={[styles.cardDevice, { color: theme.textSecondary }]}>
                    {card.deviceType} • {card.deviceId}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
              </View>

              <View style={styles.cardCapabilities}>
                {card.capabilities.nfc && (
                  <View style={[styles.capabilityBadge, { backgroundColor: theme.primary + '20' }]}>
                    <Ionicons name="radio-button-on" size={12} color={theme.primary} />
                    <Text style={[styles.capabilityText, { color: theme.primary }]}>NFC</Text>
                  </View>
                )}
                {card.capabilities.qr && (
                  <View style={[styles.capabilityBadge, { backgroundColor: theme.primary + '20' }]}>
                    <Ionicons name="qr-code" size={12} color={theme.primary} />
                    <Text style={[styles.capabilityText, { color: theme.primary }]}>QR</Text>
                  </View>
                )}
                {card.capabilities.rfid && (
                  <View style={[styles.capabilityBadge, { backgroundColor: theme.primary + '20' }]}>
                    <Ionicons name="radio" size={12} color={theme.primary} />
                    <Text style={[styles.capabilityText, { color: theme.primary }]}>RFID</Text>
                  </View>
                )}
              </View>

              <View style={styles.cardAccessTypes}>
                {card.accessLevel.accessTypes.map((type) => (
                  <View key={type} style={[styles.accessTypeBadge, { backgroundColor: theme.primary + '20' }]}>
                    <Ionicons name={getAccessTypeIcon(type)} size={12} color={theme.primary} />
                    <Text style={[styles.accessTypeText, { color: theme.primary }]}>
                      {type.replace('_', ' ')}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.cardFooter}>
                <Text style={[styles.cardChain, { color: theme.textSecondary }]}>
                  {card.chain.toUpperCase()} • {card.transactionHash.substring(0, 8)}...
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedCard(card);
                    setShowDeployModal(true);
                  }}
                  style={[styles.deployButton, { backgroundColor: theme.primary + '20' }]}
                >
                  <Text style={[styles.deployButtonText, { color: theme.primary }]}>Deploy Access</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Create Card Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Create Access Card</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Text style={[styles.inputLabel, { color: theme.text }]}>Card Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="My Access Card"
                placeholderTextColor={theme.textSecondary}
                value={newCard.name}
                onChangeText={(text) => setNewCard({ ...newCard, name: text })}
              />

              <Text style={[styles.inputLabel, { color: theme.text }]}>Description (optional)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Description"
                placeholderTextColor={theme.textSecondary}
                value={newCard.description}
                onChangeText={(text) => setNewCard({ ...newCard, description: text })}
                multiline
              />

              <Text style={[styles.inputLabel, { color: theme.text }]}>Device Type</Text>
              <View style={styles.deviceTypeSelector}>
                {(['phone', 'ring', 'glasses', 'card', 'watch'] as AccessDeviceType[]).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.deviceTypeButton,
                      {
                        backgroundColor: newCard.deviceType === type ? theme.primary : theme.surface,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => setNewCard({ ...newCard, deviceType: type })}
                  >
                    <Ionicons
                      name={getDeviceIcon(type)}
                      size={20}
                      color={newCard.deviceType === type ? '#fff' : theme.text}
                    />
                    <Text
                      style={[
                        styles.deviceTypeText,
                        { color: newCard.deviceType === type ? '#fff' : theme.text },
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: theme.text }]}>Device ID</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Unique device identifier"
                placeholderTextColor={theme.textSecondary}
                value={newCard.deviceId}
                onChangeText={(text) => setNewCard({ ...newCard, deviceId: text })}
              />

              <Text style={[styles.inputLabel, { color: theme.text }]}>Capabilities</Text>
              <View style={styles.capabilitiesGrid}>
                {Object.entries(newCard.capabilities).map(([key, value]) => (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.capabilityToggle,
                      {
                        backgroundColor: value ? theme.primary : theme.surface,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() =>
                      setNewCard({
                        ...newCard,
                        capabilities: { ...newCard.capabilities, [key]: !value },
                      })
                    }
                  >
                    <Text
                      style={[
                        styles.capabilityToggleText,
                        { color: value ? '#fff' : theme.text },
                      ]}
                    >
                      {key.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: theme.text }]}>Access Types</Text>
              <View style={styles.accessTypesGrid}>
                {(['ev_charging', 'door', 'safe', 'tv', 'watch', 'custom'] as AccessType[]).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.accessTypeToggle,
                      {
                        backgroundColor: newCard.accessTypes.includes(type) ? theme.primary : theme.surface,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => {
                      const types = newCard.accessTypes.includes(type)
                        ? newCard.accessTypes.filter((t) => t !== type)
                        : [...newCard.accessTypes, type];
                      setNewCard({ ...newCard, accessTypes: types });
                    }}
                  >
                    <Ionicons
                      name={getAccessTypeIcon(type)}
                      size={16}
                      color={newCard.accessTypes.includes(type) ? '#fff' : theme.text}
                    />
                    <Text
                      style={[
                        styles.accessTypeToggleText,
                        { color: newCard.accessTypes.includes(type) ? '#fff' : theme.text },
                      ]}
                    >
                      {type.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: theme.text }]}>Priority</Text>
              <View style={styles.prioritySelector}>
                <TouchableOpacity
                  style={[
                    styles.priorityButton,
                    {
                      backgroundColor: newCard.priority === 'security' ? theme.primary : theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setNewCard({ ...newCard, priority: 'security' })}
                >
                  <Ionicons name="shield" size={20} color={newCard.priority === 'security' ? '#fff' : theme.text} />
                  <Text
                    style={[
                      styles.priorityButtonText,
                      { color: newCard.priority === 'security' ? '#fff' : theme.text },
                    ]}
                  >
                    Security (ADA+IAG)
                  </Text>
                  <Text
                    style={[
                      styles.priorityButtonSubtext,
                      { color: newCard.priority === 'security' ? '#fff' : theme.textSecondary },
                    ]}
                  >
                    Cardano first
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.priorityButton,
                    {
                      backgroundColor: newCard.priority === 'speed' ? theme.primary : theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setNewCard({ ...newCard, priority: 'speed' })}
                >
                  <Ionicons name="flash" size={20} color={newCard.priority === 'speed' ? '#fff' : theme.text} />
                  <Text
                    style={[
                      styles.priorityButtonText,
                      { color: newCard.priority === 'speed' ? '#fff' : theme.text },
                    ]}
                  >
                    Speed (ERG+IAG)
                  </Text>
                  <Text
                    style={[
                      styles.priorityButtonSubtext,
                      { color: newCard.priority === 'speed' ? '#fff' : theme.textSecondary },
                    ]}
                  >
                    ERGO first
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.inputLabel, { color: theme.text }]}>Add to Mobile Wallet</Text>
              <View style={styles.mobileWalletOptions}>
                <TouchableOpacity
                  style={[
                    styles.mobileWalletToggle,
                    {
                      backgroundColor: newCard.addToApplePay ? theme.primary : theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setNewCard({ ...newCard, addToApplePay: !newCard.addToApplePay })}
                >
                  <Ionicons name="logo-apple" size={20} color={newCard.addToApplePay ? '#fff' : theme.text} />
                  <Text
                    style={[
                      styles.mobileWalletText,
                      { color: newCard.addToApplePay ? '#fff' : theme.text },
                    ]}
                  >
                    Apple Pay
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.mobileWalletToggle,
                    {
                      backgroundColor: newCard.addToGooglePay ? theme.primary : theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setNewCard({ ...newCard, addToGooglePay: !newCard.addToGooglePay })}
                >
                  <Ionicons name="logo-google" size={20} color={newCard.addToGooglePay ? '#fff' : theme.text} />
                  <Text
                    style={[
                      styles.mobileWalletText,
                      { color: newCard.addToGooglePay ? '#fff' : theme.text },
                    ]}
                  >
                    Google Pay
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={handleCreateCard}
                disabled={minting}
              >
                {minting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons 
                      name={newCard.priority === 'security' ? 'shield' : 'flash'} 
                      size={20} 
                      color="#fff" 
                    />
                    <Text style={styles.modalButtonText}>
                      Mint {newCard.priority === 'security' ? 'on Cardano (ADA+IAG)' : 'on ERGO (ERG+IAG)'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <Text style={[styles.feeNotice, { color: theme.textSecondary }]}>
                {newCard.priority === 'security' ? (
                  <>
                    ✓ ADA+IAG: Security first{'\n'}
                    ✓ Cardano primary, ERGO backup{'\n'}
                    ✓ On-chain, you own your data
                  </>
                ) : (
                  <>
                    ✓ ERG+IAG: Speed first{'\n'}
                    ✓ ERGO primary, Cardano backup{'\n'}
                    ✓ 0 fees on ERGO
                  </>
                )}
                {newCard.addToApplePay && '\n✓ Added to Apple Pay'}
                {newCard.addToGooglePay && '\n✓ Added to Google Pay'}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Deploy Access Modal */}
      <Modal
        visible={showDeployModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDeployModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Deploy Access Level</Text>
              <TouchableOpacity onPress={() => setShowDeployModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            {selectedCard && (
              <ScrollView>
                <Text style={[styles.inputLabel, { color: theme.text }]}>Access Type</Text>
                <View style={styles.accessTypesGrid}>
                  {(['ev_charging', 'door', 'safe', 'tv', 'watch', 'custom'] as AccessType[]).map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.accessTypeToggle,
                        {
                          backgroundColor: deployAccess.accessType === type ? theme.primary : theme.surface,
                          borderColor: theme.border,
                        },
                      ]}
                      onPress={() => setDeployAccess({ ...deployAccess, accessType: type })}
                    >
                      <Ionicons
                        name={getAccessTypeIcon(type)}
                        size={16}
                        color={deployAccess.accessType === type ? '#fff' : theme.text}
                      />
                      <Text
                        style={[
                          styles.accessTypeToggleText,
                          { color: deployAccess.accessType === type ? '#fff' : theme.text },
                        ]}
                      >
                        {type.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.inputLabel, { color: theme.text }]}>OAuth Providers (Multi-Provider Consensus)</Text>
                <View style={styles.oauthProvidersGrid}>
                  {['google', 'apple', 'microsoft', 'discord', 'github'].map((provider) => (
                    <TouchableOpacity
                      key={provider}
                      style={[
                        styles.oauthProviderToggle,
                        {
                          backgroundColor: deployAccess.oauthProviders.includes(provider)
                            ? theme.primary
                            : theme.surface,
                          borderColor: theme.border,
                        },
                      ]}
                      onPress={() => {
                        const providers = deployAccess.oauthProviders.includes(provider)
                          ? deployAccess.oauthProviders.filter((p) => p !== provider)
                          : [...deployAccess.oauthProviders, provider];
                        setDeployAccess({ ...deployAccess, oauthProviders: providers });
                      }}
                    >
                      <Text
                        style={[
                          styles.oauthProviderText,
                          {
                            color: deployAccess.oauthProviders.includes(provider) ? '#fff' : theme.text,
                          },
                        ]}
                      >
                        {provider}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.inputLabel, { color: theme.text }]}>
                  Required OAuth Providers (for consensus)
                </Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                  placeholder="1"
                  placeholderTextColor={theme.textSecondary}
                  value={deployAccess.requiredCount.toString()}
                  onChangeText={(text) =>
                    setDeployAccess({ ...deployAccess, requiredCount: parseInt(text) || 1 })
                  }
                  keyboardType="numeric"
                />

                <Text style={[styles.inputLabel, { color: theme.text }]}>Expiry Date (optional)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.textSecondary}
                  value={deployAccess.expiry}
                  onChangeText={(text) => setDeployAccess({ ...deployAccess, expiry: text })}
                />

                <Text style={[styles.inputLabel, { color: theme.text }]}>Max Uses (optional)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                  placeholder="Unlimited if empty"
                  placeholderTextColor={theme.textSecondary}
                  value={deployAccess.maxUses}
                  onChangeText={(text) => setDeployAccess({ ...deployAccess, maxUses: text })}
                  keyboardType="numeric"
                />

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: theme.primary }]}
                  onPress={handleDeployAccess}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="rocket" size={20} color="#fff" />
                      <Text style={styles.modalButtonText}>Deploy Access (0 fees)</Text>
                    </>
                  )}
                </TouchableOpacity>
              </ScrollView>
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
    padding: 16,
  },
  compactContainer: {
    padding: 8,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 16,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  createButtonSubtext: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.8,
  },
  cardsList: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 16,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
  },
  emptyStateSubtext: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  cardDevice: {
    fontSize: 12,
  },
  cardCapabilities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  capabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  capabilityText: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardAccessTypes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  accessTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  accessTypeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  cardChain: {
    fontSize: 10,
  },
  deployButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deployButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  deviceTypeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  deviceTypeButton: {
    flex: 1,
    minWidth: '30%',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  deviceTypeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  capabilitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  capabilityToggle: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  capabilityToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  accessTypesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  accessTypeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  accessTypeToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  oauthProvidersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  oauthProviderToggle: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  oauthProviderText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 16,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  feeNotice: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 18,
  },
  prioritySelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  priorityButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  priorityButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  priorityButtonSubtext: {
    fontSize: 10,
  },
  mobileWalletOptions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  mobileWalletToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  mobileWalletText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default UniversalAccessCardManager;

