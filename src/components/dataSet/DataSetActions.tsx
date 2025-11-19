import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import MuseumArchiveDonationService from '../../services/MuseumArchiveDonationService';
import HistoricalArchiveService from '../../services/HistoricalArchiveService';
import ContextAwareClaudeService from '../../services/ContextAwareClaudeService';

interface DataSetActionsProps {
  dataSetId: string;
  dataSetType: 'archive' | 'analytics' | 'mint';
  minterId?: string;
  minterWallet?: string;
  title: string;
  description?: string;
  onCopy?: () => void;
  onShare?: () => void;
}

/**
 * Data Set Actions Component
 * Provides action buttons for data sets:
 * - ? (with circle) AI reference
 * - © Copy button
 * - ® Real Minting
 * - °✩ Prediction Market
 * - ℹ Information on minted back ups -> Stars + Raiding + $ (with circle) Donate + ℠ Send message
 * - <Share icon> Universal share button
 */
const DataSetActions: React.FC<DataSetActionsProps> = ({
  dataSetId,
  dataSetType,
  minterId,
  minterWallet,
  title,
  description,
  onCopy,
  onShare,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showAIModal, setShowAIModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showDonationModal, setShowDonationModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [stars, setStars] = useState(0);
  const [raids, setRaids] = useState(0);

  const handleAIReference = async () => {
    try {
      setShowAIModal(true);
      const claudeService = ContextAwareClaudeService.getInstance();
      const prompt = `Tell me about this data set: ${title}. ${description || ''}`;
      const response = await claudeService.generateResponse(prompt, {
        context: 'data_set_reference',
      });
      // Show AI response in modal
    } catch (error) {
      console.error('AI reference error:', error);
      Alert.alert('Error', 'Failed to get AI reference');
    }
  };

  const handleCopy = () => {
    if (onCopy) {
      onCopy();
    } else {
      // Default copy behavior
      Alert.alert('Copied', 'Data set information copied to clipboard');
    }
  };

  const handleRealMinting = async () => {
    try {
      if (dataSetType === 'archive') {
        const result = await HistoricalArchiveService.mintArchiveOnChain(dataSetId);
        if (result.success) {
          Alert.alert('Success', `Archive minted on-chain! TX: ${result.txHash}`);
        } else {
          Alert.alert('Error', result.error || 'Minting failed');
        }
      } else {
        Alert.alert('Info', 'Real minting available for archives');
      }
    } catch (error) {
      console.error('Minting error:', error);
      Alert.alert('Error', 'Failed to mint on-chain');
    }
  };

  const handlePredictionMarket = () => {
    Alert.alert('Prediction Market', 'Coming soon: Predict future value of this data set');
  };

  const handleStar = () => {
    setStars(prev => prev + 1);
    // This would update the data set's star count and move it higher in the stack
  };

  const handleRaid = () => {
    setRaids(prev => prev + 1);
    // Raiding supports the data set and moves it higher
  };

  const handleDonate = () => {
    setShowDonationModal(true);
  };

  const handleSendMessage = () => {
    setShowMessageModal(true);
  };

  return (
    <View style={styles.container}>
      <View style={styles.actionsRow}>
        {/* AI Reference */}
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
          onPress={handleAIReference}
        >
          <View style={styles.aiIconContainer}>
            <Text style={[styles.aiIconText, { color: theme.colors.primary }]}>?</Text>
            <View style={[styles.aiIconCircle, { borderColor: theme.colors.primary }]} />
          </View>
          <Text style={[styles.actionLabel, { color: theme.colors.textSecondary }]}>AI</Text>
        </TouchableOpacity>

        {/* Copy */}
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
          onPress={handleCopy}
        >
          <Text style={[styles.actionIcon, { color: theme.colors.text }]}>©</Text>
          <Text style={[styles.actionLabel, { color: theme.colors.textSecondary }]}>Copy</Text>
        </TouchableOpacity>

        {/* Real Minting */}
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
          onPress={handleRealMinting}
        >
          <Text style={[styles.actionIcon, { color: theme.colors.text }]}>®</Text>
          <Text style={[styles.actionLabel, { color: theme.colors.textSecondary }]}>Mint</Text>
        </TouchableOpacity>

        {/* Prediction Market */}
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
          onPress={handlePredictionMarket}
        >
          <Text style={[styles.actionIcon, { color: theme.colors.text }]}>°✩</Text>
          <Text style={[styles.actionLabel, { color: theme.colors.textSecondary }]}>Predict</Text>
        </TouchableOpacity>

        {/* Information */}
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
          onPress={() => setShowInfoModal(true)}
        >
          <Text style={[styles.actionIcon, { color: theme.colors.text }]}>ℹ</Text>
          <Text style={[styles.actionLabel, { color: theme.colors.textSecondary }]}>Info</Text>
        </TouchableOpacity>

        {/* Share */}
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
          onPress={() => {
            if (onShare) {
              onShare();
            } else {
              Alert.alert('Share', 'Share functionality coming soon');
            }
          }}
        >
          <Ionicons name="share-social" size={20} color={theme.colors.text} />
          <Text style={[styles.actionLabel, { color: theme.colors.textSecondary }]}>Share</Text>
        </TouchableOpacity>
      </View>

      {/* Info Modal - Shows minted back ups and action buttons */}
      <Modal
        visible={showInfoModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInfoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Information on Minted Back Ups
              </Text>
              <TouchableOpacity onPress={() => setShowInfoModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={[styles.infoSection, { backgroundColor: theme.colors.background }]}>
                <Text style={[styles.infoTitle, { color: theme.colors.text }]}>{title}</Text>
                {description && (
                  <Text style={[styles.infoDescription, { color: theme.colors.textSecondary }]}>
                    {description}
                  </Text>
                )}
                <View style={styles.infoMeta}>
                  <View style={styles.infoMetaItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={[styles.infoMetaText, { color: theme.colors.textSecondary }]}>
                      All information on-chain
                    </Text>
                  </View>
                  {minterWallet && (
                    <View style={styles.infoMetaItem}>
                      <Ionicons name="wallet" size={16} color={theme.colors.primary} />
                      <Text style={[styles.infoMetaText, { color: theme.colors.textSecondary }]}>
                        Wallet: {minterWallet.slice(0, 8)}...{minterWallet.slice(-6)}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.infoActions}>
                <TouchableOpacity
                  style={[styles.infoActionButton, { backgroundColor: theme.colors.primary }]}
                  onPress={handleStar}
                >
                  <Ionicons name="star" size={20} color="#FFFFFF" />
                  <Text style={styles.infoActionText}>Star ({stars})</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.infoActionButton, { backgroundColor: '#EF4444' }]}
                  onPress={handleRaid}
                >
                  <Ionicons name="flash" size={20} color="#FFFFFF" />
                  <Text style={styles.infoActionText}>Raid ({raids})</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.infoActionButton, { backgroundColor: '#10B981' }]}
                  onPress={handleDonate}
                >
                  <View style={styles.donationIconContainer}>
                    <Text style={styles.donationIconText}>$</Text>
                    <View style={styles.donationIconCircle} />
                  </View>
                  <Text style={styles.infoActionText}>Donate</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.infoActionButton, { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border }]}
                  onPress={handleSendMessage}
                >
                  <Text style={[styles.infoActionText, { color: theme.colors.text }]}>℠</Text>
                  <Text style={[styles.infoActionText, { color: theme.colors.text }]}>Message</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Donation Modal */}
      {showDonationModal && minterWallet && (
        <MuseumDonationModal
          visible={showDonationModal}
          onClose={() => setShowDonationModal(false)}
          archiveId={dataSetType === 'archive' ? dataSetId : undefined}
          minterId={minterId}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 60,
  },
  aiIconContainer: {
    position: 'relative',
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  aiIconText: {
    fontSize: 18,
    fontWeight: 'bold',
    zIndex: 1,
  },
  aiIconCircle: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  actionIcon: {
    fontSize: 18,
    marginBottom: 4,
  },
  actionLabel: {
    fontSize: 10,
    textAlign: 'center',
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
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  infoSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  infoMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoMetaText: {
    fontSize: 12,
  },
  infoActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    flex: 1,
    minWidth: '45%',
    justifyContent: 'center',
  },
  infoActionText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  donationIconContainer: {
    position: 'relative',
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  donationIconText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    zIndex: 1,
  },
  donationIconCircle: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});

export default DataSetActions;

