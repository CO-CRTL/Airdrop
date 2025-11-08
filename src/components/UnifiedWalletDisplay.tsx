/**
 * Unified Wallet Display
 * - Shows crypto for SPO + bank balances for cloud compute
 * - All in one place
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import PaymentFlowService, { UnifiedWallet } from '../services/PaymentFlowService';

const UnifiedWalletDisplay: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [wallet, setWallet] = useState<UnifiedWallet | null>(null);
  const [loading, setLoading] = useState(false);

  const paymentFlowService = PaymentFlowService;

  useEffect(() => {
    if (user) {
      loadWallet();
    }
  }, [user]);

  const loadWallet = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const walletData = await paymentFlowService.getUnifiedWallet(user.userId);
      setWallet(walletData);
    } catch (error) {
      console.error('Error loading unified wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!wallet) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Loading wallet...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="wallet" size={20} color={theme.colors.primary} />
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Unified Wallet</Text>
        </View>

        {/* Crypto Balances (for SPO) */}
        <View style={styles.balanceCard}>
          <Text style={[styles.balanceLabel, { color: theme.colors.textSecondary }]}>
            Crypto (for SPO)
          </Text>
          <View style={styles.balanceRow}>
            <Text style={[styles.balanceAmount, { color: theme.colors.text }]}>
              {wallet.crypto.ada.toFixed(2)} ADA
            </Text>
            <Text style={[styles.balanceAmount, { color: theme.colors.text }]}>
              {wallet.crypto.erg.toFixed(2)} ERG
            </Text>
          </View>
          <Text style={[styles.spoFunds, { color: theme.colors.primary }]}>
            SPO Funds: {wallet.spoFunds.toFixed(2)} ADA
          </Text>
        </View>

        {/* Bank Balances (for Cloud) */}
        <View style={styles.balanceCard}>
          <Text style={[styles.balanceLabel, { color: theme.colors.textSecondary }]}>
            Bank Balances (for Cloud Compute)
          </Text>
          <View style={styles.balanceRow}>
            <Text style={[styles.balanceAmount, { color: theme.colors.text }]}>
              ${wallet.bankBalances.usd.toFixed(2)} USD
            </Text>
            <Text style={[styles.balanceAmount, { color: theme.colors.text }]}>
              €{wallet.bankBalances.eur.toFixed(2)} EUR
            </Text>
          </View>
          <Text style={[styles.cloudFunds, { color: theme.colors.primary }]}>
            Cloud Funds: ${wallet.cloudFunds.toFixed(2)}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  balanceCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  balanceLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  balanceAmount: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  spoFunds: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  cloudFunds: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  loadingText: {
    textAlign: 'center',
    padding: 32,
  },
});

export default UnifiedWalletDisplay;

