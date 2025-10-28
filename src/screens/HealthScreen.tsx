import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  ActivityIndicator, 
  FlatList, 
  Alert,
  Dimensions 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import HealthService, { type HealthData, type HealthGoal, type HealthInsight } from '../services/HealthService';

const { width } = Dimensions.get('window');

type HealthTab = 'overview' | 'fitness' | 'sleep' | 'nutrition' | 'providers';

const HealthScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<HealthTab>('overview');
  const [loading, setLoading] = useState(false);
  const [healthData, setHealthData] = useState<HealthData[]>([]);
  const [goals, setGoals] = useState<HealthGoal[]>([]);
  const [insights, setInsights] = useState<HealthInsight[]>([]);
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set());
  const [analytics, setAnalytics] = useState<any>(null);

  const healthService = HealthService.getInstance();

  useEffect(() => {
    loadHealthData();
    loadGoals();
    loadInsights();
    loadAnalytics();
    checkProviderConnections();
  }, []);

  const loadHealthData = async () => {
    try {
      setLoading(true);
      const data = await healthService.getHealthData('user1');
      setHealthData(data);
    } catch (error) {
      console.error('Error loading health data:', error);
      Alert.alert('Error', 'Failed to load health data');
    } finally {
      setLoading(false);
    }
  };

  const loadGoals = async () => {
    try {
      const goalsData = await healthService.getHealthGoals('user1');
      setGoals(goalsData);
    } catch (error) {
      console.error('Error loading goals:', error);
    }
  };

  const loadInsights = async () => {
    try {
      const insightsData = await healthService.getHealthInsights('user1');
      setInsights(insightsData);
    } catch (error) {
      console.error('Error loading insights:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      const analyticsData = await healthService.getHealthAnalytics('user1', 'week');
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const checkProviderConnections = async () => {
    try {
      const providers = await healthService.getHealthProviders();
      const connected = new Set(
        providers.filter(p => p.isConnected).map(p => p.id)
      );
      setConnectedProviders(connected);
    } catch (error) {
      console.error('Error checking provider connections:', error);
    }
  };

  const handleConnectProvider = async (providerId: string) => {
    try {
      setLoading(true);
      const success = await healthService.connectProvider('user1', providerId);
      if (success) {
        setConnectedProviders(prev => new Set([...prev, providerId]));
        Alert.alert('Success', 'Provider connected successfully!');
        // Reload data after connection
        await loadHealthData();
        await loadAnalytics();
      } else {
        Alert.alert('Error', 'Failed to connect provider');
      }
    } catch (error) {
      console.error('Error connecting provider:', error);
      Alert.alert('Error', 'Failed to connect provider');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnectProvider = async (providerId: string) => {
    try {
      const success = await healthService.disconnectProvider('user1', providerId);
      if (success) {
        setConnectedProviders(prev => {
          const newSet = new Set(prev);
          newSet.delete(providerId);
          return newSet;
        });
        Alert.alert('Disconnected', 'Provider has been disconnected.');
        // Reload data after disconnection
        await loadHealthData();
        await loadAnalytics();
      }
    } catch (error) {
      console.error('Error disconnecting provider:', error);
      Alert.alert('Error', 'Failed to disconnect provider');
    }
  };

  const renderHealthCard = (data: HealthData) => (
    <View key={data.id} style={styles.healthCard}>
      <View style={styles.healthCardHeader}>
        <Ionicons 
          name={getHealthIcon(data.dataType)} 
          size={24} 
          color={getHealthColor(data.dataType)} 
        />
        <Text style={styles.healthCardTitle}>{formatHealthType(data.dataType)}</Text>
      </View>
      <Text style={styles.healthCardValue}>
        {data.value.toLocaleString()} {data.unit}
      </Text>
      <Text style={styles.healthCardSource}>via {data.provider}</Text>
      <Text style={styles.healthCardTime}>
        {new Date(data.timestamp).toLocaleTimeString()}
      </Text>
    </View>
  );

  const renderGoalCard = (goal: HealthGoal) => (
    <View key={goal.id} style={styles.goalCard}>
      <View style={styles.goalHeader}>
        <Text style={styles.goalTitle}>{formatHealthType(goal.type)}</Text>
        <Text style={styles.goalProgress}>{goal.progress.toFixed(0)}%</Text>
      </View>
      <View style={styles.progressBar}>
        <View 
          style={[
            styles.progressFill, 
            { width: `${Math.min(goal.progress, 100)}%` }
          ]} 
        />
      </View>
      <Text style={styles.goalText}>
        {goal.current.toLocaleString()} / {goal.target.toLocaleString()} {goal.unit}
      </Text>
      <Text style={styles.goalPeriod}>{goal.period} goal</Text>
    </View>
  );

  const renderInsightCard = (insight: HealthInsight) => (
    <View key={insight.id} style={[styles.insightCard, getInsightCardStyle(insight.type)]}>
      <View style={styles.insightHeader}>
        <Ionicons 
          name={insight.icon as any} 
          size={20} 
          color={getInsightColor(insight.type)} 
        />
        <Text style={[styles.insightTitle, { color: getInsightColor(insight.type) }]}>
          {insight.title}
        </Text>
      </View>
      <Text style={styles.insightDescription}>{insight.description}</Text>
      {insight.actionable && (
        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionButtonText}>Take Action</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderProviderCard = (provider: any) => (
    <View key={provider.id} style={styles.providerCard}>
      <View style={styles.providerHeader}>
        <View style={[styles.providerIcon, { backgroundColor: provider.color }]}>
          <Ionicons name={provider.icon as any} size={24} color="#FFFFFF" />
        </View>
        <View style={styles.providerInfo}>
          <Text style={styles.providerName}>{provider.displayName}</Text>
          <Text style={styles.providerDescription}>{provider.description}</Text>
        </View>
        <View style={styles.providerStatus}>
          {connectedProviders.has(provider.id) ? (
            <TouchableOpacity 
              style={styles.connectedButton}
              onPress={() => handleDisconnectProvider(provider.id)}
            >
              <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.connectButton}
              onPress={() => handleConnectProvider(provider.id)}
            >
              <Ionicons name="add-circle" size={24} color="#6B7280" />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View style={styles.dataTypesContainer}>
        {provider.dataTypes.map((type: string, index: number) => (
          <View key={index} style={styles.dataTypeTag}>
            <Text style={styles.dataTypeText}>{formatHealthType(type)}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderTabFilter = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.filterContainer}
      contentContainerStyle={styles.filterContent}
    >
      {[
        { id: 'overview', name: 'Overview', icon: 'grid' },
        { id: 'fitness', name: 'Fitness', icon: 'fitness' },
        { id: 'sleep', name: 'Sleep', icon: 'moon' },
        { id: 'nutrition', name: 'Nutrition', icon: 'restaurant' },
        { id: 'providers', name: 'Providers', icon: 'link' }
      ].map((tab) => (
        <TouchableOpacity
          key={tab.id}
          style={[
            styles.filterButton,
            activeTab === tab.id && styles.filterButtonActive
          ]}
          onPress={() => setActiveTab(tab.id as HealthTab)}
        >
          <Ionicons 
            name={tab.icon as any} 
            size={16} 
            color={activeTab === tab.id ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[
            styles.filterButtonText,
            activeTab === tab.id && styles.filterButtonTextActive
          ]}>
            {tab.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderOverview = () => (
    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {/* Daily Summary */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Today's Summary</Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {analytics?.totalSteps?.toLocaleString() || '0'}
            </Text>
            <Text style={styles.summaryLabel}>Steps</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {analytics?.avgSleepHours?.toFixed(1) || '0'}h
            </Text>
            <Text style={styles.summaryLabel}>Sleep</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {analytics?.avgHeartRate || '0'}
            </Text>
            <Text style={styles.summaryLabel}>BPM</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {analytics?.caloriesBurned?.toLocaleString() || '0'}
            </Text>
            <Text style={styles.summaryLabel}>Calories</Text>
          </View>
        </View>
      </View>

      {/* Recent Health Data */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Recent Data</Text>
        {healthData.length > 0 ? (
          healthData.slice(0, 4).map(renderHealthCard)
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="pulse" size={48} color="#D1D5DB" />
            <Text style={styles.emptyStateText}>No health data available</Text>
            <Text style={styles.emptyStateSubtext}>Connect a provider to start tracking</Text>
          </View>
        )}
      </View>

      {/* Goals Progress */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Goals Progress</Text>
        {goals.length > 0 ? (
          goals.map(renderGoalCard)
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="flag" size={48} color="#D1D5DB" />
            <Text style={styles.emptyStateText}>No goals set</Text>
            <Text style={styles.emptyStateSubtext}>Set health goals to track progress</Text>
          </View>
        )}
      </View>

      {/* Health Insights */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Health Insights</Text>
        {insights.length > 0 ? (
          insights.map(renderInsightCard)
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="bulb" size={48} color="#D1D5DB" />
            <Text style={styles.emptyStateText}>No insights available</Text>
            <Text style={styles.emptyStateSubtext}>Connect providers for personalized insights</Text>
          </View>
        )}
      </View>

      {/* Quick Actions */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity style={styles.quickActionButton}>
            <Ionicons name="add" size={24} color="#3154A5" />
            <Text style={styles.quickActionText}>Log Workout</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickActionButton}>
            <Ionicons name="water" size={24} color="#3154A5" />
            <Text style={styles.quickActionText}>Log Water</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickActionButton}>
            <Ionicons name="restaurant" size={24} color="#3154A5" />
            <Text style={styles.quickActionText}>Log Meal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickActionButton}>
            <Ionicons name="scale" size={24} color="#3154A5" />
            <Text style={styles.quickActionText}>Log Weight</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  const renderProviders = () => (
    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Health & Fitness Providers</Text>
        <Text style={styles.sectionSubtitle}>
          Connect your favorite health apps to get a complete picture of your wellness
        </Text>
        
        {/* Primary Providers */}
        <Text style={styles.categoryTitle}>Primary Providers</Text>
        <View style={styles.providerCard}>
          <View style={styles.providerHeader}>
            <View style={[styles.providerIcon, { backgroundColor: '#FC4C02' }]}>
              <Ionicons name="walk" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>Strava</Text>
              <Text style={styles.providerDescription}>Track runs, rides, and fitness activities with comprehensive analytics</Text>
            </View>
            <View style={styles.providerStatus}>
              {connectedProviders.has('strava') ? (
                <TouchableOpacity 
                  style={styles.connectedButton}
                  onPress={() => handleDisconnectProvider('strava')}
                >
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity 
                  style={styles.connectButton}
                  onPress={() => handleConnectProvider('strava')}
                >
                  <Ionicons name="add-circle" size={24} color="#6B7280" />
                </TouchableOpacity>
              )}
            </View>
          </View>
          <View style={styles.dataTypesContainer}>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Workouts</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Distance</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Calories</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Heart Rate</Text>
            </View>
          </View>
        </View>

        <View style={styles.providerCard}>
          <View style={styles.providerHeader}>
            <View style={[styles.providerIcon, { backgroundColor: '#000000' }]}>
              <Ionicons name="logo-apple" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>Apple Health</Text>
              <Text style={styles.providerDescription}>iOS Health app integration for comprehensive health data</Text>
            </View>
            <View style={styles.providerStatus}>
              {connectedProviders.has('apple-health') ? (
                <TouchableOpacity 
                  style={styles.connectedButton}
                  onPress={() => handleDisconnectProvider('apple-health')}
                >
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity 
                  style={styles.connectButton}
                  onPress={() => handleConnectProvider('apple-health')}
                >
                  <Ionicons name="add-circle" size={24} color="#6B7280" />
                </TouchableOpacity>
              )}
            </View>
          </View>
          <View style={styles.dataTypesContainer}>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Steps</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Heart Rate</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Sleep</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Workouts</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Weight</Text>
            </View>
          </View>
        </View>

        {/* Additional Providers */}
        <Text style={styles.categoryTitle}>Additional Providers</Text>
        <View style={styles.providerCard}>
          <View style={styles.providerHeader}>
            <View style={[styles.providerIcon, { backgroundColor: '#00B0B9' }]}>
              <Ionicons name="fitness" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>Fitbit</Text>
              <Text style={styles.providerDescription}>Comprehensive fitness and health tracking with sleep analysis</Text>
            </View>
            <View style={styles.providerStatus}>
              {connectedProviders.has('fitbit') ? (
                <TouchableOpacity 
                  style={styles.connectedButton}
                  onPress={() => handleDisconnectProvider('fitbit')}
                >
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity 
                  style={styles.connectButton}
                  onPress={() => handleConnectProvider('fitbit')}
                >
                  <Ionicons name="add-circle" size={24} color="#6B7280" />
                </TouchableOpacity>
              )}
            </View>
          </View>
          <View style={styles.dataTypesContainer}>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Steps</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Heart Rate</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Sleep</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Weight</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Calories</Text>
            </View>
          </View>
        </View>

        <View style={styles.providerCard}>
          <View style={styles.providerHeader}>
            <View style={[styles.providerIcon, { backgroundColor: '#4285F4' }]}>
              <Ionicons name="logo-google" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>Google Fit</Text>
              <Text style={styles.providerDescription}>Android health and fitness platform with activity tracking</Text>
            </View>
            <View style={styles.providerStatus}>
              {connectedProviders.has('google-fit') ? (
                <TouchableOpacity 
                  style={styles.connectedButton}
                  onPress={() => handleDisconnectProvider('google-fit')}
                >
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity 
                  style={styles.connectButton}
                  onPress={() => handleConnectProvider('google-fit')}
                >
                  <Ionicons name="add-circle" size={24} color="#6B7280" />
                </TouchableOpacity>
              )}
            </View>
          </View>
          <View style={styles.dataTypesContainer}>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Steps</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Heart Rate</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Workouts</Text>
            </View>
            <View style={styles.dataTypeTag}>
              <Text style={styles.dataTypeText}>Calories</Text>
            </View>
          </View>
        </View>

        {/* Marketing Integration Note */}
        <View style={styles.marketingNote}>
          <Ionicons name="megaphone" size={20} color="#3154A5" />
          <Text style={styles.marketingNoteText}>
            More health brands available through our Marketing page: Garmin, Oura Ring, Polar, Withings, 
            Cronometer, MyFitnessPal, Weight Watchers, GymShark, Under Armour, Nike, Adidas, Reebok, and more!
          </Text>
        </View>
      </View>
    </ScrollView>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'providers':
        return renderProviders();
      default:
        return (
          <View style={styles.contentContainer}>
            <Text style={styles.comingSoonText}>
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} tracking coming soon!
            </Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Health & Wellness" />
      
      {/* Tab Filter */}
      {renderTabFilter()}

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>Loading health data...</Text>
        </View>
      ) : (
        renderContent()
      )}
    </SafeAreaView>
  );
};

// Helper Functions
const getHealthIcon = (type: string): string => {
  const icons: { [key: string]: string } = {
    steps: 'walk',
    heart_rate: 'heart',
    sleep: 'moon',
    workout: 'fitness',
    weight: 'scale',
    calories: 'flame',
    distance: 'map'
  };
  return icons[type] || 'pulse';
};

const getHealthColor = (type: string): string => {
  const colors: { [key: string]: string } = {
    steps: '#10B981',
    heart_rate: '#EF4444',
    sleep: '#3B82F6',
    workout: '#F59E0B',
    weight: '#8B5CF6',
    calories: '#F97316',
    distance: '#06B6D4'
  };
  return colors[type] || '#6B7280';
};

const formatHealthType = (type: string): string => {
  return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

const getInsightCardStyle = (type: string) => {
  switch (type) {
    case 'positive':
      return { borderLeftColor: '#10B981' };
    case 'warning':
      return { borderLeftColor: '#F59E0B' };
    case 'suggestion':
      return { borderLeftColor: '#3B82F6' };
    default:
      return { borderLeftColor: '#6B7280' };
  }
};

const getInsightColor = (type: string): string => {
  switch (type) {
    case 'positive':
      return '#10B981';
    case 'warning':
      return '#F59E0B';
    case 'suggestion':
      return '#3B82F6';
    default:
      return '#6B7280';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 6,
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3154A5',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 20,
    marginBottom: 12,
  },
  healthCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  healthCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  healthCardTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginLeft: 8,
  },
  healthCardValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  healthCardSource: {
    fontSize: 12,
    color: '#6B7280',
  },
  healthCardTime: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 2,
  },
  goalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  goalTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  goalProgress: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 4,
  },
  goalText: {
    fontSize: 12,
    color: '#6B7280',
  },
  goalPeriod: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 2,
  },
  insightCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  insightDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  actionButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#3154A5',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    width: (width - 48) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#3154A5',
    marginTop: 8,
  },
  providerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  providerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  providerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  providerDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  providerStatus: {
    marginLeft: 12,
  },
  connectButton: {
    padding: 4,
  },
  connectedButton: {
    padding: 4,
  },
  dataTypesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dataTypeTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  dataTypeText: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
  marketingNote: {
    flexDirection: 'row',
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    alignItems: 'flex-start',
  },
  marketingNoteText: {
    fontSize: 14,
    color: '#3154A5',
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
  comingSoonText: {
    fontSize: 18,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 60,
  },
});

export default HealthScreen;
