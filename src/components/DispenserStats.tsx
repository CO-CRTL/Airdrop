import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BTCAirdropService from '../services/BTCAirdropService';
import PortfolioService from '../services/PortfolioService';
import TapToolsService from '../services/TapToolsService';
import PyBalanceService from '../services/PyBalanceService';

interface DispenserStatsProps {
  userId: string;
}

interface DispenserStats {
  totalBTC: number;
  totalADA: number;
  pendingCount: number;
  recentOrders: Array<{
    id: string;
    btcAmount: number;
    adaEquivalent: number;
    status: string;
    createdAt: string;
  }>;
}

const DispenserStats: React.FC<DispenserStatsProps> = ({ userId }) => {
  const [stats, setStats] = useState<DispenserStats>({
    totalBTC: 0,
    totalADA: 0,
    pendingCount: 0,
    recentOrders: []
  });
  const [loading, setLoading] = useState(true);
  const [prevDayPy, setPrevDayPy] = useState<number>(0);
  const [todayMinAirdropUSD, setTodayMinAirdropUSD] = useState<number>(0);
  const [adaPriceUsd, setAdaPriceUsd] = useState<number>(0);

  useEffect(() => {
    loadDispenserStats();
  }, [userId]);

  const loadDispenserStats = async () => {
    try {
      setLoading(true);
      const btcService = BTCAirdropService.getInstance();
      
      const [totalStats, recentOrders] = await Promise.all([
        btcService.getTotalAirdropsToDispense(),
        btcService.getRecentBTCOrders(10)
      ]);

      setStats({
        totalBTC: totalStats.totalBTC,
        totalADA: totalStats.totalADA,
        pendingCount: totalStats.pendingCount,
        recentOrders: recentOrders.map(order => ({
          id: order.id,
          btcAmount: order.btcAmount,
          adaEquivalent: order.adaEquivalent,
          status: order.status,
          createdAt: order.createdAt
        }))
      });

      // Load ADA price (USD) for USD-first display
      try {
        const price = await TapToolsService.getAdaPrice();
        setAdaPriceUsd(typeof price === 'number' ? price : (price?.usd ?? 0));
      } catch {
        setAdaPriceUsd(0);
      }

      // Compute Previous Day Py and today's minimum airdrop (USD)
      try {
        if (userId) {
          const prevDayPy = await PyBalanceService.getPreviousDayPy(userId);
          const minAirdrop = await PyBalanceService.getTodayMinAirdrop(userId);
          
          setPrevDayPy(prevDayPy);
          setTodayMinAirdropUSD(minAirdrop);
        } else {
          setPrevDayPy(0);
          setTodayMinAirdropUSD(0);
        }
      } catch {
        setPrevDayPy(0);
        setTodayMinAirdropUSD(0);
      }
    } catch (error) {
      console.error('Error loading dispenser stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#10B981';
      case 'pending': return '#F59E0B';
      case 'failed': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return 'checkmark-circle';
      case 'pending': return 'time';
      case 'failed': return 'close-circle';
      default: return 'ellipse';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading dispenser stats...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Total Rewards Card */}
      <View style={styles.totalRewardsCard}>
        <View style={styles.totalRewardsHeader}>
          <Ionicons name="gift" size={24} color="#3154A5" />
          <Text style={styles.totalRewardsTitle}>Pure Donation System - 100% Donations Only</Text>
        </View>
        
        <View style={styles.totalRewardsStats}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>${(stats.totalADA * adaPriceUsd).toFixed(2)}</Text>
            <Text style={styles.statLabel}>USD</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.pendingCount}</Text>
            <Text style={styles.statLabel}>Pending Donations</Text>
          </View>
        </View>
      </View>

      {/* Previous Day Py and Today's Min Airdrop */}
      <View style={styles.prevDayCard}>
        <View style={styles.prevHeader}>
          <Ionicons name="sparkles" size={20} color="#8B5CF6" />
          <Text style={styles.prevTitle}>Dispense Minimum (Today)</Text>
        </View>
        <View style={styles.prevStats}>
          <View style={styles.prevItem}>
            <Text style={styles.prevValue}>{prevDayPy.toFixed(2)} Py</Text>
            <Text style={styles.prevLabel}>Previous day</Text>
          </View>
          <View style={styles.prevItem}>
            <Text style={styles.prevValue}>${todayMinAirdropUSD.toFixed(6)}</Text>
            <Text style={styles.prevLabel}>Today min dispense</Text>
          </View>
        </View>
      </View>

      {/* Recent Orders */}
      <View style={styles.recentOrdersCard}>
        <View style={styles.recentOrdersHeader}>
          <Ionicons name="list" size={20} color="#111827" />
          <Text style={styles.recentOrdersTitle}>Recent Orders</Text>
          <TouchableOpacity onPress={loadDispenserStats} style={styles.refreshButton}>
            <Ionicons name="refresh" size={16} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {stats.recentOrders.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={32} color="#D1D5DB" />
            <Text style={styles.emptyStateText}>No recent orders</Text>
            <Text style={styles.emptyStateSubtext}>Orders will appear here once created</Text>
          </View>
        ) : (
          <ScrollView style={styles.ordersList} showsVerticalScrollIndicator={false}>
            {stats.recentOrders.map((order) => (
              <View key={order.id} style={styles.orderItem}>
                <View style={styles.orderLeft}>
                  <View style={styles.orderIcon}>
                    <Ionicons 
                      name={getStatusIcon(order.status)} 
                      size={16} 
                      color={getStatusColor(order.status)} 
                    />
                  </View>
                  <View style={styles.orderInfo}>
                    <Text style={styles.orderAmount}>
                      {order.btcAmount.toFixed(4)} BTC
                    </Text>
                    <Text style={styles.orderAda}>
                      ≈ {order.adaEquivalent.toFixed(2)} ADA
                    </Text>
                  </View>
                </View>
                <View style={styles.orderRight}>
                  <Text style={[styles.orderStatus, { color: getStatusColor(order.status) }]}>
                    {order.status.toUpperCase()}
                  </Text>
                  <Text style={styles.orderDate}>
                    {formatDate(order.createdAt)}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  totalRewardsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  totalRewardsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalRewardsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  totalRewardsStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  recentOrdersCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  recentOrdersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  recentOrdersTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
    flex: 1,
  },
  refreshButton: {
    padding: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  ordersList: {
    maxHeight: 300,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  orderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  orderIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  orderInfo: {
    flex: 1,
  },
  orderAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  orderAda: {
    fontSize: 12,
    color: '#6B7280',
  },
  orderRight: {
    alignItems: 'flex-end',
  },
  orderStatus: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  orderDate: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  prevDayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  prevHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  prevTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  prevStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  prevItem: {
    alignItems: 'center',
    flex: 1,
  },
  prevValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  prevLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
});

export default DispenserStats;
