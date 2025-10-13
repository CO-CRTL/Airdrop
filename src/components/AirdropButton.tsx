import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  Alert,
  Modal,
  ScrollView,
  TextInput,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthWalletService, { AirdropRequest } from '../services/OAuthWalletService';
import PrivacyService from '../services/PrivacyService';

interface AirdropButtonProps {
  userId: string;
  onAirdropComplete?: (success: boolean) => void;
}

const AirdropButton: React.FC<AirdropButtonProps> = ({
  userId,
  onAirdropComplete
}) => {
  const [showModal, setShowModal] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [airdropLoading, setAirdropLoading] = useState(false);
  const [recipientAddress, setRecipientAddress] = useState('');
  const [tokenSymbol, setTokenSymbol] = useState('');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [privacySettings, setPrivacySettings] = useState<any>(null);
  
  const oauthWalletService = OAuthWalletService.getInstance();
  const privacyService = PrivacyService.getInstance();

  useEffect(() => {
    if (userId) {
      loadWalletData();
      loadPrivacySettings();
    }
  }, [userId]);

  const loadWalletData = async () => {
    try {
      setLoading(true);
      const wallet = await oauthWalletService.getOAuthWallet(userId);
      setWalletBalance(wallet.adaBalance);
    } catch (error) {
      console.error('Error loading wallet data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPrivacySettings = async () => {
    try {
      const settings = await privacyService.getPrivacySettings(userId);
      setPrivacySettings(settings);
    } catch (error) {
      console.error('Error loading privacy settings:', error);
    }
  };

  const handleAirdropPress = () => {
    if (walletBalance <= 0) {
      Alert.alert('No Balance', 'You need ADA in your OAuth+ wallet to perform airdrops');
      return;
    }

    if (!privacySettings?.allowAirdrops) {
      Alert.alert('Airdrops Disabled', 'Please enable airdrops in your privacy settings');
      return;
    }

    setShowModal(true);
  };

  const handleAirdropSubmit = async () => {
    if (!recipientAddress.trim() || !tokenSymbol.trim() || !amount.trim()) {
      Alert.alert('Missing Information', 'Please fill in all required fields');
      return;
    }

    const airdropAmount = parseFloat(amount);
    if (isNaN(airdropAmount) || airdropAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    if (airdropAmount > walletBalance) {
      Alert.alert('Insufficient Balance', 'You do not have enough ADA for this airdrop');
      return;
    }

    try {
      setAirdropLoading(true);
      
      const airdropRequest: AirdropRequest = {
        recipientAddress: recipientAddress.trim(),
        tokenSymbol: tokenSymbol.trim().toUpperCase(),
        amount: airdropAmount,
        message: message.trim() || undefined
      };

      const transaction = await oauthWalletService.processAirdrop(userId, airdropRequest);
      
      Alert.alert(
        'Airdrop Initiated',
        `Airdrop of ${airdropAmount} ADA to ${recipientAddress} has been initiated. Transaction ID: ${transaction.id}`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowModal(false);
              resetForm();
              loadWalletData();
              onAirdropComplete?.(true);
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Airdrop Failed', error instanceof Error ? error.message : 'Unknown error');
      onAirdropComplete?.(false);
    } finally {
      setAirdropLoading(false);
    }
  };

  const resetForm = () => {
    setRecipientAddress('');
    setTokenSymbol('');
    setAmount('');
    setMessage('');
  };

  const handleClose = () => {
    setShowModal(false);
    resetForm();
  };

  const getDisplayName = () => {
    if (privacySettings?.useDisplayName) {
      return `User${userId.substring(0, 8)}`;
    }
    return `Wallet${userId.substring(0, 8)}`;
  };

  const renderAirdropModal = () => {
    return (
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Send Airdrop</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.balanceSection}>
              <Text style={styles.balanceLabel}>Your Balance</Text>
              <Text style={styles.balanceAmount}>{walletBalance.toFixed(6)} ADA</Text>
            </View>

            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Recipient Address *</Text>
              <TextInput
                style={styles.textInput}
                value={recipientAddress}
                onChangeText={setRecipientAddress}
                placeholder="Enter Cardano address"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Token Symbol *</Text>
              <TextInput
                style={styles.textInput}
                value={tokenSymbol}
                onChangeText={setTokenSymbol}
                placeholder="e.g., BTC+, ETH+, SNEK"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Amount (ADA) *</Text>
              <TextInput
                style={styles.textInput}
                value={amount}
                onChangeText={setAmount}
                placeholder="0.000000"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Message (Optional)</Text>
              <TextInput
                style={[styles.textInput, styles.messageInput]}
                value={message}
                onChangeText={setMessage}
                placeholder="Add a message to your airdrop"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.warningSection}>
              <Text style={styles.warningTitle}>⚠️ Important</Text>
              <Text style={styles.warningText}>
                • Airdrops are irreversible transactions
              </Text>
              <Text style={styles.warningText}>
                • Double-check the recipient address
              </Text>
              <Text style={styles.warningText}>
                • Transaction fees will be deducted from your balance
              </Text>
              <Text style={styles.warningText}>
                • Tokens will be sent as wrapped/bridged tokens
              </Text>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleAirdropSubmit}
              disabled={airdropLoading}
            >
              {airdropLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="send" size={20} color="#FFFFFF" />
              )}
              <Text style={styles.sendButtonText}>
                {airdropLoading ? 'Sending...' : 'Send Airdrop'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  if (loading) {
    return (
      <TouchableOpacity style={styles.button} disabled>
        <ActivityIndicator size="small" color="#FFFFFF" />
      </TouchableOpacity>
    );
  }

  return (
    <>
      <TouchableOpacity
        style={[
          styles.button,
          walletBalance <= 0 && styles.buttonDisabled
        ]}
        onPress={handleAirdropPress}
        disabled={walletBalance <= 0 || !privacySettings?.allowAirdrops}
      >
        <Ionicons name="gift" size={20} color="#FFFFFF" />
        <Text style={styles.buttonText}>
          Airdrop ({walletBalance.toFixed(2)} ADA)
        </Text>
      </TouchableOpacity>

      {renderAirdropModal()}
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 8,
  },
  buttonDisabled: {
    backgroundColor: '#6B7280',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#1F2937',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 8,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  balanceSection: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#374151',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#4B5563',
  },
  messageInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  warningSection: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 16,
    marginTop: 20,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400E',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#92400E',
    marginBottom: 4,
    lineHeight: 18,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  sendButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});

export default AirdropButton;
