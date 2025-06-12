import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Card from './Card';

interface StatItemProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
}

interface StatsCardProps {
  title: string;
  stats: StatItemProps[];
  style?: ViewStyle;
}

const StatItem: React.FC<StatItemProps> = ({ label, value, icon }) => {
  return (
    <View style={styles.statItem}>
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
};

const StatsCard: React.FC<StatsCardProps> = ({ title, stats, style }) => {
  return (
    <Card title={title} style={{ ...styles.card, ...style }}>
      <View style={styles.statsContainer}>
        {stats.map((stat, index) => (
          <StatItem
            key={`stat-${index}`}
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
          />
        ))}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginVertical: 8,
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  iconContainer: {
    marginRight: 12,
  },
  statContent: {
    flex: 1,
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
  },
});

export default StatsCard; 