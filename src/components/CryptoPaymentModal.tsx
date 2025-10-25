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
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CreditOptimizationService, { CryptoPayment, AICreditRate } from '../services/CreditOptimizationService';

interface CryptoPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onPaymentSuccess: (payment: CryptoPayment) => void;
}

const CryptoPaymentModal: React.FC<CryptoPaymentModalProps> = ({
  visible,
  onClose,
  onPaymentSuccess
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [selectedCurrency, setSelectedCurrency] = useState<'SNEK' | 'PY' | 'CO' | 'ADA' | 'USDM' | 'BTC'>('SNEK');
  const [amount, setAmount] = useState('');
  const [fiatValue, setFiatValue] = useState(0);
  const [aiCredits, setAiCredits] = useState(0);
  const [burnAmount, setBurnAmount] = useState(0);
  const [pitAmount, setPitAmount] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({});
  
  const creditService = CreditOptimizationService.getInstance();

  useEffect(() => {
    if (visible) {
      loadExchangeRates();
    }
  }, [visible]);

  useEffect(() => {
    if (amount && selectedCurrency) {
      calculatePayment();
    }
  }, [amount, selectedCurrency]);

  const loadExchangeRates = async () => {
    // This would integrate with real-time price feeds
    const rates = {
      'SNEK': 0.001,
      'PY': 0.002,
      'CO': 0.005,
      'ADA': 0.45,
      'USDM': 1.0,
      'BTC': 45000
    };
    setExchangeRates(rates);
  };

  const calculatePayment = () => {
    const numAmount = parseFloat(amount) || 0;
    const rate = exchangeRates[selectedCurrency] || 1;
    const fiat = numAmount * rate;
    const credits = Math.floor(fiat);
    const burn = numAmount * 0.93; // 93% burn
    const pit = numAmount * 0.07; // 7% pit

    setFiatValue(fiat);
    setAiCredits(credits);
    setBurnAmount(burn);
    setPitAmount(pit);
  };

  const handlePayment = async () => {
    if (!user?.userId || !amount) {
      Alert.alert('Error', 'Please enter an amount');
      return;
    }

    setIsProcessing(true);
    try {
      const payment = await creditService.processCryptoPayment(
        selectedCurrency,
        parseFloat(amount),
        user.userId
      );
      
      onPaymentSuccess(payment);
      Alert.alert('Success', `Payment processed! You received ${payment.aiCredits} AI Credits.`);
      onClose();
    } catch (error) {
      console.error('Payment error:', error);
      Alert.alert('Error', 'Payment failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const getCurrencyIcon = (currency: string) => {
    const icons: Record<string, string> = {
      'SNEK': 'logo-bitcoin',
      'PY': 'logo-bitcoin',
      'CO': 'logo-bitcoin',
      'ADA': 'logo-bitcoin',
      'USDM': 'logo-bitcoin',
      'BTC': 'logo-bitcoin'
    };
    return icons[currency] || 'logo-bitcoin';
  };

  const getCurrencyColor = (currency: string) => {
    const colors: Record<string, string> = {
      'SNEK': '#FF6B35',
      'PY': '#FFD700',
      'CO': '#3154A5',
      'ADA': '#0033AD',
      'USDM': '#00D4AA',
      'BTC': '#F7931A'
    };
    return colors[currency] || '#3154A5';
  };

  const getCurrencyName = (currency: string) => {
    const names: Record<string, string> = {
      'SNEK': 'SNEK Token',
      'PY': 'PY Token',
      'CO': 'CO Token',
      'ADA': 'Cardano',
      'USDM': 'USD Stablecoin',
      'BTC': 'Bitcoin'
    };
    return names[currency] || currency;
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
    currencySelector: {
      marginBottom: 20,
    },
    currencyTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
    currencyGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    currencyButton: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
      minWidth: '45%',
    },
    selectedCurrency: {
      borderColor: '#3154A5',
      backgroundColor: isDark ? '#1A1A1A' : '#F0F8FF',
    },
    currencyText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 8,
      flex: 1,
    },
    amountInput: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      borderRadius: 12,
      fontSize: 18,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
      marginBottom: 16,
    },
    calculationCard: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      borderRadius: 12,
      marginBottom: 20,
    },
    calculationRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    calculationLabel: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
    },
    calculationValue: {
      fontSize: 14,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    burnPitCard: {
      backgroundColor: isDark ? '#1A1A1A' : '#F0F0F0',
      padding: 16,
      borderRadius: 12,
      marginBottom: 20,
    },
    burnPitTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
    burnPitRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    burnLabel: {
      fontSize: 14,
      color: '#FF6B35',
      fontWeight: '600',
    },
    pitLabel: {
      fontSize: 14,
      color: '#4CAF50',
      fontWeight: '600',
    },
    paymentButton: {
      backgroundColor: '#3154A5',
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 16,
    },
    paymentButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    processingContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

  const currencies: Array<'SNEK' | 'PY' | 'CO' | 'ADA' | 'USDM' | 'BTC'> = [
    'SNEK', 'PY', 'CO', 'ADA', 'USDM', 'BTC'
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.modal}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Crypto Payment</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Currency Selection */}
          <View style={styles.currencySelector}>
            <Text style={styles.currencyTitle}>Select Currency</Text>
            <View style={styles.currencyGrid}>
              {currencies.map((currency) => (
                <TouchableOpacity
                  key={currency}
                  style={[
                    styles.currencyButton,
                    selectedCurrency === currency && styles.selectedCurrency
                  ]}
                  onPress={() => setSelectedCurrency(currency)}
                >
                  <Ionicons
                    name={getCurrencyIcon(currency) as any}
                    size={20}
                    color={getCurrencyColor(currency)}
                  />
                  <Text style={styles.currencyText}>
                    {getCurrencyName(currency)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Amount Input */}
          <TextInput
            style={styles.amountInput}
            placeholder={`Enter ${selectedCurrency} amount`}
            placeholderTextColor={isDark ? '#666' : '#999'}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            autoFocus
          />

          {/* Calculation Card */}
          {amount && (
            <View style={styles.calculationCard}>
              <View style={styles.calculationRow}>
                <Text style={styles.calculationLabel}>Amount</Text>
                <Text style={styles.calculationValue}>
                  {amount} {selectedCurrency}
                </Text>
              </View>
              <View style={styles.calculationRow}>
                <Text style={styles.calculationLabel}>USD Value</Text>
                <Text style={styles.calculationValue}>
                  ${fiatValue.toFixed(2)}
                </Text>
              </View>
              <View style={styles.calculationRow}>
                <Text style={styles.calculationLabel}>AI Credits</Text>
                <Text style={[styles.calculationValue, { color: '#3154A5' }]}>
                  {aiCredits} Credits
                </Text>
              </View>
            </View>
          )}

          {/* Burn/Pit Split */}
          {amount && (
            <View style={styles.burnPitCard}>
              <Text style={styles.burnPitTitle}>Token Distribution</Text>
              <View style={styles.burnPitRow}>
                <Text style={styles.burnLabel}>Burn (93%)</Text>
                <Text style={styles.calculationValue}>
                  {burnAmount.toFixed(6)} {selectedCurrency}
                </Text>
              </View>
              <View style={styles.burnPitRow}>
                <Text style={styles.pitLabel}>Pit (7%)</Text>
                <Text style={styles.calculationValue}>
                  {pitAmount.toFixed(6)} {selectedCurrency}
                </Text>
              </View>
            </View>
          )}

          {/* Payment Button */}
          <TouchableOpacity
            style={[
              styles.paymentButton,
              (!amount || isProcessing) && {
                backgroundColor: isDark ? '#333' : '#CCC'
              }
            ]}
            onPress={handlePayment}
            disabled={!amount || isProcessing}
          >
            {isProcessing ? (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.paymentButtonText}>Processing...</Text>
              </View>
            ) : (
              <>
                <Ionicons name="card" size={20} color="#FFFFFF" />
                <Text style={styles.paymentButtonText}>
                  Pay {amount} {selectedCurrency}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
};

export default CryptoPaymentModal;
