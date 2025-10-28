import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import DonationService, { Donation } from '../services/DonationService';

interface DonationModalProps {
  visible: boolean;
  onClose: () => void;
  recipientUserId: string;
  recipientUserName: string;
  onDonationComplete?: (donation: Donation) => void;
}

const DonationModal: React.FC<DonationModalProps> = ({
  visible,
  onClose,
  recipientUserId,
  recipientUserName,
  onDonationComplete,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [donationService] = useState(() => DonationService.getInstance());
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<'ADA' | 'BTC' | 'USDC' | 'USDT' | 'PY' | 'CO' | 'ERG'>('ADA');
  const [message, setMessage] = useState('');
  const [isDonating, setIsDonating] = useState(false);
  const [quickAmounts] = useState([5, 10, 25, 50, 100]);

  const currencies = [
    { symbol: 'ADA', name: 'Cardano', icon: 'diamond' },
    { symbol: 'BTC', name: 'Bitcoin', icon: 'logo-bitcoin' },
    { symbol: 'USDC', name: 'USD Coin', icon: 'cash' },
    { symbol: 'USDT', name: 'Tether', icon: 'cash' },
    { symbol: 'PY', name: 'PY (ADA)', icon: 'trending-up', chain: 'cardano' },
    { symbol: 'CO', name: 'CO (ADA)', icon: 'cash', chain: 'cardano' },
    // ERGO tokens (NEW)
    { symbol: 'ERG', name: 'ERG', icon: 'diamond', chain: 'ergo' },
    { symbol: 'PY', name: 'PY (ERG)', icon: 'trending-up', chain: 'ergo' },
    { symbol: 'CO', name: 'CO (ERG)', icon: 'cash', chain: 'ergo' },
  ];

  const handleDonate = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid donation amount.');
      return;
    }

    if (!user?.userId) {
      Alert.alert('Error', 'You must be logged in to make a donation.');
      return;
    }

    try {
      setIsDonating(true);
      const donation = await donationService.createDonation(
        user.userId,
        user.username || 'Anonymous',
        recipientUserId,
        recipientUserName,
        parseFloat(amount),
        currency,
        message.trim() || undefined,
        'onscreen'
      );

      Alert.alert(
        'Donation Sent!',
        `You've donated ${amount} ${currency} to ${recipientUserName}`,
        [
          {
            text: 'OK',
            onPress: () => {
              onDonationComplete?.(donation);
              onClose();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error creating donation:', error);
      Alert.alert('Error', 'Failed to send donation. Please try again.');
    } finally {
      setIsDonating(false);
    }
  };

  const handleQuickAmount = (quickAmount: number) => {
    setAmount(quickAmount.toString());
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 400,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    recipientInfo: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
      alignItems: 'center',
    },
    recipientName: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 4,
    },
    recipientLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    amountSection: {
      marginBottom: 20,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    amountInput: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    quickAmounts: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 12,
    },
    quickAmountButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    quickAmountButtonActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    quickAmountText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    quickAmountTextActive: {
      color: '#FFFFFF',
    },
    currencySection: {
      marginBottom: 20,
    },
    currencyGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    currencyButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    currencyButtonActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    currencyIcon: {
      marginRight: 6,
    },
    currencyText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    currencyTextActive: {
      color: '#FFFFFF',
    },
    messageSection: {
      marginBottom: 20,
    },
    messageInput: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      fontSize: 14,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
      minHeight: 80,
      textAlignVertical: 'top',
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 8,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    disabledButton: {
      backgroundColor: theme.colors.textSecondary,
      opacity: 0.5,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
      marginLeft: 8,
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 32,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
  });

  if (isDonating) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Sending donation...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Send Donation</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.recipientInfo}>
              <Text style={styles.recipientName}>{recipientUserName}</Text>
              <Text style={styles.recipientLabel}>Recipient</Text>
            </View>

            <View style={styles.amountSection}>
              <Text style={styles.sectionTitle}>Amount</Text>
              <TextInput
                style={styles.amountInput}
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType="numeric"
                returnKeyType="done"
              />
              <View style={styles.quickAmounts}>
                {quickAmounts.map((quickAmount) => (
                  <TouchableOpacity
                    key={quickAmount}
                    style={[
                      styles.quickAmountButton,
                      amount === quickAmount.toString() && styles.quickAmountButtonActive,
                    ]}
                    onPress={() => handleQuickAmount(quickAmount)}
                  >
                    <Text
                      style={[
                        styles.quickAmountText,
                        amount === quickAmount.toString() && styles.quickAmountTextActive,
                      ]}
                    >
                      {quickAmount}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.currencySection}>
              <Text style={styles.sectionTitle}>Currency</Text>
              <View style={styles.currencyGrid}>
                {currencies.map((curr) => (
                  <TouchableOpacity
                    key={curr.symbol}
                    style={[
                      styles.currencyButton,
                      currency === curr.symbol && styles.currencyButtonActive,
                    ]}
                    onPress={() => setCurrency(curr.symbol as any)}
                  >
                    <Ionicons
                      name={curr.icon as any}
                      size={16}
                      color={currency === curr.symbol ? '#FFFFFF' : theme.colors.textSecondary}
                      style={styles.currencyIcon}
                    />
                    <Text
                      style={[
                        styles.currencyText,
                        currency === curr.symbol && styles.currencyTextActive,
                      ]}
                    >
                      {curr.symbol}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.messageSection}>
              <Text style={styles.sectionTitle}>Message (Optional)</Text>
              <TextInput
                style={styles.messageInput}
                value={message}
                onChangeText={setMessage}
                placeholder="Add a message with your donation..."
                placeholderTextColor={theme.colors.textSecondary}
                multiline
                maxLength={200}
              />
            </View>
          </ScrollView>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={onClose}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.primaryButton,
                (!amount || parseFloat(amount) <= 0) && styles.disabledButton,
              ]}
              onPress={handleDonate}
              disabled={!amount || parseFloat(amount) <= 0}
            >
              <Ionicons name="heart" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Donate</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default DonationModal;
