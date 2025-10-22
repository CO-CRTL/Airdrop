import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CALLERSCreditService, { PaymentOption } from '../services/CALLERSCreditService';

interface CALLERSCreditsPurchaseModalProps {
  visible: boolean;
  onClose: () => void;
  onPurchaseSuccess?: (newBalance: number) => void;
}

const CALLERSCreditsPurchaseModal: React.FC<CALLERSCreditsPurchaseModalProps> = ({
  visible,
  onClose,
  onPurchaseSuccess,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [creditAmount, setCreditAmount] = useState<string>('1000');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'stripe' | 'paypal' | 'btc' | 'ada' | 'snek' | 'py'>('stripe');
  const [isLoading, setIsLoading] = useState(false);
  const [paymentOptions, setPaymentOptions] = useState<PaymentOption[]>([]);
  const [calculation, setCalculation] = useState<any>(null);

  const creditService = CALLERSCreditService.getInstance();

  useEffect(() => {
    if (visible) {
      loadPaymentOptions();
    }
  }, [visible]);

  useEffect(() => {
    if (creditAmount && selectedPaymentMethod) {
      calculatePurchase();
    }
  }, [creditAmount, selectedPaymentMethod]);

  const loadPaymentOptions = () => {
    const options = creditService.getPaymentOptions();
    setPaymentOptions(options);
  };

  const calculatePurchase = () => {
    const amount = parseInt(creditAmount) || 0;
    if (amount > 0) {
      const calc = creditService.calculateCreditPurchase(amount, selectedPaymentMethod);
      setCalculation(calc);
    }
  };

  const handlePurchase = async () => {
    if (!user?.userId || !calculation?.valid) {
      Alert.alert('Error', 'Invalid purchase calculation');
      return;
    }

    setIsLoading(true);
    try {
      const result = await creditService.purchaseCreditsWithPayment(
        user.userId,
        parseInt(creditAmount),
        selectedPaymentMethod,
        {} // Payment data would go here
      );

      if (result.success) {
        Alert.alert(
          'Success!',
          `Purchased ${creditAmount} CALLERS credits!\nNew balance: ${result.newBalance?.toLocaleString()}`,
          [
            {
              text: 'OK',
              onPress: () => {
                onPurchaseSuccess?.(result.newBalance || 0);
                onClose();
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Purchase failed');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to process purchase');
    } finally {
      setIsLoading(false);
    }
  };

  const renderPaymentMethod = (option: PaymentOption) => {
    const isSelected = selectedPaymentMethod === option.method;
    const isCard = option.method === 'stripe' || option.method === 'paypal';
    
    return (
      <TouchableOpacity
        key={option.method}
        style={[
          styles.paymentMethod,
          { 
            backgroundColor: isSelected ? theme.colors.primary : theme.colors.surface,
            borderColor: isSelected ? theme.colors.primary : theme.colors.border
          }
        ]}
        onPress={() => setSelectedPaymentMethod(option.method as any)}
      >
        <Text style={styles.paymentIcon}>{option.icon}</Text>
        <Text style={[
          styles.paymentName,
          { color: isSelected ? '#fff' : theme.colors.text }
        ]}>
          {option.name}
        </Text>
        {isCard && (
          <Text style={[
            styles.minimumText,
            { color: isSelected ? '#fff' : theme.colors.text }
          ]}>
            Min: ${option.minimumAmount}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const renderBurnDistribution = () => {
    if (!calculation?.burnDistribution) return null;

    const { primary, secondary } = calculation.burnDistribution;
    
    return (
      <View style={[styles.burnDistribution, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.burnTitle, { color: theme.colors.text }]}>
          Token Distribution
        </Text>
        <View style={styles.burnItem}>
          <Text style={[styles.burnAddress, { color: theme.colors.text }]}>
            {primary.address}
          </Text>
          <Text style={[styles.burnAmount, { color: theme.colors.primary }]}>
            {primary.percentage}% (${primary.amount.toFixed(2)})
          </Text>
        </View>
        {secondary && (
          <View style={styles.burnItem}>
            <Text style={[styles.burnAddress, { color: theme.colors.text }]}>
              {secondary.address}
            </Text>
            <Text style={[styles.burnAmount, { color: theme.colors.primary }]}>
              {secondary.percentage}% (${secondary.amount.toFixed(2)})
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Buy CALLERS Credits
          </Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content}>
          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Amount
            </Text>
            <View style={styles.amountInput}>
              <TextInput
                style={[styles.amountTextInput, { color: theme.colors.text }]}
                value={creditAmount}
                onChangeText={setCreditAmount}
                placeholder="Enter amount"
                placeholderTextColor={theme.colors.text + '80'}
                keyboardType="numeric"
              />
              <Text style={[styles.creditsLabel, { color: theme.colors.text }]}>
                CALLERS
              </Text>
            </View>
            <Text style={[styles.priceInfo, { color: theme.colors.text }]}>
              $0.0003 per credit
            </Text>
          </View>

          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Payment Method
            </Text>
            <View style={styles.paymentMethods}>
              {paymentOptions.map(renderPaymentMethod)}
            </View>
          </View>

          {calculation && (
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Purchase Summary
              </Text>
              <View style={styles.summary}>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>
                    Credits:
                  </Text>
                  <Text style={[styles.summaryValue, { color: theme.colors.text }]}>
                    {calculation.credits.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>
                    Total Cost:
                  </Text>
                  <Text style={[styles.summaryValue, { color: theme.colors.primary }]}>
                    ${calculation.price.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: theme.colors.text }]}>
                    Method:
                  </Text>
                  <Text style={[styles.summaryValue, { color: theme.colors.text }]}>
                    {calculation.paymentMethod}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {renderBurnDistribution()}

          {calculation?.error && (
            <View style={[styles.errorContainer, { backgroundColor: '#ffebee' }]}>
              <Text style={[styles.errorText, { color: '#c62828' }]}>
                {calculation.error}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.purchaseButton,
              { 
                backgroundColor: calculation?.valid ? theme.colors.primary : theme.colors.border,
                opacity: calculation?.valid ? 1 : 0.5
              }
            ]}
            onPress={handlePurchase}
            disabled={!calculation?.valid || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.purchaseButtonText}>
                Purchase Credits
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 60,
  },
  closeButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  amountTextInput: {
    flex: 1,
    fontSize: 18,
    paddingVertical: 12,
  },
  creditsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  priceInfo: {
    fontSize: 14,
    color: '#666',
  },
  paymentMethods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 120,
  },
  paymentIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  paymentName: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  minimumText: {
    fontSize: 12,
    opacity: 0.7,
  },
  summary: {
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  burnDistribution: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  burnTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  burnItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  burnAddress: {
    fontSize: 14,
    fontFamily: 'monospace',
    flex: 1,
  },
  burnAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  errorContainer: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  purchaseButton: {
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  purchaseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default CALLERSCreditsPurchaseModal;

