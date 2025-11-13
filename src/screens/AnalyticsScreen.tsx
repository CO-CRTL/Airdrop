/**
 * AnalyticsScreen - Comprehensive, customizable analytics dashboard
 * Represents everyone with global data sources and personal customization
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
  Modal,
  TextInput,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, BarChart, PieChart, ProgressChart } from 'react-native-chart-kit';
import { useNavigation } from '@react-navigation/native';
import type { MainTabScreenProps } from '../navigation/types';
import AnalyticsService, { DataSource, UserCustomization, BlockchainAnalytics, CrossPlatformStats } from '../services/AnalyticsService';
import AdvertsDirectoryService from '../services/AdvertsDirectoryService';
import PrivacySettingsService from '../services/PrivacySettingsService';
import WorldBankService, { WorldBankCountryData, WorldBankTimeSeries } from '../services/WorldBankService';
import UniversalComponentHeader from '../components/common/UniversalComponentHeader';

const { width: screenWidth } = Dimensions.get('window');

interface AnalyticsScreenProps {}

const AnalyticsScreen: React.FC<AnalyticsScreenProps> = () => {
  const navigation = useNavigation();
  const [analyticsService] = useState(() => AnalyticsService.getInstance());
  const [privacyService] = useState(() => PrivacySettingsService.getInstance());
  const [worldBankService] = useState(() => WorldBankService.getInstance());
  
  const [worldBankData, setWorldBankData] = useState<WorldBankCountryData[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>('US');
  const [worldBankLoading, setWorldBankLoading] = useState(false);
  
  const [selectedTimeframe, setSelectedTimeframe] = useState('7D');
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [customizationModal, setCustomizationModal] = useState(false);
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [userCustomization, setUserCustomization] = useState<UserCustomization | null>(null);
  const [blockchainData, setBlockchainData] = useState<BlockchainAnalytics | null>(null);
  const [crossPlatformStats, setCrossPlatformStats] = useState<CrossPlatformStats | null>(null);

  const timeframes = [
    { key: '24H', label: '24H', icon: 'today' },
    { key: '7D', label: '7D', icon: 'calendar' },
    { key: '1M', label: '1M', icon: 'calendar-outline' },
    { key: '1Y', label: '1Y', icon: 'calendar-clear' },
    { key: 'ALL', label: 'ALL', icon: 'infinite' },
  ];

  const tabs = [
    { key: 'adverts', label: 'Adverts', icon: 'megaphone', color: '#3154A5' },
    { key: 'overview', label: 'Overview', icon: 'analytics', color: '#3154A5' },
    { key: 'worldbank', label: 'World Bank', icon: 'globe', color: '#14B8A6' },
    { key: 'blockchain', label: 'Blockchain', icon: 'diamond', color: '#FF6B35' },
    { key: 'social', label: 'Social', icon: 'people', color: '#1DA1F2' },
    { key: 'gaming', label: 'Gaming', icon: 'game-controller', color: '#7C3AED' },
    { key: 'music', label: 'Music', icon: 'musical-notes', color: '#1DB954' },
    { key: 'finance', label: 'Finance', icon: 'trending-up', color: '#10B981' },
    { key: 'prediction', label: 'Predictions', icon: 'analytics', color: '#00D4AA' },
    { key: 'health', label: 'Health', icon: 'heart', color: '#EF4444' },
    { key: 'news', label: 'News', icon: 'newspaper', color: '#F59E0B' },
    { key: 'custom', label: 'Custom', icon: 'settings', color: '#8B5CF6' },
    { key: 'privacy', label: 'Privacy', icon: 'shield-checkmark', color: '#10B981' },
  ];

  const renderAdvertsTab = () => {
    const grouped = AdvertsDirectoryService.getProvidersGrouped();
    return (
      <ScrollView style={styles.tabContainer}>
        <View style={{ padding: 12, gap: 16 }}>
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 18, fontWeight: '700' }}>Adverts & Referrals</Text>
            <Text style={{ fontSize: 12, opacity: 0.7 }}>Transparent directory of advertising platforms, referral schemes, exchanges, and analytics tools. Alphabetical within sections with Adverts pinned on top.</Text>
          </View>

          {grouped.map(section => (
            <View key={section.category} style={{ gap: 8 }}>
              <Text style={{ fontSize: 16, fontWeight: '600' }}>{section.category}</Text>
              <View style={{ gap: 8 }}>
                {section.providers.map(p => (
                  <TouchableOpacity key={p.id} onPress={() => {
                    try {
                      // Web
                      if ((global as any)?.window?.open) {
                        (global as any).window.open(p.referralUrl || p.url, '_blank');
                        return;
                      }
                    } catch {}
                  }}>
                    <View style={{ padding: 12, borderRadius: 12, backgroundColor: '#FFFFFF', gap: 4 }}>
                      <Text style={{ fontSize: 15, fontWeight: '600' }}>{p.name}</Text>
                      {p.description ? (<Text style={{ fontSize: 12, opacity: 0.75 }}>{p.description}</Text>) : null}
                      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                        <Text style={{ fontSize: 12, color: '#3154A5' }}>{p.url.replace(/^https?:\/\//, '')}</Text>
                        {p.referralUrl ? (<Text style={{ fontSize: 12, color: '#10B981' }}>Referral available</Text>) : null}
                        {p.supportedChains && p.supportedChains.length ? (
                          <Text style={{ fontSize: 12, opacity: 0.7 }}>Chains: {p.supportedChains.join(', ')}</Text>
                        ) : null}
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  };

  const loadData = useCallback(async () => {
    try {
      const sources = analyticsService.getDataSources();
      const customization = analyticsService.getUserCustomization();
      const blockchain = await analyticsService.getBlockchainAnalytics();
      const crossPlatform = await analyticsService.getPrivacyCompliantCrossPlatformStats();
      const platformAnalytics = await analyticsService.getPlatformAnalytics();

      setDataSources(sources);
      setUserCustomization(customization);
      setBlockchainData(blockchain);
      setCrossPlatformStats(crossPlatform);
      
      // Store platform analytics for use in UI
      if (platformAnalytics) {
        // You can add state for platform analytics if needed
        console.log('Platform Analytics loaded:', platformAnalytics);
      }
    } catch (error) {
      console.error('Error loading analytics data:', error);
    }
  }, [analyticsService]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  useEffect(() => {
    loadData();
    analyticsService.initialize();
    loadWorldBankData();
  }, [loadData, analyticsService]);

  const loadWorldBankData = async () => {
    try {
      setWorldBankLoading(true);
      // Load data for major countries
      const countries = ['US', 'GB', 'CN', 'IN', 'DE', 'JP', 'FR', 'CA', 'AU', 'BR'];
      const data = await worldBankService.getMultipleCountriesData(countries);
      setWorldBankData(data);
    } catch (error) {
      console.error('Error loading World Bank data:', error);
    } finally {
      setWorldBankLoading(false);
    }
  };

  const toggleDataSource = async (sourceId: string, enabled: boolean) => {
    await analyticsService.toggleDataSource(sourceId, enabled);
    await loadData();
  };

  const renderOverviewTab = () => (
    <ScrollView style={styles.tabContent}>
      {/* Global Stats Cards */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="globe" size={24} color="#3154A5" />
          <Text style={styles.statValue}>2.4B</Text>
          <Text style={styles.statLabel}>Global Users</Text>
          <Text style={styles.statSubtext}>Across all platforms</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="trending-up" size={24} color="#10B981" />
          <Text style={styles.statValue}>+15%</Text>
          <Text style={styles.statLabel}>Growth Rate</Text>
          <Text style={styles.statSubtext}>This month</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="time" size={24} color="#F59E0B" />
          <Text style={styles.statValue}>4.2h</Text>
          <Text style={styles.statLabel}>Avg Daily Use</Text>
          <Text style={styles.statSubtext}>Per user</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="star" size={24} color="#EF4444" />
          <Text style={styles.statValue}>4.8</Text>
          <Text style={styles.statLabel}>Rating</Text>
          <Text style={styles.statSubtext}>User satisfaction</Text>
        </View>
      </View>

      {/* Cross-Platform Stats */}
      {crossPlatformStats && (
        <View style={styles.section}>
          <UniversalComponentHeader
            title="Your Cross-Platform Activity"
            itemId="cross_platform_activity"
            itemType="analytics"
            metadata={{
              totalMinutesWatched: crossPlatformStats.totalMinutesWatched,
              totalMinutesListened: crossPlatformStats.totalMinutesListened,
              totalAirdropsDispensed: crossPlatformStats.totalAirdropsDispensed,
              totalTransactions: crossPlatformStats.totalTransactions,
            }}
            showActions={[true, true, true, true, true, true, true, true]}
          />
          <View style={styles.activityGrid}>
            <View style={styles.activityCard}>
              <Ionicons name="play-circle" size={20} color="#FF0000" />
              <Text style={styles.activityValue}>{crossPlatformStats.totalMinutesWatched}</Text>
              <Text style={styles.activityLabel}>Minutes Watched</Text>
            </View>
            <View style={styles.activityCard}>
              <Ionicons name="musical-notes" size={20} color="#1DB954" />
              <Text style={styles.activityValue}>{crossPlatformStats.totalMinutesListened}</Text>
              <Text style={styles.activityLabel}>Minutes Listened</Text>
            </View>
            <View style={styles.activityCard}>
              <Ionicons name="gift" size={20} color="#8B5CF6" />
              <Text style={styles.activityValue}>{crossPlatformStats.totalAirdropsDispensed}</Text>
              <Text style={styles.activityLabel}>Airdrops Dispensed</Text>
            </View>
            <View style={styles.activityCard}>
              <Ionicons name="swap-horizontal" size={20} color="#F7931A" />
              <Text style={styles.activityValue}>{crossPlatformStats.totalTransactions}</Text>
              <Text style={styles.activityLabel}>Transactions</Text>
            </View>
          </View>
        </View>
      )}

      {/* Global Trends Chart */}
      <View style={styles.chartSection}>
        <UniversalComponentHeader
          title="Global Activity Trends"
          itemId="global_activity_trends"
          itemType="analytics"
          metadata={{}}
          showActions={[true, true, true, true, true, true, true, true]}
        />
        <LineChart
          data={{
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
              data: [1000, 1200, 1500, 1800, 2000, 2400],
              color: (opacity = 1) => `rgba(49, 84, 165, ${opacity})`,
            }]
          }}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            backgroundColor: '#ffffff',
            backgroundGradientFrom: '#ffffff',
            backgroundGradientTo: '#ffffff',
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(49, 84, 165, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
            style: { borderRadius: 16 },
          }}
        />
      </View>

      {/* Global Stats by Country (clickable chips) */}
      <View style={styles.section}>
        <UniversalComponentHeader
          title="Global Stats by Country"
          itemId="global_stats_by_country"
          itemType="analytics"
          metadata={{}}
          showActions={[true, true, true, true, true, true, true, true]}
        />
        <View style={styles.countryChips}>
          {['Global', 'US', 'EU', 'India', 'Australia', 'Japan', 'Brazil', 'UK'].map(country => (
            <TouchableOpacity 
              key={country} 
              style={styles.countryChip}
              onPress={() => {
                // Navigate to Maps screen with country filter
                navigation.navigate('Main', {
                  screen: 'Maps',
                  params: { countryFilter: country }
                });
              }}
            >
              <Text style={styles.countryChipText}>{country}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.globalUptime}>
          <Text style={styles.globalUptimeTitle}>Chain Uptime</Text>
          <View style={styles.uptimeRow}>
            <Text style={styles.uptimeChain}>Ergo</Text>
            <Text style={styles.uptimeValue}>100%</Text>
          </View>
          <View style={styles.uptimeRow}>
            <Text style={styles.uptimeChain}>Cardano</Text>
            <Text style={styles.uptimeValue}>100%</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderWorldBankTab = () => (
    <ScrollView style={styles.tabContent} refreshControl={<RefreshControl refreshing={worldBankLoading} onRefresh={loadWorldBankData} />}>
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="globe" size={24} color="#14B8A6" />
          <Text style={styles.statValue}>{worldBankData.length}</Text>
          <Text style={styles.statLabel}>Countries</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="leaf" size={24} color="#10B981" />
          <Text style={styles.statValue}>
            {worldBankData.reduce((sum, d) => sum + (d.co2EmissionsTotal || 0), 0).toFixed(0)}
          </Text>
          <Text style={styles.statLabel}>Total CO₂ (Mt)</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="trending-up" size={24} color="#F59E0B" />
          <Text style={styles.statValue}>
            {worldBankData.length > 0 
              ? (worldBankData.reduce((sum, d) => sum + (d.gdpPerCapita || 0), 0) / worldBankData.length).toFixed(0)
              : '0'}
          </Text>
          <Text style={styles.statLabel}>Avg GDP/Capita</Text>
        </View>
      </View>

      {/* Country Selector */}
      <View style={styles.countrySelector}>
        <UniversalComponentHeader
          title="Select Country"
          itemId="select_country"
          itemType="analytics"
          metadata={{}}
          showActions={[true, true, true, true, true, true, true, true]}
        />
        <View style={styles.countryChips}>
          {['US', 'GB', 'CN', 'IN', 'DE', 'JP', 'FR', 'CA', 'AU', 'BR'].map(country => (
            <TouchableOpacity
              key={country}
              style={[
                styles.countryChip,
                selectedCountry === country && styles.countryChipActive
              ]}
              onPress={() => setSelectedCountry(country)}
            >
              <Text style={[
                styles.countryChipText,
                selectedCountry === country && styles.countryChipTextActive
              ]}>
                {country}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Country Data Cards */}
      {worldBankData
        .filter(d => d.countryCode === selectedCountry)
        .map(data => (
          <View key={data.countryCode} style={styles.blockchainCard}>
            <UniversalComponentHeader
              title={data.countryName}
              subtitle={`${data.countryCode} • ${data.year}`}
              itemId={`country_${data.countryCode}_${data.year}`}
              itemType="custom"
              metadata={{
                countryCode: data.countryCode,
                countryName: data.countryName,
                year: data.year,
              }}
              showActions={[true, true, true, true, true, true, true, true]}
            />

            <View style={styles.metricRow}>
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>
                  {data.co2Emissions?.toFixed(2) || 'N/A'}
                </Text>
                <Text style={styles.metricLabel}>CO₂ per Capita (t)</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>
                  {data.co2EmissionsTotal ? (data.co2EmissionsTotal / 1000).toFixed(1) : 'N/A'}
                </Text>
                <Text style={styles.metricLabel}>Total CO₂ (Mt)</Text>
              </View>
            </View>

            <View style={styles.metricRow}>
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>
                  {data.gdpPerCapita ? `$${data.gdpPerCapita.toLocaleString()}` : 'N/A'}
                </Text>
                <Text style={styles.metricLabel}>GDP per Capita</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>
                  {data.renewableEnergy ? `${data.renewableEnergy.toFixed(1)}%` : 'N/A'}
                </Text>
                <Text style={styles.metricLabel}>Renewable Energy</Text>
              </View>
            </View>
          </View>
        ))}

      {/* All Countries Comparison */}
      <View style={styles.blockchainCard}>
        <Text style={styles.blockchainTitle}>All Countries Comparison</Text>
        {worldBankData.map(data => (
          <View key={data.countryCode} style={styles.metricRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>{data.countryName}</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {data.co2Emissions?.toFixed(2) || 'N/A'} t/capita
              </Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {data.renewableEnergy ? `${data.renewableEnergy.toFixed(1)}%` : 'N/A'}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.privacyCard}>
        <View style={styles.privacyHeader}>
          <Ionicons name="information-circle" size={24} color="#14B8A6" />
          <Text style={styles.privacyTitle}>World Bank Data</Text>
        </View>
        <Text style={styles.privacyNotice}>
          Data sourced from World Bank Open Data API (data.worldbank.org). 
          CO₂ emissions, GDP, and renewable energy statistics are updated annually.
        </Text>
      </View>
    </ScrollView>
  );

  const renderBlockchainTab = () => (
    <ScrollView style={styles.tabContent}>
      {blockchainData && (
        <>
          {/* Ergo Analytics */}
          <View style={styles.blockchainCard}>
            <View style={styles.blockchainHeader}>
              <Ionicons name="diamond" size={24} color="#FF6B35" />
              <Text style={styles.blockchainTitle}>Ergo Network</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>Active</Text>
              </View>
            </View>
            <View style={styles.blockchainMetrics}>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.ergo.totalTransactions.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Transactions</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.ergo.activeAddresses.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Active Addresses</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.ergo.networkHashrate} TH/s</Text>
                  <Text style={styles.metricLabel}>Hashrate</Text>
                </View>
              </View>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.ergo.blockHeight.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Block Height</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.ergo.avgBlockTime}s</Text>
                  <Text style={styles.metricLabel}>Avg Block Time</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.ergo.treasuryBalance.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Treasury Balance</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Cardano Analytics */}
          <View style={styles.blockchainCard}>
            <View style={styles.blockchainHeader}>
              <Ionicons name="layers" size={24} color="#0033AD" />
              <Text style={styles.blockchainTitle}>Cardano Network</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>Active</Text>
              </View>
            </View>
            <View style={styles.blockchainMetrics}>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.cardano.totalTransactions.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Transactions</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.cardano.activeAddresses.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Active Addresses</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.cardano.stakePoolCount.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Stake Pools</Text>
                </View>
              </View>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.cardano.totalStaked.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Total Staked</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.cardano.epochProgress}%</Text>
                  <Text style={styles.metricLabel}>Epoch Progress</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.cardano.treasuryBalance.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Treasury Balance</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Bitcoin Analytics */}
          <View style={styles.blockchainCard}>
            <View style={styles.blockchainHeader}>
              <Ionicons name="logo-bitcoin" size={24} color="#F7931A" />
              <Text style={styles.blockchainTitle}>Bitcoin Network</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>Active</Text>
              </View>
            </View>
            <View style={styles.blockchainMetrics}>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.bitcoin.totalTransactions.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Transactions</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.bitcoin.activeAddresses.toLocaleString()}</Text>
                  <Text style={styles.metricLabel}>Active Addresses</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>{blockchainData.bitcoin.networkHashrate} EH/s</Text>
                  <Text style={styles.metricLabel}>Hashrate</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Other Chains */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Other Blockchain Networks</Text>
            <View style={styles.otherChainsGrid}>
              {Object.entries(blockchainData.otherChains).map(([chainId, chain]) => (
                <View key={chainId} style={styles.chainCard}>
                  <View style={styles.chainHeader}>
                    <Text style={styles.chainName}>{chain.name}</Text>
                    <View style={[
                      styles.chainStatus,
                      chain.status === 'active' ? styles.chainStatusActive : styles.chainStatusInactive
                    ]}>
                      <Text style={styles.chainStatusText}>{chain.status}</Text>
                    </View>
                  </View>
                  <View style={styles.chainMetrics}>
                    <Text style={styles.chainMetric}>{chain.transactions.toLocaleString()} TX</Text>
                    <Text style={styles.chainMetric}>{chain.activeAddresses.toLocaleString()} Addresses</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );

  const renderSocialTab = () => (
    <ScrollView style={styles.tabContent}>
      <UniversalComponentHeader
        title="Social Media Analytics"
        itemId="social_media_analytics"
        itemType="analytics"
        metadata={{}}
        showActions={[true, true, true, true, true, true, true, true]}
      />
      
      {/* Social Platform Cards */}
      {dataSources.filter(source => source.category === 'social').map(source => (
        <View key={source.id} style={styles.dataSourceCard}>
          <View style={styles.dataSourceHeader}>
            <Ionicons name={source.icon as any} size={24} color={source.color} />
            <Text style={styles.dataSourceTitle}>{source.name}</Text>
            <Switch
              value={source.enabled}
              onValueChange={(enabled) => toggleDataSource(source.id, enabled)}
              trackColor={{ false: '#E5E7EB', true: source.color }}
              thumbColor={source.enabled ? '#FFFFFF' : '#9CA3AF'}
            />
          </View>
          {source.enabled && (
            <View style={styles.socialMetrics}>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>1.2K</Text>
                  <Text style={styles.metricLabel}>Followers</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>156</Text>
                  <Text style={styles.metricLabel}>Posts</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>3.2%</Text>
                  <Text style={styles.metricLabel}>Engagement</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      ))}

      {/* Social Engagement Chart */}
      <View style={styles.chartSection}>
        <Text style={styles.sectionTitle}>Social Engagement Trends</Text>
        <BarChart
          data={{
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
              data: [20, 45, 28, 80, 99, 43, 50]
            }]
          }}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            backgroundColor: '#ffffff',
            backgroundGradientFrom: '#ffffff',
            backgroundGradientTo: '#ffffff',
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(29, 161, 242, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
            style: { borderRadius: 16 },
          }}
        />
      </View>
    </ScrollView>
  );

  const renderGamingTab = () => (
    <ScrollView style={styles.tabContent}>
      {/* Cursor Integration - Prominent */}
      <View style={[styles.cursorCard, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.cursorHeader}>
          <Ionicons name="code-slash" size={32} color="#00D4AA" />
          <View style={styles.cursorInfo}>
            <Text style={[styles.cursorTitle, { color: theme.colors.text }]}>Cursor AI</Text>
            <Text style={[styles.cursorSubtitle, { color: theme.colors.textSecondary }]}>
              AI-powered code editor - Build games with AI assistance
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.cursorButton, { backgroundColor: '#00D4AA' }]}
          onPress={() => {
            const OAuthService = require('../services/OAuthService').default;
            const oauthService = OAuthService.getInstance();
            oauthService.signInWithCursor();
          }}
        >
          <Text style={styles.cursorButtonText}>Connect Cursor</Text>
        </TouchableOpacity>
      </View>

      <UniversalComponentHeader
        title="Gaming & Live Streaming"
        itemId="gaming_live_streaming"
        itemType="analytics"
        metadata={{}}
        showActions={[true, true, true, true, true, true, true, true]}
      />
      
      {/* Platform Stats */}
      {dataSources.filter(s => s.category === 'gaming').map(source => (
        <View key={source.id} style={styles.dataSourceCard}>
          <View style={styles.dataSourceHeader}>
            <Ionicons name={source.icon as any} size={24} color={source.color} />
            <Text style={styles.dataSourceTitle}>{source.name}</Text>
            <Switch
              value={source.enabled}
              onValueChange={(enabled) => toggleDataSource(source.id, enabled)}
              trackColor={{ false: '#E5E7EB', true: source.color }}
              thumbColor={source.enabled ? '#FFFFFF' : '#9CA3AF'}
            />
          </View>
          {source.enabled && (
            <View style={styles.socialMetrics}>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>12</Text>
                  <Text style={styles.metricLabel}>Live Sessions</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>3.4K</Text>
                  <Text style={styles.metricLabel}>Viewers</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>145</Text>
                  <Text style={styles.metricLabel}>Messages</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      ))}

      {/* Quests & Achievements Across Platform */}
      <View style={styles.section}>
        <UniversalComponentHeader
          title="Quests & Achievements"
          itemId="quests_achievements"
          itemType="analytics"
          metadata={{}}
          showActions={[true, true, true, true, true, true, true, true]}
        />
        <View style={styles.financeCard}>
          <View style={styles.financeHeader}>
            <Ionicons name="trophy" size={24} color="#F59E0B" />
            <Text style={styles.financeTitle}>Platform Achievements</Text>
          </View>
          <View style={styles.tradingMetrics}>
            <View style={styles.metricRow}>
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>156</Text>
                <Text style={styles.metricLabel}>Quests Completed</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>89</Text>
                <Text style={styles.metricLabel}>Achievements</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>45</Text>
                <Text style={styles.metricLabel}>Rewards Earned</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderMusicTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Music Platforms</Text>
      {dataSources.filter(s => s.category === 'music').map(source => (
        <View key={source.id} style={styles.dataSourceCard}>
          <View style={styles.dataSourceHeader}>
            <Ionicons name={source.icon as any} size={24} color={source.color} />
            <Text style={styles.dataSourceTitle}>{source.name}</Text>
            <Switch
              value={source.enabled}
              onValueChange={(enabled) => toggleDataSource(source.id, enabled)}
              trackColor={{ false: '#E5E7EB', true: source.color }}
              thumbColor={source.enabled ? '#FFFFFF' : '#9CA3AF'}
            />
          </View>
          {source.enabled && (
            <View style={styles.socialMetrics}>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>3,200</Text>
                  <Text style={styles.metricLabel}>Minutes Listened</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>890</Text>
                  <Text style={styles.metricLabel}>Likes</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>120</Text>
                  <Text style={styles.metricLabel}>Shares</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );

  const renderPredictionTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Prediction Markets</Text>
      
      {/* Bodega & Polymarket */}
      {dataSources.filter(s => s.category === 'prediction_market').map(source => (
        <View key={source.id} style={styles.dataSourceCard}>
          <View style={styles.dataSourceHeader}>
            <Ionicons name={source.icon as any} size={24} color={source.color} />
            <Text style={styles.dataSourceTitle}>{source.name}</Text>
            <Switch
              value={source.enabled}
              onValueChange={(enabled) => toggleDataSource(source.id, enabled)}
              trackColor={{ false: '#E5E7EB', true: source.color }}
              thumbColor={source.enabled ? '#FFFFFF' : '#9CA3AF'}
            />
          </View>
          {source.enabled && (
            <View style={styles.socialMetrics}>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>23</Text>
                  <Text style={styles.metricLabel}>Active Markets</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>78%</Text>
                  <Text style={styles.metricLabel}>Accuracy</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>$5,000</Text>
                  <Text style={styles.metricLabel}>Total Volume</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      ))}

      {/* Prediction Market Chart */}
      <View style={styles.chartSection}>
        <Text style={styles.sectionTitle}>Market Performance</Text>
        <BarChart
          data={{
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
              data: [65, 78, 82, 75, 88, 90, 85]
            }]
          }}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            backgroundColor: '#ffffff',
            backgroundGradientFrom: '#ffffff',
            backgroundGradientTo: '#ffffff',
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(0, 212, 170, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
            style: { borderRadius: 16 },
          }}
        />
      </View>
    </ScrollView>
  );

  const renderFinanceTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Financial Analytics</Text>
      
      {/* Crypto Portfolio */}
      <View style={styles.financeCard}>
        <View style={styles.financeHeader}>
          <Ionicons name="wallet" size={24} color="#10B981" />
          <Text style={styles.financeTitle}>Crypto Portfolio</Text>
        </View>
        <View style={styles.portfolioMetrics}>
          <View style={styles.portfolioRow}>
            <Text style={styles.portfolioValue}>$12,500</Text>
            <Text style={styles.portfolioChange}>+$2,500 (+25%)</Text>
          </View>
          <View style={styles.portfolioBreakdown}>
            <View style={styles.portfolioItem}>
              <View style={styles.portfolioBar}>
                <View style={[styles.portfolioBarFill, { width: '40%', backgroundColor: '#F7931A' }]} />
              </View>
              <Text style={styles.portfolioLabel}>BTC 40%</Text>
            </View>
            <View style={styles.portfolioItem}>
              <View style={styles.portfolioBar}>
                <View style={[styles.portfolioBarFill, { width: '24%', backgroundColor: '#627EEA' }]} />
              </View>
              <Text style={styles.portfolioLabel}>ETH 24%</Text>
            </View>
            <View style={styles.portfolioItem}>
              <View style={styles.portfolioBar}>
                <View style={[styles.portfolioBarFill, { width: '16%', backgroundColor: '#0033AD' }]} />
              </View>
              <Text style={styles.portfolioLabel}>ADA 16%</Text>
            </View>
            <View style={styles.portfolioItem}>
              <View style={styles.portfolioBar}>
                <View style={[styles.portfolioBarFill, { width: '12%', backgroundColor: '#FF6B35' }]} />
              </View>
              <Text style={styles.portfolioLabel}>ERG 12%</Text>
            </View>
            <View style={styles.portfolioItem}>
              <View style={styles.portfolioBar}>
                <View style={[styles.portfolioBarFill, { width: '8%', backgroundColor: '#8B5CF6' }]} />
              </View>
              <Text style={styles.portfolioLabel}>Others 8%</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Trading Performance */}
      <View style={styles.financeCard}>
        <View style={styles.financeHeader}>
          <Ionicons name="trending-up" size={24} color="#F59E0B" />
          <Text style={styles.financeTitle}>Trading Performance</Text>
        </View>
        <View style={styles.tradingMetrics}>
          <View style={styles.metricRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>45</Text>
              <Text style={styles.metricLabel}>Total Trades</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>68%</Text>
              <Text style={styles.metricLabel}>Win Rate</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>$1,200</Text>
              <Text style={styles.metricLabel}>Total Profit</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Prediction Markets */}
      <View style={styles.financeCard}>
        <View style={styles.financeHeader}>
          <Ionicons name="analytics" size={24} color="#00D4AA" />
          <Text style={styles.financeTitle}>Prediction Markets</Text>
        </View>
        <View style={styles.predictionMetrics}>
          <View style={styles.metricRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>23</Text>
              <Text style={styles.metricLabel}>Total Markets</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>78%</Text>
              <Text style={styles.metricLabel}>Accuracy</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>8</Text>
              <Text style={styles.metricLabel}>Active Positions</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderHealthTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Health & Wellness Analytics</Text>
      
      {/* Health Metrics */}
      <View style={styles.healthCard}>
        <View style={styles.healthHeader}>
          <Ionicons name="heart" size={24} color="#EF4444" />
          <Text style={styles.healthTitle}>Health Metrics</Text>
        </View>
        <View style={styles.healthMetrics}>
          <View style={styles.healthMetric}>
            <Text style={styles.healthValue}>8,500</Text>
            <Text style={styles.healthLabel}>Steps Today</Text>
            <View style={styles.healthProgress}>
              <View style={[styles.healthProgressFill, { width: '85%' }]} />
            </View>
          </View>
          <View style={styles.healthMetric}>
            <Text style={styles.healthValue}>7.5h</Text>
            <Text style={styles.healthLabel}>Sleep Last Night</Text>
            <View style={styles.healthProgress}>
              <View style={[styles.healthProgressFill, { width: '94%' }]} />
            </View>
          </View>
          <View style={styles.healthMetric}>
            <Text style={styles.healthValue}>65 bpm</Text>
            <Text style={styles.healthLabel}>Resting Heart Rate</Text>
            <View style={styles.healthProgress}>
              <View style={[styles.healthProgressFill, { width: '65%' }]} />
            </View>
          </View>
        </View>
      </View>

      {/* Workout Analytics */}
      <View style={styles.healthCard}>
        <View style={styles.healthHeader}>
          <Ionicons name="fitness" size={24} color="#10B981" />
          <Text style={styles.healthTitle}>Workout Analytics</Text>
        </View>
        <View style={styles.workoutMetrics}>
          <View style={styles.metricRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>4</Text>
              <Text style={styles.metricLabel}>This Week</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>480</Text>
              <Text style={styles.metricLabel}>Minutes</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>2,400</Text>
              <Text style={styles.metricLabel}>Calories</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderNewsTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>News & Media Analytics</Text>
      
      {/* News Sources */}
      {dataSources.filter(source => source.category === 'news').map(source => (
        <View key={source.id} style={styles.dataSourceCard}>
          <View style={styles.dataSourceHeader}>
            <Ionicons name={source.icon as any} size={24} color={source.color} />
            <Text style={styles.dataSourceTitle}>{source.name}</Text>
            <Switch
              value={source.enabled}
              onValueChange={(enabled) => toggleDataSource(source.id, enabled)}
              trackColor={{ false: '#E5E7EB', true: source.color }}
              thumbColor={source.enabled ? '#FFFFFF' : '#9CA3AF'}
            />
          </View>
          {source.enabled && (
            <View style={styles.newsMetrics}>
              <View style={styles.metricRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>156</Text>
                  <Text style={styles.metricLabel}>Articles</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>0.65</Text>
                  <Text style={styles.metricLabel}>Sentiment</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricValue}>3</Text>
                  <Text style={styles.metricLabel}>Trending</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      ))}

      {/* News Sentiment Chart */}
      <View style={styles.chartSection}>
        <Text style={styles.sectionTitle}>News Sentiment Analysis</Text>
        <PieChart
          data={[
            { name: 'Positive', population: 45, color: '#10B981', legendFontColor: '#7F7F7F' },
            { name: 'Neutral', population: 35, color: '#F59E0B', legendFontColor: '#7F7F7F' },
            { name: 'Negative', population: 20, color: '#EF4444', legendFontColor: '#7F7F7F' },
          ]}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
          }}
          accessor="population"
          backgroundColor="transparent"
          paddingLeft="15"
        />
      </View>
    </ScrollView>
  );

  const renderCustomTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Customize Your Analytics</Text>
      
      {/* Customization Options */}
      <View style={styles.customizationCard}>
        <TouchableOpacity
          style={styles.customizationButton}
          onPress={() => setCustomizationModal(true)}
        >
          <Ionicons name="settings" size={24} color="#8B5CF6" />
          <Text style={styles.customizationButtonText}>Configure Data Sources</Text>
          <Ionicons name="chevron-forward" size={20} color="#6B7280" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.customizationButton}>
          <Ionicons name="grid" size={24} color="#8B5CF6" />
          <Text style={styles.customizationButtonText}>Customize Layout</Text>
          <Ionicons name="chevron-forward" size={20} color="#6B7280" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.customizationButton}
          onPress={() => setActiveTab('privacy')}
        >
          <Ionicons name="shield-checkmark" size={24} color="#8B5CF6" />
          <Text style={styles.customizationButtonText}>Privacy Settings</Text>
          <Ionicons name="chevron-forward" size={20} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* Data Source Management */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Available Data Sources</Text>
        {dataSources.map(source => (
          <View key={source.id} style={styles.dataSourceItem}>
            <View style={styles.dataSourceInfo}>
              <Ionicons name={source.icon as any} size={20} color={source.color} />
              <Text style={styles.dataSourceName}>{source.name}</Text>
              <Text style={styles.dataSourceCategory}>{source.category}</Text>
            </View>
            <Switch
              value={source.enabled}
              onValueChange={(enabled) => toggleDataSource(source.id, enabled)}
              trackColor={{ false: '#E5E7EB', true: source.color }}
              thumbColor={source.enabled ? '#FFFFFF' : '#9CA3AF'}
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderPrivacyTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Privacy & Data Sharing</Text>
      
      {/* Privacy Settings */}
      <View style={styles.privacyCard}>
        <View style={styles.privacyHeader}>
          <Ionicons name="shield-checkmark" size={24} color="#10B981" />
          <Text style={styles.privacyTitle}>Data Sharing Preferences</Text>
        </View>
        
        <View style={styles.privacySettings}>
          <View style={styles.privacySetting}>
            <View style={styles.privacySettingInfo}>
              <Text style={styles.privacySettingTitle}>Share Aggregate Data</Text>
              <Text style={styles.privacySettingDescription}>
                Allow sharing of anonymized, aggregated analytics data
              </Text>
            </View>
            <Switch
              value={userCustomization?.privacySettings.shareAggregateData || false}
              onValueChange={(value) => analyticsService.updatePrivacySettings({ shareAggregateData: value })}
              trackColor={{ false: '#E5E7EB', true: '#10B981' }}
              thumbColor={userCustomization?.privacySettings.shareAggregateData ? '#FFFFFF' : '#9CA3AF'}
            />
          </View>
          
          <View style={styles.privacySetting}>
            <View style={styles.privacySettingInfo}>
              <Text style={styles.privacySettingTitle}>Share Personal Metrics</Text>
              <Text style={styles.privacySettingDescription}>
                Allow sharing of personal usage metrics and activity data
              </Text>
            </View>
            <Switch
              value={userCustomization?.privacySettings.sharePersonalMetrics || false}
              onValueChange={(value) => analyticsService.updatePrivacySettings({ sharePersonalMetrics: value })}
              trackColor={{ false: '#E5E7EB', true: '#10B981' }}
              thumbColor={userCustomization?.privacySettings.sharePersonalMetrics ? '#FFFFFF' : '#9CA3AF'}
            />
          </View>
        </View>
      </View>

      {/* Data Retention */}
      <View style={styles.privacyCard}>
        <View style={styles.privacyHeader}>
          <Ionicons name="time" size={24} color="#F59E0B" />
          <Text style={styles.privacyTitle}>Data Retention</Text>
        </View>
        
        <View style={styles.retentionSettings}>
          <Text style={styles.retentionLabel}>Keep analytics data for:</Text>
          <View style={styles.retentionOptions}>
            {[
              { days: 7, label: '7 days' },
              { days: 30, label: '30 days' },
              { days: 90, label: '90 days' },
              { days: 365, label: '1 year' }
            ].map(option => (
              <TouchableOpacity
                key={option.days}
                style={[
                  styles.retentionOption,
                  userCustomization?.privacySettings.dataRetentionDays === option.days && styles.retentionOptionActive
                ]}
                onPress={() => analyticsService.updatePrivacySettings({ dataRetentionDays: option.days })}
              >
                <Text style={[
                  styles.retentionOptionText,
                  userCustomization?.privacySettings.dataRetentionDays === option.days && styles.retentionOptionTextActive
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Privacy Notice */}
      <View style={styles.privacyCard}>
        <View style={styles.privacyHeader}>
          <Ionicons name="information-circle" size={24} color="#3B82F6" />
          <Text style={styles.privacyTitle}>Privacy Notice</Text>
        </View>
        
        <Text style={styles.privacyNotice}>
          Your privacy is important to us. All data is processed locally on your device when possible. 
          When data is shared, it's anonymized and aggregated to protect your identity. 
          You can change these settings at any time.
        </Text>
      </View>
    </ScrollView>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'adverts': return renderAdvertsTab();
      case 'overview': return renderOverviewTab();
      case 'worldbank': return renderWorldBankTab();
      case 'blockchain': return renderBlockchainTab();
      case 'social': return renderSocialTab();
      case 'gaming': return renderGamingTab();
      case 'music': return renderMusicTab();
      case 'finance': return renderFinanceTab();
      case 'prediction': return renderPredictionTab();
      case 'health': return renderHealthTab();
      case 'news': return renderNewsTab();
      case 'custom': return renderCustomTab();
      case 'privacy': return renderPrivacyTab();
      default: return renderOverviewTab();
    }
  };

  const renderCustomizationModal = () => (
    <Modal
      visible={customizationModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Customize Analytics</Text>
          <TouchableOpacity onPress={() => setCustomizationModal(false)}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.modalContent}>
          <Text style={styles.modalSectionTitle}>Data Sources</Text>
          {dataSources.map(source => (
            <View key={source.id} style={styles.modalDataSourceItem}>
              <View style={styles.modalDataSourceInfo}>
                <Ionicons name={source.icon as any} size={20} color={source.color} />
                <View>
                  <Text style={styles.modalDataSourceName}>{source.name}</Text>
                  <Text style={styles.modalDataSourceDescription}>
                    {source.category} • {source.privacyLevel} data
                  </Text>
                </View>
              </View>
              <Switch
                value={source.enabled}
                onValueChange={(enabled) => toggleDataSource(source.id, enabled)}
                trackColor={{ false: '#E5E7EB', true: source.color }}
                thumbColor={source.enabled ? '#FFFFFF' : '#9CA3AF'}
              />
            </View>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Analytics Dashboard</Text>
        <View style={styles.timeframeSelector}>
          {timeframes.map((timeframe) => (
            <TouchableOpacity
              key={timeframe.key}
              style={[
                styles.timeframeButton,
                selectedTimeframe === timeframe.key && styles.timeframeButtonActive
              ]}
              onPress={() => setSelectedTimeframe(timeframe.key)}
            >
              <Ionicons
                name={timeframe.icon as any}
                size={16}
                color={selectedTimeframe === timeframe.key ? '#FFFFFF' : '#6B7280'}
              />
              <Text style={[
                styles.timeframeText,
                selectedTimeframe === timeframe.key && styles.timeframeTextActive
              ]}>
                {timeframe.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabNavigation}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tabButton,
              activeTab === tab.key && styles.tabButtonActive
            ]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Ionicons
              name={tab.icon as any}
              size={20}
              color={activeTab === tab.key ? tab.color : '#6B7280'}
            />
            <Text style={[
              styles.tabText,
              activeTab === tab.key && styles.tabTextActive
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {renderTabContent()}
      </ScrollView>

      {/* Customization Modal */}
      {renderCustomizationModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  timeframeSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  timeframeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    gap: 4,
  },
  timeframeButtonActive: {
    backgroundColor: '#3154A5',
  },
  timeframeText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  timeframeTextActive: {
    color: '#FFFFFF',
  },
  tabNavigation: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  tabButtonActive: {
    backgroundColor: '#F3F4F6',
  },
  tabText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontWeight: '600',
  },
  statSubtext: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 2,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  activityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  activityCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  activityValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 8,
  },
  activityLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  chartSection: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  blockchainCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  blockchainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  blockchainTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  statusBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  blockchainMetrics: {
    gap: 12,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  metricLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  otherChainsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  chainCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  chainHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  chainName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  chainStatus: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  chainStatusActive: {
    backgroundColor: '#10B981',
  },
  chainStatusInactive: {
    backgroundColor: '#EF4444',
  },
  chainStatusText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  chainMetrics: {
    gap: 4,
  },
  chainMetric: {
    fontSize: 12,
    color: '#6B7280',
  },
  dataSourceCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dataSourceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  dataSourceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  socialMetrics: {
    marginTop: 8,
  },
  financeCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  financeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  financeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  portfolioMetrics: {
    gap: 16,
  },
  portfolioRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  portfolioValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  portfolioChange: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
  },
  portfolioBreakdown: {
    gap: 8,
  },
  portfolioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  portfolioBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
  },
  portfolioBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  portfolioLabel: {
    fontSize: 12,
    color: '#6B7280',
    minWidth: 60,
  },
  tradingMetrics: {
    marginTop: 8,
  },
  predictionMetrics: {
    marginTop: 8,
  },
  healthCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  healthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  healthTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  healthMetrics: {
    gap: 16,
  },
  healthMetric: {
    gap: 8,
  },
  healthValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  healthLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  healthProgress: {
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
  },
  healthProgressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
  workoutMetrics: {
    marginTop: 8,
  },
  newsMetrics: {
    marginTop: 8,
  },
  countryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  countryChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
  },
  countryChipText: {
    fontSize: 12,
    color: '#374151',
  },
  globalUptime: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  globalUptimeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  uptimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  uptimeChain: {
    fontSize: 14,
    color: '#374151',
  },
  uptimeValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
  },
  customizationCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  customizationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  customizationButtonText: {
    fontSize: 16,
    color: '#111827',
    flex: 1,
  },
  dataSourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dataSourceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  dataSourceName: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  dataSourceCategory: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  modalDataSourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalDataSourceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalDataSourceName: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  modalDataSourceDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  privacyCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  privacyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  privacySettings: {
    gap: 16,
  },
  privacySetting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  privacySettingInfo: {
    flex: 1,
    marginRight: 16,
  },
  privacySettingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  privacySettingDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  retentionSettings: {
    gap: 12,
  },
  retentionLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  retentionOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  retentionOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  retentionOptionActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  retentionOptionText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  retentionOptionTextActive: {
    color: '#FFFFFF',
  },
  privacyNotice: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
});

export default AnalyticsScreen;
