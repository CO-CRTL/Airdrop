import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DexHunterService from '../../services/DexHunterService';

interface DexHunterSwapModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSwapComplete?: (transaction: any) => void;
}

interface SwapQuote {
  fromToken: string;
  toToken: string;
  fromAmount: string;
  toAmount: string;
  priceImpact: number;
  minimumReceived: string;
  fee: string;
  route: string[];
}

const DexHunterSwapModal: React.FC<DexHunterSwapModalProps> = ({
  isVisible,
  onClose,
  onSwapComplete,
}) => {
  const [fromToken, setFromToken] = useState('ADA');
  const [toToken, setToToken] = useState('SNEK');
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [slippage, setSlippage] = useState(0.5); // 0.5% default slippage

  const dexHunterService = DexHunterService;

  useEffect(() => {
    if (isVisible) {
      // Reset form when modal opens
      setFromToken('ADA');
      setToToken('SNEK');
      setFromAmount('');
      setToAmount('');
      setQuote(null);
    }
  }, [isVisible]);

  const handleGetQuote = async () => {
    if (!fromAmount || parseFloat(fromAmount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount to swap');
      return;
    }

    try {
      setLoading(true);
      
      // Get quote from DexHunter using estimateSwap
      const estimate = await dexHunterService.estimateSwap({
        amount_in: parseFloat(fromAmount) * 1000000, // Convert ADA to lovelace
        token_in: fromToken === 'ADA' ? 'lovelace' : fromToken,
        token_out: toToken === 'ADA' ? 'lovelace' : toToken,
        slippage: slippage / 100, // Convert percentage to decimal
      });

      // Create a quote object from the estimate
      const swapQuote: SwapQuote = {
        fromToken,
        toToken,
        fromAmount,
        toAmount: (estimate.total_output_without_slippage / 1000000).toString(), // Convert lovelace to ADA
        priceImpact: 0, // DexHunter doesn't provide price impact directly
        minimumReceived: (estimate.total_output_without_slippage * (1 - slippage / 100) / 1000000).toString(),
        fee: '0.3', // Estimated fee
        route: estimate.possible_routes.map((route: any) => route.pool_id || 'Unknown'),
      };

      setQuote(swapQuote);
      setToAmount(swapQuote.toAmount);
    } catch (error) {
      console.error('Error getting swap quote:', error);
      Alert.alert('Quote Error', 'Failed to get swap quote. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = async () => {
    if (!quote) {
      Alert.alert('No Quote', 'Please get a quote first');
      return;
    }

    try {
      setSwapping(true);
      
      // Build swap transaction
      const swapParams = await dexHunterService.buildSwap({
        buyer_address: 'user-wallet-address', // TODO: Get from user context
        token_in: fromToken === 'ADA' ? 'lovelace' : fromToken,
        token_out: toToken === 'ADA' ? 'lovelace' : toToken,
        amount_in: parseFloat(fromAmount) * 1000000, // Convert ADA to lovelace
        slippage: slippage / 100, // Convert percentage to decimal
      });

      // For now, just show the transaction CBOR
      // In a real implementation, this would be signed and submitted
      Alert.alert(
        'Swap Transaction Built', 
        'Transaction CBOR generated. In a real implementation, this would be signed and submitted to the blockchain.',
        [
          { text: 'OK', onPress: () => {
            onSwapComplete?.(swapParams);
            onClose();
          }}
        ]
      );
    } catch (error) {
      console.error('Error executing swap:', error);
      Alert.alert('Swap Error', 'Failed to execute swap. Please try again.');
    } finally {
      setSwapping(false);
    }
  };

  const handleTokenSwap = () => {
    const tempToken = fromToken;
    const tempAmount = fromAmount;
    
    setFromToken(toToken);
    setToToken(tempToken);
    setFromAmount(toAmount);
    setToAmount(tempAmount);
    setQuote(null);
  };

  const formatTokenAmount = (amount: string, token: string) => {
    const num = parseFloat(amount);
    if (isNaN(num)) return '0';
    
    if (num < 0.01) return `${num.toFixed(6)} ${token}`;
    if (num < 1) return `${num.toFixed(4)} ${token}`;
    if (num < 100) return `${num.toFixed(2)} ${token}`;
    return `${num.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${token}`;
  };

  const getPriceImpactColor = (impact: number) => {
    if (impact < 1) return '#10B981';
    if (impact < 3) return '#F59E0B';
    return '#EF4444';
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="swap-horizontal" size={24} color="#3154A5" />
              <Text style={styles.title}>DexHunter Swap</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.content}>
            {/* From Token */}
            <View style={styles.tokenSection}>
              <Text style={styles.sectionLabel}>From</Text>
              <View style={styles.tokenInputContainer}>
                <View style={styles.tokenSelector}>
                  <View style={styles.tokenIcon}>
                    <Text style={styles.tokenIconText}>{fromToken.charAt(0)}</Text>
                  </View>
                  <Text style={styles.tokenSymbol}>{fromToken}</Text>
                  <Ionicons name="chevron-down" size={16} color="#6B7280" />
                </View>
                <TextInput
                  style={styles.amountInput}
                  value={fromAmount}
                  onChangeText={setFromAmount}
                  placeholder="0.0"
                  keyboardType="numeric"
                  returnKeyType="done"
                  onSubmitEditing={handleGetQuote}
                />
              </View>
            </View>

            {/* Swap Button */}
            <TouchableOpacity style={styles.swapButton} onPress={handleTokenSwap}>
              <Ionicons name="swap-vertical" size={24} color="#3154A5" />
            </TouchableOpacity>

            {/* To Token */}
            <View style={styles.tokenSection}>
              <Text style={styles.sectionLabel}>To</Text>
              <View style={styles.tokenInputContainer}>
                <View style={styles.tokenSelector}>
                  <View style={styles.tokenIcon}>
                    <Text style={styles.tokenIconText}>{toToken.charAt(0)}</Text>
                  </View>
                  <Text style={styles.tokenSymbol}>{toToken}</Text>
                  <Ionicons name="chevron-down" size={16} color="#6B7280" />
                </View>
                <Text style={styles.amountDisplay}>
                  {toAmount ? formatTokenAmount(toAmount, toToken) : '0.0'}
                </Text>
              </View>
            </View>

            {/* Quote Button */}
            <TouchableOpacity
              style={[styles.quoteButton, loading && styles.quoteButtonDisabled]}
              onPress={handleGetQuote}
              disabled={loading || !fromAmount}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.quoteButtonText}>Get Quote</Text>
              )}
            </TouchableOpacity>

            {/* Quote Details */}
            {quote && (
              <View style={styles.quoteDetails}>
                <Text style={styles.quoteTitle}>Quote Details</Text>
                
                <View style={styles.quoteRow}>
                  <Text style={styles.quoteLabel}>Price Impact</Text>
                  <Text style={[
                    styles.quoteValue,
                    { color: getPriceImpactColor(quote.priceImpact) }
                  ]}>
                    {quote.priceImpact.toFixed(2)}%
                  </Text>
                </View>

                <View style={styles.quoteRow}>
                  <Text style={styles.quoteLabel}>Minimum Received</Text>
                  <Text style={styles.quoteValue}>
                    {formatTokenAmount(quote.minimumReceived, toToken)}
                  </Text>
                </View>

                <View style={styles.quoteRow}>
                  <Text style={styles.quoteLabel}>Fee</Text>
                  <Text style={styles.quoteValue}>
                    {formatTokenAmount(quote.fee, fromToken)}
                  </Text>
                </View>

                <View style={styles.quoteRow}>
                  <Text style={styles.quoteLabel}>Route</Text>
                  <Text style={styles.quoteValue}>
                    {quote.route.join(' → ')}
                  </Text>
                </View>
              </View>
            )}

            {/* Slippage Settings */}
            <View style={styles.slippageSection}>
              <Text style={styles.slippageLabel}>Slippage Tolerance</Text>
              <View style={styles.slippageButtons}>
                {[0.1, 0.5, 1.0, 3.0].map((value) => (
                  <TouchableOpacity
                    key={value}
                    style={[
                      styles.slippageButton,
                      slippage === value && styles.slippageButtonActive
                    ]}
                    onPress={() => setSlippage(value)}
                  >
                    <Text style={[
                      styles.slippageButtonText,
                      slippage === value && styles.slippageButtonTextActive
                    ]}>
                      {value}%
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Swap Button */}
            <TouchableOpacity
              style={[
                styles.swapExecuteButton,
                (!quote || swapping) && styles.swapExecuteButtonDisabled
              ]}
              onPress={handleSwap}
              disabled={!quote || swapping}
            >
              {swapping ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.swapExecuteButtonText}>
                  Swap {fromToken} for {toToken}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  tokenSection: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  tokenInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  tokenSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  tokenIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  tokenIconText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  tokenSymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 4,
  },
  amountInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'right',
  },
  amountDisplay: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'right',
  },
  swapButton: {
    alignSelf: 'center',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 8,
  },
  quoteButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  quoteButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  quoteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  quoteDetails: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  quoteTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  quoteLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  quoteValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  slippageSection: {
    marginBottom: 16,
  },
  slippageLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  slippageButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  slippageButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  slippageButtonActive: {
    backgroundColor: '#3154A5',
  },
  slippageButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  slippageButtonTextActive: {
    color: '#fff',
  },
  swapExecuteButton: {
    backgroundColor: '#10B981',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  swapExecuteButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  swapExecuteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default DexHunterSwapModal;