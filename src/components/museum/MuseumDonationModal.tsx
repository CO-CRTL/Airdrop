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
import MuseumArchiveDonationService from '../../services/MuseumArchiveDonationService';
import HistoricalArchiveService from '../../services/HistoricalArchiveService';
import { HistoricalArchive } from '../../types/customWidgetScreens';

interface MuseumDonationModalProps {
  visible: boolean;
  onClose: () => void;
  archiveId?: string; // For donating to specific archive minter
  minterId?: string; // User who minted the archive
  museumWalletId?: string; // For donating to museum wallet
  showAllRecipients?: boolean; // Show all recipients if multiple data sets
}

const MuseumDonationModal: React.FC<MuseumDonationModalProps> = ({
  visible,
  onClose,
  archiveId,
  minterId,
  museumWalletId,
  showAllRecipients = false,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('ADA');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [archive, setArchive] = useState<HistoricalArchive | null>(null);
  const [allRecipients, setAllRecipients] = useState<Array<{
    id: string;
    type: 'archive' | 'minter' | 'museum';
    title: string;
    description?: string;
    minterName?: string;
  }>>([]);
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'individual'>('list');

  useEffect(() => {
    if (visible) {
      if (showAllRecipients) {
        loadAllRecipients();
      } else if (archiveId) {
        loadArchive();
      }
    }
  }, [visible, archiveId, showAllRecipients]);

  const loadArchive = async () => {
    if (!archiveId) return;
    try {
      const archiveData = await HistoricalArchiveService.getArchive(archiveId);
      setArchive(archiveData);
    } catch (error) {
      console.error('Error loading archive:', error);
    }
  };

  const loadAllRecipients = async () => {
    try {
      const recipients: Array<{
        id: string;
        type: 'archive' | 'minter' | 'museum';
        title: string;
        description?: string;
        minterName?: string;
      }> = [];

      // Load recent archives
      const recentArchives = await HistoricalArchiveService.getArchivesByLocation({
        lat: 0,
        lng: 0,
        radius: 10000, // Large radius to get all
      });
      
      // Limit to recent 20
      recentArchives.slice(0, 20).forEach(arch => {
        recipients.push({
          id: arch.id,
          type: 'archive',
          title: arch.title,
          description: arch.description,
          minterName: arch.minterName,
        });
      });

      // Load museum wallets
      const CustomWidgetScreenService = (await import('../../services/CustomWidgetScreenService')).default;
      const museums = await CustomWidgetScreenService.getAllMuseumWallets();
      museums.forEach(museum => {
        recipients.push({
          id: museum.id,
          type: 'museum',
          title: museum.name,
          description: museum.description,
        });
      });

      setAllRecipients(recipients);
    } catch (error) {
      console.error('Error loading recipients:', error);
    }
  };

  const handleSelectRecipient = async (recipientId: string, recipientType: 'archive' | 'minter' | 'museum') => {
    setSelectedRecipient(recipientId);
    setViewMode('individual');
    
    if (recipientType === 'archive') {
      const arch = await HistoricalArchiveService.getArchive(recipientId);
      setArchive(arch);
    }
  };

  const handleDonate = async (recipientId?: string, recipientType?: 'archive' | 'minter' | 'museum') => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please login to make a donation');
      return;
    }

    const donationAmount = parseFloat(amount);
    if (!donationAmount || donationAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid donation amount');
      return;
    }

    try {
      setLoading(true);
      
      // Determine donation target
      let targetArchiveId = archiveId;
      let targetMinterId = minterId;
      let targetMuseumId = museumWalletId;

      if (recipientId && recipientType) {
        if (recipientType === 'archive') {
          targetArchiveId = recipientId;
          const arch = await HistoricalArchiveService.getArchive(recipientId);
          if (arch) targetMinterId = arch.minterId;
        } else if (recipientType === 'museum') {
          targetMuseumId = recipientId;
        }
      }
      
      const result = await MuseumArchiveDonationService.processDonation({
        donorId: user.userId,
        donorName: user.username || 'Anonymous',
        archiveId: targetArchiveId,
        minterId: targetMinterId,
        museumWalletId: targetMuseumId,
        amount: donationAmount,
        currency,
        message: message.trim() || undefined,
      });

      if (result.success) {
        Alert.alert('Success', 'Donation processed successfully!', [
          { text: 'OK', onPress: () => {
            onClose();
            // Reset form
            setAmount('');
            setMessage('');
            setSelectedRecipient(null);
            setViewMode('list');
          }},
        ]);
      } else {
        Alert.alert('Error', result.error || 'Donation failed');
      }
    } catch (error) {
      console.error('Error processing donation:', error);
      Alert.alert('Error', 'Failed to process donation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [10, 25, 50, 100, 250, 500];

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
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              {viewMode === 'individual' && selectedRecipient
                ? `Donate to ${archive ? `Archive: ${archive.title}` : 'Recipient'}`
                : showAllRecipients
                ? 'Donate to Recipients'
                : `Donate to ${archive ? `Archive: ${archive.title}` : minterId ? 'Archive Minter' : 'Museum'}`}
            </Text>
            <View style={styles.headerActions}>
              {viewMode === 'individual' && (
                <TouchableOpacity
                  onPress={() => {
                    setViewMode('list');
                    setSelectedRecipient(null);
                    setArchive(null);
                  }}
                  style={styles.backButton}
                >
                  <Ionicons name="arrow-back" size={20} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            {/* Recipients List (if showAllRecipients) */}
            {showAllRecipients && viewMode === 'list' && (
              <View style={styles.recipientsList}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Select Recipient ({allRecipients.length} available)
                </Text>
                {allRecipients.map(recipient => (
                  <TouchableOpacity
                    key={recipient.id}
                    style={[styles.recipientCard, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
                    onPress={() => handleSelectRecipient(recipient.id, recipient.type)}
                  >
                    <View style={styles.recipientCardHeader}>
                      <Ionicons
                        name={recipient.type === 'archive' ? 'document-text' : recipient.type === 'museum' ? 'library' : 'person'}
                        size={24}
                        color={theme.colors.primary}
                      />
                      <View style={styles.recipientCardInfo}>
                        <Text style={[styles.recipientCardTitle, { color: theme.colors.text }]}>
                          {recipient.title}
                        </Text>
                        {recipient.description && (
                          <Text style={[styles.recipientCardDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
                            {recipient.description}
                          </Text>
                        )}
                        {recipient.minterName && (
                          <Text style={[styles.recipientCardMinter, { color: theme.colors.textSecondary }]}>
                            By: {recipient.minterName}
                          </Text>
                        )}
                      </View>
                      <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Archive Info */}
            {archive && viewMode === 'individual' && (
              <View style={[styles.archiveInfo, { backgroundColor: theme.colors.background }]}>
                <Text style={[styles.archiveTitle, { color: theme.colors.text }]}>
                  {archive.title}
                </Text>
                {archive.description && (
                  <Text style={[styles.archiveDescription, { color: theme.colors.textSecondary }]}>
                    {archive.description}
                  </Text>
                )}
                <View style={styles.archiveMeta}>
                  <View style={styles.archiveMetaItem}>
                    <Ionicons name="person" size={16} color={theme.colors.textSecondary} />
                    <Text style={[styles.archiveMetaText, { color: theme.colors.textSecondary }]}>
                      {archive.minterName}
                    </Text>
                  </View>
                  <View style={styles.archiveMetaItem}>
                    <Ionicons name="location" size={16} color={theme.colors.textSecondary} />
                    <Text style={[styles.archiveMetaText, { color: theme.colors.textSecondary }]}>
                      {archive.location.address || `${archive.location.lat.toFixed(4)}, ${archive.location.lng.toFixed(4)}`}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Amount Input */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Donation Amount
              </Text>
              <View style={[styles.amountInputContainer, { borderColor: theme.colors.border }]}>
                <TextInput
                  style={[styles.amountInput, { color: theme.colors.text }]}
                  placeholder="0.00"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                />
                <View style={[styles.currencySelector, { backgroundColor: theme.colors.background }]}>
                  <Text style={[styles.currencyText, { color: theme.colors.text }]}>{currency}</Text>
                </View>
              </View>

              {/* Quick Amount Buttons */}
              <View style={styles.quickAmounts}>
                {quickAmounts.map((quickAmount) => (
                  <TouchableOpacity
                    key={quickAmount}
                    style={[
                      styles.quickAmountButton,
                      { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
                    ]}
                    onPress={() => setAmount(quickAmount.toString())}
                  >
                    <Text style={[styles.quickAmountText, { color: theme.colors.text }]}>
                      {quickAmount}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Currency Selector */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Currency</Text>
              <View style={styles.currencyOptions}>
                {['ADA', 'BTC', 'ERG', 'CO', 'PY'].map((curr) => (
                  <TouchableOpacity
                    key={curr}
                    style={[
                      styles.currencyOption,
                      currency === curr && { backgroundColor: theme.colors.primary },
                      { borderColor: theme.colors.border },
                    ]}
                    onPress={() => setCurrency(curr)}
                  >
                    <Text
                      style={[
                        styles.currencyOptionText,
                        currency === curr && { color: '#FFFFFF' },
                        { color: theme.colors.text },
                      ]}
                    >
                      {curr}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Message (Optional) */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Message (Optional)
              </Text>
              <TextInput
                style={[
                  styles.messageInput,
                  { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border },
                ]}
                placeholder="Add a message to your donation..."
                placeholderTextColor={theme.colors.textSecondary}
                value={message}
                onChangeText={setMessage}
                multiline
                numberOfLines={4}
              />
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.cancelButton, { borderColor: theme.colors.border }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.donateButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => {
                if (selectedRecipient) {
                  const recipient = allRecipients.find(r => r.id === selectedRecipient);
                  if (recipient) {
                    handleDonate(selectedRecipient, recipient.type);
                  }
                } else {
                  handleDonate();
                }
              }}
              disabled={loading || !amount || (showAllRecipients && viewMode === 'list')}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="heart" size={20} color="#FFFFFF" />
                  <Text style={styles.donateButtonText}>Donate</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    padding: 4,
  },
  recipientsList: {
    marginBottom: 24,
  },
  recipientCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  recipientCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recipientCardInfo: {
    flex: 1,
  },
  recipientCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  recipientCardDescription: {
    fontSize: 14,
    marginBottom: 4,
  },
  recipientCardMinter: {
    fontSize: 12,
  },
  modalBody: {
    padding: 20,
  },
  archiveInfo: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  archiveTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  archiveDescription: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  archiveMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  archiveMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  archiveMetaText: {
    fontSize: 12,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  amountInputContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  amountInput: {
    flex: 1,
    padding: 16,
    fontSize: 18,
    fontWeight: '600',
  },
  currencySelector: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'center',
  },
  currencyText: {
    fontSize: 16,
    fontWeight: '600',
  },
  quickAmounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickAmountButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: '500',
  },
  currencyOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  currencyOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  messageInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  donateButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  donateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default MuseumDonationModal;

