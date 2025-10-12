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
import AirdropStatsService, { AirdropStats, TokenBreakdown } from '../services/AirdropStatsService';

interface AirdropStatsDisplayProps {
  onTokenPress?: (token: TokenBreakdown) => void;
  style?: any;
}

const AirdropStatsDisplay: React.FC<AirdropStatsDisplayProps> = ({
  onTokenPress,
  style,
}) => {
  const [stats, setStats] = useState<AirdropStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const service = AirdropStatsService.getInstance();
      const data = await service.getAirdropStats();
      
      setStats(data);
    } catch (err) {
      console.error('Error loading airdrop stats:', err);
      setError('Failed to load airdrop statistics');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toLocaleString();
  };

  const formatCurrency = (amount: number): string => {
    return `${amount.toFixed(2)} ADA`;
  };

  const getDataSourceIcon = (source: string) => {
    switch (source) {
      case 'database': return 'server';
      case 'blockfrost': return 'link';
      case 'taptools': return 'trending-up';
      case 'fallback': return 'warning';
      default: return 'help-circle';
    }
  };

  const getDataSourceColor = (source: string) => {
    switch (source) {
      case 'database': return '#10B981';
      case 'blockfrost': return '#3B82F6';
      case 'taptools': return '#F59E0B';
      case 'fallback': return '#EF4444';
      default: return '#6B7280';
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.loadingText}>Loading airdrop statistics...</Text>
        </View>
      </View>
    );
  }

  if (error || !stats) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={48} color="#EF4444" />
          <Text style={styles.errorText}>{error || 'Failed to load statistics'}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadStats}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, style]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>Airdrop Statistics</Text>
          <Text style={styles.subtitle}>Platform distribution metrics</Text>
        </View>
        <View style={styles.dataSourceIndicator}>
          <Ionicons 
            name={getDataSourceIcon(stats.dataSource)} 
            size={16} 
            color={getDataSourceColor(stats.dataSource)} 
          />
          <Text style={[styles.dataSourceText, { color: getDataSourceColor(stats.dataSource) }]}>
            {stats.dataSource.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Main Statistics Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="diamond" size={24} color="#3B82F6" />
            <Text style={styles.statTitle}>Total Coins</Text>
          </View>
          <Text style={styles.statValue}>{formatNumber(stats.totalCoins)}</Text>
          <Text style={styles.statSubtext}>Across {stats.totalPolicyIds} policies</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="cash" size={24} color="#10B981" />
            <Text style={styles.statTitle}>ADA Value</Text>
          </View>
          <Text style={styles.statValue}>{formatCurrency(stats.adaValueAirdropped)}</Text>
          <Text style={styles.statSubtext}>Total distributed</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="people" size={24} color="#8B5CF6" />
            <Text style={styles.statTitle}>Unique Players</Text>
          </View>
          <Text style={styles.statValue}>{formatNumber(stats.uniquePlayers)}</Text>
          <Text style={styles.statSubtext}>Active participants</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="gift" size={24} color="#F59E0B" />
            <Text style={styles.statTitle}>Total Claims</Text>
          </View>
          <Text style={styles.statValue}>{formatNumber(stats.totalClaims)}</Text>
          <Text style={styles.statSubtext}>Successfully processed</Text>
        </View>
      </View>

      {/* Time-based Statistics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Activity Overview</Text>
        <View style={styles.activityGrid}>
          <View style={styles.activityCard}>
            <Text style={styles.activityValue}>{formatNumber(stats.claimsThisWeek)}</Text>
            <Text style={styles.activityLabel}>This Week</Text>
          </View>
          <View style={styles.activityCard}>
            <Text style={styles.activityValue}>{formatNumber(stats.claimsThisMonth)}</Text>
            <Text style={styles.activityLabel}>This Month</Text>
          </View>
          <View style={styles.activityCard}>
            <Text style={styles.activityValue}>{formatCurrency(stats.averageClaimValue)}</Text>
            <Text style={styles.activityLabel}>Avg Value</Text>
          </View>
        </View>
      </View>

      {/* Token Breakdown */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Token Distribution</Text>
        {stats.tokenBreakdown.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="diamond-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyText}>No token data available</Text>
          </View>
        ) : (
          stats.tokenBreakdown.map((token, index) => (
            <TouchableOpacity
              key={token.policyId}
              style={styles.tokenCard}
              onPress={() => onTokenPress?.(token)}
            >
              <View style={styles.tokenHeader}>
                <View style={styles.tokenInfo}>
                  <Text style={styles.tokenName}>{token.assetName}</Text>
                  <Text style={styles.tokenPolicyId}>{token.policyId}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
              </View>
              
              <View style={styles.tokenStats}>
                <View style={styles.tokenStat}>
                  <Text style={styles.tokenStatLabel}>Airdropped</Text>
                  <Text style={styles.tokenStatValue}>{formatNumber(token.airdroppedAmount)}</Text>
                </View>
                <View style={styles.tokenStat}>
                  <Text style={styles.tokenStatLabel}>Remaining</Text>
                  <Text style={styles.tokenStatValue}>{formatNumber(token.remainingAmount)}</Text>
                </View>
                <View style={styles.tokenStat}>
                  <Text style={styles.tokenStatLabel}>Claims</Text>
                  <Text style={styles.tokenStatValue}>{formatNumber(token.claimCount)}</Text>
                </View>
                <View style={styles.tokenStat}>
                  <Text style={styles.tokenStatLabel}>Value</Text>
                  <Text style={styles.tokenStatValue}>{formatCurrency(token.adaValue)}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Recent Claims */}
      {stats.recentClaims.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Claims</Text>
          {stats.recentClaims.slice(0, 5).map((claim, index) => (
            <View key={claim.id} style={styles.recentClaimCard}>
              <View style={styles.recentClaimInfo}>
                <Text style={styles.recentClaimAsset}>{claim.assetName}</Text>
                <Text style={styles.recentClaimAmount}>{formatNumber(claim.amount)}</Text>
              </View>
              <View style={styles.recentClaimMeta}>
                <Text style={styles.recentClaimValue}>{formatCurrency(claim.adaValue)}</Text>
                <Text style={styles.recentClaimDate}>
                  {new Date(claim.claimedAt).toLocaleDateString()}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Last updated: {new Date(stats.lastUpdated).toLocaleString()}
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  dataSourceIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  dataSourceText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  statSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  activityGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  activityCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  activityValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  activityLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    color: '#9CA3AF',
  },
  tokenCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tokenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tokenInfo: {
    flex: 1,
  },
  tokenName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  tokenPolicyId: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  tokenStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tokenStat: {
    flex: 1,
    minWidth: '45%',
  },
  tokenStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  tokenStatValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  recentClaimCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  recentClaimInfo: {
    flex: 1,
  },
  recentClaimAsset: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  recentClaimAmount: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  recentClaimMeta: {
    alignItems: 'flex-end',
  },
  recentClaimValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  recentClaimDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});

export default AirdropStatsDisplay;
