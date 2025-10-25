import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BotPricingService from '../services/BotPricingService';
import MobileRedirectService from '../services/MobileRedirectService';

interface DonationPopupProps {
  visible: boolean;
  onClose: () => void;
  onDonationComplete?: (donation: DonationResult) => void;
  widgetId?: string;
  widgetName?: string;
  recipientAddress?: string;
  recipientName?: string;
  suggestedAmounts?: number[];
  title?: string;
  description?: string;
}

interface DonationResult {
  success: boolean;
  amount: number;
  currency: string;
  transactionHash?: string;
  recipientAddress: string;
  widgetId?: string;
}

const DonationPopup: React.FC<DonationPopupProps> = ({
  visible,
  onClose,
  onDonationComplete,
  widgetId,
  widgetName = 'Widget Creator',
  recipientAddress,
  recipientName = 'Anonymous',
  suggestedAmounts = [5, 10, 25, 50, 100],
  title = 'Support This Widget',
  description = 'Help keep this widget running and support the creator!',
}) => {
  const [donationAmount, setDonationAmount] = useState<number>(10);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState<'ADA' | 'USD'>('USD');
  const [donationMessage, setDonationMessage] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const botPricingService = BotPricingService.getInstance();

  useEffect(() => {
    if (visible) {
      // Reset form when popup opens
      setDonationAmount(10);
      setCustomAmount('');
      setDonationMessage('');
      setShowAdvanced(false);
    }
  }, [visible]);

  const handleAmountSelect = (amount: number) => {
    setDonationAmount(amount);
    setCustomAmount('');
  };

  const handleCustomAmountChange = (text: string) => {
    setCustomAmount(text);
    const amount = parseFloat(text);
    if (!isNaN(amount) && amount > 0) {
      setDonationAmount(amount);
    }
  };

  const handleDonation = async () => {
    // Redirect to web version on mobile
    if (Platform.OS !== 'web') {
      const finalAmount = customAmount ? parseFloat(customAmount) : donationAmount;
      await MobileRedirectService.handleDonationRedirect(
        recipientAddress,
        recipientName,
        finalAmount,
        selectedCurrency
      );
      return;
    }

    if (!recipientAddress) {
      Alert.alert('Error', 'Recipient address not specified');
      return;
    }

    const finalAmount = customAmount ? parseFloat(customAmount) : donationAmount;
    
    if (finalAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid donation amount');
      return;
    }

    setIsProcessing(true);

    try {
      // Process donation through BotPricingService
      const donationResult = await botPricingService.processDonation({
        serverId: widgetId || 'widget-donation',
        userId: 'donor', // Would be actual user ID in real implementation
        amount: finalAmount,
        donationType: 'widget', // Widget donations use 80:20 Developer:Dispenser split
      });

      if (donationResult.success) {
        const result: DonationResult = {
          success: true,
          amount: finalAmount,
          currency: selectedCurrency,
          transactionHash: `donation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          recipientAddress,
          widgetId,
        };

        Alert.alert(
          'Donation Successful!',
          `Thank you for donating ${finalAmount} ${selectedCurrency} to ${recipientName}!`,
          [
            {
              text: 'OK',
              onPress: () => {
                onDonationComplete?.(result);
                onClose();
              }
            }
          ]
        );
      } else {
        throw new Error(donationResult.error || 'Donation failed');
      }
    } catch (error) {
      console.error('Donation error:', error);
      Alert.alert(
        'Donation Failed',
        error instanceof Error ? error.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const formatAmount = (amount: number) => {
    return `${amount} ${selectedCurrency}`;
  };

  const renderSuggestedAmounts = () => (
    <View style={styles.suggestedAmountsContainer}>
      <Text style={styles.suggestedAmountsTitle}>Quick Amounts</Text>
      <View style={styles.suggestedAmountsGrid}>
        {suggestedAmounts.map((amount) => (
          <TouchableOpacity
            key={amount}
            style={[
              styles.suggestedAmountButton,
              donationAmount === amount && styles.suggestedAmountButtonActive,
            ]}
            onPress={() => handleAmountSelect(amount)}
          >
            <Text
              style={[
                styles.suggestedAmountText,
                donationAmount === amount && styles.suggestedAmountTextActive,
              ]}
            >
              {formatAmount(amount)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderCustomAmount = () => (
    <View style={styles.customAmountContainer}>
      <Text style={styles.customAmountLabel}>Custom Amount</Text>
      <View style={styles.customAmountInputContainer}>
        <TextInput
          style={styles.customAmountInput}
          value={customAmount}
          onChangeText={handleCustomAmountChange}
          placeholder="Enter amount"
          keyboardType="numeric"
          editable={!isProcessing}
        />
        <Text style={styles.currencyLabel}>{selectedCurrency}</Text>
      </View>
    </View>
  );

  const renderCurrencySelector = () => (
    <View style={styles.currencySelectorContainer}>
      <Text style={styles.currencySelectorLabel}>Currency</Text>
      <View style={styles.currencyButtonsContainer}>
        <TouchableOpacity
          style={[
            styles.currencyButton,
            selectedCurrency === 'USD' && styles.currencyButtonActive,
          ]}
          onPress={() => setSelectedCurrency('USD')}
        >
          <Text
            style={[
              styles.currencyButtonText,
              selectedCurrency === 'USD' && styles.currencyButtonTextActive,
            ]}
          >
            USD
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.currencyButton,
            selectedCurrency === 'ADA' && styles.currencyButtonActive,
          ]}
          onPress={() => setSelectedCurrency('ADA')}
        >
          <Text
            style={[
              styles.currencyButtonText,
              selectedCurrency === 'ADA' && styles.currencyButtonTextActive,
            ]}
          >
            ADA
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderAdvancedOptions = () => (
    <View style={styles.advancedOptionsContainer}>
      <TouchableOpacity
        style={styles.advancedToggle}
        onPress={() => setShowAdvanced(!showAdvanced)}
      >
        <Text style={styles.advancedToggleText}>Advanced Options</Text>
        <Ionicons
          name={showAdvanced ? 'chevron-up' : 'chevron-down'}
          size={20}
          color="#6B7280"
        />
      </TouchableOpacity>

      {showAdvanced && (
        <View style={styles.advancedContent}>
          <View style={styles.messageContainer}>
            <Text style={styles.messageLabel}>Message (Optional)</Text>
            <TextInput
              style={styles.messageInput}
              value={donationMessage}
              onChangeText={setDonationMessage}
              placeholder="Add a message for the recipient..."
              multiline
              maxLength={200}
              editable={!isProcessing}
            />
            <Text style={styles.messageCounter}>
              {donationMessage.length}/200
            </Text>
          </View>

          <View style={styles.recipientInfo}>
            <Text style={styles.recipientInfoTitle}>Recipient Details</Text>
            <Text style={styles.recipientInfoText}>
              <Text style={styles.recipientInfoLabel}>Name:</Text> {recipientName}
            </Text>
            <Text style={styles.recipientInfoText}>
              <Text style={styles.recipientInfoLabel}>Address:</Text> {recipientAddress?.slice(0, 20)}...
            </Text>
            {widgetId && (
              <Text style={styles.recipientInfoText}>
                <Text style={styles.recipientInfoLabel}>Widget:</Text> {widgetName}
              </Text>
            )}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.donationIcon}>
                <Ionicons name="heart" size={24} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.headerTitle}>{title}</Text>
                <Text style={styles.headerSubtitle}>Support {recipientName}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <Text style={styles.description}>{description}</Text>

            {Platform.OS !== 'web' && (
              <View style={styles.webOnlyWarning}>
                <Ionicons name="globe" size={20} color="#F59E0B" />
                <Text style={styles.webOnlyText}>
                  Airdrop/Donation features are only available on web platform for compliance reasons.
                </Text>
              </View>
            )}

            {Platform.OS === 'web' && (
              <>
                {renderCurrencySelector()}
                {renderSuggestedAmounts()}
                {renderCustomAmount()}
                {renderAdvancedOptions()}
              </>
            )}

            <View style={styles.donationSummary}>
              <Text style={styles.donationSummaryTitle}>Donation Summary</Text>
              <View style={styles.donationSummaryRow}>
                <Text style={styles.donationSummaryLabel}>Amount:</Text>
                <Text style={styles.donationSummaryValue}>
                  {formatAmount(donationAmount)}
                </Text>
              </View>
              <View style={styles.donationSummaryRow}>
                <Text style={styles.donationSummaryLabel}>Recipient:</Text>
                <Text style={styles.donationSummaryValue}>{recipientName}</Text>
              </View>
              <View style={styles.donationSummaryRow}>
                <Text style={styles.donationSummaryLabel}>Split:</Text>
                <Text style={styles.donationSummaryValue}>80% Developer, 20% Dispenser</Text>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.donateButton, 
                (isProcessing || Platform.OS !== 'web') && styles.donateButtonDisabled
              ]}
              onPress={handleDonation}
              disabled={isProcessing || Platform.OS !== 'web'}
            >
              <Ionicons name="heart" size={20} color="#FFFFFF" />
              <Text style={styles.donateButtonText}>
                {Platform.OS !== 'web' 
                  ? 'Web Only Feature' 
                  : isProcessing 
                    ? 'Processing...' 
                    : `Donate ${formatAmount(donationAmount)}`
                }
              </Text>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxWidth: 500,
    maxHeight: '90%',
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  donationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 20,
  },
  currencySelectorContainer: {
    marginBottom: 20,
  },
  currencySelectorLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  currencyButtonsContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
  },
  currencyButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  currencyButtonActive: {
    backgroundColor: '#3154A5',
  },
  currencyButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  currencyButtonTextActive: {
    color: '#FFFFFF',
  },
  suggestedAmountsContainer: {
    marginBottom: 20,
  },
  suggestedAmountsTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 12,
  },
  suggestedAmountsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestedAmountButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  suggestedAmountButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  suggestedAmountText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  suggestedAmountTextActive: {
    color: '#FFFFFF',
  },
  customAmountContainer: {
    marginBottom: 20,
  },
  customAmountLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  customAmountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  customAmountInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  currencyLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    paddingHorizontal: 12,
  },
  advancedOptionsContainer: {
    marginBottom: 20,
  },
  advancedToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  advancedToggleText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  advancedContent: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  messageContainer: {
    marginBottom: 16,
  },
  messageLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  messageInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  messageCounter: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 4,
  },
  recipientInfo: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
  },
  recipientInfoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  recipientInfoText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  recipientInfoLabel: {
    fontWeight: '500',
    color: '#374151',
  },
  donationSummary: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
  },
  donationSummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  donationSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  donationSummaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  donationSummaryValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  donateButton: {
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  donateButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  donateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  webOnlyWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  webOnlyText: {
    fontSize: 14,
    color: '#92400E',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
});

export default DonationPopup;
