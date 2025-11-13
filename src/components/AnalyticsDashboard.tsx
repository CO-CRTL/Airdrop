import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import AnalyticsService, { AnalyticsData } from '../services/AnalyticsService';
import ChainSelectionService from '../services/ChainSelectionService';
import AddressList from './AddressList';
import UniversalComponentHeader from './common/UniversalComponentHeader';

interface AnalyticsDashboardProps {
  mnemonic?: string;
  onAddressPress?: (address: any) => void;
}

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  mnemonic,
  onAddressPress,
}) => {
  const { theme } = useTheme();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedView, setSelectedView] = useState<'overview' | 'addresses' | 'tokens' | 'chains'>('overview');
  const [chainSelection, setChainSelection] = useState<any>(null);

  const analyticsService = AnalyticsService.getInstance();
  const chainSelectionService = ChainSelectionService.getInstance();

  useEffect(() => {
    loadAnalytics();
    loadChainSelection();
  }, [mnemonic]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const data = await analyticsService.getAnalytics(mnemonic);
      setAnalytics(data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChainSelection = async () => {
    try {
      const selection = await chainSelectionService.selectChain();
      setChainSelection(selection);
    } catch (error) {
      console.error('Error loading chain selection:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadAnalytics(), loadChainSelection()]);
    setRefreshing(false);
  };

  const formatValue = (value: number) => {
    if (value < 0.01) return '<$0.01';
    if (value < 1000) return `$${value.toFixed(2)}`;
    if (value < 1000000) return `$${(value / 1000).toFixed(2)}K`;
    return `$${(value / 1000000).toFixed(2)}M`;
  };

  const renderOverview = () => {
    if (!analytics) return null;

    return (
      <ScrollView style={styles.overviewContainer}>
        {/* Total Value Card */}
        <View style={[styles.statCard, { backgroundColor: theme.colors.primary + '10' }]}>
          <View style={styles.statHeader}>
            <Ionicons name="wallet" size={24} color={theme.colors.primary} />
            <Text style={[styles.statTitle, { color: theme.colors.text }]}>
              Total Value
            </Text>
          </View>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {formatValue(analytics.totalValueUSD)}
          </Text>
          <View style={styles.statSubValues}>
            <Text style={[styles.statSubValue, { color: theme.colors.textSecondary }]}>
              {analytics.totalValueADA.toFixed(2)} ADA
            </Text>
            <Text style={[styles.statSubValue, { color: theme.colors.textSecondary }]}>
              {analytics.totalValueERG.toFixed(2)} ERG
            </Text>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, { backgroundColor: theme.colors.background }]}>
            <Ionicons name="location" size={20} color={theme.colors.primary} />
            <Text style={[styles.statBoxValue, { color: theme.colors.text }]}>
              {analytics.totalAddresses}
            </Text>
            <Text style={[styles.statBoxLabel, { color: theme.colors.textSecondary }]}>
              Addresses
            </Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: theme.colors.background }]}>
            <Ionicons name="logo-bitcoin" size={20} color={theme.colors.primary} />
            <Text style={[styles.statBoxValue, { color: theme.colors.text }]}>
              {analytics.numberOfChains}
            </Text>
            <Text style={[styles.statBoxLabel, { color: theme.colors.textSecondary }]}>
              Chains
            </Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: theme.colors.background }]}>
            <Ionicons name="apps" size={20} color={theme.colors.primary} />
            <Text style={[styles.statBoxValue, { color: theme.colors.text }]}>
              {analytics.numberOfTokenTypes}
            </Text>
            <Text style={[styles.statBoxLabel, { color: theme.colors.textSecondary }]}>
              Token Types
            </Text>
          </View>
        </View>

        {/* Chain Selection Status */}
        {chainSelection && (
          <View style={[styles.chainCard, { backgroundColor: theme.colors.background }]}>
            <View style={styles.chainHeader}>
              <Ionicons name="swap-horizontal" size={20} color={theme.colors.primary} />
              <Text style={[styles.chainTitle, { color: theme.colors.text }]}>
                Chain Selection
              </Text>
            </View>
            <View style={styles.chainStatus}>
              <View style={styles.chainPrimary}>
                <Text style={[styles.chainLabel, { color: theme.colors.textSecondary }]}>
                  Primary:
                </Text>
                <Text style={[styles.chainValue, { color: theme.colors.primary }]}>
                  {chainSelection.primaryChain.toUpperCase()}
                </Text>
              </View>
              <View style={styles.chainBackup}>
                <Text style={[styles.chainLabel, { color: theme.colors.textSecondary }]}>
                  Backup:
                </Text>
                <Text style={[styles.chainValue, { color: theme.colors.textSecondary }]}>
                  {chainSelection.backupChain.toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={[styles.chainReason, { color: theme.colors.textSecondary }]}>
              {chainSelection.reason}
            </Text>
          </View>
        )}

        {/* Chain Breakdown */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Chain Breakdown
          </Text>
          {Object.entries(analytics.chainBreakdown).map(([chain, data]: [string, any]) => (
            <View
              key={chain}
              style={[styles.chainRow, { backgroundColor: theme.colors.background }]}
            >
              <View style={styles.chainRowLeft}>
                <Text style={[styles.chainRowChain, { color: theme.colors.text }]}>
                  {chain.toUpperCase()}
                </Text>
                <Text style={[styles.chainRowStats, { color: theme.colors.textSecondary }]}>
                  {data.addresses} address{data.addresses !== 1 ? 'es' : ''} • {data.tokens} tokens
                </Text>
              </View>
              <Text style={[styles.chainRowValue, { color: theme.colors.text }]}>
                {formatValue(data.valueUSD)}
              </Text>
            </View>
          ))}
        </View>

        {/* Top Tokens */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Top Tokens
          </Text>
          {Object.entries(analytics.tokenBreakdown)
            .sort(([, a]: [string, any], [, b]: [string, any]) => b.totalValueUSD - a.totalValueUSD)
            .slice(0, 10)
            .map(([symbol, data]: [string, any]) => (
              <View
                key={symbol}
                style={[styles.tokenRow, { backgroundColor: theme.colors.background }]}
              >
                <View style={styles.tokenRowLeft}>
                  <Text style={[styles.tokenSymbol, { color: theme.colors.text }]}>
                    {symbol}
                  </Text>
                  <Text style={[styles.tokenName, { color: theme.colors.textSecondary }]}>
                    {data.name}
                  </Text>
                </View>
                <View style={styles.tokenRowRight}>
                  <Text style={[styles.tokenValue, { color: theme.colors.text }]}>
                    {formatValue(data.totalValueUSD)}
                  </Text>
                  <Text style={[styles.tokenAmount, { color: theme.colors.textSecondary }]}>
                    {parseFloat(data.totalAmount).toFixed(2)}
                  </Text>
                </View>
              </View>
            ))}
        </View>
      </ScrollView>
    );
  };

  const renderAddresses = () => {
    if (!analytics) return null;

    return (
      <AddressList
        addresses={analytics.addresses}
        onAddressPress={onAddressPress}
        onRefresh={loadAnalytics}
      />
    );
  };

  const renderTokens = () => {
    if (!analytics) return null;

    return (
      <ScrollView style={styles.tokensContainer}>
        {Object.entries(analytics.tokenBreakdown)
          .sort(([, a]: [string, any], [, b]: [string, any]) => b.totalValueUSD - a.totalValueUSD)
          .map(([symbol, data]: [string, any]) => (
            <View
              key={symbol}
              style={[styles.tokenCard, { backgroundColor: theme.colors.background }]}
            >
              <View style={styles.tokenCardHeader}>
                <Text style={[styles.tokenCardSymbol, { color: theme.colors.text }]}>
                  {symbol}
                </Text>
                <Text style={[styles.tokenCardValue, { color: theme.colors.text }]}>
                  {formatValue(data.totalValueUSD)}
                </Text>
              </View>
              <Text style={[styles.tokenCardName, { color: theme.colors.textSecondary }]}>
                {data.name}
              </Text>
              <View style={styles.tokenCardStats}>
                <Text style={[styles.tokenCardStat, { color: theme.colors.textSecondary }]}>
                  Amount: {parseFloat(data.totalAmount).toFixed(2)}
                </Text>
                <Text style={[styles.tokenCardStat, { color: theme.colors.textSecondary }]}>
                  {data.addresses} address{data.addresses !== 1 ? 'es' : ''}
                </Text>
              </View>
            </View>
          ))}
      </ScrollView>
    );
  };

  const renderChains = () => {
    if (!analytics) return null;

    return (
      <ScrollView style={styles.chainsContainer}>
        {Object.entries(analytics.chainBreakdown).map(([chain, data]: [string, any]) => (
          <View
            key={chain}
            style={[styles.chainCard, { backgroundColor: theme.colors.background }]}
          >
            <View style={styles.chainCardHeader}>
              <Text style={[styles.chainCardName, { color: theme.colors.text }]}>
                {chain.toUpperCase()}
              </Text>
              <Text style={[styles.chainCardValue, { color: theme.colors.text }]}>
                {formatValue(data.valueUSD)}
              </Text>
            </View>
            <View style={styles.chainCardStats}>
              <View style={styles.chainCardStat}>
                <Ionicons name="location" size={16} color={theme.colors.textSecondary} />
                <Text style={[styles.chainCardStatText, { color: theme.colors.textSecondary }]}>
                  {data.addresses} address{data.addresses !== 1 ? 'es' : ''}
                </Text>
              </View>
              <View style={styles.chainCardStat}>
                <Ionicons name="apps" size={16} color={theme.colors.textSecondary} />
                <Text style={[styles.chainCardStatText, { color: theme.colors.textSecondary }]}>
                  {data.tokens} tokens
                </Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    );
  };

  if (loading && !analytics) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Loading analytics...
        </Text>
      </View>
    );
  }

  if (!analytics) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="bar-chart-outline" size={64} color={theme.colors.textSecondary} />
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          No analytics data available
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Universal Header */}
      <UniversalComponentHeader
        title="Analytics Dashboard"
        subtitle={`${analytics.totalAddresses} addresses • ${analytics.numberOfChains} chains`}
        itemId="analytics_dashboard"
        itemType="analytics"
        metadata={{
          totalAddresses: analytics.totalAddresses,
          numberOfChains: analytics.numberOfChains,
          totalValueUSD: analytics.totalValueUSD,
        }}
        showActions={[true, true, true, true, true, true, true, true]}
      />
      
      {/* View Selector */}
      <View style={[styles.viewSelector, { backgroundColor: theme.colors.background }]}>
        <TouchableOpacity
          style={[
            styles.viewButton,
            selectedView === 'overview' && { backgroundColor: theme.colors.primary },
          ]}
          onPress={() => setSelectedView('overview')}
        >
          <Text
            style={[
              styles.viewButtonText,
              {
                color: selectedView === 'overview' ? '#fff' : theme.colors.text,
              },
            ]}
          >
            Overview
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.viewButton,
            selectedView === 'addresses' && { backgroundColor: theme.colors.primary },
          ]}
          onPress={() => setSelectedView('addresses')}
        >
          <Text
            style={[
              styles.viewButtonText,
              {
                color: selectedView === 'addresses' ? '#fff' : theme.colors.text,
              },
            ]}
          >
            Addresses ({analytics.totalAddresses})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.viewButton,
            selectedView === 'tokens' && { backgroundColor: theme.colors.primary },
          ]}
          onPress={() => setSelectedView('tokens')}
        >
          <Text
            style={[
              styles.viewButtonText,
              {
                color: selectedView === 'tokens' ? '#fff' : theme.colors.text,
              },
            ]}
          >
            Tokens ({analytics.numberOfTokenTypes})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.viewButton,
            selectedView === 'chains' && { backgroundColor: theme.colors.primary },
          ]}
          onPress={() => setSelectedView('chains')}
        >
          <Text
            style={[
              styles.viewButtonText,
              {
                color: selectedView === 'chains' ? '#fff' : theme.colors.text,
              },
            ]}
          >
            Chains ({analytics.numberOfChains})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.colors.primary} />
        }
      >
        {selectedView === 'overview' && renderOverview()}
        {selectedView === 'addresses' && renderAddresses()}
        {selectedView === 'tokens' && renderTokens()}
        {selectedView === 'chains' && renderChains()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  viewSelector: {
    flexDirection: 'row',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  viewButton: {
    flex: 1,
    padding: 8,
    borderRadius: 6,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  viewButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  overviewContainer: {
    padding: 16,
  },
  statCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statSubValues: {
    flexDirection: 'row',
    gap: 16,
  },
  statSubValue: {
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statBoxValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  statBoxLabel: {
    fontSize: 12,
  },
  chainCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  chainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  chainTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  chainStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  chainPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chainBackup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chainLabel: {
    fontSize: 12,
  },
  chainValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  chainReason: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  chainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  chainRowLeft: {
    flex: 1,
  },
  chainRowChain: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  chainRowStats: {
    fontSize: 12,
  },
  chainRowValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  tokenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  tokenRowLeft: {
    flex: 1,
  },
  tokenSymbol: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  tokenName: {
    fontSize: 12,
  },
  tokenRowRight: {
    alignItems: 'flex-end',
  },
  tokenValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  tokenAmount: {
    fontSize: 12,
  },
  tokensContainer: {
    padding: 16,
  },
  tokenCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  tokenCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tokenCardSymbol: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  tokenCardValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  tokenCardName: {
    fontSize: 14,
    marginBottom: 8,
  },
  tokenCardStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tokenCardStat: {
    fontSize: 12,
  },
  chainsContainer: {
    padding: 16,
  },
  chainCardName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  chainCardValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  chainCardStats: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 16,
  },
  chainCardStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chainCardStatText: {
    fontSize: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
});

export default AnalyticsDashboard;

