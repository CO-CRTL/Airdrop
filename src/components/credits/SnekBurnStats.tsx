import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PaymentService from '../../services/PaymentService';

interface SnekBurnStatsProps {
  onViewDetails?: () => void;
}

const SnekBurnStats: React.FC<SnekBurnStatsProps> = ({ onViewDetails }) => {
  const [stats, setStats] = useState({
    totalSnekBurned: 0,
    totalBurnTransactions: 0,
    burnRate: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  const paymentService = PaymentService.getInstance();

  useEffect(() => {
    loadBurnStats();
  }, []);

  const loadBurnStats = async () => {
    try {
      setIsLoading(true);
      const burnStats = await paymentService.getSnekBurnStats();
      setStats(burnStats);
    } catch (error) {
      console.error('Error loading SNEK burn stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toLocaleString();
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#EF4444" />
          <Text style={styles.loadingText}>Loading burn stats...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.burnIcon}>🔥</Text>
          <Text style={styles.title}>SNEK Burn Stats</Text>
        </View>
        <TouchableOpacity onPress={onViewDetails} style={styles.detailsButton}>
          <Ionicons name="chevron-forward" size={16} color="#6B7280" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatNumber(stats.totalSnekBurned)}</Text>
          <Text style={styles.statLabel}>Total SNEK Burned</Text>
          <Text style={styles.statSubtext}>$BURNSNEK</Text>
        </View>

        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatNumber(stats.totalBurnTransactions)}</Text>
          <Text style={styles.statLabel}>Burn Transactions</Text>
          <Text style={styles.statSubtext}>All time</Text>
        </View>

        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatNumber(stats.burnRate)}</Text>
          <Text style={styles.statLabel}>Daily Burn Rate</Text>
          <Text style={styles.statSubtext}>SNEK/day</Text>
        </View>
      </View>

      <View style={styles.burnInfo}>
        <Text style={styles.burnInfoTitle}>90% Burn, 10% Keep Policy</Text>
        <Text style={styles.burnInfoText}>
          90% of SNEK used to purchase CALLERS credits is permanently burned, reducing the total supply and increasing scarcity. 10% goes to platform development.
        </Text>
      </View>

      <View style={styles.impactContainer}>
        <View style={styles.impactItem}>
          <Text style={styles.impactIcon}>📈</Text>
          <Text style={styles.impactText}>Supply Reduction</Text>
        </View>
        <View style={styles.impactItem}>
          <Text style={styles.impactIcon}>💎</Text>
          <Text style={styles.impactText}>Increased Scarcity</Text>
        </View>
        <View style={styles.impactItem}>
          <Text style={styles.impactIcon}>🚀</Text>
          <Text style={styles.impactText}>Price Support</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  burnIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  detailsButton: {
    padding: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#EF4444',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 2,
  },
  statSubtext: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  burnInfo: {
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  burnInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 8,
  },
  burnInfoText: {
    fontSize: 14,
    color: '#7F1D1D',
    lineHeight: 20,
  },
  impactContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  impactItem: {
    alignItems: 'center',
    flex: 1,
  },
  impactIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  impactText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default SnekBurnStats;
