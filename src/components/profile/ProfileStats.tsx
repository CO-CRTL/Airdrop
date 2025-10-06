import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ProfileStatsProps {
  stats: {
    totalPy: number;
    totalSteps: number;
    totalClicks: number;
    totalAirdrops: number;
    connectedPlays?: number;
    activePlays?: number;
    chainDays?: number;
    chainPy?: number;
    longestStreak: number;
  };
  onViewDetailedStats: () => void;
}

const ProfileStats: React.FC<ProfileStatsProps> = ({
  stats,
  onViewDetailedStats,
}) => {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const statItems = [
    {
      icon: 'wallet-outline',
      label: 'Total Py',
      value: stats.totalPy.toFixed(2),
      color: '#3154A5',
    },
    {
      icon: 'link-outline',
      label: 'Chain (days)',
      value: (stats.chainDays ?? 0).toString(),
      color: '#0EA5E9',
    },
    {
      icon: 'cash-outline',
      label: 'Py Roll-over',
      value: (stats.chainPy ?? 0).toFixed ? (stats.chainPy as number).toFixed(2) : String(stats.chainPy ?? 0),
      color: '#22C55E',
    },
    {
      icon: 'footsteps-outline',
      label: 'Total Steps',
      value: formatNumber(stats.totalSteps),
      color: '#10B981',
    },
    {
      icon: 'finger-print-outline',
      label: 'Total Clicks',
      value: formatNumber(stats.totalClicks),
      color: '#8B5CF6',
    },
    {
      icon: 'gift-outline',
      label: 'Airdrops',
      value: stats.totalAirdrops.toString(),
      color: '#F59E0B',
    },
    {
      icon: 'power-outline',
      label: 'Connected Plays',
      value: (stats.connectedPlays ?? 0).toString(),
      color: '#EF4444',
    },
    {
      icon: 'flash-outline',
      label: 'Active Plays',
      value: (stats.activePlays ?? 0).toString(),
      color: '#F59E0B',
    },
    {
      icon: 'flame-outline',
      label: 'Longest Streak',
      value: stats.longestStreak.toString(),
      color: '#F97316',
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Stats</Text>
        <TouchableOpacity onPress={onViewDetailedStats} style={styles.viewAllButton}>
          <Text style={styles.viewAllText}>View All</Text>
          <Ionicons name="chevron-forward" size={16} color="#3154A5" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        {statItems.map((item, index) => (
          <View key={index} style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: `${item.color}20` }]}>
              <Ionicons name={item.icon as any} size={20} color={item.color} />
            </View>
            <Text style={styles.statValue}>{item.value}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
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
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    color: '#3154A5',
    marginRight: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '30%',
    alignItems: 'center',
    marginBottom: 16,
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
    fontSize: 16,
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

export default ProfileStats;
