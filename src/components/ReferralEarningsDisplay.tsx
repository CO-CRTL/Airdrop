/**
 * Referral Earnings Display Component
 * Shows transparent referral earnings breakdown
 * Displays exactly how much made from referrals
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

interface ReferralEarning {
  providerId: string;
  providerName: string;
  category: string;
  referralCode: string;
  signedUpAt: string;
  commissionEarned: number;
  commissionRate: number;
  monthlySpend?: number;
  totalEarnings: number;
}

interface ReferralEarningsStats {
  totalEarnings: number;
  totalReferrals: number;
  byCategory: Record<string, {
    earnings: number;
    count: number;
  }>;
  byProvider: Record<string, {
    earnings: number;
    count: number;
  }>;
  recentEarnings: ReferralEarning[];
}

const ReferralEarningsDisplay: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [stats, setStats] = useState<ReferralEarningsStats>({
    totalEarnings: 0,
    totalReferrals: 0,
    byCategory: {},
    byProvider: {},
    recentEarnings: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'all' | 'month' | 'week'>('all');

  useEffect(() => {
    if (user?.userId) {
      loadReferralEarnings();
    }
  }, [user?.userId, selectedPeriod]);

  const loadReferralEarnings = async () => {
    try {
      setLoading(true);
      
      // Fetch all referral records for this user
      const referrals = await client.models.ProviderReferral.list({
        filter: {
          userId: { eq: user?.userId },
        },
        limit: 1000,
      });

      // Calculate earnings
      const earnings: ReferralEarning[] = [];
      const byCategory: Record<string, { earnings: number; count: number }> = {};
      const byProvider: Record<string, { earnings: number; count: number }> = {};

      let totalEarnings = 0;

      referrals.data?.forEach((referral) => {
        const commissionEarned = referral.commissionEarned || 0;
        const commissionRate = referral.commissionRate || 0;
        const monthlySpend = referral.monthlySpend || 0;
        
        // Calculate total earnings (commission earned + potential from monthly spend)
        const totalEarning = commissionEarned + (monthlySpend * commissionRate);

        totalEarnings += totalEarning;

        // Get provider name from ReferralRedirectService
        const ReferralRedirectService = require('../services/ReferralRedirectService').default;
        const referralService = ReferralRedirectService.getInstance();
        const referralLink = referralService.getReferralLink(referral.providerId);

        const providerName = referralLink?.name || referral.providerId;
        const category = referralLink?.category || 'other';

        earnings.push({
          providerId: referral.providerId,
          providerName,
          category,
          referralCode: referral.referralCode || '',
          signedUpAt: referral.signedUpAt,
          commissionEarned,
          commissionRate,
          monthlySpend,
          totalEarnings: totalEarning,
        });

        // Aggregate by category
        if (!byCategory[category]) {
          byCategory[category] = { earnings: 0, count: 0 };
        }
        byCategory[category].earnings += totalEarning;
        byCategory[category].count += 1;

        // Aggregate by provider
        if (!byProvider[referral.providerId]) {
          byProvider[referral.providerId] = { earnings: 0, count: 0 };
        }
        byProvider[referral.providerId].earnings += totalEarning;
        byProvider[referral.providerId].count += 1;
      });

      // Filter by period
      const now = new Date();
      const filteredEarnings = earnings.filter((earning) => {
        const signedUpAt = new Date(earning.signedUpAt);
        switch (selectedPeriod) {
          case 'month':
            return now.getTime() - signedUpAt.getTime() <= 30 * 24 * 60 * 60 * 1000;
          case 'week':
            return now.getTime() - signedUpAt.getTime() <= 7 * 24 * 60 * 60 * 1000;
          default:
            return true;
        }
      });

      setStats({
        totalEarnings,
        totalReferrals: referrals.data?.length || 0,
        byCategory,
        byProvider,
        recentEarnings: filteredEarnings.sort((a, b) => 
          new Date(b.signedUpAt).getTime() - new Date(a.signedUpAt).getTime()
        ),
      });
    } catch (error) {
      console.error('Error loading referral earnings:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadReferralEarnings();
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      'exchange': 'swap-horizontal',
      'cloud': 'cloud',
      'shopping': 'bag',
      'payment': 'card',
      'education': 'school',
      'gaming': 'game-controller',
      'travel': 'airplane',
      'insurance': 'shield',
      'trading': 'trending-up',
      'telecom': 'phone-portrait',
    };
    return icons[category] || 'link';
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Referral Earnings
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Transparent breakdown of all referral earnings
        </Text>
      </View>

      {/* Total Earnings Card */}
      <View style={[styles.totalCard, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.totalRow}>
          <View>
            <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>
              Total Earnings
            </Text>
            <Text style={[styles.totalAmount, { color: theme.colors.primary }]}>
              {formatCurrency(stats.totalEarnings)}
            </Text>
          </View>
          <View style={styles.totalBadge}>
            <Text style={styles.totalCount}>{stats.totalReferrals}</Text>
            <Text style={[styles.totalCountLabel, { color: theme.colors.textSecondary }]}>
              Referrals
            </Text>
          </View>
        </View>
      </View>

      {/* Period Filter */}
      <View style={[styles.filterContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedPeriod === 'all' && [styles.filterButtonActive, { backgroundColor: theme.colors.primary }]
          ]}
          onPress={() => setSelectedPeriod('all')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedPeriod === 'all' && styles.filterButtonTextActive,
            { color: selectedPeriod === 'all' ? '#FFFFFF' : theme.colors.text }
          ]}>
            All Time
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedPeriod === 'month' && [styles.filterButtonActive, { backgroundColor: theme.colors.primary }]
          ]}
          onPress={() => setSelectedPeriod('month')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedPeriod === 'month' && styles.filterButtonTextActive,
            { color: selectedPeriod === 'month' ? '#FFFFFF' : theme.colors.text }
          ]}>
            This Month
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedPeriod === 'week' && [styles.filterButtonActive, { backgroundColor: theme.colors.primary }]
          ]}
          onPress={() => setSelectedPeriod('week')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedPeriod === 'week' && styles.filterButtonTextActive,
            { color: selectedPeriod === 'week' ? '#FFFFFF' : theme.colors.text }
          ]}>
            This Week
          </Text>
        </TouchableOpacity>
      </View>

      {/* Earnings by Category */}
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Earnings by Category
        </Text>
        {Object.entries(stats.byCategory).map(([category, data]) => (
          <View key={category} style={[styles.categoryRow, { borderBottomColor: theme.colors.border }]}>
            <View style={styles.categoryIconContainer}>
              <Ionicons 
                name={getCategoryIcon(category) as any} 
                size={24} 
                color={theme.colors.primary} 
              />
            </View>
            <View style={styles.categoryInfo}>
              <Text style={[styles.categoryName, { color: theme.colors.text }]}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </Text>
              <Text style={[styles.categorySubtext, { color: theme.colors.textSecondary }]}>
                {data.count} referrals
              </Text>
            </View>
            <Text style={[styles.categoryAmount, { color: theme.colors.primary }]}>
              {formatCurrency(data.earnings)}
            </Text>
          </View>
        ))}
      </View>

      {/* Recent Earnings */}
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Recent Referrals
        </Text>
        {stats.recentEarnings.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No referrals yet. Start sharing to earn!
          </Text>
        ) : (
          stats.recentEarnings.map((earning, index) => (
            <View key={index} style={[styles.earningRow, { borderBottomColor: theme.colors.border }]}>
              <View style={styles.earningInfo}>
                <Text style={[styles.earningProvider, { color: theme.colors.text }]}>
                  {earning.providerName}
                </Text>
                <Text style={[styles.earningDate, { color: theme.colors.textSecondary }]}>
                  {formatDate(earning.signedUpAt)}
                </Text>
                {earning.commissionRate > 0 && (
                  <Text style={[styles.earningRate, { color: theme.colors.textSecondary }]}>
                    {earning.commissionRate * 100}% commission
                  </Text>
                )}
              </View>
              <Text style={[styles.earningAmount, { color: theme.colors.primary }]}>
                {formatCurrency(earning.totalEarnings)}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Transparency Note */}
      <View style={[styles.transparencyNote, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
        <Text style={[styles.transparencyText, { color: theme.colors.textSecondary }]}>
          All referral earnings are tracked transparently. Commission rates and earnings are displayed exactly as received from partner providers.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  totalCard: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: '700',
  },
  totalBadge: {
    alignItems: 'center',
  },
  totalCount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#10B981',
  },
  totalCountLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  filterButtonActive: {
    borderColor: 'transparent',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  section: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  categoryIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  categorySubtext: {
    fontSize: 12,
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  earningRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  earningInfo: {
    flex: 1,
  },
  earningProvider: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  earningDate: {
    fontSize: 12,
    marginBottom: 2,
  },
  earningRate: {
    fontSize: 12,
  },
  earningAmount: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 32,
    fontSize: 14,
  },
  transparencyNote: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  transparencyText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});

export default ReferralEarningsDisplay;

