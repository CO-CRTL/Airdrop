import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface MiningStatsProps {
  stats: {
    totalMined: number;
    todayMined: number;
    streak: number;
    lastMined?: Date;
    averagePerDay: number;
    totalSessions: number;
  };
}

const MiningStats: React.FC<MiningStatsProps> = ({ stats }) => {
  const formatTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  const statItems = [
    {
      icon: 'diamond' as const,
      label: 'Total Mined',
      value: stats.totalMined.toFixed(2),
      unit: 'CO',
      color: '#3154A5',
    },
    {
      icon: 'today' as const,
      label: 'Today',
      value: stats.todayMined.toFixed(2),
      unit: 'CO',
      color: '#10B981',
    },
    {
      icon: 'flame' as const,
      label: 'Streak',
      value: stats.streak.toString(),
      unit: 'days',
      color: '#F59E0B',
    },
    {
      icon: 'trending-up' as const,
      label: 'Daily Avg',
      value: stats.averagePerDay.toFixed(2),
      unit: 'CO',
      color: '#8B5CF6',
    },
    {
      icon: 'time' as const,
      label: 'Sessions',
      value: stats.totalSessions.toString(),
      unit: 'total',
      color: '#EF4444',
    },
    {
      icon: 'clock' as const,
      label: 'Last Mined',
      value: stats.lastMined ? formatTimeAgo(stats.lastMined) : 'Never',
      unit: '',
      color: '#6B7280',
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mining Statistics</Text>
      
      <View style={styles.statsGrid}>
        {statItems.map((item, index) => (
          <View key={index} style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: `${item.color}20` }]}>
              <Ionicons name={item.icon} size={20} color={item.color} />
            </View>
            <Text style={styles.statValue}>{item.value}</Text>
            <Text style={styles.statUnit}>{item.unit}</Text>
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
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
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
  statUnit: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default MiningStats;
