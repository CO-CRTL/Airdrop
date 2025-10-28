import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import MarketingService, { MarketingCategory, AdOpportunity, MarketingStats } from '../services/MarketingService';

const MarketingScreen: React.FC = () => {
  const { theme } = useTheme();
  const [activeCategory, setActiveCategory] = useState<MarketingCategory>('ALL');
  const [opportunities, setOpportunities] = useState<AdOpportunity[]>([]);
  const [stats, setStats] = useState<MarketingStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadOpportunities();
  }, [activeCategory]);

  const loadData = async () => {
    try {
      const [opportunitiesData, statsData] = await Promise.all([
        MarketingService.getOpportunities(),
        MarketingService.getMarketingStats()
      ]);
      setOpportunities(opportunitiesData);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading marketing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadOpportunities = async () => {
    try {
      const filteredOpportunities = await MarketingService.getOpportunities({
        category: activeCategory === 'ALL' ? undefined : activeCategory
      });
      setOpportunities(filteredOpportunities);
    } catch (error) {
      console.error('Error loading opportunities:', error);
    }
  };

  const categories: Array<{ key: MarketingCategory; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
    { key: 'ALL', label: 'All', icon: 'grid' },
    { key: 'SOCIAL', label: 'Social', icon: 'people' },
    { key: 'CRYPTO', label: 'Crypto', icon: 'logo-bitcoin' },
    { key: 'TECH', label: 'Tech', icon: 'code-slash' },
    { key: 'GAMING', label: 'Gaming', icon: 'game-controller' },
    { key: 'E_COMMERCE', label: 'E-commerce', icon: 'storefront' },
  ];

  const filteredOpportunities = opportunities;

  const getTypeColor = (type: AdOpportunity['type']) => {
    switch (type) {
      case 'PAID': return '#10B981';
      case 'PARTNERSHIP': return '#3B82F6';
      case 'SPONSORSHIP': return '#F59E0B';
      default: return theme.colors.textSecondary;
    }
  };

  const getStatusColor = (status: AdOpportunity['status']) => {
    switch (status) {
      case 'OPEN': return '#10B981';
      case 'CLOSED': return '#EF4444';
      case 'FILLED': return '#6B7280';
      default: return theme.colors.textSecondary;
    }
  };

  const handleApply = (opportunity: AdOpportunity) => {
    Alert.alert(
      'Apply to Opportunity',
      `Would you like to apply to "${opportunity.title}" at ${opportunity.company}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Apply', 
          onPress: () => Linking.openURL(opportunity.url),
          style: 'default'
        }
      ]
    );
  };

  const renderCategories = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.categoryScroll}
      contentContainerStyle={styles.categoryContainer}
    >
      {categories.map(category => (
        <TouchableOpacity
          key={category.key}
          style={[
            styles.categoryBtn,
            { backgroundColor: theme.colors.surface },
            activeCategory === category.key && { backgroundColor: theme.colors.primary }
          ]}
          onPress={() => setActiveCategory(category.key)}
        >
          <Ionicons 
            name={category.icon} 
            size={16} 
            color={activeCategory === category.key ? '#FFFFFF' : theme.colors.textSecondary} 
          />
          <Text style={[
            styles.categoryText,
            { color: activeCategory === category.key ? '#FFFFFF' : theme.colors.textSecondary }
          ]}>
            {category.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderOpportunity = (opportunity: AdOpportunity) => (
    <View key={opportunity.id} style={[styles.opportunityCard, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.opportunityHeader}>
        <View style={styles.opportunityTitleRow}>
          <Text style={[styles.opportunityTitle, { color: theme.colors.text }]}>
            {opportunity.title}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(opportunity.status) }]}>
            <Text style={styles.statusText}>{opportunity.status}</Text>
          </View>
        </View>
        <Text style={[styles.companyName, { color: theme.colors.primary }]}>
          {opportunity.company}
        </Text>
      </View>

      <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
        {opportunity.description}
      </Text>

      <View style={styles.requirementsContainer}>
        <Text style={[styles.requirementsTitle, { color: theme.colors.text }]}>Requirements:</Text>
        {opportunity.requirements.map((req, index) => (
          <Text key={index} style={[styles.requirement, { color: theme.colors.textSecondary }]}>
            • {req}
          </Text>
        ))}
      </View>

      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Ionicons name="cash" size={14} color={theme.colors.textSecondary} />
          <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
            {opportunity.budget}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time" size={14} color={theme.colors.textSecondary} />
          <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
            {opportunity.duration}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="location" size={14} color={theme.colors.textSecondary} />
          <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
            {opportunity.location}
          </Text>
        </View>
      </View>

      <View style={styles.opportunityFooter}>
        <View style={[styles.typeBadge, { backgroundColor: getTypeColor(opportunity.type) }]}>
          <Text style={styles.typeText}>{opportunity.type}</Text>
        </View>
        <TouchableOpacity 
          style={[styles.applyBtn, { backgroundColor: theme.colors.primary }]}
          onPress={() => handleApply(opportunity)}
        >
          <Text style={styles.applyText}>Apply Now</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.dateInfo}>
        <Text style={[styles.dateText, { color: theme.colors.textSecondary }]}>
          Posted: {opportunity.postedDate} • Deadline: {opportunity.deadline}
        </Text>
      </View>
    </View>
  );

  const renderStats = () => (
    <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.statsTitle, { color: theme.colors.text }]}>Marketing Opportunities</Text>
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
            {stats?.openOpportunities || 0}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Open</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
            {stats?.paidOpportunities || 0}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Paid</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
            {stats?.remoteOpportunities || 0}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Remote</Text>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>Loading opportunities...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {renderStats()}
        {renderCategories()}
        
        <View style={styles.opportunitiesContainer}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            {activeCategory === 'ALL' ? 'All Opportunities' : `${activeCategory} Opportunities`}
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            {filteredOpportunities.length} opportunities found
          </Text>
          
          {filteredOpportunities.map(renderOpportunity)}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  statsCard: {
    borderRadius: 12,
    padding: 16,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  categoryScroll: {
    marginHorizontal: -16,
  },
  categoryContainer: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '500',
  },
  opportunitiesContainer: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 8,
  },
  opportunityCard: {
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  opportunityHeader: {
    gap: 4,
  },
  opportunityTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  opportunityTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  companyName: {
    fontSize: 14,
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  requirementsContainer: {
    gap: 4,
  },
  requirementsTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  requirement: {
    fontSize: 12,
    lineHeight: 16,
  },
  detailsRow: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
  },
  opportunityFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  applyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  applyText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  dateInfo: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  dateText: {
    fontSize: 10,
  },
});

export default MarketingScreen;
