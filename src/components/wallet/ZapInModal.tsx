import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from '../Button';
import Card from '../Card';
import ZapService, { ZapPool, ZapQuote } from '../../services/ZapService';

interface ZapInModalProps {
  visible: boolean;
  onClose: () => void;
  walletAddress: string;
  userTokens: Array<{
    id: string;
    symbol: string;
    balance: number;
    adaValue: number;
  }>;
}

const ZapInModal: React.FC<ZapInModalProps> = ({
  visible,
  onClose,
  walletAddress,
  userTokens,
}) => {
  const [pools, setPools] = useState<ZapPool[]>([]);
  const [selectedToken, setSelectedToken] = useState<string>('');
  const [zapAmount, setZapAmount] = useState<string>('1');
  const [slippage, setSlippage] = useState<number>(0.5);
  const [quote, setQuote] = useState<ZapQuote | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(false);

  const zapService = ZapService.getInstance();

  // Load pools on mount
  useEffect(() => {
    if (visible) {
      loadPools();
    }
  }, [visible]);

  // Load quote when token or amount changes
  useEffect(() => {
    if (selectedToken && zapAmount && parseFloat(zapAmount) > 0) {
      loadQuote();
    } else {
      setQuote(null);
    }
  }, [selectedToken, zapAmount, slippage]);

  const loadPools = async () => {
    try {
      setLoading(true);
      const poolsData = await zapService.loadPools();
      setPools(poolsData);
    } catch (error) {
      console.error('Error loading pools:', error);
      Alert.alert('Error', 'Failed to load liquidity pools');
    } finally {
      setLoading(false);
    }
  };

  const loadQuote = async () => {
    if (!selectedToken || !zapAmount) return;

    try {
      setQuoteLoading(true);
      const amount = parseFloat(zapAmount);
      const quoteData = await zapService.getZapQuote(selectedToken, amount, slippage);
      setQuote(quoteData);
    } catch (error) {
      console.error('Error loading quote:', error);
      setQuote(null);
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleZapIn = async () => {
    if (!selectedToken || !zapAmount || !quote) return;

    try {
      setLoading(true);
      const amount = parseFloat(zapAmount);
      
      // Check minimum ADA value
      const tokenData = userTokens.find(t => t.id === selectedToken);
      if (!tokenData) {
        Alert.alert('Error', 'Token not found');
        return;
      }

      const adaValue = (amount / tokenData.balance) * tokenData.adaValue;
      if (adaValue < 2.0) {
        Alert.alert('Error', 'Minimum value must be 2 ADA or more (1 ADA for liquidity + 1 ADA DexHunter fee)');
        return;
      }

      const txHash = await zapService.executeZap(
        walletAddress,
        selectedToken,
        amount,
        slippage
      );

      Alert.alert(
        'Success!',
        `ZAP-IN transaction submitted!\nTx Hash: ${txHash.substring(0, 20)}...`,
        [{ text: 'OK', onPress: onClose }]
      );
    } catch (error) {
      console.error('Error executing zap:', error);
      Alert.alert('Error', error.message || 'Failed to execute ZAP-IN');
    } finally {
      setLoading(false);
    }
  };

  const handleZapAll = async () => {
    if (!selectedToken) return;

    try {
      const tokenData = userTokens.find(t => t.id === selectedToken);
      if (!tokenData) return;

      const maxZaps = await zapService.getZapAllAmount(selectedToken, tokenData.balance);
      if (maxZaps < 1) {
        Alert.alert('Error', 'Not enough value for ZAP-IN (minimum 2 ADA: 1 ADA liquidity + 1 ADA DexHunter fee)');
        return;
      }

      setZapAmount(maxZaps.toString());
    } catch (error) {
      console.error('Error getting zap all amount:', error);
    }
  };

  const getAprColor = (apr: number) => {
    if (apr < 5) return '#EF4444';
    if (apr < 20) return '#F59E0B';
    return '#10B981';
  };

  const getAprBand = (apr: number) => {
    if (apr < 5) return 'Low';
    if (apr < 20) return 'Medium';
    return 'High';
  };

  const eligibleTokens = userTokens.filter(token => token.adaValue >= 2.0);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.title}>ZAP-IN Liquidity</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content}>
          {/* Disclosure */}
          <Card style={styles.disclosureCard}>
            <View style={styles.disclosureHeader}>
              <Ionicons name="warning" size={20} color="#F59E0B" />
              <Text style={styles.disclosureTitle}>Important Notice</Text>
            </View>
            <Text style={styles.disclosureText}>
              Zapping a selected token essentially means you are selling half of the amount you Zap for the other token part of the Trading Pair. You will earn yield based on trading volume but may experience impermanent loss.
            </Text>
          </Card>

          {/* Token Selection */}
          <Card title="Select Token">
            <View style={styles.tokenGrid}>
              {eligibleTokens.map((token) => (
                <TouchableOpacity
                  key={token.id}
                  style={[
                    styles.tokenItem,
                    selectedToken === token.id && styles.selectedTokenItem,
                  ]}
                  onPress={() => setSelectedToken(token.id)}
                >
                  <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                  <Text style={styles.tokenValue}>
                    {token.adaValue.toFixed(2)} ADA
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {eligibleTokens.length === 0 && (
              <Text style={styles.noTokensText}>
                No tokens eligible for ZAP-IN (minimum 2 ADA value required: 1 ADA liquidity + 1 ADA DexHunter fee)
              </Text>
            )}
          </Card>

          {/* Amount Input */}
          {selectedToken && (
            <Card title="ZAP Amount">
              <View style={styles.amountContainer}>
                <TextInput
                  style={styles.amountInput}
                  value={zapAmount}
                  onChangeText={setZapAmount}
                  placeholder="Enter amount"
                  keyboardType="numeric"
                />
                <Button
                  title="Zap ALL"
                  onPress={handleZapAll}
                  style={styles.zapAllButton}
                />
              </View>
              <Text style={styles.amountHint}>
                Minimum: 2 ADA value required (1 ADA liquidity + 1 ADA DexHunter fee)
              </Text>
            </Card>
          )}

          {/* Slippage Settings */}
          <Card title="Slippage Protection">
            <View style={styles.slippageContainer}>
              <Text style={styles.slippageLabel}>Slippage Tolerance (DexHunter Guard Rails)</Text>
              <View style={styles.slippageButtons}>
                {[0.1, 0.5, 1.0].map((value) => (
                  <TouchableOpacity
                    key={value}
                    style={[
                      styles.slippageButton,
                      slippage === value && styles.selectedSlippageButton,
                    ]}
                    onPress={() => setSlippage(value)}
                  >
                    <Text
                      style={[
                        styles.slippageButtonText,
                        slippage === value && styles.selectedSlippageButtonText,
                      ]}
                    >
                      {value}%
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.slippageHint}>
                DexHunter's guard rails protect against high price impact
              </Text>
            </View>
          </Card>

          {/* Quote Display */}
          {quote && (
            <Card title="Quote">
              <View style={styles.quoteContainer}>
                <View style={styles.quoteRow}>
                  <Text style={styles.quoteLabel}>You will receive:</Text>
                  <Text style={styles.quoteValue}>
                    {quote.amountOut.toFixed(6)} {quote.tokenOut}
                  </Text>
                </View>
                <View style={styles.quoteRow}>
                  <Text style={styles.quoteLabel}>Price Impact:</Text>
                  <Text style={[
                    styles.quoteValue,
                    { color: quote.priceImpact > 1 ? '#EF4444' : '#10B981' }
                  ]}>
                    {quote.priceImpact.toFixed(2)}%
                  </Text>
                </View>
                <View style={styles.quoteRow}>
                  <Text style={styles.quoteLabel}>Pool ID:</Text>
                  <Text style={styles.quoteValue} numberOfLines={1}>
                    {quote.poolId}
                  </Text>
                </View>
                <View style={styles.quoteRow}>
                  <Text style={styles.quoteLabel}>Estimated Fees:</Text>
                  <Text style={styles.quoteValue}>
                    {quote.estimatedFees.toFixed(6)} ADA
                  </Text>
                </View>
              </View>
            </Card>
          )}

          {/* Available Pools */}
          <Card title="Available Pools">
            {loading ? (
              <Text style={styles.loadingText}>Loading pools...</Text>
            ) : (
              <View style={styles.poolsList}>
                {pools.slice(0, 5).map((pool) => (
                  <View key={pool.poolId} style={styles.poolItem}>
                    <View style={styles.poolInfo}>
                      <Text style={styles.poolTokens}>
                        {pool.tokenA}/{pool.tokenB}
                      </Text>
                      <Text style={styles.poolId} numberOfLines={1}>
                        {pool.poolId}
                      </Text>
                    </View>
                    <View style={styles.poolStats}>
                      <Text
                        style={[
                          styles.poolApr,
                          { color: getAprColor(pool.apr) }
                        ]}
                      >
                        {pool.apr.toFixed(1)}%
                      </Text>
                      <Text style={styles.poolBand}>
                        {getAprBand(pool.apr)}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.footer}>
          <Button
            title="Cancel"
            onPress={onClose}
            style={styles.cancelButton}
          />
          <Button
            title={loading ? "Processing..." : "ZAP-IN"}
            onPress={handleZapIn}
            disabled={!quote || loading || quoteLoading}
            style={styles.zapButton}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  disclosureCard: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    marginBottom: 16,
  },
  disclosureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  disclosureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400E',
    marginLeft: 8,
  },
  disclosureText: {
    fontSize: 14,
    color: '#92400E',
    lineHeight: 20,
  },
  tokenGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tokenItem: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 80,
    alignItems: 'center',
  },
  selectedTokenItem: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3154A5',
  },
  tokenSymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  tokenValue: {
    fontSize: 12,
    color: '#6B7280',
  },
  noTokensText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  amountInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
  },
  zapAllButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  amountHint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
  },
  slippageContainer: {
    marginTop: 8,
  },
  slippageLabel: {
    fontSize: 14,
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
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectedSlippageButton: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  slippageButtonText: {
    fontSize: 14,
    color: '#6B7280',
  },
  selectedSlippageButtonText: {
    color: '#FFFFFF',
  },
  slippageHint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    fontStyle: 'italic',
  },
  quoteContainer: {
    gap: 12,
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  poolsList: {
    gap: 12,
  },
  poolItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  poolInfo: {
    flex: 1,
  },
  poolTokens: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  poolId: {
    fontSize: 12,
    color: '#6B7280',
  },
  poolStats: {
    alignItems: 'flex-end',
  },
  poolApr: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  poolBand: {
    fontSize: 12,
    color: '#6B7280',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#6B7280',
  },
  zapButton: {
    flex: 2,
    backgroundColor: '#3154A5',
  },
});

export default ZapInModal;
