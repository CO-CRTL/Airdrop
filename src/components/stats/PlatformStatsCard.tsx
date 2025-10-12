import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import type { OnChainStats, OnlineStats } from '../../services/PlatformStatsService';

interface PlatformStatsCardProps {
  onChainStats: OnChainStats;
  onlineStats: OnlineStats;
  isOnlineMode: boolean;
  onToggleMode: () => void;
  timePeriod: string;
  isLoading?: boolean;
}

const PlatformStatsCard: React.FC<PlatformStatsCardProps> = ({
  onChainStats,
  onlineStats,
  isOnlineMode,
  onToggleMode,
  timePeriod,
  isLoading = false,
}) => {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const formatCurrency = (num: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const renderOnChainStats = () => (
    <View style={styles.statsContainer}>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>Wallets created - ADA fees - Claims</Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>
          {formatNumber(onChainStats.walletsCreated)} - {formatCurrency(onChainStats.adaFees)} - {formatNumber(onChainStats.claims)}
        </Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>ADA Value Distributed - Developer Earnings - Platform Fees</Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>
          {formatCurrency(onChainStats.adaValueDistributed)} - {formatCurrency(onChainStats.developerEarnings)} - {formatCurrency(onChainStats.platformFees)}
        </Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>Total ADA Fees - Widget Revenue - Bot Revenue</Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>
          {formatCurrency(onChainStats.totalAdaFees)} - {formatCurrency(onChainStats.widgetRevenue)} - {formatCurrency(onChainStats.botRevenue)}
        </Text>
      </View>
    </View>
  );

  const renderOnlineStats = () => (
    <View style={styles.statsContainer}>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>Verifications - Total steps - Total Clicks</Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>
          {formatNumber(onlineStats.verifications)} - {formatNumber(onlineStats.totalSteps)} - {formatNumber(onlineStats.totalClicks)}
        </Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>Announcements - Circle of trusts - CO Supply</Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.statText}>
          {formatNumber(onlineStats.announcements)} - {formatNumber(onlineStats.circleOfTrusts)} - {formatNumber(onlineStats.coSupply)}
        </Text>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <Card title="Platform Stats">
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading platform stats...</Text>
        </View>
      </Card>
    );
  }

  return (
    <Card title="Platform Stats">
      <View style={styles.container}>
        {/* Header with toggle and time period */}
        <View style={styles.header}>
          <Text style={styles.timePeriodText}>{timePeriod}</Text>
          <TouchableOpacity
            style={styles.toggleContainer}
            onPress={onToggleMode}
          >
            <View style={[styles.toggle, isOnlineMode && styles.toggleActive]}>
              <View style={[styles.toggleButton, isOnlineMode && styles.toggleButtonActive]} />
            </View>
            <Text style={[styles.toggleLabel, isOnlineMode && styles.toggleLabelActive]}>
              {isOnlineMode ? 'Online' : 'On-chain'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Stats content */}
        {isOnlineMode ? renderOnlineStats() : renderOnChainStats()}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    // Container styles
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  timePeriodText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toggle: {
    width: 50,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleActive: {
    backgroundColor: '#10B981',
  },
  toggleButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
  toggleButtonActive: {
    transform: [{ translateX: 26 }],
  },
  toggleLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  toggleLabelActive: {
    color: '#10B981',
  },
  statsContainer: {
    gap: 8,
  },
  statsRow: {
    // Each row of stats
  },
  statText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
});

export default PlatformStatsCard;
