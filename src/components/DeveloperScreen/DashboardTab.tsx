import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DiscordAnalyticsService from '../../services/DiscordAnalyticsService';

const DashboardTab: React.FC = () => {
  const [timeframe, setTimeframe] = useState<'1d' | '7d' | '1m' | 'all'>('1d');
  const analyticsService = DiscordAnalyticsService.getInstance();

  const analyticsData = analyticsService.getAnalyticsData(timeframe);
  const costBreakdown = analyticsService.getCostBreakdown('current_user', timeframe);

  const timeframes = [
    { id: '1d', label: '1D' },
    { id: '7d', label: '7D' },
    { id: '1m', label: '1M' },
    { id: 'all', label: 'ALL' }
  ];

  const metrics = [
    {
      title: 'Players Connected',
      value: analyticsData?.playersConnected || 0,
      change: '+12%',
      changeColor: '#34C759',
      icon: 'people'
    },
    {
      title: 'Players Active',
      value: analyticsData?.playersActive || 0,
      change: '+8%',
      changeColor: '#34C759',
      icon: 'pulse'
    },
    {
      title: 'Widget Usage',
      value: analyticsData?.widgetUsage || 0,
      change: '+15%',
      changeColor: '#34C759',
      icon: 'grid'
    },
    {
      title: 'API Calls',
      value: analyticsData?.apiCalls || 0,
      change: '+5%',
      changeColor: '#34C759',
      icon: 'call'
    }
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Analytics Dashboard</Text>
      
      <View style={styles.timeframeContainer}>
        {timeframes.map((period) => (
          <TouchableOpacity
            key={period.id}
            style={[
              styles.timeframeButton,
              timeframe === period.id && styles.timeframeButtonActive
            ]}
            onPress={() => setTimeframe(period.id as any)}
          >
            <Text style={[
              styles.timeframeText,
              timeframe === period.id && styles.timeframeTextActive
            ]}>
              {period.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.updateNote}>
        📅 Updates once a day at 00:00 UTC
      </Text>

      <View style={styles.metricsContainer}>
        {metrics.map((metric, index) => (
          <View key={index} style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Ionicons name={metric.icon as any} size={20} color="#007AFF" />
              <Text style={styles.metricTitle}>{metric.title}</Text>
            </View>
            <Text style={styles.metricValue}>{metric.value.toLocaleString()}</Text>
            <Text style={[styles.metricChange, { color: metric.changeColor }]}>
              {metric.change} from last period
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.costContainer}>
        <Text style={styles.costTitle}>Cost Breakdown</Text>
        <View style={styles.costCard}>
          <View style={styles.costRow}>
            <Text style={styles.costLabel}>Total Cost</Text>
            <Text style={styles.costValue}>$0.00</Text>
          </View>
          <View style={styles.costRow}>
            <Text style={styles.costLabel}>API Calls</Text>
            <Text style={styles.costValue}>FREE</Text>
          </View>
          <View style={styles.costRow}>
            <Text style={styles.costLabel}>Data Storage</Text>
            <Text style={styles.costValue}>FREE</Text>
          </View>
          <View style={styles.costRow}>
            <Text style={styles.costLabel}>Real-time Updates</Text>
            <Text style={styles.costValue}>FREE</Text>
          </View>
        </View>
      </View>

      <View style={styles.apiKeySection}>
        <Text style={styles.apiKeyTitle}>Your API Key</Text>
        <View style={styles.apiKeyContainer}>
          <Text style={styles.apiKeyText}>sk_live_1234567890abcdef...</Text>
          <TouchableOpacity style={styles.apiKeyCopy}>
            <Ionicons name="copy" size={16} color="#007AFF" />
          </TouchableOpacity>
        </View>
        <Text style={styles.apiKeyNote}>
          Keep your API key secure and never share it publicly
        </Text>
      </View>

      <View style={styles.usageContainer}>
        <Text style={styles.usageTitle}>Usage This Period</Text>
        <View style={styles.usageStats}>
          <View style={styles.usageItem}>
            <Text style={styles.usageLabel}>API Calls</Text>
            <Text style={styles.usageValue}>2,341 / 100,000</Text>
            <View style={styles.usageBar}>
              <View style={[styles.usageBarFill, { width: '2.3%' }]} />
            </View>
          </View>
          <View style={styles.usageItem}>
            <Text style={styles.usageLabel}>Storage</Text>
            <Text style={styles.usageValue}>1.2 GB / 10 GB</Text>
            <View style={styles.usageBar}>
              <View style={[styles.usageBarFill, { width: '12%' }]} />
            </View>
          </View>
          <View style={styles.usageItem}>
            <Text style={styles.usageLabel}>Updates</Text>
            <Text style={styles.usageValue}>156 / 10,000</Text>
            <View style={styles.usageBar}>
              <View style={[styles.usageBarFill, { width: '1.6%' }]} />
            </View>
          </View>
        </View>
      </View>

      <View style={styles.returnNote}>
        <Ionicons name="information-circle" size={16} color="#FF9500" />
        <Text style={styles.returnNoteText}>
          Remember: Players must return to the application to receive Buffs and Benefits
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  timeframeContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timeframeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginHorizontal: 2,
    backgroundColor: '#FFF',
    alignItems: 'center',
  },
  timeframeButtonActive: {
    backgroundColor: '#007AFF',
  },
  timeframeText: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  timeframeTextActive: {
    color: '#FFF',
  },
  updateNote: {
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'center',
    marginBottom: 24,
  },
  metricsContainer: {
    marginBottom: 24,
  },
  metricCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricTitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginLeft: 8,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  metricChange: {
    fontSize: 12,
    fontWeight: '500',
  },
  costContainer: {
    marginBottom: 24,
  },
  costTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  costCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  costLabel: {
    fontSize: 14,
    color: '#000',
  },
  costValue: {
    fontSize: 14,
    color: '#34C759',
    fontWeight: '600',
  },
  apiKeySection: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  apiKeyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  apiKeyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 6,
    padding: 12,
    marginBottom: 8,
  },
  apiKeyText: {
    flex: 1,
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'monospace',
  },
  apiKeyCopy: {
    padding: 4,
  },
  apiKeyNote: {
    fontSize: 12,
    color: '#8E8E93',
  },
  usageContainer: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  usageTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  usageStats: {
    gap: 16,
  },
  usageItem: {
    marginBottom: 12,
  },
  usageLabel: {
    fontSize: 14,
    color: '#000',
    marginBottom: 4,
  },
  usageValue: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 8,
  },
  usageBar: {
    height: 4,
    backgroundColor: '#F0F0F0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  usageBarFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  returnNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
  },
  returnNoteText: {
    fontSize: 12,
    color: '#E65100',
    marginLeft: 8,
    flex: 1,
  },
});

export default DashboardTab;
