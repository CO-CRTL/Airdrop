import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ProfileTopStatsProps {
  stats: {
    totalPy: number;
    totalCoins?: number;
    friends?: number;
    totalAirdrops: number;
    adaValue?: number;
    isStaked?: boolean;
  };
}

const ProfileTopStats: React.FC<ProfileTopStatsProps> = ({ stats }) => {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const formatADA = (ada: number): string => {
    if (ada >= 1000000) {
      return (ada / 1000000).toFixed(1) + 'M';
    } else if (ada >= 1000) {
      return (ada / 1000).toFixed(1) + 'K';
    }
    return ada.toFixed(2);
  };

  const topStats = [
    {
      icon: 'wallet-outline',
      label: 'Py',
      value: stats.totalPy.toFixed(2),
      color: '#3154A5',
    },
    {
      icon: 'coin-outline',
      label: 'Coins',
      value: (stats.totalCoins ?? 0).toString(),
      color: '#F59E0B',
    },
    {
      icon: 'people-outline',
      label: 'Friends',
      value: (stats.friends ?? 0).toString(),
      color: '#8B5CF6',
    },
    {
      icon: 'gift-outline',
      label: 'Airdrops',
      value: stats.totalAirdrops.toString(),
      color: '#10B981',
    },
    {
      icon: 'diamond-outline',
      label: stats.isStaked ? 'Staked' : 'Unstaked',
      value: formatADA(stats.adaValue ?? 0),
      color: stats.isStaked ? '#10B981' : '#EF4444',
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.statsGrid}>
        {topStats.map((stat, index) => (
          <View key={index} style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: `${stat.color}20` }]}>
              <Ionicons name={stat.icon as any} size={20} color={stat.color} />
            </View>
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default ProfileTopStats;
