import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import EngagementStatsService from '../../services/EngagementStatsService';

interface EngagementStatsCardProps {
  onMintPress?: () => void;
}

const EngagementStatsCard: React.FC<EngagementStatsCardProps> = ({ onMintPress }) => {
  const { theme } = useTheme();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const statsService = EngagementStatsService.getInstance();
      const engagementStats = await statsService.getEngagementStats();
      setStats(engagementStats);
    } catch (error) {
      console.error('Error loading engagement stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadStats();
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Ionicons name="stats-chart" size={20} color={theme.colors.primary} />
          <Text style={[styles.title, { color: theme.colors.text }]}>Stats</Text>
        </View>
        <TouchableOpacity onPress={handleRefresh} disabled={refreshing}>
          <Ionicons 
            name="refresh" 
            size={18} 
            color={refreshing ? theme.colors.textSecondary : theme.colors.primary} 
          />
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Ionicons name="trophy" size={24} color="#FFD700" />
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {formatNumber(stats.trophiesApplied)}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            Trophies Applied
          </Text>
        </View>

        <View style={styles.statItem}>
          <Ionicons name="swap-horizontal" size={24} color="#3B82F6" />
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {formatNumber(stats.onChainTransactions)}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            On-Chain Transactions
          </Text>
        </View>

        <View style={styles.statItem}>
          <Ionicons name="wallet" size={24} color="#10B981" />
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {formatNumber(stats.newWallets)}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            New Wallets (24h)
          </Text>
        </View>

        <View style={styles.statItem}>
          <Ionicons name="person" size={24} color="#EC4899" />
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {formatNumber(stats.hpHolders)}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            HP Holders
          </Text>
        </View>

        <View style={styles.statItem}>
          <Ionicons name="star" size={24} color="#F59E0B" />
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {formatNumber(stats.qpHolders)}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            QP Holders
          </Text>
        </View>
      </View>

      {onMintPress && (
        <TouchableOpacity
          style={[styles.mintButton, { backgroundColor: theme.colors.primary }]}
          onPress={onMintPress}
        >
          <Ionicons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={styles.mintButtonText}>Mint Engagement</Text>
        </TouchableOpacity>
      )}

      <Text style={[styles.lastUpdated, { color: theme.colors.textSecondary }]}>
        Updated: {new Date(stats.lastUpdated).toLocaleTimeString()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  mintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  mintButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  lastUpdated: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default EngagementStatsCard;

