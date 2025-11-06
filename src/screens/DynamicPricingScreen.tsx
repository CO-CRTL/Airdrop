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
import SubscriptionService from '../services/SubscriptionService';
import ClaudePlusService from '../services/ClaudePlusService';
import ClaudeSearchBar from '../components/search/ClaudeSearchBar';

const DynamicPricingScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [pricing, setPricing] = useState<any>(null);
  const [credits, setCredits] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchResult, setSearchResult] = useState<string>('');

  const subscriptionService = SubscriptionService.getInstance();
  const claudePlusService = ClaudePlusService.getInstance();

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
        loadCredits()
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load pricing data');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPricing = async () => {
    try {
      const pricingData = await subscriptionService.getPlayerPricing();
      setPricing(pricingData);
    } catch (error) {
      console.error('Error loading pricing:', error);
    }
  };

  const loadCredits = async () => {
    try {
      if (user?.userId) {
        const creditsData = await claudePlusService.getUserCredits(user.userId);
        setCredits(creditsData);
      }
    } catch (error) {
      console.error('Error loading credits:', error);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  const handleSearchResult = (result: string) => {
    setSearchResult(result);
  };

  const handlePurchaseSubscription = async () => {
    if (!user?.userId) return;

    try {
      Alert.alert(
        'Purchase Subscription',
        `Purchase yearly subscription for $${pricing?.yearlyRate.toFixed(2)}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Purchase', 
            onPress: async () => {
              const result = await subscriptionService.purchasePlayerSubscription(
                user.userId,
                'usd'
              );
              
              if (result.success) {
                Alert.alert('Success', 'Subscription purchased successfully!');
                await loadData();
              } else {
                Alert.alert('Error', result.error || 'Purchase failed');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error purchasing subscription:', error);
      Alert.alert('Error', 'Failed to purchase subscription');
    }
  };

  const renderPricingCard = () => {
    if (!pricing) return null;

    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          Dynamic Player Pricing
        </Text>
        
        <View style={styles.pricingRow}>
          <View style={styles.pricingItem}>
            <Text style={[styles.pricingLabel, { color: theme.colors.textSecondary }]}>
              Base Rate
            </Text>
            <Text style={[styles.pricingValue, { color: theme.colors.text }]}>
              ${pricing.dailyRate.toFixed(3)}/day
            </Text>
          </View>
          
          <View style={styles.pricingItem}>
            <Text style={[styles.pricingLabel, { color: theme.colors.textSecondary }]}>
              Yearly Rate
            </Text>
            <Text style={[styles.pricingValue, { color: theme.colors.text }]}>
              ${pricing.yearlyRate.toFixed(2)}/year
            </Text>
          </View>
        </View>

        <View style={styles.currentRateContainer}>
          <Text style={[styles.currentRateLabel, { color: theme.colors.textSecondary }]}>
            Current Rate
          </Text>
          <Text style={[
            styles.currentRateValue, 
            { 
              color: pricing.isAboveThreshold ? theme.colors.success : theme.colors.text 
            }
          ]}>
            ${pricing.currentRate.toFixed(3)}/day
            {pricing.isAboveThreshold && ' (Premium)'}
          </Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Active Players
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {pricing.playerCount.toLocaleString()}
            </Text>
          </View>
          
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Treasury
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              ${pricing.treasuryAmount.toLocaleString()}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.purchaseButton, { backgroundColor: theme.colors.primary }]}
          onPress={handlePurchaseSubscription}
        >
          <Text style={[styles.purchaseButtonText, { color: theme.colors.background }]}>
            Purchase Subscription - ${pricing.currentRate * 365} / year
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderCreditsCard = () => {
    if (!credits) return null;

    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          Claude+ Search Credits
        </Text>
        
        <View style={styles.creditsContainer}>
          <Text style={[styles.creditsTotal, { color: theme.colors.text }]}>
            {credits.totalCredits} Credits Available
          </Text>
          
          <View style={styles.creditsBreakdown}>
            <Text style={[styles.creditItem, { color: theme.colors.textSecondary }]}>
              • Active Player: {credits.activeCredits} credits
            </Text>
            <Text style={[styles.creditItem, { color: theme.colors.textSecondary }]}>
              • Connect Status: {credits.connectCredits} credits
            </Text>
            {credits.purchasedCredits > 0 && (
              <Text style={[styles.creditItem, { color: theme.colors.textSecondary }]}>
                • Purchased: {credits.purchasedCredits} credits
              </Text>
            )}
          </View>
        </View>

        <Text style={[styles.creditsNote, { color: theme.colors.textSecondary }]}>
          Get 2 free searches daily with Active + Connect status!
        </Text>
      </View>
    );
  };

  const renderSearchSection = () => {
    if (!user?.userId) return null;

    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          Claude+ Search
        </Text>
        
        <ClaudeSearchBar
          userId={user.userId}
          onSearchResult={handleSearchResult}
          showCredits={true}
        />
        
        {searchResult && (
          <View style={[styles.searchResult, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.searchResultTitle, { color: theme.colors.text }]}>
              Search Result:
            </Text>
            <Text style={[styles.searchResultText, { color: theme.colors.text }]}>
              {searchResult}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderTutorialCard = () => {
    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          New User Tutorial
        </Text>
        
        <Text style={[styles.tutorialDescription, { color: theme.colors.textSecondary }]}>
          New users get a comprehensive tutorial covering:
        </Text>
        
        <View style={styles.tutorialFeatures}>
          <Text style={[styles.tutorialFeature, { color: theme.colors.text }]}>
            • AI-powered guidance with Claude
          </Text>
          <Text style={[styles.tutorialFeature, { color: theme.colors.text }]}>
            • Interactive platform tour
          </Text>
          <Text style={[styles.tutorialFeature, { color: theme.colors.text }]}>
            • Mining process demonstration
          </Text>
          <Text style={[styles.tutorialFeature, { color: theme.colors.text }]}>
            • Claude+ search introduction
          </Text>
          <Text style={[styles.tutorialFeature, { color: theme.colors.text }]}>
            • Dynamic pricing explanation
          </Text>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>
          Loading pricing data...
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
      <View style={styles.content}>
        {renderPricingCard()}
        {renderCreditsCard()}
        {renderSearchSection()}
        {renderTutorialCard()}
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
    marginBottom: 15,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  pricingItem: {
    flex: 1,
    alignItems: 'center',
  },
  pricingLabel: {
    fontSize: 14,
    marginBottom: 5,
  },
  pricingValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  currentRateContainer: {
    alignItems: 'center',
    marginBottom: 20,
    padding: 15,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  currentRateLabel: {
    fontSize: 14,
    marginBottom: 5,
  },
  currentRateValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 5,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  purchaseButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  purchaseButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  creditsContainer: {
    marginBottom: 15,
  },
  creditsTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  creditsBreakdown: {
    marginBottom: 10,
  },
  creditItem: {
    fontSize: 14,
    marginBottom: 5,
  },
  creditsNote: {
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  searchResult: {
    marginTop: 15,
    padding: 15,
    borderRadius: 8,
  },
  searchResultTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  searchResultText: {
    fontSize: 14,
    lineHeight: 20,
  },
  tutorialDescription: {
    fontSize: 14,
    marginBottom: 15,
    lineHeight: 20,
  },
  tutorialFeatures: {
    marginLeft: 10,
  },
  tutorialFeature: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },
});

export default DynamicPricingScreen;


