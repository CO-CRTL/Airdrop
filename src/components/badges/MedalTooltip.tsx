/**
 * Medal Tooltip Component
 * Shows chain breakdown and currency aggregation on hover
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@react-navigation/native';
import { TransactionMedal, ChainBreakdown } from '../../services/DonationMedalService';
import CurrencyService from '../../services/CurrencyService';

interface MedalTooltipProps {
  medal: TransactionMedal;
  visible: boolean;
}

const MedalTooltip: React.FC<MedalTooltipProps> = ({ medal, visible }) => {
  const theme = useTheme();
  const currencyService = CurrencyService.getInstance();

  if (!visible) return null;

  const formatCurrency = (currency: string, amountUSD: number): string => {
    const info = currencyService.getCurrencyInfo(currency);
    const symbol = info?.symbol || currency;
    return `${symbol}${amountUSD.toLocaleString(undefined, { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`;
  };

  const formatChainName = (chain: ChainBreakdown['chain']): string => {
    const names: Record<ChainBreakdown['chain'], string> = {
      cardano: 'Cardano',
      ergo: 'Ergo',
      bitcoin: 'Bitcoin',
      ethereum: 'Ethereum',
      solana: 'Solana',
      other: 'Other',
    };
    return names[chain] || chain;
  };

  return (
    <View 
      style={[
        styles.tooltip,
        { 
          backgroundColor: theme.dark ? '#1F2937' : '#FFFFFF',
          borderColor: theme.dark ? '#374151' : '#E5E7EB',
          shadowColor: '#000',
        }
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Proof of History
      </Text>
      
      <View style={styles.section}>
        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
          Total Volume
        </Text>
        <Text style={[styles.value, { color: theme.colors.text }]}>
          ${medal.totalVolumeUSD.toLocaleString(undefined, { 
            minimumFractionDigits: 2, 
            maximumFractionDigits: 2 
          })}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
          Recipients
        </Text>
        <Text style={[styles.value, { color: theme.colors.text }]}>
          {medal.recipientCount.toLocaleString()}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
          Transactions
        </Text>
        <Text style={[styles.value, { color: theme.colors.text }]}>
          {medal.transactionCount.toLocaleString()}
        </Text>
      </View>

      {/* Chain Breakdown */}
      {medal.chainBreakdown.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            By Chain
          </Text>
          {medal.chainBreakdown.map((chain, idx) => (
            <View key={idx} style={styles.chainRow}>
              <Text style={[styles.chainName, { color: theme.colors.text }]}>
                {formatChainName(chain.chain)}
              </Text>
              <View style={styles.chainStats}>
                <Text style={[styles.chainValue, { color: theme.colors.textSecondary }]}>
                  {chain.transactionCount.toLocaleString()} tx
                </Text>
                <Text style={[styles.chainValue, { color: theme.colors.text }]}>
                  ${chain.totalVolumeUSD.toLocaleString(undefined, { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 2 
                  })}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Currency Breakdown */}
      {Object.keys(medal.currencyBreakdown).length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            By Currency
          </Text>
          {Object.entries(medal.currencyBreakdown)
            .sort((a, b) => b[1] - a[1]) // Sort by amount descending
            .map(([currency, amountUSD]) => (
              <View key={currency} style={styles.currencyRow}>
                <Text style={[styles.currencyName, { color: theme.colors.text }]}>
                  {currency}
                </Text>
                <Text style={[styles.currencyValue, { color: theme.colors.text }]}>
                  {formatCurrency(currency, amountUSD)}
                </Text>
              </View>
            ))}
        </View>
      )}

      <Text style={[styles.footer, { color: theme.colors.textSecondary }]}>
        On-chain is forever • Crypto is a community
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  tooltip: {
    position: 'absolute',
    top: 40,
    left: 0,
    minWidth: 280,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  section: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  value: {
    fontSize: 18,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 4,
  },
  chainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingVertical: 4,
  },
  chainName: {
    fontSize: 13,
    fontWeight: '500',
  },
  chainStats: {
    flexDirection: 'row',
    gap: 12,
  },
  chainValue: {
    fontSize: 12,
  },
  currencyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingVertical: 4,
  },
  currencyName: {
    fontSize: 13,
    fontWeight: '500',
  },
  currencyValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default MedalTooltip;

