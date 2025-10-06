import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PieChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';

interface DailyReward {
  id: string;
  token: string;
  amount: number;
  adaValue: number;
  type: 'mining' | 'airdrop' | 'bonus';
  description: string;
}

interface DailyRewardsModalProps {
  isVisible: boolean;
  onClose: () => void;
  rewards: DailyReward[];
  totalPy: number;
  totalAda: number;
}

const screenWidth = Dimensions.get('window').width;

const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({
  isVisible,
  onClose,
  rewards,
  totalPy,
  totalAda,
}) => {
  // Prepare pie chart data
  const pieData = rewards.map((reward, index) => ({
    name: reward.token,
    population: reward.amount,
    color: getTokenColor(reward.token, index),
    legendFontColor: '#7F7F7F',
    legendFontSize: 12,
  }));

  // Add total Py if there are rewards
  if (totalPy > 0 && rewards.length === 0) {
    pieData.push({
      name: 'Py',
      population: totalPy,
      color: '#3154A5',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12,
    });
  }

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    color: (opacity = 1) => `rgba(49, 84, 165, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: '#ffa726',
    },
  };

  const formatAda = (value: number) => {
    if (value >= 1) return `${value.toFixed(2)} ADA`;
    return `${(value * 1000).toFixed(0)} mADA`;
  };

  const formatPy = (value: number) => {
    if (value >= 1) return `${value.toFixed(2)} Py`;
    return `${(value * 1000).toFixed(0)} mPy`;
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="gift" size={24} color="#F59E0B" />
              <Text style={styles.title}>Daily Rewards</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.content}>
            {/* Left Side - Py Pie Chart */}
            <View style={styles.chartContainer}>
              <Text style={styles.chartTitle}>Yesterday's Py Rewards</Text>
              {pieData.length > 0 ? (
                <PieChart
                  data={pieData}
                  width={screenWidth * 0.35}
                  height={200}
                  chartConfig={chartConfig}
                  accessor="population"
                  backgroundColor="transparent"
                  paddingLeft="15"
                  center={[10, 10]}
                  absolute
                />
              ) : (
                <View style={styles.emptyChart}>
                  <Ionicons name="pie-chart-outline" size={48} color="#D1D5DB" />
                  <Text style={styles.emptyChartText}>No Py rewards yesterday</Text>
                </View>
              )}
              <Text style={styles.totalPyText}>
                Total: {formatPy(totalPy)}
              </Text>
            </View>

            {/* Right Side - ADA Airdrop List */}
            <View style={styles.rewardsListContainer}>
              <Text style={styles.rewardsListTitle}>ADA Airdrop Values</Text>
              <ScrollView style={styles.rewardsList} showsVerticalScrollIndicator={false}>
                {rewards.length > 0 ? (
                  rewards.map((reward, index) => (
                    <View key={reward.id} style={styles.rewardItem}>
                      <View style={styles.rewardLeft}>
                        <View style={[styles.rewardIcon, { backgroundColor: getTokenColor(reward.token, index) + '20' }]}>
                          <Text style={styles.rewardTokenText}>{reward.token}</Text>
                        </View>
                        <View style={styles.rewardInfo}>
                          <Text style={styles.rewardDescription}>{reward.description}</Text>
                          <Text style={styles.rewardType}>{reward.type.toUpperCase()}</Text>
                        </View>
                      </View>
                      <View style={styles.rewardRight}>
                        <Text style={styles.rewardAmount}>{formatPy(reward.amount)}</Text>
                        <Text style={styles.rewardAdaValue}>{formatAda(reward.adaValue)}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyRewards}>
                    <Ionicons name="list-outline" size={48} color="#D1D5DB" />
                    <Text style={styles.emptyRewardsText}>No airdrops yesterday</Text>
                  </View>
                )}
              </ScrollView>
              <View style={styles.totalAdaContainer}>
                <Text style={styles.totalAdaLabel}>Total ADA Value:</Text>
                <Text style={styles.totalAdaValue}>{formatAda(totalAda)}</Text>
              </View>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.viewPortfolioButton} onPress={onClose}>
              <Text style={styles.viewPortfolioText}>View Full Portfolio</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Helper function to get consistent colors for tokens
const getTokenColor = (token: string, index: number): string => {
  const colors = [
    '#3154A5', // Blue
    '#10B981', // Green
    '#F59E0B', // Yellow
    '#EF4444', // Red
    '#8B5CF6', // Purple
    '#06B6D4', // Cyan
    '#84CC16', // Lime
    '#F97316', // Orange
  ];
  
  if (token === 'Py') return '#3154A5';
  if (token === 'CO') return '#10B981';
  
  return colors[index % colors.length];
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: screenWidth * 0.9,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flexDirection: 'row',
    padding: 20,
  },
  chartContainer: {
    flex: 1,
    alignItems: 'center',
    paddingRight: 10,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyChart: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 200,
  },
  emptyChartText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
  },
  totalPyText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3154A5',
    marginTop: 8,
  },
  rewardsListContainer: {
    flex: 1,
    paddingLeft: 10,
  },
  rewardsListTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
  },
  rewardsList: {
    maxHeight: 200,
  },
  rewardItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 6,
  },
  rewardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rewardIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  rewardTokenText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#111827',
  },
  rewardInfo: {
    flex: 1,
  },
  rewardDescription: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  rewardType: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
  },
  rewardRight: {
    alignItems: 'flex-end',
  },
  rewardAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3154A5',
    marginBottom: 2,
  },
  rewardAdaValue: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '600',
  },
  emptyRewards: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 120,
  },
  emptyRewardsText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
  },
  totalAdaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  totalAdaLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  totalAdaValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  viewPortfolioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
  },
  viewPortfolioText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default DailyRewardsModal;
