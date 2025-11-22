import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import IagonMultiChainService from '../../services/IagonMultiChainService';
import MultiChainBridgeService from '../../services/MultiChainBridgeService';

interface ExpandableBridgeWidgetProps {
  currentToken?: {
    symbol: string;
    name: string;
    chain: string;
    balance?: number;
  };
  onBridgeComplete?: () => void;
}

/**
 * Expandable Bridge Widget
 * Can go on all pages, only expanding when clicked
 * When expanded, shows the token you're currently viewing in Transfer if you hold the coin
 */
const ExpandableBridgeWidget: React.FC<ExpandableBridgeWidgetProps> = ({
  currentToken,
  onBridgeComplete,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [fromChain, setFromChain] = useState<string>('');
  const [toChain, setToChain] = useState<string>('cardano');
  const [amount, setAmount] = useState('');
  const [bridgeOptions, setBridgeOptions] = useState<Array<{
    id: string;
    name: string;
    onChainFees: number;
    poolFees: number;
    estimatedTime: string;
    isIagon: boolean;
    isInternal: boolean;
    totalCost: number;
    feesPerPool?: Array<{
      poolId: string;
      poolName: string;
      onChainFees: number;
      poolFees: number;
    }>;
  }>>([]);
  const [selectedBridge, setSelectedBridge] = useState<string>('iagon');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (expanded && currentToken) {
      setFromChain(currentToken.chain);
    }
  }, [expanded, currentToken]);

  useEffect(() => {
    if (expanded && fromChain && toChain && amount) {
      loadBridgeOptions();
    } else if (expanded) {
      // Set default options when expanded but no amount yet
      setBridgeOptions([
        {
          id: 'iagon',
          name: 'Iagon Bridge',
          onChainFees: 0,
          poolFees: 0,
          estimatedTime: '5-10 min',
          isIagon: true,
          totalCost: 0,
        },
      ]);
    }
  }, [expanded, fromChain, toChain, amount]);

  const loadBridgeOptions = async () => {
    try {
      const bridgeService = MultiChainBridgeService;
      
      if (fromChain && toChain && amount) {
        // Get wallet address for operator check
        const walletAddress = user?.walletAddress || undefined;
        
        // Get bridge options with prices from service (includes internal bridging if operator on both chains)
        const options = await bridgeService.getBridgeOptionsWithPrices(
          fromChain,
          toChain,
          parseFloat(amount) || 0,
          walletAddress
        );
        setBridgeOptions(options);
      }
    } catch (error) {
      console.error('Error loading bridge options:', error);
      // Fallback to Iagon only
      setBridgeOptions([
        {
          id: 'iagon',
          name: 'Iagon Bridge',
          onChainFees: 0,
          poolFees: 0,
          estimatedTime: '5-10 min',
          isIagon: true,
          totalCost: 0,
        },
      ]);
    }
  };

  const handleBridge = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (!currentToken || (currentToken.balance && parseFloat(amount) > currentToken.balance)) {
      Alert.alert('Error', 'Insufficient balance');
      return;
    }

    try {
      setLoading(true);
      const bridgeService = MultiChainBridgeService;
      
      const result = await bridgeService.createBridgeTransaction(
        user?.userId || '',
        fromChain,
        toChain,
        currentToken.symbol,
        currentToken.symbol, // Same token on destination
        parseFloat(amount)
      );

      if (result.success) {
        Alert.alert('Success', 'Bridge transaction initiated!');
        setAmount('');
        setExpanded(false);
        if (onBridgeComplete) {
          onBridgeComplete();
        }
      } else {
        Alert.alert('Error', result.error || 'Bridge failed');
      }
    } catch (error) {
      console.error('Bridge error:', error);
      Alert.alert('Error', 'Failed to initiate bridge');
    } finally {
      setLoading(false);
    }
  };

  if (!expanded) {
    return (
      <TouchableOpacity
        style={[styles.collapsedContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        onPress={() => setExpanded(true)}
      >
        <Ionicons name="swap-horizontal" size={20} color={theme.colors.primary} />
        <Text style={[styles.collapsedText, { color: theme.colors.text }]}>Bridge</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.expandedContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Bridge Assets</Text>
        <TouchableOpacity onPress={() => setExpanded(false)}>
          <Ionicons name="close" size={24} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      {currentToken && (
        <View style={[styles.currentTokenCard, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.currentTokenLabel, { color: theme.colors.textSecondary }]}>
            Current Token
          </Text>
          <View style={styles.currentTokenInfo}>
            <Text style={[styles.currentTokenName, { color: theme.colors.text }]}>
              {currentToken.name} ({currentToken.symbol})
            </Text>
            {currentToken.balance !== undefined && (
              <Text style={[styles.currentTokenBalance, { color: theme.colors.textSecondary }]}>
                Balance: {currentToken.balance.toLocaleString()}
              </Text>
            )}
          </View>
        </View>
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Bridge Options */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Bridge Options</Text>
          {bridgeOptions.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.bridgeOption,
                { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
                selectedBridge === option.id && { borderColor: theme.colors.primary, borderWidth: 2 },
              ]}
              onPress={() => setSelectedBridge(option.id)}
            >
              <View style={styles.bridgeOptionHeader}>
                <Text style={[styles.bridgeOptionName, { color: theme.colors.text }]}>
                  {option.name}
                </Text>
                {option.isIagon && (
                  <View style={[styles.iagonBadge, { backgroundColor: theme.colors.primary + '20' }]}>
                    <Text style={[styles.iagonBadgeText, { color: theme.colors.primary }]}>
                      On-chain Only
                    </Text>
                  </View>
                )}
                {option.isInternal && (
                  <View style={[styles.iagonBadge, { backgroundColor: '#10B981' + '20' }]}>
                    <Text style={[styles.iagonBadgeText, { color: '#10B981' }]}>
                      Internal
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.bridgeOptionDetails}>
                <View style={styles.bridgeOptionDetail}>
                  <Ionicons name="cash" size={16} color={theme.colors.textSecondary} />
                  {option.isInternal ? (
                    <>
                      <Text style={[styles.bridgeOptionDetailText, { color: theme.colors.primary, fontWeight: '600' }]}>
                        Internal Bridge (Your Nodes)
                      </Text>
                      <Text style={[styles.bridgeOptionDetailText, { color: theme.colors.textSecondary }]}>
                        On-chain fees only: {option.onChainFees.toFixed(6)} (no pool fees)
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text style={[styles.bridgeOptionDetailText, { color: theme.colors.textSecondary }]}>
                        On-chain: {option.onChainFees.toFixed(6)}
                      </Text>
                      <Text style={[styles.bridgeOptionDetailText, { color: theme.colors.textSecondary }]}>
                        Pool: {option.poolFees.toFixed(6)} {option.poolFees === 0 && '(0 with full validator participation)'}
                      </Text>
                    </>
                  )}
                  <Text style={[styles.bridgeOptionDetailText, { color: theme.colors.text, fontWeight: '600' }]}>
                    Total: {option.totalCost.toFixed(6)}
                  </Text>
                  {option.feesPerPool && option.feesPerPool.length > 0 && (
                    <View style={styles.feesPerPoolContainer}>
                      <Text style={[styles.feesPerPoolTitle, { color: theme.colors.text }]}>
                        Fees per Pool:
                      </Text>
                      {option.feesPerPool.map((pool, idx) => (
                        <View key={pool.poolId || idx} style={styles.feesPerPoolItem}>
                          <Text style={[styles.feesPerPoolName, { color: theme.colors.textSecondary }]}>
                            {pool.poolName}:
                          </Text>
                          <Text style={[styles.feesPerPoolValue, { color: theme.colors.textSecondary }]}>
                            On-chain: {pool.onChainFees.toFixed(6)}, Pool: {pool.poolFees.toFixed(6)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
                <View style={styles.bridgeOptionDetail}>
                  <Ionicons name="time" size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.bridgeOptionDetailText, { color: theme.colors.textSecondary }]}>
                    {option.estimatedTime}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Transfer Form */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Transfer</Text>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.colors.text }]}>From Chain</Text>
            <Text style={[styles.chainValue, { color: theme.colors.text }]}>
              {fromChain || currentToken?.chain || 'Select'}
            </Text>
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.colors.text }]}>To Chain</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
              value={toChain}
              onChangeText={(text) => {
                setToChain(text);
              }}
              placeholder="cardano"
            />
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Amount</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
              value={amount}
              onChangeText={(text) => {
                setAmount(text);
              }}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
            {currentToken && currentToken.balance !== undefined && (
              <TouchableOpacity
                onPress={() => setAmount(currentToken.balance!.toString())}
                style={styles.maxButton}
              >
                <Text style={[styles.maxButtonText, { color: theme.colors.primary }]}>MAX</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.bridgeButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleBridge}
          disabled={loading || !amount || !currentToken}
        >
          <Ionicons name="swap-horizontal" size={20} color="#FFFFFF" />
          <Text style={styles.bridgeButtonText}>
            {loading ? 'Bridging...' : 'Bridge'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  collapsedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  collapsedText: {
    fontSize: 14,
    fontWeight: '500',
  },
  expandedContainer: {
    borderRadius: 12,
    borderWidth: 1,
    maxHeight: 600,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  currentTokenCard: {
    padding: 12,
    margin: 16,
    borderRadius: 8,
  },
  currentTokenLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  currentTokenInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  currentTokenName: {
    fontSize: 16,
    fontWeight: '600',
  },
  currentTokenBalance: {
    fontSize: 14,
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  bridgeOption: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  bridgeOptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bridgeOptionName: {
    fontSize: 16,
    fontWeight: '600',
  },
  iagonBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  iagonBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bridgeOptionDetails: {
    flexDirection: 'row',
    gap: 16,
  },
  bridgeOptionDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bridgeOptionDetailText: {
    fontSize: 12,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  chainValue: {
    fontSize: 16,
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  maxButton: {
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  maxButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bridgeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  bridgeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  feesPerPoolContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  feesPerPoolTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  feesPerPoolItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  feesPerPoolName: {
    fontSize: 11,
    fontWeight: '500',
  },
  feesPerPoolValue: {
    fontSize: 11,
  },
});

export default ExpandableBridgeWidget;

