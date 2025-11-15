/**
 * UniversalComponentHeader - Universal header component with action buttons
 * 
 * Features:
 * - I (with circle) Information/README reference
 * - © Copy button
 * - ® Real Minting
 * - ™ Prediction market
 * - ℹ (with circle) Information on minted back ups
 * - $ (with circle) Donate button
 * - ℠ Send message (QR, Airdrop, Link)
 * - <Share icon> Universal share button
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  Share,
  TouchableWithoutFeedback,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import UniversalActionButtonService from '../../services/UniversalActionButtonService';
import QuickActionsPreferencesService from '../../services/QuickActionsPreferencesService';

export interface UniversalHeaderProps {
  title?: string;
  subtitle?: string;
  itemId?: string; // ID of the item (NFT, prediction, auction, etc.)
  itemType?: 'nft' | 'prediction' | 'auction' | 'token' | 'wallet' | 'custom';
  metadata?: {
    address?: string;
    txHash?: string;
    policyId?: string;
    assetId?: string;
    mintedBackups?: any[];
    [key: string]: any;
  };
  onAIRef?: () => void;
  onCopy?: (text: string) => void;
  onMint?: () => void;
  onPrediction?: () => void;
  onInfo?: () => void;
  onDonate?: () => void;
  onSendMessage?: () => void;
  onShare?: (content: string) => void;
  showActions?: boolean[];
}

const UniversalComponentHeader: React.FC<UniversalHeaderProps> = ({
  title,
  subtitle,
  itemId,
  itemType = 'custom',
  metadata = {},
  onAIRef,
  onCopy,
  onMint,
  onPrediction,
  onInfo,
  onDonate,
  onSendMessage,
  onShare,
  showActions, // If not provided, load from user preferences
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const actionService = UniversalActionButtonService.getInstance();
  const universalActions = actionService.getUniversalActions();
  const [showAIModal, setShowAIModal] = useState(false);
  const [showMintModal, setShowMintModal] = useState(false);
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [donateAmount, setDonateAmount] = useState('');
  const [messageText, setMessageText] = useState('');
  const [actionVisibility, setActionVisibility] = useState<boolean[]>(
    showActions || [true, true, true, true, true, true, true, true]
  );
  const dropdownRef = useRef<View>(null);

  // Load user preferences if showActions not provided
  useEffect(() => {
    if (!showActions && user?.userId) {
      loadActionPreferences();
    }
  }, [user?.userId, showActions]);

  const loadActionPreferences = async () => {
    if (!user?.userId) return;
    try {
      const visibility = await QuickActionsPreferencesService.getActionVisibilityArray(user.userId);
      setActionVisibility(visibility);
    } catch (error) {
      console.error('Error loading action preferences:', error);
    }
  };

  // Use provided showActions or loaded preferences
  const effectiveShowActions = showActions || actionVisibility;

  const handleCopy = async (text: string) => {
    try {
      await Clipboard.setStringAsync(text);
      Alert.alert('Copied', 'Copied to clipboard');
      onCopy?.(text);
    } catch (error) {
      console.error('Error copying:', error);
    }
  };

  const handleShare = async () => {
    try {
      const shareContent = getShareContent();
      const result = await Share.share({
        message: shareContent,
        title: title || 'Share',
      });
      onShare?.(shareContent);
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const getShareContent = (): string => {
    const baseUrl = 'https://your-platform.com';
    let url = baseUrl;
    
    switch (itemType) {
      case 'nft':
        url = `${baseUrl}/nft/${metadata.assetId || itemId}`;
        break;
      case 'prediction':
        url = `${baseUrl}/prediction/${itemId}`;
        break;
      case 'auction':
        url = `${baseUrl}/auction/${itemId}`;
        break;
      case 'token':
        url = `${baseUrl}/token/${metadata.policyId || itemId}`;
        break;
      case 'wallet':
        url = `${baseUrl}/wallet/${metadata.address || itemId}`;
        break;
    }

    return `${title || 'Check this out'}\n${url}`;
  };

  const handleAIRef = () => {
    if (onAIRef) {
      onAIRef();
    } else {
      setShowAIModal(true);
    }
  };

  const handleMint = () => {
    if (onMint) {
      onMint();
    } else {
      setShowMintModal(true);
    }
  };

  const handleDonate = () => {
    if (onDonate) {
      onDonate();
    } else {
      setShowDonateModal(true);
    }
  };

  const handleSendMessage = () => {
    if (onSendMessage) {
      onSendMessage();
    } else {
      setShowMessageModal(true);
    }
  };

  const handlePrediction = () => {
    if (onPrediction) {
      onPrediction();
    } else {
      // Navigate to prediction creation
      Alert.alert('Prediction Market', 'Create a prediction for this item');
    }
  };

  const handleInfo = () => {
    if (onInfo) {
      onInfo();
    } else {
      // Show information modal
      Alert.alert(
        'Information',
        metadata.mintedBackups
          ? `Minted Backups: ${metadata.mintedBackups.length}`
          : 'No additional information available'
      );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      {(title || subtitle) && (
        <View style={styles.titleContainer}>
          {title && (
            <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
          )}
          {subtitle && (
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>
      )}

      <View style={styles.actionsContainer}>
        {/* I (with circle) AI Reference - First */}
        {effectiveShowActions[0] && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.background }]}
            onPress={handleAIRef}
          >
            <View style={[styles.circleIcon, { backgroundColor: theme.colors.primary }]}>
              <Text style={styles.circleText}>I</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Share Icon - Second */}
        {effectiveShowActions[7] && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.background }]}
            onPress={handleShare}
          >
            <Ionicons name="share-outline" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        )}

        {/* © Copy Button - Third (shows after I) */}
        {effectiveShowActions[1] && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.background }]}
            onPress={() => {
              const textToCopy = metadata.address || metadata.txHash || metadata.assetId || itemId || '';
              if (textToCopy) {
                handleCopy(textToCopy);
              }
            }}
          >
            <Text style={[styles.iconText, { color: theme.colors.text }]}>©</Text>
          </TouchableOpacity>
        )}

        {/* Dropdown Button - > V */}
        {(effectiveShowActions[3] || effectiveShowActions[2] || effectiveShowActions[4] || 
          effectiveShowActions[5] || effectiveShowActions[6]) && (
          <View style={styles.dropdownContainer} ref={dropdownRef}>
            <TouchableOpacity
              style={[styles.actionButton, styles.dropdownButton, { backgroundColor: theme.colors.background }]}
              onPress={() => setShowDropdown(!showDropdown)}
            >
              <Text style={[styles.iconText, { color: theme.colors.text }]}>›</Text>
              <Text style={[styles.iconText, { color: theme.colors.text, marginLeft: 2 }]}>V</Text>
            </TouchableOpacity>

            {/* Dropdown Menu */}
            {showDropdown && (
              <View style={styles.dropdownWrapper}>
                <TouchableWithoutFeedback onPress={() => setShowDropdown(false)}>
                  <View style={styles.dropdownBackdrop} />
                </TouchableWithoutFeedback>
                <View style={[styles.dropdownMenu, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                {/* ™ Prediction Market */}
                {effectiveShowActions[3] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      handlePrediction();
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, { color: theme.colors.text }]}>™ Prediction Market</Text>
                  </TouchableOpacity>
                )}

                {/* ® Real Minting */}
                {effectiveShowActions[2] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      handleMint();
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, { color: theme.colors.text }]}>® Real Minting</Text>
                  </TouchableOpacity>
                )}

                {/* ℹ Information on minted back ups */}
                {effectiveShowActions[4] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      handleInfo();
                      setShowDropdown(false);
                    }}
                  >
                    <View style={styles.dropdownItemContent}>
                      <View style={[styles.circleIconSmall, { backgroundColor: theme.colors.primary }]}>
                        <Text style={styles.circleTextSmall}>ℹ</Text>
                      </View>
                      <Text style={[styles.dropdownItemText, { color: theme.colors.text, marginLeft: 8 }]}>
                        Information on minted back ups
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* $ (with circle) Donate */}
                {effectiveShowActions[5] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      handleDonate();
                      setShowDropdown(false);
                    }}
                  >
                    <View style={styles.dropdownItemContent}>
                      <View style={[styles.circleIconSmall, { backgroundColor: theme.colors.success }]}>
                        <Text style={styles.circleTextSmall}>$</Text>
                      </View>
                      <Text style={[styles.dropdownItemText, { color: theme.colors.text, marginLeft: 8 }]}>
                        Donate
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* ℠ Send Message */}
                {effectiveShowActions[6] && (
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      handleSendMessage();
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, { color: theme.colors.text }]}>℠ Send Message</Text>
                  </TouchableOpacity>
                )}
                </View>
              </View>
            )}
          </View>
        )}
      </View>

      {/* AI Reference Modal */}
      <Modal visible={showAIModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>AI Reference</Text>
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
              AI-powered insights and analysis for this item.
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => setShowAIModal(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Mint Modal */}
      <Modal visible={showMintModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Real Minting</Text>
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
              Mint a new asset based on this item.
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => setShowMintModal(false)}
            >
              <Text style={styles.modalButtonText}>Mint</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowMintModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Donate Modal */}
      <Modal visible={showDonateModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Donate</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={donateAmount}
              onChangeText={setDonateAmount}
              placeholder="Amount"
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => {
                // Handle donation
                setShowDonateModal(false);
                setDonateAmount('');
              }}
            >
              <Text style={styles.modalButtonText}>Donate</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowDonateModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Send Message Modal */}
      <Modal visible={showMessageModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Send Message</Text>
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
              QR Code, Airdrop, or Link
            </Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={messageText}
              onChangeText={setMessageText}
              placeholder="Message..."
              multiline
              numberOfLines={4}
            />
            <View style={styles.messageOptions}>
              <TouchableOpacity
                style={[styles.messageOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Generate QR code
                  setShowMessageModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>QR Code</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.messageOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Create airdrop
                  setShowMessageModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Airdrop</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.messageOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Generate link
                  setShowMessageModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Link</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowMessageModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  titleContainer: {
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 4,
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  circleIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  iconText: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  modalText: {
    fontSize: 14,
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  cancelButton: {
    marginTop: 8,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  messageOptions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  messageOption: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  dropdownContainer: {
    position: 'relative',
    zIndex: 1000,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  dropdownBackdrop: {
    position: 'absolute',
    top: -10000,
    left: -10000,
    right: -10000,
    bottom: -10000,
    zIndex: 999,
  },
  dropdownMenu: {
    position: 'absolute',
    top: 45,
    right: 0,
    minWidth: 200,
    borderRadius: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1001,
    paddingVertical: 4,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  dropdownItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownItemText: {
    fontSize: 14,
    fontWeight: '500',
  },
  circleIconSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleTextSmall: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default UniversalComponentHeader;

