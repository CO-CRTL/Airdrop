/**
 * Referral Earnings Charts
 * 
 * Charts just like Coins
 * View what providers are getting the most in:
 * - Wallet count
 * - Volume
 * - Over standard coin time frames (1D, 7D, 30D, 90D, 1Y, ALL)
 * From coin market for Robinhood and TradingView
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import ReferralEarningsService from '../../services/ReferralEarningsService';

interface ReferralEarningsChartsProps {
  visible: boolean;
  onClose: () => void;
}

type TimeFrame = '1D' | '7D' | '30D' | '90D' | '1Y' | 'ALL';

interface ProviderMetrics {
  providerId: string;
  providerName: string;
  walletCount: number;
  volume: number;
  earnings: number;
  trend: Array<{ date: string; value: number }>;
}

const ReferralEarningsCharts: React.FC<ReferralEarningsChartsProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const earningsService = ReferralEarningsService.getInstance();

  const [timeFrame, setTimeFrame] = useState<TimeFrame>('7D');
  const [metrics, setMetrics] = useState<ProviderMetrics[]>([]);
  const [sortBy, setSortBy] = useState<'walletCount' | 'volume' | 'earnings'>('earnings');
  const [loading, setLoading] = useState(true);

  const timeFrames: TimeFrame[] = ['1D', '7D', '30D', '90D', '1Y', 'ALL'];

  useEffect(() => {
    if (visible && user?.userId) {
      loadMetrics();
    }
  }, [visible, user?.userId, timeFrame]);

  const loadMetrics = async () => {
    if (!user?.userId) return;
    setLoading(true);

    try {
      const breakdown = await earningsService.getEarningsBreakdown(user.userId);
      
      // Transform to provider metrics
      const providerMetrics: ProviderMetrics[] = breakdown.byProvider.map(provider => ({
        providerId: provider.providerId,
        providerName: provider.providerName,
        walletCount: provider.referralCount || 0,
        volume: provider.volume || provider.earnings, // Volume = earnings
        earnings: provider.earnings,
        trend: generateTrendData(timeFrame, provider.earnings),
      }));

      // Sort by selected criteria
      const sorted = [...providerMetrics].sort((a, b) => {
        if (sortBy === 'walletCount') {
          return b.walletCount - a.walletCount;
        } else if (sortBy === 'volume') {
          return b.volume - a.volume;
        } else {
          return b.earnings - a.earnings;
        }
      });

      setMetrics(sorted);
    } catch (error) {
      console.error('Error loading metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateTrendData = (tf: TimeFrame, baseValue: number): Array<{ date: string; value: number }> => {
    // Generate trend data based on time frame
    // Similar to TradingView/Robinhood charts
    const data: Array<{ date: string; value: number }> = [];
    const now = new Date();
    let days = 0;

    switch (tf) {
      case '1D':
        days = 1;
        break;
      case '7D':
        days = 7;
        break;
      case '30D':
        days = 30;
        break;
      case '90D':
        days = 90;
        break;
      case '1Y':
        days = 365;
        break;
      case 'ALL':
        days = 730; // 2 years
        break;
    }

    const points = Math.min(days, 30); // Max 30 data points
    const interval = days / points;

    for (let i = points; i >= 0; i--) {
      const date = new Date(now.getTime() - i * interval * 24 * 60 * 60 * 1000);
      const value = baseValue * (0.7 + Math.random() * 0.6); // Simulated trend
      data.push({
        date: date.toISOString().split('T')[0],
        value: Math.max(0, value),
      });
    }

    return data;
  };

  const renderChart = (metric: ProviderMetrics) => {
    const maxValue = Math.max(...metric.trend.map(d => d.value), 1);
    const chartHeight = 60;
    const chartWidth = Dimensions.get('window').width - 80;

    return (
      <View style={styles.chartContainer}>
        <View style={styles.chart}>
          {metric.trend.map((point, index) => {
            const height = (point.value / maxValue) * chartHeight;
            const width = chartWidth / metric.trend.length;
            
            return (
              <View
                key={index}
                style={[
                  styles.chartBar,
                  {
                    height: Math.max(height, 2),
                    width: width - 1,
                    backgroundColor: '#10B981',
                  },
                ]}
              />
            );
          })}
        </View>
      </View>
    );
  };

  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Referral Earnings Charts</Text>
        <TouchableOpacity onPress={onClose}>
          <Ionicons name="close" size={24} color="#111827" />
        </TouchableOpacity>
      </View>

      {/* Time Frame Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.timeFrameScroll}>
        {timeFrames.map(tf => (
          <TouchableOpacity
            key={tf}
            style={[
              styles.timeFrameButton,
              timeFrame === tf && styles.timeFrameButtonActive,
            ]}
            onPress={() => setTimeFrame(tf)}
          >
            <Text
              style={[
                styles.timeFrameText,
                timeFrame === tf && styles.timeFrameTextActive,
              ]}
            >
              {tf}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Sort Options */}
      <View style={styles.sortContainer}>
        <Text style={styles.sortLabel}>Sort by:</Text>
        <TouchableOpacity
          style={[styles.sortOption, sortBy === 'walletCount' && styles.sortOptionActive]}
          onPress={() => setSortBy('walletCount')}
        >
          <Text style={[styles.sortText, sortBy === 'walletCount' && styles.sortTextActive]}>
            Wallet Count
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortOption, sortBy === 'volume' && styles.sortOptionActive]}
          onPress={() => setSortBy('volume')}
        >
          <Text style={[styles.sortText, sortBy === 'volume' && styles.sortTextActive]}>
            Volume
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortOption, sortBy === 'earnings' && styles.sortOptionActive]}
          onPress={() => setSortBy('earnings')}
        >
          <Text style={[styles.sortText, sortBy === 'earnings' && styles.sortTextActive]}>
            Earnings
          </Text>
        </TouchableOpacity>
      </View>

      {/* Metrics List */}
      <ScrollView style={styles.metricsList}>
        {loading ? (
          <Text style={styles.loadingText}>Loading metrics...</Text>
        ) : (
          metrics.map((metric, index) => (
            <View key={metric.providerId} style={styles.metricCard}>
              <View style={styles.metricHeader}>
                <View style={styles.metricRank}>
                  <Text style={styles.rankNumber}>{index + 1}</Text>
                </View>
                <View style={styles.metricInfo}>
                  <Text style={styles.metricProvider}>{metric.providerName}</Text>
                  <View style={styles.metricStats}>
                    <View style={styles.statItem}>
                      <Ionicons name="people" size={14} color="#6B7280" />
                      <Text style={styles.statText}>{metric.walletCount} wallets</Text>
                    </View>
                    <View style={styles.statItem}>
                      <Ionicons name="trending-up" size={14} color="#6B7280" />
                      <Text style={styles.statText}>${metric.volume.toFixed(2)} vol</Text>
                    </View>
                    <View style={styles.statItem}>
                      <Ionicons name="cash" size={14} color="#10B981" />
                      <Text style={styles.statText}>${metric.earnings.toFixed(2)}</Text>
                    </View>
                  </View>
                </View>
              </View>
              {renderChart(metric)}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  timeFrameScroll: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  timeFrameButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  timeFrameButtonActive: {
    backgroundColor: '#3154A5',
  },
  timeFrameText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  timeFrameTextActive: {
    color: '#FFFFFF',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  sortOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  sortOptionActive: {
    backgroundColor: '#3154A5',
  },
  sortText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  sortTextActive: {
    color: '#FFFFFF',
  },
  metricsList: {
    flex: 1,
    padding: 16,
  },
  loadingText: {
    textAlign: 'center',
    color: '#6B7280',
    padding: 24,
  },
  metricCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  metricHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  metricRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0E7FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4338CA',
  },
  metricInfo: {
    flex: 1,
  },
  metricProvider: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  metricStats: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: '#6B7280',
  },
  chartContainer: {
    marginTop: 12,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 60,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    padding: 4,
  },
  chartBar: {
    borderRadius: 2,
  },
});

export default ReferralEarningsCharts;

