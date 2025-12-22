import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  ActivityIndicator, 
  Alert,
  Dimensions,
  Modal
} from 'react-native';
import { Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import HealthService, { 
  type HealthData, 
  type HealthGoal, 
  type HealthInsight,
  type TradingSignal,
  type HealthStats,
  type HealthCostResource,
  type HealthSourceConfig,
  type AggregatedHealthData,
  type HealthProvider
} from '../services/HealthService';
import { useAuth } from '../context/UnifiedAuthContext';
import SmartOAuthRouter from '../components/SmartOAuthRouter';
import ComprehensiveSettingsService from '../services/ComprehensiveSettingsService';

const { width } = Dimensions.get('window');

type HealthTab = 'overview' | 'fitness' | 'sleep' | 'nutrition' | 'providers' | 'analytics' | 'costs';

const HealthScreen: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<HealthTab>('overview');
  const [loading, setLoading] = useState(false);
  const [healthData, setHealthData] = useState<HealthData[]>([]);
  const [goals, setGoals] = useState<HealthGoal[]>([]);
  const [insights, setInsights] = useState<HealthInsight[]>([]);
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set());
  const [analytics, setAnalytics] = useState<any>(null);
  const [tradingSignals, setTradingSignals] = useState<TradingSignal | null>(null);
  const [healthStats, setHealthStats] = useState<HealthStats | null>(null);
  const [costResources, setCostResources] = useState<HealthCostResource[]>([]);
  const [sourceConfigs, setSourceConfigs] = useState<HealthSourceConfig[]>([]);
  const [showSourceConfig, setShowSourceConfig] = useState(false);
  const [showOAuthRouter, setShowOAuthRouter] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [healthPrivacy, setHealthPrivacy] = useState<{
    showOnWallet: boolean;
    providers: Record<string, boolean>;
  }>({
    showOnWallet: false,
    providers: {}
  });
  const [providers, setProviders] = useState<HealthProvider[]>([]);

  const healthService = HealthService.getInstance();

  useEffect(() => {
    loadGoals();
    loadInsights();
    loadCostResources();
    checkProviderConnections();
    loadHealthPrivacySettings();
  }, []);

  useEffect(() => {
    // Reload data when providers are connected or data changes
    if (connectedProviders.size > 0) {
      loadHealthData();
      loadSourceConfigs();
    }
  }, [connectedProviders]);

  useEffect(() => {
    // Reload analytics when source configs change
    if (connectedProviders.size > 0 && sourceConfigs.length > 0) {
      loadAnalytics();
      loadAdvancedAnalytics();
    }
  }, [sourceConfigs, connectedProviders]);

  const loadHealthData = async () => {
    try {
      setLoading(true);
      const data = await healthService.getHealthData('user1');
      // Filter to only show OAuth-connected data
      const oauthData = data.filter(d => d.readFrom === 'oauth');
      // Apply privacy toggles: only show when allowed
      const visibleData = getVisibleHealthData(oauthData);
      setHealthData(visibleData);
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

  const loadSourceConfigs = async () => {
    try {
      const configs = await healthService.getSourceConfigs('user1');
      // If no configs exist, create defaults from connected providers
      if (configs.length === 0 && healthData.length > 0) {
        const defaultConfigs = createDefaultSourceConfigsFromData(healthData);
        setSourceConfigs(defaultConfigs);
      } else {
        setSourceConfigs(configs);
      }
    } catch (error) {
      console.error('Error loading source configs:', error);
    }
  };

  const createDefaultSourceConfigsFromData = (data: HealthData[]): HealthSourceConfig[] => {
    const configs: HealthSourceConfig[] = [];
    const seenSources = new Set<string>();

    data.forEach(d => {
      if (d.sourceId && !seenSources.has(`${d.sourceId}_${d.dataType}`)) {
        seenSources.add(`${d.sourceId}_${d.dataType}`);
        configs.push({
          sourceId: d.sourceId,
          provider: d.provider,
          dataType: d.dataType,
          enabled: true, // All enabled by default
          preferred: false // User can set preferred source
        });
      }
    });

    return configs;
  };

  const loadAnalytics = async () => {
    try {
      const analyticsData = await healthService.getHealthAnalytics('user1', 'week', sourceConfigs);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const loadAdvancedAnalytics = async () => {
    try {
      // Only load analytics if user has connected providers and OAuth data
      const oauthData = getVisibleHealthData(healthData.filter(d => d.readFrom === 'oauth'));
      if (oauthData.length === 0 || connectedProviders.size === 0) {
        return;
      }

      // Load health metrics from OAuth provider data only
      const signals = await healthService.generateHealthMetrics('user1', oauthData);
      setTradingSignals(signals);

      // Load health stats from OAuth provider data only
      const statsData = await healthService.getHealthStats('user1', oauthData);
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
      const providerList = await healthService.getHealthProviders();
      const connected = new Set(
        providerList.filter(p => p.isConnected).map(p => p.id)
      );
      setConnectedProviders(connected);
      setProviders(providerList);
    } catch (error) {
      console.error('Error checking provider connections:', error);
    }
  };

  const loadHealthPrivacySettings = async () => {
    try {
      const settingsService = ComprehensiveSettingsService.getInstance();
      const settings = await settingsService.getUserSettings('user1');
      const healthSettings = settings.pageSettings['Health']?.healthPrivacy;
      if (healthSettings) {
        setHealthPrivacy({
          showOnWallet: healthSettings.showOnWallet ?? false,
          providers: healthSettings.providers ?? {}
        });
      }
    } catch (error) {
      console.error('Error loading health privacy settings:', error);
    }
  };

  const saveHealthPrivacySettings = async (updates: { showOnWallet?: boolean; providers?: Record<string, boolean> }) => {
    try {
      const settingsService = ComprehensiveSettingsService.getInstance();
      const settings = await settingsService.getUserSettings('user1');
      const updatedPrivacy = { 
        ...healthPrivacy, 
        ...updates,
        providers: { ...healthPrivacy.providers, ...(updates.providers || {}) }
      };
      setHealthPrivacy(updatedPrivacy);
      
      if (!settings.pageSettings['Health']) {
        settings.pageSettings['Health'] = {
          pageId: 'Health',
          pageName: 'Health',
          oauthConfigs: {},
          walletDisplay: {
            showOnChain: false,
            showOffChain: false,
            highlightItems: [],
            showBadgesAlways: false
          },
          tabs: []
        };
      }
      
      settings.pageSettings['Health'].healthPrivacy = updatedPrivacy;
      await settingsService.updateSettings('user1', settings);

      // Re-apply privacy filter to current data
      const data = await healthService.getHealthData('user1');
      const oauthData = data.filter(d => d.readFrom === 'oauth');
      setHealthData(getVisibleHealthData(oauthData));
    } catch (error) {
      console.error('Error saving health privacy settings:', error);
    }
  };

  // Visible data based on privacy toggles
  const getVisibleHealthData = (data: HealthData[]) => {
    if (!healthPrivacy.showOnWallet) return [];
    const allowedProviders = healthPrivacy.providers;
    return data.filter(d => allowedProviders[d.provider.toLowerCase().replace(/\s+/g, '-')] || allowedProviders[d.provider] || allowedProviders[d.sourceId || '']);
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
      {/* Privacy Settings Button */}
      <View style={styles.privacySettingsContainer}>
        <TouchableOpacity 
          style={styles.privacySettingsButton}
          onPress={() => setShowPrivacySettings(true)}
        >
          <Ionicons name="lock-closed" size={20} color="#3154A5" />
          <Text style={styles.privacySettingsText}>Privacy & Wallet Display</Text>
          <Ionicons name="chevron-forward" size={20} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* Daily Summary from OAuth Providers */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Text style={styles.summaryTitle}>Today's Summary</Text>
          {connectedProviders.size > 0 && (
            <TouchableOpacity 
              style={styles.configButton}
              onPress={() => setShowSourceConfig(true)}
            >
              <Ionicons name="settings-outline" size={18} color="#3154A5" />
            </TouchableOpacity>
          )}
        </View>
        {connectedProviders.size > 0 && analytics ? (
          <>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryItem}>
                <View style={styles.summaryValueContainer}>
                  <Text style={styles.summaryValue}>
                    {analytics?.totalSteps?.toLocaleString() || '0'}
                  </Text>
                  {analytics?.estimatedStepsDoubleCount > 0 && (
                    <Text style={styles.doubleCountWarning}>
                      ~{analytics.estimatedStepsDoubleCount} est. double count
                    </Text>
                  )}
                </View>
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
            {analytics?.sourceBreakdown?.steps?.sources.length > 0 && (
              <View style={styles.sourcesList}>
                <Text style={styles.sourcesListTitle}>Sources:</Text>
                {analytics.sourceBreakdown.steps.sources.map((source, index) => (
                  <Text key={index} style={styles.sourceItem}>
                    {source.provider}: {source.value.toLocaleString()} steps
                  </Text>
                ))}
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="stats-chart" size={32} color="#D1D5DB" />
            <Text style={[styles.emptyStateText, { fontSize: 14, marginTop: 8 }]}>
              Connect providers to see summary data
            </Text>
          </View>
        )}
      </View>

      {/* Recent Health Data from OAuth Providers */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Recent Data from OAuth-Connected Providers</Text>
        {connectedProviders.size > 0 && healthData.length > 0 ? (
          healthData.slice(0, 4).map(renderHealthCard)
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="pulse" size={48} color="#D1D5DB" />
            <Text style={styles.emptyStateText}>No OAuth-connected health data available</Text>
              <Text style={styles.emptyStateSubtext}>
                Connect a health provider via OAuth (Strava, Fitbit, Google Fit) and enable it in Privacy to start tracking your health data
              </Text>
            <TouchableOpacity 
              style={styles.connectProviderButton}
              onPress={() => setActiveTab('providers')}
            >
              <Text style={styles.connectProviderButtonText}>Connect Providers</Text>
            </TouchableOpacity>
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
      {/* Health Metrics from Providers */}
      {connectedProviders.size > 0 && healthData.length > 0 && tradingSignals ? (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Health Metrics Analysis</Text>
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsRow}>
              <Text style={styles.analyticsLabel}>Stress Level</Text>
              <Text style={[styles.analyticsValue, { color: getHealthMetricColor(tradingSignals.stressLevel, 'stress') }]}>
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
      ) : (
        <View style={styles.emptyState}>
          <Ionicons name="link" size={48} color="#D1D5DB" />
          <Text style={styles.emptyStateText}>No Provider Data Available</Text>
          <Text style={styles.emptyStateSubtext}>
            Connect health providers (Strava, Apple Health, Fitbit, etc.) to see your health metrics and analytics
          </Text>
          <TouchableOpacity 
            style={styles.connectProviderButton}
            onPress={() => setActiveTab('providers')}
          >
            <Text style={styles.connectProviderButtonText}>Connect Providers</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Health Statistics from Providers */}
      {connectedProviders.size > 0 && healthData.length > 0 && healthStats ? (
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
              Data displayed from your connected health providers. Consult healthcare professionals for medical interpretation.
            </Text>
          </View>
        </View>
      ) : connectedProviders.size === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="fitness" size={48} color="#D1D5DB" />
          <Text style={styles.emptyStateText}>Connect Providers to View Stats</Text>
          <Text style={styles.emptyStateSubtext}>
            Your health statistics will be displayed here once you connect your health tracking providers
          </Text>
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
        
        {/* Resources sorted by cost savings and speed */}
        {costResources.map((resource) => (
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
                <View style={styles.costResourceNameRow}>
                  <Text style={styles.costResourceName}>{resource.name}</Text>
                  {resource.deliverySpeed === 'FAST' && (
                    <View style={styles.speedBadge}>
                      <Ionicons name="flash" size={12} color="#F59E0B" />
                      <Text style={styles.speedBadgeText}>FAST</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.costResourceDescription}>{resource.description}</Text>
                <View style={styles.savingsRow}>
                  <Text style={styles.costResourceSavings}>{resource.costSavings}</Text>
                  {resource.averageSavings > 0 && (
                    <Text style={styles.averageSavingsText}>
                      Avg: {resource.averageSavings}% savings
                    </Text>
                  )}
                </View>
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
            Resources are sorted by cost savings and delivery speed. We are an aggregator and do not take referrals, 
            commissions, or affiliate payments from medication/pharmacy sales. Amazon Associates program does not allow 
            medical/pharmacy referrals. Always consult with healthcare professionals for medical advice.
          </Text>
        </View>
      </View>

      {/* Source Configuration Modal */}
      <Modal visible={showSourceConfig} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.configModal}>
            <View style={styles.configModalHeader}>
              <Text style={styles.configModalTitle}>Configure Data Sources</Text>
              <TouchableOpacity onPress={() => setShowSourceConfig(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.configModalContent}>
              <Text style={styles.configModalSubtitle}>
                Select which data sources to include in your totals. You can cross-reference data
                and choose the most accurate source for each metric.
              </Text>

              {/* Group configs by data type */}
              {['steps', 'heart_rate', 'sleep', 'workout', 'calories'].map(dataType => {
                const typeConfigs = sourceConfigs.filter(c => c.dataType === dataType);
                if (typeConfigs.length === 0) return null;

                return (
                  <View key={dataType} style={styles.configTypeSection}>
                    <Text style={styles.configTypeTitle}>
                      {dataType.charAt(0).toUpperCase() + dataType.slice(1).replace('_', ' ')}
                    </Text>
                    {typeConfigs.map((config, index) => (
                      <View key={index} style={styles.configItem}>
                        <View style={styles.configItemInfo}>
                          <Text style={styles.configItemProvider}>{config.provider}</Text>
                          <Text style={styles.configItemSource}>
                            {healthData.find(d => d.sourceId === config.sourceId)?.readFrom === 'device' ? 'Device' : 'OAuth'}
                          </Text>
                        </View>
                        <View style={styles.configItemControls}>
                          <TouchableOpacity
                            style={[
                              styles.configToggle,
                              config.enabled && styles.configToggleActive
                            ]}
                            onPress={() => {
                              const updated = sourceConfigs.map(c =>
                                c.sourceId === config.sourceId ? { ...c, enabled: !c.enabled } : c
                              );
                              setSourceConfigs(updated);
                              healthService.saveSourceConfigs('user1', updated);
                            }}
                          >
                            <Ionicons 
                              name={config.enabled ? 'checkmark' : 'close'} 
                              size={16} 
                              color={config.enabled ? '#FFFFFF' : '#9CA3AF'} 
                            />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.configPreferredButton,
                              config.preferred && styles.configPreferredButtonActive
                            ]}
                            onPress={() => {
                              const updated = sourceConfigs.map(c =>
                                c.dataType === config.dataType
                                  ? { ...c, preferred: c.sourceId === config.sourceId }
                                  : { ...c, preferred: false }
                              );
                              setSourceConfigs(updated);
                              healthService.saveSourceConfigs('user1', updated);
                            }}
                          >
                            <Ionicons 
                              name="star" 
                              size={14} 
                              color={config.preferred ? '#F59E0B' : '#9CA3AF'} 
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                );
              })}

              <View style={styles.configModalFooter}>
                <TouchableOpacity
                  style={styles.configSaveButton}
                  onPress={() => {
                    healthService.saveSourceConfigs('user1', sourceConfigs);
                    setShowSourceConfig(false);
                    loadAnalytics();
                  }}
                >
                  <Text style={styles.configSaveButtonText}>Save Configuration</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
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

  // Show OAuth router if not authenticated
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Health & Wellness" />
        <View style={styles.emptyState}>
          <Ionicons name="lock-closed" size={64} color="#6B7280" />
          <Text style={styles.emptyText}>
            Connect Health Providers
          </Text>
          <Text style={styles.emptySubtext}>
            Connect OAuth providers to access health data and analytics
          </Text>
          {showOAuthRouter ? (
            <SmartOAuthRouter
              targetFeature="health"
              onComplete={() => {
                setShowOAuthRouter(false);
                loadHealthData();
              }}
              onCancel={() => setShowOAuthRouter(false)}
            />
          ) : (
            <TouchableOpacity
              onPress={() => setShowOAuthRouter(true)}
              style={styles.connectButton}
            >
              <Ionicons name="log-in" size={20} color="#FFFFFF" />
              <Text style={styles.connectButtonText}>Set Up OAuth</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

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

      {/* Privacy Settings Modal */}
      <Modal visible={showPrivacySettings} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.configModal}>
            <View style={styles.configModalHeader}>
              <Text style={styles.configModalTitle}>Health Data Privacy</Text>
              <TouchableOpacity onPress={() => setShowPrivacySettings(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.configModalContent}>
              <Text style={styles.configModalSubtitle}>
                Control how your OAuth-connected health data is displayed. Data is private by default.
              </Text>

              <View style={styles.privacySettingRow}>
                <View style={styles.privacySettingInfo}>
                  <Ionicons name="eye-off" size={20} color="#3154A5" />
                  <View style={styles.privacySettingText}>
                    <Text style={styles.privacySettingLabel}>Show Health Data</Text>
                    <Text style={styles.privacySettingDescription}>
                      Master toggle for displaying OAuth-connected health data on this page and wallet display.
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[
                    styles.toggleSwitch,
                    { backgroundColor: healthPrivacy.showOnWallet ? '#10B981' : '#9CA3AF' }
                  ]}
                  onPress={() => saveHealthPrivacySettings({ showOnWallet: !healthPrivacy.showOnWallet })}
                >
                  <View
                    style={[
                      styles.toggleThumb,
                      { transform: [{ translateX: healthPrivacy.showOnWallet ? 20 : 0 }] }
                    ]}
                  />
                </TouchableOpacity>
              </View>

              {providers.filter(p => connectedProviders.has(p.id)).length > 0 && (
                <>
                  <Text style={[styles.configModalSubtitle, { marginTop: 12 }]}>
                    Enable by provider
                  </Text>
                  {providers.filter(p => connectedProviders.has(p.id)).map(provider => {
                    const providerKey = provider.id;
                    const isEnabled = healthPrivacy.providers[providerKey] ?? false;
                    return (
                      <View key={providerKey} style={styles.privacySettingRow}>
                        <View style={styles.privacySettingInfo}>
                          <Ionicons name={provider.icon as any} size={20} color={provider.color || '#3154A5'} />
                          <View style={styles.privacySettingText}>
                            <Text style={styles.privacySettingLabel}>{provider.displayName}</Text>
                            <Text style={styles.privacySettingDescription}>
                              Allow {provider.displayName} OAuth data to be displayed.
                            </Text>
                          </View>
                        </View>
                        <TouchableOpacity
                          style={[
                            styles.toggleSwitch,
                            { backgroundColor: isEnabled ? '#10B981' : '#9CA3AF' }
                          ]}
                          onPress={() =>
                            saveHealthPrivacySettings({
                              providers: { [providerKey]: !isEnabled }
                            })
                          }
                        >
                          <View
                            style={[
                              styles.toggleThumb,
                              { transform: [{ translateX: isEnabled ? 20 : 0 }] }
                            ]}
                          />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </>
              )}

              <View style={styles.dataDisclaimerContainer}>
                <Ionicons name="information-circle" size={20} color="#6B7280" />
                <Text style={styles.dataDisclaimerText}>
                  Only OAuth-connected health data can be displayed. Device-based data remains private.
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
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

const getHealthMetricColor = (metric: string, context?: string): string => {
  // For stress level: LOW is good (green), HIGH is bad (red)
  // For sleep quality: HIGH is good (green), LOW is bad (red)
  // For exercise frequency: HIGH is good (green), LOW is bad (red)
  
  if (context === 'stress') {
    return metric === 'LOW' ? '#10B981' : metric === 'HIGH' ? '#EF4444' : '#F59E0B';
  }
  
  // For sleep quality and exercise frequency, HIGH is good
  if (metric === 'HIGH' || metric === 'IMPROVING') {
    return '#10B981';
  }
  
  if (metric === 'LOW' || metric === 'DECLINING') {
    return '#EF4444';
  }
  
  return '#F59E0B'; // MEDIUM, STABLE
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
  connectProviderButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 16,
  },
  connectProviderButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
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
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  configButton: {
    padding: 6,
  },
  summaryValueContainer: {
    alignItems: 'center',
  },
  doubleCountWarning: {
    fontSize: 10,
    color: '#F59E0B',
    marginTop: 2,
    fontWeight: '500',
  },
  sourcesList: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  sourcesListTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  sourceItem: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  configModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
  },
  configModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  configModalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  configModalContent: {
    padding: 20,
  },
  configModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 20,
  },
  configTypeSection: {
    marginBottom: 24,
  },
  configTypeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  configItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  configItemInfo: {
    flex: 1,
  },
  configItemProvider: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 2,
  },
  configItemSource: {
    fontSize: 12,
    color: '#6B7280',
  },
  configItemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  configToggle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  configToggleActive: {
    backgroundColor: '#10B981',
  },
  configPreferredButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  configPreferredButtonActive: {
    backgroundColor: '#FEF3C7',
  },
  configModalFooter: {
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  configSaveButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  configSaveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  costResourceNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  speedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  speedBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#F59E0B',
    marginLeft: 2,
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  averageSavingsText: {
    fontSize: 11,
    color: '#9CA3AF',
    marginLeft: 8,
  },
  betterHelpHeader: {
    marginBottom: 12,
  },
  betterHelpHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  betterHelpIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  betterHelpHeaderText: {
    flex: 1,
  },
  betterHelpSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  betterHelpCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  betterHelpDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  betterHelpFeatures: {
    marginBottom: 16,
  },
  betterHelpFeatureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  betterHelpFeatureText: {
    fontSize: 13,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
  },
  betterHelpButton: {
    backgroundColor: '#4A90E2',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  betterHelpButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  betterHelpLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
  },
  betterHelpLoadingText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  betterHelpRSSTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
    marginTop: 8,
  },
  betterHelpRSSItem: {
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
  betterHelpRSSItemContent: {
    flex: 1,
  },
  betterHelpRSSItemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 20,
  },
  betterHelpRSSItemDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    marginBottom: 12,
  },
  betterHelpRSSItemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  betterHelpRSSItemDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  privacySettingsContainer: {
    marginVertical: 16,
  },
  privacySettingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  privacySettingsText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginLeft: 12,
  },
  privacySettingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  privacySettingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 16,
  },
  privacySettingText: {
    flex: 1,
    marginLeft: 12,
  },
  privacySettingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  privacySettingDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  toggleSwitch: {
    width: 44,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
});

export default HealthScreen;

