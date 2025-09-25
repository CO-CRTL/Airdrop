import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface MiningRewardsProps {
  reward: number;
  lastMined: Date | null;
  onViewHistory: () => void;
  onClaimRewards: () => void;
}

const MiningRewards: React.FC<MiningRewardsProps> = ({
  reward,
  lastMined,
  onViewHistory,
  onClaimRewards,
}) => {
  const formatReward = (amount: number) => {
    return amount.toFixed(4);
  };

  const formatLastMined = (date: Date | null) => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      return `${diffInMinutes} minutes ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours} hours ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays} days ago`;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mining Rewards</Text>
        <TouchableOpacity onPress={onViewHistory} style={styles.historyButton}>
          <Ionicons name="time-outline" size={20} color="#3154A5" />
          <Text style={styles.historyText}>History</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.rewardContainer}>
        <View style={styles.rewardInfo}>
          <View style={styles.rewardAmount}>
            <Text style={styles.rewardValue}>{formatReward(reward)}</Text>
            <Text style={styles.rewardUnit}>CO</Text>
          </View>
          <Text style={styles.rewardLabel}>Current Reward</Text>
        </View>

        <View style={styles.lastMinedInfo}>
          <Ionicons name="diamond-outline" size={16} color="#6B7280" />
          <Text style={styles.lastMinedText}>
            Last mined: {formatLastMined(lastMined)}
          </Text>
        </View>
      </View>

      {reward > 0 && (
        <TouchableOpacity style={styles.claimButton} onPress={onClaimRewards}>
          <Ionicons name="wallet-outline" size={20} color="#FFFFFF" />
          <Text style={styles.claimButtonText}>Claim Rewards</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  historyText: {
    fontSize: 14,
    color: '#3154A5',
    marginLeft: 4,
    fontWeight: '500',
  },
  rewardContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  rewardInfo: {
    alignItems: 'center',
    marginBottom: 12,
  },
  rewardAmount: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  rewardValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  rewardUnit: {
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 4,
  },
  rewardLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  lastMinedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lastMinedText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  claimButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  claimButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default MiningRewards;
