import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import WalletStatsService from '../services/WalletStatsService';

interface WalletStatsDisplayProps {
  style?: any;
  refreshInterval?: number; // milliseconds between refreshes
}

const WalletStatsDisplay: React.FC<WalletStatsDisplayProps> = ({
  style,
  refreshInterval = 15000, // Default 15 seconds
}) => {
  const [allTime, setAllTime] = useState<number | null>(null);
  const [last24h, setLast24h] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [timeUntilNext, setTimeUntilNext] = useState<string>('');

  useEffect(() => {
    loadStats();
    
    // Set up auto-refresh
    const interval = setInterval(() => {
      loadStats();
    }, refreshInterval);

    // Set up timer display (updates every second)
    const timerInterval = setInterval(() => {
      updateTimer();
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(timerInterval);
    };
  }, [refreshInterval]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const stats = await WalletStatsService.getInstance().getWalletStats();
      setAllTime(stats.allTimeWalletsCreated);
      setLast24h(stats.walletsConnectedLast24h);
      setLastUpdate(new Date(stats.lastUpdated));
    } catch (error) {
      console.error('Error loading wallet stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateTimer = () => {
    // Calculate time until next refresh (show countdown)
    const now = Date.now();
    const nextRefresh = Math.ceil(now / refreshInterval) * refreshInterval;
    const secondsUntil = Math.floor((nextRefresh - now) / 1000);
    
    if (secondsUntil > 0) {
      setTimeUntilNext(`${secondsUntil}s`);
    } else {
      setTimeUntilNext('Updating...');
    }
  };

  const formatNumber = (num: number | null): string => {
    if (num === null) return '--';
    return num.toLocaleString();
  };

  if (loading && allTime === null) {
    return (
      <View style={[styles.container, style]}>
        <ActivityIndicator size="small" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <View style={styles.header}>
        <Ionicons name="wallet-outline" size={20} color="#6366f1" />
        <Text style={styles.headerText}>Wallet Statistics</Text>
      </View>

      <View style={styles.statsContainer}>
        {/* All-time wallets */}
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>All-time Wallets Created</Text>
          <Text style={styles.statValue}>{formatNumber(allTime)}</Text>
        </View>

        {/* Last 24h wallets with live indicator */}
        <View style={styles.statItem}>
          <View style={styles.last24hHeader}>
            <Text style={styles.statLabel}>
              Wallets connected in the last 24 hours:
            </Text>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>
          <View style={styles.last24hValueContainer}>
            <Text style={[styles.statValue, styles.last24hValue]}>
              {formatNumber(last24h)}
            </Text>
            <Text style={styles.timerText}>
              {timeUntilNext}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Updated: {lastUpdate.toLocaleTimeString()}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1e1e2e',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#2d2d44',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginLeft: 8,
  },
  statsContainer: {
    gap: 16,
  },
  statItem: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2d2d44',
  },
  statLabel: {
    fontSize: 13,
    color: '#a0a0a0',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#6366f1',
  },
  last24hHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22c55e20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
    marginRight: 4,
  },
  liveText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#22c55e',
    letterSpacing: 0.5,
  },
  last24hValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
  },
  last24hValue: {
    color: '#f59e0b',
  },
  timerText: {
    fontSize: 12,
    color: '#6366f1',
    fontWeight: '500',
    opacity: 0.7,
  },
  footer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2d2d44',
  },
  footerText: {
    fontSize: 11,
    color: '#6b7280',
    textAlign: 'center',
  },
});

export default WalletStatsDisplay;

