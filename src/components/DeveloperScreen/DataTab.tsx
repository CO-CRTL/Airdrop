import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SnekBurnStatsCard from '../SnekBurnStatsCard';

const DataTab: React.FC = () => {
  const apiEndpoints = [
    {
      method: 'GET',
      endpoint: '/api/analytics/players',
      description: 'Get player connection data',
      rate: '10 ADA/month',
      example: 'GET /api/analytics/players?timeframe=7d&limit=100'
    },
    {
      method: 'GET',
      endpoint: '/api/analytics/activity',
      description: 'Get playing activity metrics and engagement data',
      rate: '10 ADA/month',
      example: 'GET /api/analytics/activity?timeframe=1d&metrics=active,engaged'
    },
    {
      method: 'GET',
      endpoint: '/api/analytics/widgets',
      description: 'Get widget usage statistics',
      rate: '15 ADA/month',
      example: 'GET /api/analytics/widgets?timeframe=1m&type=portfolio'
    },
    {
      method: 'GET',
      endpoint: '/api/analytics/revenue',
      description: 'Get revenue and transaction data',
      rate: '25 ADA/month',
      example: 'GET /api/analytics/revenue?timeframe=all&currency=USD'
    },
    {
      method: 'POST',
      endpoint: '/api/analytics/webhook',
      description: 'Set up real-time webhook notifications',
      rate: '20 ADA/month',
      example: 'POST /api/analytics/webhook -d {"url": "https://your-app.com/webhook"}'
    },
    {
      method: 'GET',
      endpoint: '/api/analytics/playing',
      description: 'Get playing activity and reward data',
      rate: '30 ADA/month',
      example: 'GET /api/analytics/playing?timeframe=7d&includeRewards=true'
    },
    {
      method: 'GET',
      endpoint: '/api/analytics/guilds',
      description: 'Get guild performance and member data',
      rate: '40 ADA/month',
      example: 'GET /api/analytics/guilds?timeframe=1m&includeMembers=true'
    }
  ];

  const pricingTiers = [
    { 
      tier: 'Hobby', 
      price: '25 ADA/month', 
      features: ['10,000 API calls', '5 GB storage', 'Basic analytics', 'Email support'],
      icon: 'star',
      color: '#10B981'
    },
    { 
      tier: 'Pro', 
      price: '100 ADA/month', 
      features: ['100,000 API calls', '50 GB storage', 'Advanced analytics', 'Webhooks', 'Priority support'],
      icon: 'diamond',
      color: '#3B82F6'
    },
    { 
      tier: 'Pay-as-You-Go', 
      price: '0.0000044 ADA/request', 
      features: ['No monthly commitment', 'Pay only for what you use', 'Unlimited potential', 'Full access to all features'],
      icon: 'flash',
      color: '#F59E0B'
    }
  ];

  const yearlyDiscounts = [
    { tier: 'Hobby', monthly: '25 ADA', yearly: '250 ADA', savings: '50 ADA' },
    { tier: 'Pro', monthly: '100 ADA', yearly: '1000 ADA', savings: '200 ADA' },
    { tier: 'Pay-as-You-Go', monthly: 'N/A', yearly: 'N/A', savings: 'No commitment' }
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Data Analytics API</Text>
      
      {/* SNEK Burn Statistics */}
      <SnekBurnStatsCard 
        style={styles.snekBurnCard}
        showDetails={true}
      />
      
      <View style={styles.apiInfoCard}>
        <View style={styles.adaBadge}>
          <Ionicons name="diamond" size={20} color="#FFD700" />
          <Text style={styles.adaBadgeText}>ADA PRICING</Text>
        </View>
        <Text style={styles.apiTitle}>API Pricing in ADA</Text>
        <Text style={styles.apiDescription}>
          Access platform analytics with ADA payments. 1000% markup from compute costs with revenue distribution!
        </Text>
        <Text style={styles.apiCost}>
          💰 Flexible pricing based on previous month's compute costs
        </Text>
        <Text style={styles.apiCost}>
          🔥 50% to SNEKBURN wallet, 50% to airdrop system
        </Text>
        <View style={styles.partnerNote}>
          <Text style={styles.partnerNoteText}>
            🔒 Developer access requires Active status + spending password
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Pricing Tiers</Text>
      <View style={styles.pricingContainer}>
        {pricingTiers.map((tier, index) => (
          <View key={index} style={styles.pricingTier}>
            <View style={styles.tierHeader}>
              <Ionicons name={tier.icon as any} size={24} color={tier.color} />
              <Text style={styles.tierName}>{tier.tier}</Text>
              <Text style={[styles.tierPrice, { color: tier.color }]}>{tier.price}</Text>
            </View>
            <View style={styles.tierFeatures}>
              {tier.features.map((feature, featureIndex) => (
                <Text key={featureIndex} style={styles.tierFeature}>• {feature}</Text>
              ))}
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Yearly Discounts</Text>
      <View style={styles.yearlyContainer}>
        {yearlyDiscounts.map((discount, index) => (
          <View key={index} style={styles.yearlyItem}>
            <Text style={styles.yearlyTier}>{discount.tier}</Text>
            <View style={styles.yearlyPricing}>
              <Text style={styles.yearlyMonthly}>Monthly: {discount.monthly}</Text>
              <Text style={styles.yearlyYearly}>Yearly: {discount.yearly}</Text>
              <Text style={styles.yearlySavings}>Save: {discount.savings}</Text>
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
  snekBurnCard: {
    marginBottom: 20,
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
  adaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8DC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  adaBadgeText: {
    color: '#B8860B',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  pricingContainer: {
    marginBottom: 20,
  },
  pricingTier: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tierName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
    flex: 1,
  },
  tierPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3154A5',
  },
  tierFeatures: {
    marginLeft: 32,
  },
  tierFeature: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  yearlyContainer: {
    marginBottom: 20,
  },
  yearlyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    marginBottom: 8,
  },
  yearlyTier: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  yearlyPricing: {
    alignItems: 'flex-end',
  },
  yearlyMonthly: {
    fontSize: 14,
    color: '#6B7280',
  },
  yearlyYearly: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  yearlySavings: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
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
