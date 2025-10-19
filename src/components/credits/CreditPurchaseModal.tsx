import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CALLERSCreditService from '../../services/CALLERSCreditService';

interface CreditPurchaseModalProps {
  visible: boolean;
  onClose: () => void;
  onPurchase: (credits: number, price: number) => void;
  currentCredits: number;
}

const CreditPurchaseModal: React.FC<CreditPurchaseModalProps> = ({
  visible,
  onClose,
  onPurchase,
  currentCredits
}) => {
  const [creditAmount, setCreditAmount] = useState<string>('1000');
  const [pricing, setPricing] = useState({
    credits: 1000,
    price: 1.00,
    pricePerCredit: 0.001,
    savings: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('card');

  const creditService = CALLERSCreditService.getInstance();

  // Calculate pricing when credit amount changes
  useEffect(() => {
    const amount = parseInt(creditAmount) || 0;
    if (amount > 0) {
      const calculatedPricing = creditService.calculateCreditPrice(amount);
      setPricing(calculatedPricing);
    }
  }, [creditAmount]);

  const handlePurchase = async () => {
    const amount = parseInt(creditAmount);
    if (amount < 100) {
      Alert.alert('Minimum Purchase', 'Minimum purchase is 100 CALLERS credits');
      return;
    }

    if (amount > 1000000) {
      Alert.alert('Maximum Purchase', 'Maximum single purchase is 1,000,000 CALLERS credits');
      return;
    }

    setIsLoading(true);
    try {
      const result = await creditService.purchaseCredits(
        'current-user', // Would be actual user ID
        amount,
        paymentMethod
      );

      if (result.success) {
        Alert.alert(
          'Purchase Successful!',
          `You've purchased ${amount.toLocaleString()} CALLERS credits for $${pricing.price.toFixed(2)}`,
          [
            {
              text: 'OK',
              onPress: () => {
                onPurchase(amount, pricing.price);
                onClose();
              }
            }
          ]
        );
      } else {
        Alert.alert('Purchase Failed', result.error || 'Unknown error occurred');
      }
    } catch (error) {
      Alert.alert('Purchase Failed', 'An error occurred during purchase');
    } finally {
      setIsLoading(false);
    }
  };

  const quickAmounts = [1000, 5000, 10000, 25000, 50000, 100000];

  const formatPrice = (price: number) => {
    return price < 1 ? `$${price.toFixed(3)}` : `$${price.toFixed(2)}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Purchase CALLERS Credits</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Current Balance */}
            <View style={styles.currentBalance}>
              <Text style={styles.balanceLabel}>Current Balance</Text>
              <Text style={styles.balanceAmount}>
                {currentCredits.toLocaleString()} CALLERS
              </Text>
            </View>

            {/* Credit Amount Input */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Amount of Credits</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.creditInput}
                  value={creditAmount}
                  onChangeText={setCreditAmount}
                  placeholder="Enter amount"
                  keyboardType="numeric"
                  maxLength={10}
                />
                <Text style={styles.creditLabel}>CALLERS</Text>
              </View>
            </View>

            {/* Quick Amount Buttons */}
            <View style={styles.quickAmountsSection}>
              <Text style={styles.quickAmountsLabel}>Quick Amounts</Text>
              <View style={styles.quickAmountsGrid}>
                {quickAmounts.map(amount => (
                  <TouchableOpacity
                    key={amount}
                    style={[
                      styles.quickAmountButton,
                      creditAmount === amount.toString() && styles.quickAmountButtonActive
                    ]}
                    onPress={() => setCreditAmount(amount.toString())}
                  >
                    <Text style={[
                      styles.quickAmountText,
                      creditAmount === amount.toString() && styles.quickAmountTextActive
                    ]}>
                      {amount.toLocaleString()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Pricing Display */}
            <View style={styles.pricingSection}>
              <Text style={styles.pricingLabel}>Pricing</Text>
              <View style={styles.pricingDetails}>
                <View style={styles.pricingRow}>
                  <Text style={styles.pricingKey}>Credits:</Text>
                  <Text style={styles.pricingValue}>{pricing.credits.toLocaleString()}</Text>
                </View>
                <View style={styles.pricingRow}>
                  <Text style={styles.pricingKey}>Price per credit:</Text>
                  <Text style={styles.pricingValue}>{formatPrice(pricing.pricePerCredit)}</Text>
                </View>
                {pricing.savings && pricing.savings > 0 && (
                  <View style={styles.pricingRow}>
                    <Text style={styles.pricingKey}>Bulk discount:</Text>
                    <Text style={[styles.pricingValue, styles.savingsText]}>
                      -{formatPrice(pricing.savings)}
                    </Text>
                  </View>
                )}
                <View style={[styles.pricingRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total:</Text>
                  <Text style={styles.totalValue}>
                    {formatPrice(pricing.price - (pricing.savings || 0))}
                  </Text>
                </View>
              </View>
            </View>

            {/* Payment Method */}
            <View style={styles.paymentSection}>
              <Text style={styles.paymentLabel}>Payment Method</Text>
              <View style={styles.paymentMethods}>
                <TouchableOpacity
                  style={[
                    styles.paymentMethod,
                    paymentMethod === 'card' && styles.paymentMethodActive
                  ]}
                  onPress={() => setPaymentMethod('card')}
                >
                  <Ionicons name="card" size={20} color={paymentMethod === 'card' ? '#3154A5' : '#6B7280'} />
                  <Text style={[
                    styles.paymentMethodText,
                    paymentMethod === 'card' && styles.paymentMethodTextActive
                  ]}>
                    Credit/Debit Card
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.paymentMethod,
                    paymentMethod === 'crypto' && styles.paymentMethodActive
                  ]}
                  onPress={() => setPaymentMethod('crypto')}
                >
                  <Ionicons name="logo-bitcoin" size={20} color={paymentMethod === 'crypto' ? '#3154A5' : '#6B7280'} />
                  <Text style={[
                    styles.paymentMethodText,
                    paymentMethod === 'crypto' && styles.paymentMethodTextActive
                  ]}>
                    Cryptocurrency
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Pricing Info */}
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Ionicons name="information-circle" size={16} color="#6B7280" />
                <Text style={styles.infoText}>
                  $1 = 1,000 CALLERS credits
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="gift" size={16} color="#6B7280" />
                <Text style={styles.infoText}>
                  10% bulk discount on 10,000+ credits
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="refresh" size={16} color="#6B7280" />
                <Text style={styles.infoText}>
                  Credits never expire
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Purchase Button */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.purchaseButton, isLoading && styles.purchaseButtonDisabled]}
              onPress={handlePurchase}
              disabled={isLoading || parseInt(creditAmount) < 100}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons name="card" size={20} color="#FFFFFF" />
                  <Text style={styles.purchaseButtonText}>
                    Purchase {pricing.credits.toLocaleString()} Credits
                  </Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={styles.purchaseTotal}>
              Total: {formatPrice(pricing.price - (pricing.savings || 0))}
            </Text>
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
    maxHeight: '80%',
    maxWidth: 500,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 20,
  },
  currentBalance: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginVertical: 16,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3154A5',
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  creditInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  creditLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 8,
  },
  quickAmountsSection: {
    marginBottom: 20,
  },
  quickAmountsLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  quickAmountsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickAmountButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  quickAmountButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  quickAmountTextActive: {
    color: '#FFFFFF',
  },
  pricingSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  pricingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  pricingDetails: {
    gap: 8,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricingKey: {
    fontSize: 14,
    color: '#6B7280',
  },
  pricingValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  savingsText: {
    color: '#10B981',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 8,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3154A5',
  },
  paymentSection: {
    marginBottom: 20,
  },
  paymentLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  paymentMethods: {
    gap: 8,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  paymentMethodActive: {
    borderColor: '#3154A5',
    backgroundColor: '#EBF4FF',
  },
  paymentMethodText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 8,
  },
  paymentMethodTextActive: {
    color: '#3154A5',
  },
  infoSection: {
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  purchaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 8,
    gap: 8,
  },
  purchaseButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  purchaseButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  purchaseTotal: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default CreditPurchaseModal;
