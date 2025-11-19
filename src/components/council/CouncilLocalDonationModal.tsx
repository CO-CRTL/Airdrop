import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CouncilLocalDonationService, { CouncilLocalEntity } from '../../services/CouncilLocalDonationService';
import OAuthService from '../../services/OAuthService';

interface CouncilLocalDonationModalProps {
  visible: boolean;
  onClose: () => void;
  entityId?: string; // For donating to specific entity
}

/**
 * Council/Local Donation Modal
 * Only appears when OAuth is present, showing wallet address from Google account
 * Similar to museum donations but for councils, local authorities, trusts, etc.
 */
const CouncilLocalDonationModal: React.FC<CouncilLocalDonationModalProps> = ({
  visible,
  onClose,
  entityId,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [entities, setEntities] = useState<CouncilLocalEntity[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<CouncilLocalEntity | null>(null);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('ADA');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasOAuth, setHasOAuth] = useState(false);

  useEffect(() => {
    if (visible && user?.userId) {
      checkOAuthAndLoadEntities();
    }
  }, [visible, user?.userId]);

  const checkOAuthAndLoadEntities = async () => {
    try {
      setLoading(true);
      const oauthService = OAuthService.getInstance();
      const connectedProviders = await oauthService.getConnectedProviders(user!.userId);
      setHasOAuth(connectedProviders.length > 0);

      if (connectedProviders.length > 0) {
        // Only load entities if OAuth is present
        const donationService = CouncilLocalDonationService.getInstance();
        const visibleEntities = await donationService.getVisibleEntities(user!.userId);
        setEntities(visibleEntities);

        if (entityId) {
          const entity = await donationService.getEntity(entityId);
          if (entity) {
            setSelectedEntity(entity);
          }
        }
      }
    } catch (error) {
      console.error('Error loading entities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDonate = async () => {
    if (!selectedEntity) {
      Alert.alert('Error', 'Please select an entity to donate to');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid donation amount');
      return;
    }

    if (!selectedEntity.walletAddress) {
      Alert.alert(
        'OAuth Required',
        'This entity requires an OAuth connection to show wallet address. Please connect your Google account.'
      );
      return;
    }

    try {
      setLoading(true);
      const donationService = CouncilLocalDonationService.getInstance();
      const result = await donationService.processDonation({
        donorId: user!.userId,
        donorName: user!.name || 'Anonymous',
        entityId: selectedEntity.id,
        amount: parseFloat(amount),
        currency,
        message: message.trim() || undefined,
      });

      if (result.success) {
        Alert.alert('Success', 'Donation processed successfully!');
        setAmount('');
        setMessage('');
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Failed to process donation');
      }
    } catch (error) {
      console.error('Donation error:', error);
      Alert.alert('Error', 'Failed to process donation');
    } finally {
      setLoading(false);
    }
  };

  if (!hasOAuth) {
    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                Council & Local Donations
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.noOAuthContainer}>
              <Ionicons name="lock-closed" size={64} color={theme.colors.textSecondary} />
              <Text style={[styles.noOAuthTitle, { color: theme.colors.text }]}>
                OAuth Required
              </Text>
              <Text style={[styles.noOAuthText, { color: theme.colors.textSecondary }]}>
                Council and local donations are only available when you have an OAuth connection (Google, Discord, etc.).
              </Text>
              <Text style={[styles.noOAuthText, { color: theme.colors.textSecondary }]}>
                This allows entities like the National Trust to show their wallet address for direct donations.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Council & Local Donations
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {!selectedEntity ? (
              <>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Select Entity
                </Text>
                {entities.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="business-outline" size={48} color={theme.colors.textSecondary} />
                    <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                      No council/local entities available
                    </Text>
                  </View>
                ) : (
                  entities.map((entity) => (
                    <TouchableOpacity
                      key={entity.id}
                      style={[styles.entityCard, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
                      onPress={() => setSelectedEntity(entity)}
                    >
                      <View style={styles.entityHeader}>
                        <Ionicons
                          name={entity.type === 'council' ? 'business' : 'library'}
                          size={24}
                          color={theme.colors.primary}
                        />
                        <View style={styles.entityInfo}>
                          <Text style={[styles.entityName, { color: theme.colors.text }]}>
                            {entity.name}
                          </Text>
                          <Text style={[styles.entityType, { color: theme.colors.textSecondary }]}>
                            {entity.type.charAt(0).toUpperCase() + entity.type.slice(1)}
                          </Text>
                        </View>
                      </View>
                      {entity.description && (
                        <Text style={[styles.entityDescription, { color: theme.colors.textSecondary }]}>
                          {entity.description}
                        </Text>
                      )}
                      {entity.walletAddress && (
                        <View style={styles.walletInfo}>
                          <Ionicons name="wallet" size={16} color={theme.colors.primary} />
                          <Text style={[styles.walletAddress, { color: theme.colors.primary }]}>
                            {entity.walletAddress.slice(0, 8)}...{entity.walletAddress.slice(-6)}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))
                )}
              </>
            ) : (
              <>
                <View style={styles.selectedEntityHeader}>
                  <TouchableOpacity
                    onPress={() => setSelectedEntity(null)}
                    style={styles.backButton}
                  >
                    <Ionicons name="arrow-back" size={20} color={theme.colors.text} />
                  </TouchableOpacity>
                  <Text style={[styles.selectedEntityName, { color: theme.colors.text }]}>
                    {selectedEntity.name}
                  </Text>
                </View>

                {selectedEntity.walletAddress && (
                  <View style={[styles.walletCard, { backgroundColor: theme.colors.background }]}>
                    <Text style={[styles.walletLabel, { color: theme.colors.textSecondary }]}>
                      Donation Address (from OAuth):
                    </Text>
                    <Text style={[styles.walletAddressFull, { color: theme.colors.text }]}>
                      {selectedEntity.walletAddress}
                    </Text>
                  </View>
                )}

                <View style={styles.formGroup}>
                  <Text style={[styles.label, { color: theme.colors.text }]}>Amount</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={[styles.label, { color: theme.colors.text }]}>Currency</Text>
                  <View style={styles.currencyButtons}>
                    {['ADA', 'USDM', 'BTC', 'ETH'].map((curr) => (
                      <TouchableOpacity
                        key={curr}
                        style={[
                          styles.currencyButton,
                          currency === curr && { backgroundColor: theme.colors.primary },
                          { borderColor: theme.colors.border },
                        ]}
                        onPress={() => setCurrency(curr)}
                      >
                        <Text style={[
                          styles.currencyButtonText,
                          { color: currency === curr ? '#FFFFFF' : theme.colors.text },
                        ]}>
                          {curr}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={[styles.label, { color: theme.colors.text }]}>Message (Optional)</Text>
                  <TextInput
                    style={[styles.textArea, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={message}
                    onChangeText={setMessage}
                    placeholder="Add a message..."
                    multiline
                    numberOfLines={4}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.donateButton, { backgroundColor: theme.colors.primary }]}
                  onPress={handleDonate}
                  disabled={loading || !amount}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="heart" size={20} color="#FFFFFF" />
                      <Text style={styles.donateButtonText}>Donate</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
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
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  entityCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  entityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  entityInfo: {
    flex: 1,
  },
  entityName: {
    fontSize: 16,
    fontWeight: '600',
  },
  entityType: {
    fontSize: 12,
    marginTop: 2,
  },
  entityDescription: {
    fontSize: 14,
    marginTop: 8,
    lineHeight: 20,
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  walletAddress: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  selectedEntityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  backButton: {
    padding: 4,
  },
  selectedEntityName: {
    fontSize: 18,
    fontWeight: '600',
  },
  walletCard: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  walletLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  walletAddressFull: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  currencyButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  currencyButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  currencyButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  donateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  donateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
  },
  noOAuthContainer: {
    alignItems: 'center',
    padding: 32,
  },
  noOAuthTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  noOAuthText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
});

export default CouncilLocalDonationModal;

