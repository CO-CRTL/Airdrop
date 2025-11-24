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
import OAuthService from '../services/OAuthService';

const UnifiedWalletDisplay: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [wallet, setWallet] = useState<UnifiedWallet | null>(null);
  const [loading, setLoading] = useState(false);
  const [oauthProviders, setOauthProviders] = useState<string[]>([]);

  const paymentFlowService = PaymentFlowService;
  const oauthService = OAuthService.getInstance();

  useEffect(() => {
    if (user) {
      loadWallet();
      loadOAuthProviders();
    }
  }, [user]);

  const loadOAuthProviders = async () => {
    if (!user?.userId) return;
    try {
      const providers = await oauthService.getConnectedProviders(user.userId);
      setOauthProviders(providers);
    } catch (error) {
      console.error('Error loading OAuth providers:', error);
    }
  };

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

        {/* OAuth Providers & Items */}
        <View style={styles.balanceCard}>
          <Text style={[styles.balanceLabel, { color: theme.colors.textSecondary }]}>
            OAuth Providers & Items
          </Text>
          {oauthProviders.length > 0 ? (
            <View style={styles.oauthList}>
              {oauthProviders.map((provider) => (
                <TouchableOpacity 
                  key={provider} 
                  style={[styles.oauthItem, { backgroundColor: theme.colors.card }]}
                >
                  <View style={styles.oauthItemContent}>
                    <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                    <Text style={[styles.oauthText, { color: theme.colors.text }]}>
                      {provider.charAt(0).toUpperCase() + provider.slice(1)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <Text style={[styles.noOAuthText, { color: theme.colors.textSecondary }]}>
              No OAuth providers connected. Connect OAuth to access cloud features and show items.
            </Text>
          )}
          <Text style={[styles.oauthNote, { color: theme.colors.textSecondary }]}>
            OAuth items, tokens, and coins are displayed here. Create OAuth tokens/coins under your header to list them.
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
  oauthItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  oauthItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  oauthNote: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 8,
  },
});

export default UnifiedWalletDisplay;

