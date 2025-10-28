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
  Dimensions,
  Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import HealthService, { 
  type HealthData, 
  type HealthGoal, 
  type HealthInsight,
  type CalorieCalculation,
  type ProteinAnalysis,
  type HealthFinanceCorrelation,
  type TradingSignal,
  type HealthStats,
  type HealthCostResource
} from '../services/HealthService';

const { width } = Dimensions.get('window');

type HealthTab = 'overview' | 'fitness' | 'sleep' | 'nutrition' | 'providers' | 'analytics' | 'costs';

const HealthScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<HealthTab>('overview');
  const [loading, setLoading] = useState(false);
  const [healthData, setHealthData] = useState<HealthData[]>([]);
  const [goals, setGoals] = useState<HealthGoal[]>([]);
  const [insights, setInsights] = useState<HealthInsight[]>([]);
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set());
  const [analytics, setAnalytics] = useState<any>(null);
  const [calorieCalculation, setCalorieCalculation] = useState<CalorieCalculation | null>(null);
  const [proteinAnalysis, setProteinAnalysis] = useState<ProteinAnalysis | null>(null);
  const [healthFinanceCorrelation, setHealthFinanceCorrelation] = useState<HealthFinanceCorrelation | null>(null);
  const [tradingSignals, setTradingSignals] = useState<TradingSignal | null>(null);
  const [healthStats, setHealthStats] = useState<HealthStats | null>(null);
  const [costResources, setCostResources] = useState<HealthCostResource[]>([]);

  const healthService = HealthService.getInstance();

  useEffect(() => {
    loadHealthData();
    loadGoals();
    loadInsights();
    loadAnalytics();
    loadAdvancedAnalytics();
    loadCostResources();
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

  const loadAdvancedAnalytics = async () => {
    try {
      // Load calorie calculations
      const calorieData = await healthService.calculateCalorieBurn('user1', {
        weight: 70,
        height: 175,
        age: 30,
        gender: 'male',
        activityType: 'running',
        duration: 30,
        heartRate: 150
      });
      setCalorieCalculation(calorieData);

      // Load protein analysis
      const proteinData = await healthService.analyzeProteinIntake('user1', [
        { protein: 25, foodType: 'chicken' },
        { protein: 15, foodType: 'eggs' },
        { protein: 20, foodType: 'fish' }
      ]);
      setProteinAnalysis(proteinData);

      // Load health-finance correlation
      const financeData = await healthService.analyzeHealthFinanceCorrelation('user1', healthData, [
        { category: 'discretionary', amount: 200 },
        { category: 'investment', return: 0.08 },
        { category: 'savings', amount: 500 },
        { category: 'income', amount: 5000 }
      ]);
      setHealthFinanceCorrelation(financeData);

      // Load health metrics
      const signals = await healthService.generateHealthMetrics('user1', healthData);
      setTradingSignals(signals);

      // Load health stats
      const statsData = await healthService.getHealthStats('user1', healthData);
      setHealthStats(statsData);
    } catch (error) {
      console.error('Error loading advanced analytics:', error);
    }
  };

  const loadCostResources = async () => {
    try {
      const resources = await healthService.getHealthCostResources();
      setCostResources(resources);
    } catch (error) {
      console.error('Error loading cost resources:', error);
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
        { id: 'analytics', name: 'Analytics', icon: 'analytics' },
        { id: 'costs', name: 'Costs', icon: 'card' },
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

  const renderAnalytics = () => (
    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {/* Calorie Calculations */}
      {calorieCalculation && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Calorie Burn Analysis</Text>
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>BMR (Base Metabolic Rate)</Text>
              <Text style={styles.analyticsValue}>{calorieCalculation.bmr} kcal</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>TDEE (Total Daily Energy)</Text>
              <Text style={styles.analyticsValue}>{calorieCalculation.tdee} kcal</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Activity Calories</Text>
              <Text style={styles.analyticsValue}>{calorieCalculation.activityCalories} kcal</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Calorie Deficit</Text>
              <Text style={styles.analyticsValue}>{calorieCalculation.deficit} kcal</Text>
            </View>
          </View>
        </View>
      )}

      {/* Protein Analysis */}
      {proteinAnalysis && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Protein Intake Analysis</Text>
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Daily Intake</Text>
              <Text style={styles.analyticsValue}>{proteinAnalysis.dailyIntake}g</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Recommended</Text>
              <Text style={styles.analyticsValue}>{proteinAnalysis.recommended}g</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Status</Text>
              <Text style={[styles.analyticsValue, { color: getProteinStatusColor(proteinAnalysis.status) }]}>
                {proteinAnalysis.status.toUpperCase()}
              </Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Ratio</Text>
              <Text style={styles.analyticsValue}>{proteinAnalysis.ratio}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Health-Finance Correlation */}
      {healthFinanceCorrelation && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Health-Finance Correlation</Text>
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Stress-Spending Impact</Text>
              <Text style={styles.analyticsValue}>{healthFinanceCorrelation.stressSpending}</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Sleep-Investment Correlation</Text>
              <Text style={styles.analyticsValue}>{healthFinanceCorrelation.sleepInvestmentCorrelation}</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Fitness-Financial Discipline</Text>
              <Text style={styles.analyticsValue}>{healthFinanceCorrelation.fitnessFinancialDiscipline}</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Overall Health-Finance Score</Text>
              <Text style={[styles.analyticsValue, { color: '#10B981', fontWeight: '700' }]}>
                {healthFinanceCorrelation.overallHealthFinanceScore}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Health Metrics */}
      {tradingSignals && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Health Metrics Analysis</Text>
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Stress Level</Text>
              <Text style={[styles.analyticsValue, { color: getHealthMetricColor(tradingSignals.stressLevel) }]}>
                {tradingSignals.stressLevel}
              </Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Sleep Quality</Text>
              <Text style={[styles.analyticsValue, { color: getHealthMetricColor(tradingSignals.sleepQuality) }]}>
                {tradingSignals.sleepQuality}
              </Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Exercise Frequency</Text>
              <Text style={[styles.analyticsValue, { color: getHealthMetricColor(tradingSignals.exerciseFrequency) }]}>
                {tradingSignals.exerciseFrequency}
              </Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Overall Health Trend</Text>
              <Text style={[styles.analyticsValue, { color: getHealthMetricColor(tradingSignals.overallHealthTrend), fontWeight: '700' }]}>
                {tradingSignals.overallHealthTrend}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Health Statistics */}
      {healthStats && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Health Statistics</Text>
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>BMI</Text>
              <Text style={styles.analyticsValue}>{healthStats.bmi}</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Blood Pressure</Text>
              <Text style={styles.analyticsValue}>{healthStats.bloodPressure.systolic}/{healthStats.bloodPressure.diastolic}</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Resting Heart Rate</Text>
              <Text style={styles.analyticsValue}>{healthStats.restingHeartRate} bpm</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Sleep Duration</Text>
              <Text style={styles.analyticsValue}>{healthStats.sleepDuration} hours</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Exercise Minutes</Text>
              <Text style={styles.analyticsValue}>{healthStats.exerciseMinutes} min</Text>
            </View>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Steps Per Day</Text>
              <Text style={styles.analyticsValue}>{healthStats.stepsPerDay.toLocaleString()}</Text>
            </View>
          </View>
          
          <View style={styles.dataDisclaimerContainer}>
            <Ionicons name="information-circle" size={20} color="#6B7280" />
            <Text style={styles.dataDisclaimerText}>
              These are factual data points from your health tracking. Consult healthcare professionals for medical interpretation.
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  );

  const renderCosts = () => (
    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Cost-Effective Health Resources</Text>
        <Text style={styles.sectionSubtitle}>
          Save money on healthcare with these verified resources
        </Text>
        
        {/* Featured Cost Plus Drugs */}
        <View style={styles.featuredResourceCard}>
          <View style={styles.featuredBadge}>
            <Ionicons name="star" size={16} color="#FFFFFF" />
            <Text style={styles.featuredBadgeText}>FEATURED</Text>
          </View>
          <View style={styles.costResourceHeader}>
            <View style={[styles.costResourceIcon, { backgroundColor: '#FC4C02' }]}>
              <Ionicons name="medical" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.costResourceInfo}>
              <Text style={styles.costResourceName}>Cost Plus Drugs</Text>
              <Text style={styles.costResourceDescription}>
                Mark Cuban's transparent pricing initiative - helping people save on prescription medications
              </Text>
              <Text style={styles.costResourceSavings}>Up to 90% savings on prescription drugs</Text>
            </View>
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            </View>
          </View>
          <TouchableOpacity 
            style={[styles.costResourceButton, { backgroundColor: '#FC4C02' }]}
            onPress={() => Linking.openURL('https://www.costplusdrugs.com/mission/')}
          >
            <Text style={styles.costResourceButtonText}>Visit Cost Plus Drugs</Text>
            <Ionicons name="open-outline" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        
        {/* Other Resources */}
        <Text style={styles.categoryTitle}>Other Pharmacy Options</Text>
        {costResources.filter(r => r.id !== 'costplus-drugs').map((resource) => (
          <View key={resource.id} style={styles.costResourceCard}>
            <View style={styles.costResourceHeader}>
              <View style={styles.costResourceIcon}>
                <Ionicons 
                  name={getCostResourceIcon(resource.category)} 
                  size={24} 
                  color="#3154A5" 
                />
              </View>
              <View style={styles.costResourceInfo}>
                <Text style={styles.costResourceName}>{resource.name}</Text>
                <Text style={styles.costResourceDescription}>{resource.description}</Text>
                <Text style={styles.costResourceSavings}>{resource.costSavings}</Text>
              </View>
              {resource.verified && (
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                </View>
              )}
            </View>
            <TouchableOpacity 
              style={styles.costResourceButton}
              onPress={() => Linking.openURL(resource.url)}
            >
              <Text style={styles.costResourceButtonText}>Visit Resource</Text>
              <Ionicons name="open-outline" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ))}
        
        <View style={styles.disclaimerContainer}>
          <Ionicons name="information-circle" size={20} color="#6B7280" />
          <Text style={styles.disclaimerText}>
            These resources are provided for informational purposes. We do not take referrals or commissions from medication sales. 
            Always consult with healthcare professionals for medical advice.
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
      case 'analytics':
        return renderAnalytics();
      case 'costs':
        return renderCosts();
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

const getProteinStatusColor = (status: string): string => {
  switch (status) {
    case 'optimal':
      return '#10B981';
    case 'deficient':
      return '#F59E0B';
    case 'excessive':
      return '#EF4444';
    default:
      return '#6B7280';
  }
};

const getTradingSignalColor = (signal: string): string => {
  switch (signal) {
    case 'BULLISH':
    case 'AGGRESSIVE':
    case 'CONFIDENT':
    case 'HIGH_RISK':
      return '#10B981';
    case 'BEARISH':
    case 'DEFENSIVE':
    case 'CAUTIOUS':
    case 'LOW_RISK':
      return '#EF4444';
    default:
      return '#6B7280';
  }
};

const getHealthMetricColor = (metric: string): string => {
  switch (metric) {
    case 'LOW':
    case 'EXCELLENT':
    case 'HIGH':
    case 'IMPROVING':
      return '#10B981';
    case 'HIGH':
    case 'POOR':
    case 'LOW':
    case 'DECLINING':
      return '#EF4444';
    case 'MEDIUM':
    case 'GOOD':
    case 'STABLE':
      return '#F59E0B';
    default:
      return '#6B7280';
  }
};

const getRiskColor = (risk: string): string => {
  switch (risk) {
    case 'low':
      return '#10B981';
    case 'moderate':
      return '#F59E0B';
    case 'high':
      return '#EF4444';
    default:
      return '#6B7280';
  }
};

const getCostResourceIcon = (category: string): string => {
  switch (category) {
    case 'medication':
      return 'medical';
    case 'supplements':
      return 'nutrition';
    case 'equipment':
      return 'fitness';
    case 'services':
      return 'people';
    default:
      return 'help-circle';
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
  analyticsCard: {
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
  analyticsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  analyticsLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  analyticsValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  recommendationsContainer: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  recommendationsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
    marginBottom: 8,
  },
  recommendationItem: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
    lineHeight: 20,
  },
  doctorReferralContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  doctorReferralText: {
    fontSize: 14,
    color: '#EF4444',
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
  costResourceCard: {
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
  costResourceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  costResourceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F9FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  costResourceInfo: {
    flex: 1,
  },
  costResourceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  costResourceDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 4,
  },
  costResourceSavings: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  verifiedBadge: {
    marginLeft: 8,
  },
  costResourceButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  costResourceButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  disclaimerContainer: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
    alignItems: 'flex-start',
  },
  disclaimerText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 12,
    flex: 1,
    lineHeight: 18,
  },
  dataDisclaimerContainer: {
    flexDirection: 'row',
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    alignItems: 'flex-start',
  },
  dataDisclaimerText: {
    fontSize: 12,
    color: '#3154A5',
    marginLeft: 12,
    flex: 1,
    lineHeight: 18,
  },
  featuredResourceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#FC4C02',
  },
  featuredBadge: {
    backgroundColor: '#FC4C02',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  featuredBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 4,
  },
});

export default HealthScreen;

