import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Alert, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CoinbaseIntegrationService from '../../services/CoinbaseIntegrationService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface CoinbaseSwapModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSwapComplete?: (transaction: any) => void;
}

interface CoinbaseToken {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  icon: string;
}

const CoinbaseSwapModal: React.FC<CoinbaseSwapModalProps> = ({
  isVisible,
  onClose,
  onSwapComplete,
}) => {
  const { user } = useAuth();
  const [fromToken, setFromToken] = useState('USD');
  const [toToken, setToToken] = useState('ADA');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [creatingPayment, setCreatingPayment] = useState(false);
  const [availableTokens, setAvailableTokens] = useState<CoinbaseToken[]>([]);

  const coinbaseService = CoinbaseIntegrationService.getInstance();

  // Popular tokens for quick selection
  const popularTokens = [
    { symbol: 'USD', name: 'US Dollar', icon: 'cash-outline' },
    { symbol: 'EUR', name: 'Euro', icon: 'cash-outline' },
    { symbol: 'GBP', name: 'British Pound', icon: 'cash-outline' },
    { symbol: 'ADA', name: 'Cardano', icon: 'logo-bitcoin' },
    { symbol: 'BTC', name: 'Bitcoin', icon: 'logo-bitcoin' },
    { symbol: 'ETH', name: 'Ethereum', icon: 'logo-bitcoin' },
    { symbol: 'SOL', name: 'Solana', icon: 'logo-bitcoin' },
    { symbol: 'MATIC', name: 'Polygon', icon: 'logo-bitcoin' },
  ];

  useEffect(() => {
    if (isVisible) {
      // Reset form when modal opens
      setFromToken('USD');
      setToToken('ADA');
      setAmount('');
      setLoading(false);
      setCreatingPayment(false);
    }
  }, [isVisible]);

  const handleTokenSelect = (token: string, type: 'from' | 'to') => {
    if (type === 'from') {
      setFromToken(token);
    } else {
      setToToken(token);
    }
  };

  const handleAmountChange = (value: string) => {
    // Only allow numbers and decimal point
    const cleanValue = value.replace(/[^0-9.]/g, '');
    setAmount(cleanValue);
  };

  const handleCreatePayment = async () => {
    if (!user?.userId) {
      Alert.alert('Error', 'Please log in to create a payment');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setCreatingPayment(true);

    try {
      const paymentData = {
        userId: user.userId,
        tokenSymbol: toToken,
        amount: parseFloat(amount),
        currency: fromToken,
        description: `Purchase ${amount} ${toToken} via Coinbase`
      };

      const result = await coinbaseService.createPayment(paymentData);

      if (result.success) {
        // Open Coinbase payment URL
        const supported = await Linking.canOpenURL(result.paymentUrl);
        if (supported) {
          await Linking.openURL(result.paymentUrl);
          
          Alert.alert(
            'Payment Created',
            'You will be redirected to Coinbase to complete your purchase. Return to the app after payment.',
            [
              { text: 'OK', onPress: onClose }
            ]
          );
        } else {
          Alert.alert('Error', 'Cannot open Coinbase payment URL');
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to create payment');
      }
    } catch (error) {
      console.error('Error creating Coinbase payment:', error);
      Alert.alert('Error', 'Failed to create payment. Please try again.');
    } finally {
      setCreatingPayment(false);
    }
  };

  const renderTokenSelector = (type: 'from' | 'to', currentToken: string) => (
    <View style={styles.tokenSelector}>
      <Text style={styles.selectorLabel}>
        {type === 'from' ? 'Pay with' : 'Receive'}
      </Text>
      <View style={styles.tokenGrid}>
        {popularTokens.map((token) => (
          <TouchableOpacity
            key={token.symbol}
            style={[
              styles.tokenOption,
              currentToken === token.symbol && styles.tokenOptionSelected
            ]}
            onPress={() => handleTokenSelect(token.symbol, type)}
          >
            <Ionicons 
              name={token.icon as any} 
              size={20} 
              color={currentToken === token.symbol ? '#3154A5' : '#6B7280'} 
            />
            <Text style={[
              styles.tokenSymbol,
              currentToken === token.symbol && styles.tokenSymbolSelected
            ]}>
              {token.symbol}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <Modal visible={isVisible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Buy Crypto with Coinbase</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.infoCard}>
            <Ionicons name="information-circle" size={20} color="#3154A5" />
            <Text style={styles.infoText}>
              You'll be redirected to Coinbase to complete your purchase. 
              After payment, transfer your crypto to your Cardano wallet.
            </Text>
          </View>

          {renderTokenSelector('from', fromToken)}
          
          <View style={styles.amountSection}>
            <Text style={styles.amountLabel}>Amount to pay</Text>
            <View style={styles.amountInput}>
              <TextInput
                style={styles.amountTextInput}
                value={amount}
                onChangeText={handleAmountChange}
                placeholder="0.00"
                keyboardType="numeric"
                selectTextOnFocus
              />
              <Text style={styles.currencyLabel}>{fromToken}</Text>
            </View>
          </View>

          {renderTokenSelector('to', toToken)}

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Purchase Summary</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>You pay:</Text>
              <Text style={styles.summaryValue}>{amount} {fromToken}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>You receive:</Text>
              <Text style={styles.summaryValue}>~{amount} {toToken}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Fees:</Text>
              <Text style={styles.summaryValue}>~1.49% + spread</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Processing time:</Text>
              <Text style={styles.summaryValue}>1-3 days</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.buyButton, (!amount || creatingPayment) && styles.buyButtonDisabled]}
            onPress={handleCreatePayment}
            disabled={!amount || creatingPayment}
          >
            {creatingPayment ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="card" size={20} color="#FFFFFF" />
                <Text style={styles.buyButtonText}>Buy with Coinbase</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerText}>
              ⚠️ You'll be redirected to Coinbase's secure platform. 
              This app doesn't store your payment information.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#E0E7FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#3154A5',
    lineHeight: 20,
  },
  tokenSelector: {
    marginBottom: 24,
  },
  selectorLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  tokenGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tokenOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    gap: 6,
  },
  tokenOptionSelected: {
    borderColor: '#3154A5',
    backgroundColor: '#E0E7FF',
  },
  tokenSymbol: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  tokenSymbolSelected: {
    color: '#3154A5',
  },
  amountSection: {
    marginBottom: 24,
  },
  amountLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  amountTextInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  currencyLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 8,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  buyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
    marginBottom: 16,
  },
  buyButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  buyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  disclaimer: {
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  disclaimerText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 16,
  },
});

export default CoinbaseSwapModal;
