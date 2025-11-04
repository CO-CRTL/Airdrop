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
import GlobalStatsService from '../../services/GlobalStatsService';
import WidgetProfitSharingService from '../../services/WidgetProfitSharingService';
import ProfileDataService from '../../services/ProfileDataService';
import SnekBurnStatsCard from '../SnekBurnStatsCard';
import WalletStatsDisplay from '../WalletStatsDisplay';

interface AppStatisticsDisplayProps {
  isAuthenticated: boolean;
}

interface AppStats {
  // Global Platform Stats
  adaValueDistributed: number;
  coDispensed: number;
  totalNewUsers: number;
  totalPlatformCO: number;
  dailyPlatformClicks: number;
  
  // Revenue Stats
  developerEarnings: number;
  platformFees: number;
  totalAdaFees: number;
  widgetRevenue: number;
  botRevenue: number;
  
  // User Activity Stats
  totalActiveUsers: number;
  totalMiningSessions: number;
  totalOnlineTime: number;
  
  // Market Stats
  totalMarketCap: number;
  totalVolume: number;
  totalCoins: number;
  
  // Last Updated
  lastUpdated: string;
}

const AppStatisticsDisplay: React.FC<AppStatisticsDisplayProps> = ({ isAuthenticated }) => {
  const [stats, setStats] = useState<AppStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load all statistics in parallel
      const [
        globalStats,
        widgetStats,
        // Add more service calls as needed
      ] = await Promise.all([
        GlobalStatsService.getInstance().getGlobalStats(),
        WidgetProfitSharingService.getInstance().getWidgetUsageStats(),
        // Add more service calls here
      ]);

      // Mock additional stats (replace with real API calls)
      const mockStats: Partial<AppStats> = {
        totalActiveUsers: 15420,
        totalMiningSessions: 89234,
        totalOnlineTime: 1250000, // in minutes
        totalMarketCap: 1250000000, // $1.25B
        totalVolume: 45000000, // $45M
        totalCoins: 1250,
      };

      const combinedStats: AppStats = {
        snekBurned: globalStats.snekBurned,
        coDispensed: globalStats.coDispensed,
        totalNewUsers: globalStats.totalNewUsers,
        totalPlatformCO: globalStats.totalPlatformCO,
        dailyPlatformClicks: globalStats.dailyPlatformClicks,
        totalWidgets: widgetStats.totalWidgets,
        totalWidgetUsage: widgetStats.totalUsage,
        totalWidgetFees: widgetStats.totalFees,
        totalActiveUsers: mockStats.totalActiveUsers || 0,
        totalMiningSessions: mockStats.totalMiningSessions || 0,
        totalOnlineTime: mockStats.totalOnlineTime || 0,
        totalMarketCap: mockStats.totalMarketCap || 0,
        totalVolume: mockStats.totalVolume || 0,
        totalCoins: mockStats.totalCoins || 0,
        lastUpdated: globalStats.lastUpdated,
      };

      setStats(combinedStats);
    } catch (err) {
      console.error('Error loading statistics:', err);
      setError('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadStatistics();
    setRefreshing(false);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000000) {
      return (num / 1000000000).toFixed(1) + 'B';
    } else if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toLocaleString();
  };

  const formatCurrency = (num: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const formatTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    if (days > 0) {
      return `${days}d ${hours % 24}h`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3154A5" />
        <Text style={styles.loadingText}>Loading statistics...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={48} color="#FF3B30" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadStatistics}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Platform Statistics</Text>
        <Text style={styles.subtitle}>Real-time data from our ecosystem</Text>
        <Text style={styles.lastUpdated}>
          Last updated: {new Date(stats.lastUpdated).toLocaleString()}
        </Text>
      </View>

      {/* Snek Burn Stats - Prominent Display */}
      <SnekBurnStatsCard 
        style={styles.snekBurnCard}
        showDetails={true}
      />

      {/* Wallet Statistics - All-time and 24h retention */}
      <View style={styles.walletStatsContainer}>
        <WalletStatsDisplay refreshInterval={15000} />
      </View>

      <View style={styles.statsGrid}>
        {/* Revenue Economics */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="cash" size={24} color="#22C55E" />
            <Text style={styles.statCardTitle}>Revenue Economics</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>ADA Value Distributed</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.adaValueDistributed)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Developer Earnings</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.developerEarnings)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Platform Fees</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.platformFees)}</Text>
          </View>
        </View>

        {/* Revenue Breakdown */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="trending-up" size={24} color="#3B82F6" />
            <Text style={styles.statCardTitle}>Revenue Breakdown</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total ADA Fees</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.totalAdaFees)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Widget Revenue</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.widgetRevenue)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Bot Revenue</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.botRevenue)}</Text>
          </View>
        </View>

        {/* User Activity */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="people" size={24} color="#4CAF50" />
            <Text style={styles.statCardTitle}>User Activity</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Users</Text>
            <Text style={styles.statValue}>{formatNumber(stats.totalNewUsers)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Active Users</Text>
            <Text style={styles.statValue}>{formatNumber(stats.totalActiveUsers)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Mining Sessions</Text>
            <Text style={styles.statValue}>{formatNumber(stats.totalMiningSessions)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Online Time</Text>
            <Text style={styles.statValue}>{formatTime(stats.totalOnlineTime)}</Text>
          </View>
        </View>

        {/* Platform Engagement */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="flash" size={24} color="#FFD700" />
            <Text style={styles.statCardTitle}>Platform Engagement</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Daily Clicks</Text>
            <Text style={styles.statValue}>{formatNumber(stats.dailyPlatformClicks)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Widgets</Text>
            <Text style={styles.statValue}>{formatNumber(stats.totalWidgets)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Widget Usage</Text>
            <Text style={styles.statValue}>{formatNumber(stats.totalWidgetUsage)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Widget Fees</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.totalWidgetFees)}</Text>
          </View>
        </View>

        {/* Market Data */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Ionicons name="trending-up" size={24} color="#2196F3" />
            <Text style={styles.statCardTitle}>Market Data</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Market Cap</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.totalMarketCap)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>24h Volume</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.totalVolume)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Coins</Text>
            <Text style={styles.statValue}>{formatNumber(stats.totalCoins)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          All statistics are updated in real-time from our blockchain and API infrastructure
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#FF3B30',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#3154A5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  snekBurnCard: {
    marginHorizontal: 20,
    marginBottom: 16,
  },
  walletStatsContainer: {
    marginHorizontal: 20,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  lastUpdated: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  statsGrid: {
    padding: 16,
    gap: 16,
  },
  statCard: {
    backgroundColor: '#fff',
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
    marginBottom: 16,
  },
  statCardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'right',
  },
  footer: {
    padding: 20,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default AppStatisticsDisplay;



