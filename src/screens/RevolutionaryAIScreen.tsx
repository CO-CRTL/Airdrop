import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import DynamicPricingService from '../services/DynamicPricingService';
import SpecializedAIService, { AISpecialization } from '../services/SpecializedAIService';
import DailyAdvertService from '../services/DailyAdvertService';
import ClaudeUpgradeNotificationService from '../services/ClaudeUpgradeNotificationService';
import EnhancedClaudeSearchBar from '../components/search/EnhancedClaudeSearchBar';
import NotificationBell from '../components/notifications/NotificationBell';

const RevolutionaryAIScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [pricing, setPricing] = useState<any>(null);
  const [specializations, setSpecializations] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<Array<{content: string, specialization: AISpecialization}>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const dynamicPricingService = DynamicPricingService.getInstance();
  const specializedAIService = SpecializedAIService.getInstance();
  const dailyAdvertService = DailyAdvertService.getInstance();
  const notificationService = ClaudeUpgradeNotificationService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadData();
    }
  }, [user?.userId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      await Promise.all([
        loadPricing(),
        loadSpecializations(),
        generateSampleNotifications()
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load AI data');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPricing = async () => {
    try {
      const pricingData = await dynamicPricingService.calculateCurrentPricing();
      setPricing(pricingData);
    } catch (error) {
      console.error('Error loading pricing:', error);
    }
  };

  const loadSpecializations = async () => {
    try {
      const specs = specializedAIService.getSpecializations();
      setSpecializations(specs);
    } catch (error) {
      console.error('Error loading specializations:', error);
    }
  };

  const generateSampleNotifications = async () => {
    try {
      if (user?.userId) {
        await notificationService.generateSampleNotifications(user.userId);
      }
    } catch (error) {
      console.error('Error generating sample notifications:', error);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  const handleSearchResult = (result: string, specialization: AISpecialization) => {
    setSearchResults(prev => [
      { content: result, specialization },
      ...prev.slice(0, 4) // Keep last 5 results
    ]);
  };

  const renderPricingTiers = () => {
    if (!pricing) return null;

    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          🚀 Revolutionary Scaling Pricing
        </Text>
        
        <View style={styles.tierContainer}>
          {pricing.scalingThresholds.map((threshold: number, index: number) => {
            const tier = index + 1;
            const rate = pricing.RATE_TIERS?.[index] || 0.01;
            const isCurrentTier = tier === pricing.currentTier;
            const isReached = pricing.treasuryAmount >= threshold;
            
            return (
              <View key={tier} style={[
                styles.tierItem,
                { 
                  backgroundColor: isCurrentTier ? theme.colors.primary : theme.colors.background,
                  borderColor: isReached ? theme.colors.success : theme.colors.border
                }
              ]}>
                <View style={styles.tierHeader}>
                  <Text style={[
                    styles.tierNumber,
                    { color: isCurrentTier ? theme.colors.background : theme.colors.text }
                  ]}>
                    Tier {tier}
                  </Text>
                  {isCurrentTier && <Text style={styles.currentBadge}>CURRENT</Text>}
                  {isReached && !isCurrentTier && <Text style={styles.reachedBadge}>✓</Text>}
                </View>
                
                <Text style={[
                  styles.tierRate,
                  { color: isCurrentTier ? theme.colors.background : theme.colors.text }
                ]}>
                  ${rate.toFixed(2)}/day
                </Text>
                
                <Text style={[
                  styles.tierThreshold,
                  { color: isCurrentTier ? theme.colors.background : theme.colors.textSecondary }
                ]}>
                  ${(threshold / 1e9).toFixed(1)}B threshold
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.pricingStats}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Current Tier
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {pricing.currentTier}
            </Text>
          </View>
          
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Treasury
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              ${(pricing.treasuryAmount / 1e9).toFixed(1)}B
            </Text>
          </View>
          
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Next Tier
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              ${(pricing.nextTierThreshold / 1e9).toFixed(1)}B
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderAISpecializations = () => {
    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          🎯 Specialized AI Modes
        </Text>
        
        <Text style={[styles.cardDescription, { color: theme.colors.textSecondary }]}>
          Choose the perfect AI for your needs - all in one unified interface
        </Text>
        
        <View style={styles.specializationGrid}>
          {specializations.map((spec) => (
            <View key={spec.id} style={[
              styles.specializationCard,
              { backgroundColor: theme.colors.background }
            ]}>
              <Text style={styles.specializationIcon}>{spec.icon}</Text>
              <Text style={[styles.specializationName, { color: theme.colors.text }]}>
                {spec.name}
              </Text>
              <Text style={[styles.specializationDescription, { color: theme.colors.textSecondary }]}>
                {spec.description}
              </Text>
              <View style={styles.specializationFeatures}>
                {spec.capabilities.slice(0, 2).map((capability: string, index: number) => (
                  <Text key={index} style={[styles.featureItem, { color: theme.colors.text }]}>
                    • {capability}
                  </Text>
                ))}
              </View>
              <Text style={[styles.creditCost, { color: theme.colors.primary }]}>
                {spec.baseCredits} credit{spec.baseCredits !== 1 ? 's' : ''} per use
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderSearchResults = () => {
    if (searchResults.length === 0) return null;

    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          🔍 Recent AI Responses
        </Text>
        
        {searchResults.map((result, index) => (
          <View key={index} style={[
            styles.searchResultItem,
            { backgroundColor: theme.colors.background }
          ]}>
            <View style={styles.searchResultHeader}>
              <Text style={styles.searchResultIcon}>
                {specializedAIService.getSpecializationIcon(result.specialization)}
              </Text>
              <Text style={[styles.searchResultSpecialization, { color: theme.colors.primary }]}>
                {specializedAIService.getSpecializationName(result.specialization)}
              </Text>
            </View>
            <Text style={[styles.searchResultContent, { color: theme.colors.text }]}>
              {result.content.substring(0, 200)}...
            </Text>
          </View>
        ))}
      </View>
    );
  };

  const renderWorldPeaceVision = () => {
    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          🌍 World Peace & Wealth Distribution
        </Text>
        
        <Text style={[styles.visionText, { color: theme.colors.textSecondary }]}>
          This revolutionary AI platform is designed to create a more equitable world:
        </Text>
        
        <View style={styles.visionPoints}>
          <Text style={[styles.visionPoint, { color: theme.colors.text }]}>
            🌟 Fair pricing that scales with platform success
          </Text>
          <Text style={[styles.visionPoint, { color: theme.colors.text }]}>
            💡 AI education accessible to everyone
          </Text>
          <Text style={[styles.visionPoint, { color: theme.colors.text }]}>
            🎯 Specialized AI for every need and skill level
          </Text>
          <Text style={[styles.visionPoint, { color: theme.colors.text }]}>
            💰 Revenue distribution that benefits the community
          </Text>
          <Text style={[styles.visionPoint, { color: theme.colors.text }]}>
            🚀 Technology that grows with human potential
          </Text>
        </View>
        
        <Text style={[styles.visionConclusion, { color: theme.colors.primary }]}>
          "The future of AI is not about replacing humans, but about empowering them to achieve their full potential."
        </Text>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>
          Loading revolutionary AI features...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={theme.colors.primary}
        />
      }
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Revolutionary AI Platform
        </Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          The future of AI is here
        </Text>
        {user?.userId && (
          <View style={styles.headerActions}>
            <NotificationBell userId={user.userId} />
          </View>
        )}
      </View>

      <View style={styles.content}>
        {user?.userId && (
          <EnhancedClaudeSearchBar
            userId={user.userId}
            onSearchResult={handleSearchResult}
            showCredits={true}
          />
        )}
        
        {renderPricingTiers()}
        {renderAISpecializations()}
        {renderSearchResults()}
        {renderWorldPeaceVision()}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 15,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: {
    padding: 15,
  },
  card: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 15,
  },
  tierContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  tierItem: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    borderWidth: 2,
    marginHorizontal: 2,
    alignItems: 'center',
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tierNumber: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  currentBadge: {
    fontSize: 8,
    fontWeight: 'bold',
    color: 'white',
    backgroundColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
    marginLeft: 5,
  },
  reachedBadge: {
    fontSize: 12,
    color: 'green',
    marginLeft: 5,
  },
  tierRate: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  tierThreshold: {
    fontSize: 10,
    textAlign: 'center',
  },
  pricingStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  specializationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  specializationCard: {
    width: '48%',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  specializationIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  specializationName: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  specializationDescription: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
  },
  specializationFeatures: {
    marginBottom: 8,
  },
  featureItem: {
    fontSize: 10,
    marginBottom: 2,
  },
  creditCost: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  searchResultItem: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  searchResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  searchResultIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchResultSpecialization: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  searchResultContent: {
    fontSize: 14,
    lineHeight: 20,
  },
  visionText: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 15,
  },
  visionPoints: {
    marginBottom: 20,
  },
  visionPoint: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 8,
  },
  visionConclusion: {
    fontSize: 16,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default RevolutionaryAIScreen;


