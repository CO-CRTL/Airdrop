import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CreditOptimizationService from '../services/CreditOptimizationService';

interface DynamicCreditPurchaseProps {
  visible: boolean;
  onClose: () => void;
  onPurchase: (amount: number, method: string) => void;
}

const DynamicCreditPurchase: React.FC<DynamicCreditPurchaseProps> = ({
  visible,
  onClose,
  onPurchase
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [customAmount, setCustomAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [userHistory, setUserHistory] = useState<any>(null);
  const [calculatedCredits, setCalculatedCredits] = useState(0);
  
  const creditService = CreditOptimizationService.getInstance();

  useEffect(() => {
    if (visible && user?.userId) {
      loadUserHistory();
    }
  }, [visible, user?.userId]);

  useEffect(() => {
    if (customAmount) {
      const amount = parseFloat(customAmount);
      if (!isNaN(amount) && amount > 0) {
        const credits = creditService.calculateCreditsForAmount(amount, 'USD');
        setCalculatedCredits(credits);
      } else {
        setCalculatedCredits(0);
      }
    } else {
      setCalculatedCredits(0);
    }
  }, [customAmount]);

  const loadUserHistory = async () => {
    try {
      // This would load user purchase history
      const history = {
        totalSpent: 0,
        totalCredits: 0,
        lastPurchase: null
      };
      setUserHistory(history);
    } catch (error) {
      console.error('Error loading user history:', error);
    }
  };

  const handlePurchase = () => {
    if (!customAmount || !selectedMethod) {
      Alert.alert('Error', 'Please enter an amount and select a payment method');
      return;
    }

    const amount = parseFloat(customAmount);
    if (isNaN(amount) || amount < 1) {
      Alert.alert('Error', 'Minimum purchase is $1');
      return;
    }

    onPurchase(amount, selectedMethod);
    onClose();
  };

  const getPaymentMethodIcon = (method: string) => {
    const icons: Record<string, string> = {
      'stripe': 'card',
      'paypal': 'logo-paypal',
      'ada': 'logo-bitcoin',
      'snek': 'logo-bitcoin',
      'co': 'logo-bitcoin',
      'py': 'logo-bitcoin',
      'usdm': 'logo-bitcoin'
    };
    return icons[method] || 'card';
  };

  const getPaymentMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      'stripe': '#635BFF',
      'paypal': '#0070BA',
      'snek': '#FF6B35',
      'py': '#FFD700',
      'co': '#3154A5',
      'ada': '#0033AD',
      'usdm': '#00D4AA',
      'btc': '#F7931A'
    };
    return colors[method] || '#3154A5';
  };

  const getPaymentMethodName = (method: string) => {
    const names: Record<string, string> = {
      'stripe': 'Credit Card (Stripe)',
      'paypal': 'PayPal',
      'snek': 'SNEK Token',
      'py': 'PY Token',
      'co': 'CO Token',
      'ada': 'ADA (Cardano)',
      'usdm': 'USDM Stablecoin',
      'btc': 'Bitcoin'
    };
    return names[method] || method;
  };

  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    modal: {
      flex: 1,
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    content: {
      flex: 1,
      padding: 16,
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
    customAmountContainer: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    amountInput: {
      fontSize: 18,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#444' : '#DDD',
      paddingBottom: 8,
      marginBottom: 12,
    },
    amountLabel: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginBottom: 8,
    },
    creditsDisplay: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: isDark ? '#1A1A1A' : '#F0F0F0',
      padding: 12,
      borderRadius: 8,
    },
    creditsText: {
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      fontWeight: '600',
    },
    rateText: {
      fontSize: 12,
      color: isDark ? '#B0B0B0' : '#666666',
    },
    paymentMethodsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    paymentMethod: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
      minWidth: '45%',
    },
    selectedPaymentMethod: {
      borderColor: '#3154A5',
      backgroundColor: isDark ? '#1A1A1A' : '#F0F8FF',
    },
    paymentMethodText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 8,
      flex: 1,
    },
    purchaseButton: {
      backgroundColor: '#3154A5',
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 16,
    },
    purchaseButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    infoContainer: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      borderRadius: 12,
      marginTop: 16,
    },
    infoTitle: {
      fontSize: 14,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
    },
    infoText: {
      fontSize: 12,
      color: isDark ? '#B0B0B0' : '#666666',
      lineHeight: 16,
    },
    cryptoNote: {
      backgroundColor: isDark ? '#1A1A1A' : '#F0F8FF',
      padding: 12,
      borderRadius: 8,
      marginTop: 8,
      borderWidth: 1,
      borderColor: '#3154A5',
    },
    cryptoNoteText: {
      fontSize: 12,
      color: '#3154A5',
      textAlign: 'center',
    },
  });

  const paymentMethods = [
    'stripe',
    'paypal',
    'snek',
    'py',
    'co',
    'ada',
    'usdm',
    'btc'
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.modal}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Purchase AI Credits</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Custom Amount */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Enter Amount</Text>
            <View style={styles.customAmountContainer}>
              <Text style={styles.amountLabel}>Amount (USD)</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="$1.00"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={customAmount}
                onChangeText={setCustomAmount}
                keyboardType="numeric"
                autoFocus
              />
              {calculatedCredits > 0 && (
                <View style={styles.creditsDisplay}>
                  <Text style={styles.creditsText}>
                    {calculatedCredits} AI Credits
                  </Text>
                  <Text style={styles.rateText}>$1 = 1 Credit</Text>
                </View>
              )}
            </View>
          </View>

          {/* Payment Methods */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            <View style={styles.paymentMethodsContainer}>
              {paymentMethods.map((method) => (
                <TouchableOpacity
                  key={method}
                  style={[
                    styles.paymentMethod,
                    selectedMethod === method && styles.selectedPaymentMethod
                  ]}
                  onPress={() => setSelectedMethod(method)}
                >
                  <Ionicons
                    name={getPaymentMethodIcon(method) as any}
                    size={20}
                    color={getPaymentMethodColor(method)}
                  />
                  <Text style={styles.paymentMethodText}>
                    {getPaymentMethodName(method)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Purchase Button */}
          <TouchableOpacity
            style={[
              styles.purchaseButton,
              (!customAmount || !selectedMethod || calculatedCredits === 0) && {
                backgroundColor: isDark ? '#333' : '#CCC'
              }
            ]}
            onPress={handlePurchase}
            disabled={!customAmount || !selectedMethod || calculatedCredits === 0}
          >
            <Ionicons name="card" size={20} color="#FFFFFF" />
            <Text style={styles.purchaseButtonText}>
              Purchase {calculatedCredits} Credits
            </Text>
          </TouchableOpacity>

          {/* Info */}
          <View style={styles.infoContainer}>
            <Text style={styles.infoTitle}>Fair Pricing</Text>
            <Text style={styles.infoText}>
              • $1 = 1 AI Credit for everyone{'\n'}
              • No minimum purchase for crypto{'\n'}
              • Low barrier to entry{'\n'}
              • Boost on-chain transactions
            </Text>
          </View>

          {/* Crypto Note */}
          {(selectedMethod === 'ada' || selectedMethod === 'snek' || selectedMethod === 'co' || selectedMethod === 'py') && (
            <View style={styles.cryptoNote}>
              <Text style={styles.cryptoNoteText}>
                Crypto payments support minimum 1 AI Credit purchase
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

export default DynamicCreditPurchase;
