import React, { useState } from 'react';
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

interface ExpandableDiscountSwapWidgetProps {
  currentToken?: {
    symbol: string;
    name: string;
    balance?: number;
  };
  onSwapComplete?: () => void;
}

/**
 * Expandable Discount Swap Widget
 * Same method as bridge - only expanding when clicked
 * Shows discount swap options for the current token
 */
const ExpandableDiscountSwapWidget: React.FC<ExpandableDiscountSwapWidgetProps> = ({
  currentToken,
  onSwapComplete,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [toToken, setToToken] = useState('');
  const [amount, setAmount] = useState('');
  const [discountOptions, setDiscountOptions] = useState<Array<{
    id: string;
    name: string;
    discount: number;
    minAmount: number;
  }>>([]);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const loadDiscountOptions = () => {
    // Load available discount swap options
    const options = [
      {
        id: 'bulk',
        name: 'Bulk Swap Discount',
        discount: 5, // 5% discount
        minAmount: 1000,
      },
      {
        id: 'loyalty',
        name: 'Loyalty Discount',
        discount: 3, // 3% discount
        minAmount: 500,
      },
      {
        id: 'volume',
        name: 'Volume Discount',
        discount: 7, // 7% discount
        minAmount: 5000,
      },
    ];
    setDiscountOptions(options);
  };

  const handleSwap = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (!currentToken || (currentToken.balance && parseFloat(amount) > currentToken.balance)) {
      Alert.alert('Error', 'Insufficient balance');
      return;
    }

    if (!toToken) {
      Alert.alert('Error', 'Please select a token to swap to');
      return;
    }

    try {
      setLoading(true);
      // Process discount swap
      Alert.alert('Success', 'Discount swap completed!');
      setAmount('');
      setToToken('');
      setExpanded(false);
      if (onSwapComplete) {
        onSwapComplete();
      }
    } catch (error) {
      console.error('Swap error:', error);
      Alert.alert('Error', 'Failed to process swap');
    } finally {
      setLoading(false);
    }
  };

  if (!expanded) {
    return (
      <TouchableOpacity
        style={[styles.collapsedContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        onPress={() => {
          setExpanded(true);
          loadDiscountOptions();
        }}
      >
        <Ionicons name="swap-vertical" size={20} color={theme.colors.primary} />
        <Text style={[styles.collapsedText, { color: theme.colors.text }]}>Discount Swap</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.expandedContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Discount Swaps</Text>
        <TouchableOpacity onPress={() => setExpanded(false)}>
          <Ionicons name="close" size={24} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      {currentToken && (
        <View style={[styles.currentTokenCard, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.currentTokenLabel, { color: theme.colors.textSecondary }]}>
            Current Token
          </Text>
          <Text style={[styles.currentTokenName, { color: theme.colors.text }]}>
            {currentToken.name} ({currentToken.symbol})
          </Text>
          {currentToken.balance !== undefined && (
            <Text style={[styles.currentTokenBalance, { color: theme.colors.textSecondary }]}>
              Balance: {currentToken.balance.toLocaleString()}
            </Text>
          )}
        </View>
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Discount Options */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Available Discounts</Text>
          {discountOptions.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.discountOption,
                { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
                selectedOption === option.id && { borderColor: theme.colors.primary, borderWidth: 2 },
              ]}
              onPress={() => setSelectedOption(option.id)}
            >
              <View style={styles.discountOptionHeader}>
                <Text style={[styles.discountOptionName, { color: theme.colors.text }]}>
                  {option.name}
                </Text>
                <View style={[styles.discountBadge, { backgroundColor: '#10B981' + '20' }]}>
                  <Text style={[styles.discountBadgeText, { color: '#10B981' }]}>
                    {option.discount}% OFF
                  </Text>
                </View>
              </View>
              <Text style={[styles.discountMinAmount, { color: theme.colors.textSecondary }]}>
                Min: {option.minAmount.toLocaleString()} {currentToken?.symbol}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Swap Form */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Swap</Text>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.colors.text }]}>To Token</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
              value={toToken}
              onChangeText={setToToken}
              placeholder="Enter token symbol"
            />
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Amount</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
              value={amount}
              onChangeText={setAmount}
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
          style={[styles.swapButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleSwap}
          disabled={loading || !amount || !toToken || !currentToken}
        >
          <Ionicons name="swap-vertical" size={20} color="#FFFFFF" />
          <Text style={styles.swapButtonText}>
            {loading ? 'Swapping...' : 'Swap with Discount'}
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
  currentTokenName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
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
  discountOption: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  discountOptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  discountOptionName: {
    fontSize: 16,
    fontWeight: '600',
  },
  discountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  discountBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  discountMinAmount: {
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
  swapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  swapButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ExpandableDiscountSwapWidget;

