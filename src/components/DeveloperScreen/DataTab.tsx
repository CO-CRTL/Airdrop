import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const DataTab: React.FC = () => {
  const apiEndpoints = [
    {
      method: 'GET',
      endpoint: '/api/analytics/players',
      description: 'Get player connection data',
      rate: 'FREE',
      example: 'GET /api/analytics/players?timeframe=7d&limit=100'
    },
    {
      method: 'GET',
      endpoint: '/api/analytics/activity',
      description: 'Get activity metrics and engagement data',
      rate: 'FREE',
      example: 'GET /api/analytics/activity?timeframe=1d&metrics=active,engaged'
    },
    {
      method: 'GET',
      endpoint: '/api/analytics/widgets',
      description: 'Get widget usage statistics',
      rate: 'FREE',
      example: 'GET /api/analytics/widgets?timeframe=1m&type=portfolio'
    },
    {
      method: 'GET',
      endpoint: '/api/analytics/revenue',
      description: 'Get revenue and transaction data',
      rate: 'FREE',
      example: 'GET /api/analytics/revenue?timeframe=all&currency=USD'
    },
    {
      method: 'POST',
      endpoint: '/api/analytics/webhook',
      description: 'Set up real-time webhook notifications',
      rate: 'FREE',
      example: 'POST /api/analytics/webhook -d {"url": "https://your-app.com/webhook"}'
    }
  ];

  const freeTierLimits = [
    { feature: 'API Calls', limit: '100,000 per month', icon: 'call' },
    { feature: 'Data Storage', limit: '10 GB per month', icon: 'cloud' },
    { feature: 'Real-time Updates', limit: '10,000 per month', icon: 'refresh' },
    { feature: 'Rate Limit', limit: '1,000 requests per hour', icon: 'speedometer' }
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Data Analytics API</Text>
      
      <View style={styles.apiInfoCard}>
        <View style={styles.freeBadge}>
          <Ionicons name="checkmark-circle" size={20} color="#34C759" />
          <Text style={styles.freeBadgeText}>100% FREE</Text>
        </View>
        <Text style={styles.apiTitle}>API Starting Rates</Text>
        <Text style={styles.apiDescription}>
          Access all platform analytics for your own platform via API
        </Text>
        <Text style={styles.apiCost}>
          🎉 Completely free with generous limits
        </Text>
        <Text style={styles.apiCost}>
          📊 No hidden fees or usage charges
        </Text>
        <View style={styles.partnerNote}>
          <Text style={styles.partnerNoteText}>
            🐍 Reach out through a Discord SNEK ticket for higher rates and listed as a partner
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Free Tier Limits</Text>
      <View style={styles.limitsContainer}>
        {freeTierLimits.map((limit, index) => (
          <View key={index} style={styles.limitItem}>
            <Ionicons name={limit.icon as any} size={20} color="#007AFF" />
            <View style={styles.limitInfo}>
              <Text style={styles.limitFeature}>{limit.feature}</Text>
              <Text style={styles.limitValue}>{limit.limit}</Text>
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>API Endpoints</Text>
      <View style={styles.endpointList}>
        {apiEndpoints.map((endpoint, index) => (
          <View key={index} style={styles.endpointItem}>
            <View style={styles.endpointHeader}>
              <Text style={styles.endpointMethod}>{endpoint.method}</Text>
              <Text style={styles.endpointUrl}>{endpoint.endpoint}</Text>
              <View style={styles.freeRate}>
                <Text style={styles.freeRateText}>{endpoint.rate}</Text>
              </View>
            </View>
            <Text style={styles.endpointDesc}>{endpoint.description}</Text>
            <Text style={styles.endpointExample}>{endpoint.example}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Getting Started</Text>
      <View style={styles.stepsContainer}>
        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>1</Text>
          </View>
          <Text style={styles.stepText}>Generate your free API key</Text>
        </View>
        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>2</Text>
          </View>
          <Text style={styles.stepText}>Make your first API call</Text>
        </View>
        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>3</Text>
          </View>
          <Text style={styles.stepText}>Integrate with your application</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.apiKeyButton}>
        <Ionicons name="key" size={16} color="#007AFF" />
        <Text style={styles.apiKeyButtonText}>Generate Free API Key</Text>
      </TouchableOpacity>

      <View style={styles.supportContainer}>
        <Text style={styles.supportTitle}>Need Help?</Text>
        <Text style={styles.supportText}>
          • Complete documentation available
        </Text>
        <Text style={styles.supportText}>
          • Code examples for all major languages
        </Text>
        <Text style={styles.supportText}>
          • Community support in SNEK Discord
        </Text>
        <Text style={styles.supportText}>
          • Direct email support for developers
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
  apiInfoCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#34C759',
  },
  freeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  freeBadgeText: {
    color: '#34C759',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  apiTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  apiDescription: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 12,
    lineHeight: 20,
  },
  apiCost: {
    fontSize: 14,
    color: '#34C759',
    marginBottom: 4,
    fontWeight: '500',
  },
  partnerNote: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  partnerNoteText: {
    fontSize: 12,
    color: '#1976D2',
    textAlign: 'center',
    fontWeight: '500',
  },
  limitsContainer: {
    marginBottom: 24,
  },
  limitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  limitInfo: {
    marginLeft: 12,
    flex: 1,
  },
  limitFeature: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
  },
  limitValue: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  endpointList: {
    marginBottom: 24,
  },
  endpointItem: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  endpointHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  endpointMethod: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 12,
  },
  endpointUrl: {
    fontSize: 14,
    color: '#000',
    flex: 1,
    fontFamily: 'monospace',
  },
  freeRate: {
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  freeRateText: {
    fontSize: 12,
    color: '#34C759',
    fontWeight: '600',
  },
  endpointDesc: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 8,
  },
  endpointExample: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'monospace',
    backgroundColor: '#F8F9FA',
    padding: 8,
    borderRadius: 4,
  },
  stepsContainer: {
    marginBottom: 24,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  stepText: {
    fontSize: 14,
    color: '#000',
    flex: 1,
  },
  apiKeyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  apiKeyButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  supportContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 16,
  },
  supportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  supportText: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 4,
  },
});

export default DataTab;
