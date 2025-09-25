import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import { ProgressBar } from '../ProgressBar';

interface RateBreakdown {
  baseRate: number;
  circleOfTrust: number;
  bonds: number;
  walletConnection: number;
  dailyStreak: number;
  steps: number;
  clicks: number;
  onlineStatus: number;
  total: number;
}

interface RateBreakdownCardProps {
  breakdown: RateBreakdown | null;
  onViewDetails: (component: string) => void;
}

const RateBreakdownCard: React.FC<RateBreakdownCardProps> = ({
  breakdown,
  onViewDetails,
}) => {
  if (!breakdown) {
    return (
      <Card title="Rate Breakdown">
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading rate breakdown...</Text>
        </View>
      </Card>
    );
  }

  const formatRate = (rate: number) => {
    return rate.toFixed(1);
  };

  const getRateColor = (rate: number) => {
    if (rate > 0) return '#10B981';
    if (rate < 0) return '#EF4444';
    return '#6B7280';
  };

  const getRateIcon = (component: string) => {
    switch (component) {
      case 'baseRate': return 'diamond-outline';
      case 'circleOfTrust': return 'people-outline';
      case 'bonds': return 'git-merge-outline';
      case 'walletConnection': return 'wallet-outline';
      case 'dailyStreak': return 'flame-outline';
      case 'steps': return 'walk-outline';
      case 'clicks': return 'hand-left-outline';
      case 'onlineStatus': return 'wifi-outline';
      default: return 'ellipse-outline';
    }
  };

  const getComponentName = (component: string) => {
    switch (component) {
      case 'baseRate': return 'Base Rate';
      case 'circleOfTrust': return 'Circle of Trust';
      case 'bonds': return 'Bonds';
      case 'walletConnection': return 'Wallet Connection';
      case 'dailyStreak': return 'Daily Streak';
      case 'steps': return 'Steps';
      case 'clicks': return 'Clicks';
      case 'onlineStatus': return 'Online Status';
      default: return component;
    }
  };

  const rateComponents = [
    { key: 'baseRate', value: breakdown.baseRate, isBase: true },
    { key: 'circleOfTrust', value: breakdown.circleOfTrust },
    { key: 'bonds', value: breakdown.bonds },
    { key: 'walletConnection', value: breakdown.walletConnection },
    { key: 'dailyStreak', value: breakdown.dailyStreak },
    { key: 'steps', value: breakdown.steps },
    { key: 'clicks', value: breakdown.clicks },
    { key: 'onlineStatus', value: breakdown.onlineStatus },
  ];

  return (
    <Card title="Rate Breakdown">
      <View style={styles.container}>
        {/* Total Rate Display */}
        <View style={styles.totalRateContainer}>
          <Text style={styles.totalRateLabel}>Total Mining Rate</Text>
          <Text style={styles.totalRateValue}>
            {formatRate(breakdown.total)} CO/hour
          </Text>
        </View>

        {/* Rate Components */}
        <View style={styles.componentsList}>
          {rateComponents.map((component) => (
            <TouchableOpacity
              key={component.key}
              style={styles.componentItem}
              onPress={() => onViewDetails(component.key)}
            >
              <View style={styles.componentInfo}>
                <View style={styles.componentIcon}>
                  <Ionicons
                    name={getRateIcon(component.key) as any}
                    size={20}
                    color={getRateColor(component.value)}
                  />
                </View>
                <View style={styles.componentDetails}>
                  <Text style={styles.componentName}>
                    {getComponentName(component.key)}
                    {component.isBase && ' (Base)'}
                  </Text>
                  <Text style={[
                    styles.componentRate,
                    { color: getRateColor(component.value) }
                  ]}>
                    {component.value > 0 ? '+' : ''}{formatRate(component.value)} CO/h
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#6B7280" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <Text style={styles.progressLabel}>Rate Efficiency</Text>
          <ProgressBar
            current={Math.min(breakdown.total, 1000)} // Assuming 1000 is max rate
            max={1000}
            progressColor="#3154A5"
            showPercentage={false}
          />
          <Text style={styles.progressText}>
            {Math.round((breakdown.total / 1000) * 100)}% of maximum potential
          </Text>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    // Container styles
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  totalRateContainer: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  totalRateLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  totalRateValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  componentsList: {
    marginBottom: 24,
  },
  componentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  componentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  componentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  componentDetails: {
    flex: 1,
  },
  componentName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 2,
  },
  componentRate: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressContainer: {
    marginTop: 16,
  },
  progressLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
});

export default RateBreakdownCard;
