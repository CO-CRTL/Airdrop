import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AITokenService from '../services/AITokenService';
import MobileRedirectService from '../services/MobileRedirectService';

interface ZapModalProps {
  visible: boolean;
  onClose: () => void;
  onEnchant?: (amount: number, token: string) => void;
}

const ZapModal: React.FC<ZapModalProps> = ({
  visible,
  onClose,
  onEnchant,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [hasPassedInvestorTest, setHasPassedInvestorTest] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedToken, setSelectedToken] = useState('ADA');
  const [zapAmount, setZapAmount] = useState(10);
  const [pyBalance, setPyBalance] = useState(0);
  const [aiBalance, setAiBalance] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [hasWallet, setHasWallet] = useState(false);

  const supportedTokens = [
    { id: 'ADA', name: 'ADA', symbol: 'ADA', icon: '🟣' },
    { id: 'USDC', name: 'USD Coin', symbol: 'USDC+', icon: '🔵' },
    { id: 'USDT', name: 'Tether', symbol: 'USDT+', icon: '🟢' },
    { id: 'NEAR', name: 'NEAR Protocol', symbol: 'NEAR+', icon: '🟡' },
  ];

  useEffect(() => {
    if (visible && user?.userId) {
      loadData();
    }
  }, [visible, user?.userId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      // Check if user has passed investor test
      // In production, this would check actual test completion
      setHasPassedInvestorTest(true); // For demo purposes
      
      // Load balances
      const aiTokenService = AITokenService.getInstance();
      const aiBalanceData = await aiTokenService.getAITokenBalanceSummary(user!.userId);
      setAiBalance(aiBalanceData.totalAi);
      
      // Load Py balance (simulated)
      setPyBalance(1000); // Simulated Py balance
      
      // Check wallet connection and balance
      // In production, this would check actual wallet connection
      setHasWallet(true); // Simulated wallet connection
      setWalletBalance(500); // Simulated wallet balance
    } catch (error) {
      console.error('Error loading Zap data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnchant = async () => {
    // Web-only restriction for ZAP system
    if (Platform.OS !== 'web') {
      await MobileRedirectService.handleZapRedirect(selectedToken, zapAmount, 'enchant');
      return;
    }

    if (!hasPassedInvestorTest) {
      Alert.alert(
        'Investor Test Required',
        'You must complete the Investor Test before using Zap features. This test covers important financial concepts and risk management.',
        [
          { text: 'Take Test', onPress: () => {/* Navigate to investor test */} },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
      return;
    }

    if (!hasWallet) {
      Alert.alert(
        'Wallet Required',
        'You must connect a wallet to use Zap features. Zap-in, Zap-out, and Enchant operations require wallet-held coins only.',
        [
          { text: 'Connect Wallet', onPress: () => {/* Navigate to wallet connection */} },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
      return;
    }

    if (walletBalance < zapAmount) {
      Alert.alert(
        'Insufficient Wallet Balance',
        `You need at least ${zapAmount} ${selectedToken} in your wallet to perform this operation.`,
        [{ text: 'OK' }]
      );
      return;
    }

    if (zapAmount < 10) {
      Alert.alert('Minimum Amount', 'Minimum Zap amount is $10');
      return;
    }

    Alert.alert(
      'Enchant Liquidity',
      `Are you sure you want to enchant ${zapAmount} ${selectedToken} into the liquidity pool?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Enchant', onPress: () => onEnchant?.(zapAmount, selectedToken) }
      ]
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
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 500,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    testWarning: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 20,
      borderLeftWidth: 4,
      borderLeftColor: theme.colors.primary,
    },
    testWarningText: {
      fontSize: 14,
      color: theme.colors.text,
      lineHeight: 20,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    tokenSelector: {
      marginBottom: 20,
    },
    tokenGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    tokenOption: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    tokenOptionSelected: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    tokenIcon: {
      fontSize: 16,
      marginRight: 6,
    },
    tokenText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    tokenTextSelected: {
      color: '#FFFFFF',
    },
    amountInput: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginBottom: 16,
    },
    balanceInfo: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    balanceItem: {
      alignItems: 'center',
    },
    balanceValue: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    balanceLabel: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    poolInfo: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 20,
    },
    poolTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    poolDescription: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      lineHeight: 16,
    },
    termsSection: {
      marginBottom: 20,
    },
    termsTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    termsList: {
      paddingLeft: 16,
    },
    termItem: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      lineHeight: 18,
      marginBottom: 4,
    },
    enchantButton: {
      backgroundColor: theme.colors.primary,
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 8,
      alignItems: 'center',
    },
    enchantButtonDisabled: {
      backgroundColor: theme.colors.textSecondary,
    },
    enchantButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 32,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
  });

  if (isLoading) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading Zap...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Zap Liquidity</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          {Platform.OS !== 'web' && (
            <View style={[styles.testWarning, { borderLeftColor: '#F59E0B' }]}>
              <Text style={styles.testWarningText}>
                🌐 ZAP system is only available on web platform for compliance and security reasons. 
                Please use the web version to access ZAP features.
              </Text>
            </View>
          )}

          {!hasPassedInvestorTest && Platform.OS === 'web' && (
            <View style={styles.testWarning}>
              <Text style={styles.testWarningText}>
                ⚠️ You must complete the Investor Test before using Zap features. 
                This ensures you understand the risks and mechanics of liquidity provision.
              </Text>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.tokenSelector}>
              <Text style={styles.sectionTitle}>Select Token</Text>
              <View style={styles.tokenGrid}>
                {supportedTokens.map((token) => (
                  <TouchableOpacity
                    key={token.id}
                    style={[
                      styles.tokenOption,
                      selectedToken === token.id && styles.tokenOptionSelected,
                    ]}
                    onPress={() => setSelectedToken(token.id)}
                  >
                    <Text style={styles.tokenIcon}>{token.icon}</Text>
                    <Text
                      style={[
                        styles.tokenText,
                        selectedToken === token.id && styles.tokenTextSelected,
                      ]}
                    >
                      {token.symbol}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.balanceInfo}>
              <View style={styles.balanceItem}>
                <Text style={styles.balanceValue}>{pyBalance.toFixed(2)}</Text>
                <Text style={styles.balanceLabel}>Py Balance</Text>
              </View>
              <View style={styles.balanceItem}>
                <Text style={styles.balanceValue}>{aiBalance.toFixed(2)}</Text>
                <Text style={styles.balanceLabel}>AI Balance</Text>
              </View>
              <View style={styles.balanceItem}>
                <Text style={styles.balanceValue}>{walletBalance.toFixed(2)}</Text>
                <Text style={styles.balanceLabel}>Wallet Balance</Text>
              </View>
            </View>

            <View style={styles.poolInfo}>
              <Text style={styles.poolTitle}>Liquidity Pool Transparency</Text>
              <Text style={styles.poolDescription}>
                View underlying pool tokens and their allocations. 
                APR is calculated from combined pools across chains.
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsTitle}>Key Terms</Text>
              <View style={styles.termsList}>
                <Text style={styles.termItem}>• Enchant: Reinvest liquidity into pools</Text>
                <Text style={styles.termItem}>• Airdrop: Token distribution based on Py share</Text>
                <Text style={styles.termItem}>• APR: 30-day projected annual return</Text>
                <Text style={styles.termItem}>• Liquidity: Pool depth and trading volume</Text>
                <Text style={styles.termItem}>• Stake Pools: Cardano delegation rewards</Text>
                <Text style={styles.termItem}>• Playrate: Activity-based reward structure</Text>
                <Text style={styles.termItem}>• Content Creators: O-Commerce vs Course Creators</Text>
              </View>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[
              styles.enchantButton,
              (!hasPassedInvestorTest || Platform.OS !== 'web') && styles.enchantButtonDisabled,
            ]}
            onPress={handleEnchant}
            disabled={!hasPassedInvestorTest || Platform.OS !== 'web'}
          >
            <Text style={styles.enchantButtonText}>
              {Platform.OS !== 'web' 
                ? 'Web Only Feature' 
                : hasPassedInvestorTest 
                  ? 'Enchant Liquidity' 
                  : 'Complete Investor Test First'
              }
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default ZapModal;


