import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CoinClaimsService, { CoinClaimsStats } from '../services/CoinClaimsService';

interface CoinClaimsStatsProps {
  policyId: string;
  assetName: string;
  onPress?: () => void;
  style?: any;
}

const CoinClaimsStats: React.FC<CoinClaimsStatsProps> = ({
  policyId,
  assetName,
  onPress,
  style,
}) => {
  const [stats, setStats] = useState<CoinClaimsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadClaimsStats();
  }, [policyId]);

  const loadClaimsStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const service = CoinClaimsService.getInstance();
      const data = await service.getCoinClaimsStats(policyId);
      
      setStats(data);
    } catch (err) {
      console.error('Error loading claims stats:', err);
      setError('Failed to load claims statistics');
    } finally {
      setLoading(false);
    }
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

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      // Default action - show detailed stats
      Alert.alert(
        `${assetName} Claims Statistics`,
        `Total Claims: ${stats?.totalClaims.toLocaleString() || 'N/A'}\n` +
        `Claims Today: ${stats?.claimsToday.toLocaleString() || 'N/A'}\n` +
        `Claims This Week: ${stats?.claimsThisWeek.toLocaleString() || 'N/A'}\n` +
        `Claims This Month: ${stats?.claimsThisMonth.toLocaleString() || 'N/A'}\n` +
        `Unique Claimers: ${stats?.uniqueClaimers.toLocaleString() || 'N/A'}\n` +
        `Total Value: ${stats?.totalValueDistributed ? formatCurrency(stats.totalValueDistributed) : 'N/A'}\n` +
        `Average Value: ${stats?.averageClaimValue ? formatCurrency(stats.averageClaimValue) : 'N/A'}\n` +
        `Last Claim: ${stats?.lastClaimAt ? new Date(stats.lastClaimAt).toLocaleString() : 'N/A'}`,
        [{ text: 'OK' }]
      );
    }
  };

  if (loading) {
    return (
      <TouchableOpacity style={[styles.container, style]} onPress={handlePress}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#3B82F6" />
          <Text style={styles.loadingText}>Loading claims...</Text>
        </View>
      </TouchableOpacity>
    );
  }

  if (error || !stats) {
    return (
      <TouchableOpacity style={[styles.container, style]} onPress={handlePress}>
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={16} color="#EF4444" />
          <Text style={styles.errorText}>Failed to load</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={[styles.container, style]} onPress={handlePress}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Ionicons name="gift" size={20} color="#3B82F6" />
          <Text style={styles.title}>Claims Statistics</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatNumber(stats.totalClaims)}</Text>
            <Text style={styles.statLabel}>Total Claims</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatNumber(stats.claimsToday)}</Text>
            <Text style={styles.statLabel}>Today</Text>
          </View>
        </View>

        <View style={styles.statRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatNumber(stats.uniqueClaimers)}</Text>
            <Text style={styles.statLabel}>Unique Users</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {stats.totalValueDistributed > 0 ? formatCurrency(stats.totalValueDistributed) : 'N/A'}
            </Text>
            <Text style={styles.statLabel}>Total Value</Text>
          </View>
        </View>
      </View>

      {stats.lastClaimAt && (
        <View style={styles.footer}>
          <Text style={styles.lastClaimText}>
            Last claim: {new Date(stats.lastClaimAt).toLocaleDateString()}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  errorText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#EF4444',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  statsContainer: {
    gap: 12,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  footer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  lastClaimText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default CoinClaimsStats;
