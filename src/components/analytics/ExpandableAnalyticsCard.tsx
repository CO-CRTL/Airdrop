/**
 * ExpandableAnalyticsCard - Analytics component with expandable data views
 * Shows minimal data by default, expands to show more details
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import UniversalComponentHeader from '../common/UniversalComponentHeader';

export type AnalyticsMetric = 
  | 'bazaar_volume'
  | 'bazaar_trades'
  | 'raid_completions'
  | 'user_activity'
  | 'predictions_created'
  | 'auctions_active'
  | 'custom';

export interface AnalyticsData {
  metric: AnalyticsMetric;
  current: number;
  change24h: number;
  change7d: number;
  historical?: Array<{ date: string; value: number }>;
  breakdown?: Record<string, number>;
  predictions?: Array<{ title: string; value: number }>;
}

interface ExpandableAnalyticsCardProps {
  title: string;
  data: AnalyticsData;
  size: 'smallest' | 'small' | 'medium' | 'large' | 'largest';
  dataLevel: 'minimal' | 'standard' | 'detailed' | 'full';
  onExpand?: () => void;
}

const ExpandableAnalyticsCard: React.FC<ExpandableAnalyticsCardProps> = ({
  title,
  data,
  size,
  dataLevel,
  onExpand,
}) => {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const handleExpand = () => {
    setExpanded(!expanded);
    onExpand?.();
  };

  const renderMinimal = () => (
    <View style={styles.minimalView}>
      <Text style={[styles.currentValue, { color: theme.colors.text }]}>
        {formatNumber(data.current)}
      </Text>
      <Text style={[styles.changeText, { color: getChangeColor(data.change24h) }]}>
        {data.change24h >= 0 ? '+' : ''}{data.change24h.toFixed(1)}%
      </Text>
    </View>
  );

  const renderStandard = () => (
    <View style={styles.standardView}>
      <Text style={[styles.currentValue, { color: theme.colors.text }]}>
        {formatNumber(data.current)}
      </Text>
      <View style={styles.changeRow}>
        <Text style={[styles.changeLabel, { color: theme.colors.textSecondary }]}>24h:</Text>
        <Text style={[styles.changeText, { color: getChangeColor(data.change24h) }]}>
          {data.change24h >= 0 ? '+' : ''}{data.change24h.toFixed(1)}%
        </Text>
      </View>
      <View style={styles.changeRow}>
        <Text style={[styles.changeLabel, { color: theme.colors.textSecondary }]}>7d:</Text>
        <Text style={[styles.changeText, { color: getChangeColor(data.change7d) }]}>
          {data.change7d >= 0 ? '+' : ''}{data.change7d.toFixed(1)}%
        </Text>
      </View>
    </View>
  );

  const renderDetailed = () => (
    <View style={styles.detailedView}>
      {renderStandard()}
      {data.breakdown && (
        <View style={styles.breakdown}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Breakdown</Text>
          {Object.entries(data.breakdown).map(([key, value]) => (
            <View key={key} style={styles.breakdownRow}>
              <Text style={[styles.breakdownKey, { color: theme.colors.textSecondary }]}>
                {key}:
              </Text>
              <Text style={[styles.breakdownValue, { color: theme.colors.text }]}>
                {formatNumber(value)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const renderFull = () => (
    <View style={styles.fullView}>
      {renderDetailed()}
      {data.historical && data.historical.length > 0 && (
        <View style={styles.historical}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>History</Text>
          {data.historical.slice(-5).map((item, index) => (
            <View key={index} style={styles.historicalRow}>
              <Text style={[styles.historicalDate, { color: theme.colors.textSecondary }]}>
                {item.date}
              </Text>
              <Text style={[styles.historicalValue, { color: theme.colors.text }]}>
                {formatNumber(item.value)}
              </Text>
            </View>
          ))}
        </View>
      )}
      {data.predictions && data.predictions.length > 0 && (
        <View style={styles.predictions}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Predictions</Text>
          {data.predictions.map((pred, index) => (
            <View key={index} style={styles.predictionRow}>
              <Text style={[styles.predictionTitle, { color: theme.colors.text }]}>
                {pred.title}
              </Text>
              <Text style={[styles.predictionValue, { color: theme.colors.text }]}>
                {formatNumber(pred.value)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const getChangeColor = (change: number): string => {
    if (change > 0) return '#10b981'; // green
    if (change < 0) return '#ef4444'; // red
    return theme.colors.textSecondary;
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toFixed(2);
  };

  const renderContent = () => {
    if (expanded || dataLevel === 'full') {
      return renderFull();
    }
    switch (dataLevel) {
      case 'minimal':
        return renderMinimal();
      case 'standard':
        return renderStandard();
      case 'detailed':
        return renderDetailed();
      default:
        return renderStandard();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <UniversalComponentHeader
        title={title}
        itemId={`analytics_${data.metric}`}
        itemType="custom"
        metadata={{
          metric: data.metric,
          current: data.current,
          change24h: data.change24h,
        }}
        showActions={[true, true, true, true, true, true, true, true]}
      />
      <View style={styles.header}>
        {(dataLevel !== 'full' || expanded) && (
          <TouchableOpacity onPress={handleExpand} style={styles.expandButton}>
            <Ionicons
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={theme.colors.primary}
            />
          </TouchableOpacity>
        )}
      </View>
      {renderContent()}
      {expanded && (
        <TouchableOpacity
          style={[styles.drillDownButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => {
            // Navigate to temp display for full analytics
            console.log('Drill down to temp display');
          }}
        >
          <Text style={styles.drillDownText}>View Full Analytics</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    margin: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  expandButton: {
    padding: 4,
  },
  minimalView: {
    alignItems: 'center',
  },
  currentValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  changeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  standardView: {
    gap: 8,
  },
  changeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  changeLabel: {
    fontSize: 12,
  },
  detailedView: {
    gap: 12,
  },
  breakdown: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  breakdownKey: {
    fontSize: 12,
  },
  breakdownValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  fullView: {
    gap: 16,
  },
  historical: {
    marginTop: 8,
  },
  historicalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  historicalDate: {
    fontSize: 12,
  },
  historicalValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  predictions: {
    marginTop: 8,
  },
  predictionRow: {
    marginBottom: 8,
  },
  predictionTitle: {
    fontSize: 12,
    marginBottom: 2,
  },
  predictionValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  drillDownButton: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  drillDownText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ExpandableAnalyticsCard;

