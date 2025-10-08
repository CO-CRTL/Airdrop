import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView,
  Dimensions 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PortfolioPie from './PortfolioPie';

interface RewardDay {
  date: string;
  totalPy: number;
  totalAda: number;
  topCoins: Array<{
    symbol: string;
    amount: number;
    adaValue: number;
  }>;
  pieData: Array<{
    label: string;
    value: number;
    color: string;
  }>;
}

interface RewardsHistoryModalProps {
  isVisible: boolean;
  onClose: () => void;
  userId: string;
}

const RewardsHistoryModal: React.FC<RewardsHistoryModalProps> = ({
  isVisible,
  onClose,
  userId,
}) => {
  const [selectedDay, setSelectedDay] = useState(0); // 0 = most recent day
  const [rewardDays, setRewardDays] = useState<RewardDay[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isVisible && userId) {
      loadRewardsHistory();
    }
  }, [isVisible, userId]);

  const loadRewardsHistory = async () => {
    try {
      setLoading(true);
      const PortfolioService = require('../../services/PortfolioService').default;
      const dailyBreakdown = await PortfolioService.getDailyBreakdown(userId);
      
      // Get last 7 days of data
      const last7Days = dailyBreakdown.slice(0, 7);
      
      const processedDays: RewardDay[] = last7Days.map((day, index) => {
        // Process rewards for this day
        const rewards = day.items
          .filter(item => 
            item.label.toLowerCase().includes('mining') || 
            item.label.toLowerCase().includes('play') || 
            item.label.toLowerCase().includes('earn')
          )
          .map(item => {
            const isPy = item.label.toLowerCase().includes('py') || 
                        item.label.toLowerCase().includes('mining');
            const token = isPy ? 'Py' : 'CO';
            const amount = Math.abs(item.adaAmount) * (isPy ? 1 : 0.1);
            
            return {
              symbol: token,
              amount,
              adaValue: Math.abs(item.adaAmount),
            };
          });

        // Get top 7 coins by ADA value
        const coinMap: Record<string, { amount: number; adaValue: number }> = {};
        rewards.forEach(reward => {
          if (coinMap[reward.symbol]) {
            coinMap[reward.symbol].amount += reward.amount;
            coinMap[reward.symbol].adaValue += reward.adaValue;
          } else {
            coinMap[reward.symbol] = { amount: reward.amount, adaValue: reward.adaValue };
          }
        });

        const topCoins = Object.entries(coinMap)
          .map(([symbol, data]) => ({ symbol, ...data }))
          .sort((a, b) => b.adaValue - a.adaValue)
          .slice(0, 7);

        // Create pie chart data
        const colors = ['#3154A5', '#10B981', '#F59E0B', '#EC4899', '#6366F1', '#22D3EE', '#84CC16'];
        const pieData = topCoins.map((coin, idx) => ({
          label: coin.symbol,
          value: coin.adaValue,
          color: colors[idx % colors.length]
        }));

        const totalPy = rewards.filter(r => r.symbol === 'Py').reduce((sum, r) => sum + r.amount, 0);
        const totalAda = rewards.reduce((sum, r) => sum + r.adaValue, 0);

        return {
          date: day.dateUtc,
          totalPy,
          totalAda,
          topCoins,
          pieData,
        };
      });

      setRewardDays(processedDays);
    } catch (error) {
      console.error('Error loading rewards history:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const diffTime = today.getTime() - date.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays === 0) return 'Today';
    return `${diffDays} days ago`;
  };

  const currentDay = rewardDays[selectedDay];

  return (
    <Modal visible={isVisible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>📊 Rewards History</Text>
            <Text style={styles.subtitle}>Deep dive into your past rewards</Text>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <Text>Loading rewards history...</Text>
            </View>
          ) : currentDay ? (
            <View style={styles.content}>
              {/* Day Selector */}
              <View style={styles.daySelector}>
                <Text style={styles.daySelectorLabel}>Days</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.dayButtons}>
                    {rewardDays.map((day, index) => (
                      <TouchableOpacity
                        key={day.date}
                        style={[
                          styles.dayButton,
                          selectedDay === index && styles.dayButtonActive
                        ]}
                        onPress={() => setSelectedDay(index)}
                      >
                        <Text style={[
                          styles.dayButtonText,
                          selectedDay === index && styles.dayButtonTextActive
                        ]}>
                          {index + 1}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

              {/* Selected Day Info */}
              <View style={styles.dayInfo}>
                <Text style={styles.dayDate}>{formatDate(currentDay.date)}</Text>
                <View style={styles.dayStats}>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{currentDay.totalPy.toFixed(2)}</Text>
                    <Text style={styles.statLabel}>Total Py</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{currentDay.totalAda.toFixed(2)}</Text>
                    <Text style={styles.statLabel}>ADA Value</Text>
                  </View>
                </View>
              </View>

              {/* Py Chart */}
              <View style={styles.chartSection}>
                <Text style={styles.chartTitle}>Py Chart</Text>
                {currentDay.pieData.length > 0 ? (
                  <View style={styles.pieContainer}>
                    <PortfolioPie slices={currentDay.pieData} />
                  </View>
                ) : (
                  <View style={styles.emptyChart}>
                    <Ionicons name="pie-chart-outline" size={48} color="#6B7280" />
                    <Text style={styles.emptyChartText}>No data for this day</Text>
                  </View>
                )}
              </View>

              {/* Top Coins List */}
              <View style={styles.coinsSection}>
                <Text style={styles.coinsTitle}>Top Coins</Text>
                <ScrollView style={styles.coinsList} showsVerticalScrollIndicator={false}>
                  {currentDay.topCoins.map((coin, index) => (
                    <View key={coin.symbol} style={styles.coinItem}>
                      <View style={styles.coinInfo}>
                        <Text style={styles.coinRank}>{index + 1}</Text>
                        <Text style={styles.coinSymbol}>{coin.symbol}</Text>
                      </View>
                      <View style={styles.coinAmounts}>
                        <Text style={styles.coinAmount}>{coin.amount.toFixed(2)}</Text>
                        <Text style={styles.coinAda}>{coin.adaValue.toFixed(2)} ADA</Text>
                      </View>
                    </View>
                  ))}
                  {currentDay.topCoins.length === 0 && (
                    <View style={styles.emptyCoins}>
                      <Text style={styles.emptyCoinsText}>No coins earned this day</Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="time-outline" size={48} color="#6B7280" />
              <Text style={styles.emptyStateText}>No rewards history available</Text>
              <Text style={styles.emptyStateSubtext}>Start mining to see your reward breakdown</Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity 
              onPress={onClose} 
              style={styles.closeButton}
            >
              <Ionicons name="close" size={20} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={onClose} 
              style={styles.continueButton}
            >
              <Ionicons name="checkmark" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '95%',
    maxWidth: 400,
    maxHeight: '90%',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  daySelector: {
    marginBottom: 16,
  },
  daySelectorLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  dayButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  dayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dayButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  dayButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  dayButtonTextActive: {
    color: '#fff',
  },
  dayInfo: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  dayDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  dayStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  chartSection: {
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  pieContainer: {
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  emptyChart: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyChartText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  coinsSection: {
    flex: 1,
  },
  coinsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  coinsList: {
    maxHeight: 200,
  },
  coinItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 6,
  },
  coinInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  coinRank: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginRight: 8,
    minWidth: 20,
  },
  coinSymbol: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  coinAmounts: {
    alignItems: 'flex-end',
  },
  coinAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  coinAda: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyCoins: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyCoinsText: {
    fontSize: 14,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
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
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default RewardsHistoryModal;
