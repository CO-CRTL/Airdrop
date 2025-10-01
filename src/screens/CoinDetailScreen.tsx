import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import CoinGeckoService from '../services/CoinGeckoService';
import CryptoChart from '../components/CryptoChart';

type RootStackParamList = {
  CoinDetail: {
    coinId: string;
    coinData?: any;
  };
};

type CoinDetailRouteProp = RouteProp<RootStackParamList, 'CoinDetail'>;

const { width } = Dimensions.get('window');

const CoinDetailScreen: React.FC = () => {
  const route = useRoute<CoinDetailRouteProp>();
  const navigation = useNavigation();
  const { coinId, coinData: initialData } = route.params;

  const [coinData, setCoinData] = useState<any>(initialData || null);
  const [chartData, setChartData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'stats' | 'chat'>('stats');
  const [chartPeriod, setChartPeriod] = useState<'1' | '7' | '30' | '365'>('7');
  const [loading, setLoading] = useState(!initialData);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    loadCoinDetails();
  }, [coinId]);

  useEffect(() => {
    loadChartData();
  }, [chartPeriod]);

  const loadCoinDetails = async () => {
    try {
      const coinGeckoService = CoinGeckoService.getInstance();
      const details = await coinGeckoService.getCoinDetails(coinId);
      if (details) {
        setCoinData({
          id: details.id,
          name: details.name,
          symbol: details.symbol?.toUpperCase(),
          image: details.image?.large,
          price: details.market_data?.current_price?.usd || 0,
          priceChange24h: details.market_data?.price_change_percentage_24h || 0,
          marketCap: details.market_data?.market_cap?.usd || 0,
          volume24h: details.market_data?.total_volume?.usd || 0,
          circulatingSupply: details.market_data?.circulating_supply || 0,
          totalSupply: details.market_data?.total_supply || 0,
          ath: details.market_data?.ath?.usd || 0,
          athDate: details.market_data?.ath_date?.usd || '',
          atl: details.market_data?.atl?.usd || 0,
          atlDate: details.market_data?.atl_date?.usd || '',
          rank: details.market_cap_rank || 0,
          description: details.description?.en || '',
          hasChat: initialData?.hasChat || false,
          holdersCreated: initialData?.holdersCreated || 0,
          adaValueDispensed: initialData?.adaValueDispensed || 0,
        });
      }
    } catch (error) {
      console.error('Error loading coin details:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChartData = async () => {
    try {
      const coinGeckoService = CoinGeckoService.getInstance();
      const data = await coinGeckoService.getCoinMarketChart(coinId, Number(chartPeriod));
      if (data?.prices) {
        setChartData(data.prices);
      }
    } catch (error) {
      console.error('Error loading chart data:', error);
    }
  };

  const formatPrice = (value: number) => {
    if (value < 0.01) return `$${value.toFixed(6)}`;
    if (value < 1) return `$${value.toFixed(4)}`;
    return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatLargeNumber = (value: number) => {
    if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
    return `$${value.toFixed(2)}`;
  };

  const formatSupply = (value: number) => {
    if (value >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
    return value.toFixed(0);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>Loading coin details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!coinData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
          <Text style={styles.errorText}>Failed to load coin data</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const priceChangeColor = coinData.priceChange24h >= 0 ? '#10B981' : '#EF4444';

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Image source={{ uri: coinData.image }} style={styles.headerIcon} />
          <View>
            <Text style={styles.headerTitle}>{coinData.name}</Text>
            <Text style={styles.headerSymbol}>{coinData.symbol}</Text>
          </View>
        </View>
        <TouchableOpacity 
          onPress={() => setIsFavorite(!isFavorite)} 
          style={styles.headerButton}
        >
          <Ionicons 
            name={isFavorite ? "star" : "star-outline"} 
            size={24} 
            color={isFavorite ? "#F59E0B" : "#6B7280"} 
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* Price Section */}
        <View style={styles.priceSection}>
          <Text style={styles.currentPrice}>{formatPrice(coinData.price)}</Text>
          <View style={styles.priceChangeRow}>
            <Ionicons 
              name={coinData.priceChange24h >= 0 ? "trending-up" : "trending-down"} 
              size={20} 
              color={priceChangeColor} 
            />
            <Text style={[styles.priceChange, { color: priceChangeColor }]}>
              {coinData.priceChange24h >= 0 ? '+' : ''}
              {coinData.priceChange24h.toFixed(2)}%
            </Text>
            <Text style={styles.priceChangeLabel}>24h</Text>
          </View>
        </View>

        {/* Chart */}
        <View style={styles.chartSection}>
          <View style={styles.chartPeriodSelector}>
            {['1', '7', '30', '365'].map((period) => (
              <TouchableOpacity
                key={period}
                style={[
                  styles.periodButton,
                  chartPeriod === period && styles.periodButtonActive,
                ]}
                onPress={() => setChartPeriod(period as any)}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    chartPeriod === period && styles.periodButtonTextActive,
                  ]}
                >
                  {period === '1' ? '1D' : period === '7' ? '1W' : period === '30' ? '1M' : '1Y'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {chartData ? (
            <CryptoChart data={chartData} width={width - 32} height={200} />
          ) : (
            <View style={styles.chartPlaceholder}>
              <ActivityIndicator size="small" color="#3154A5" />
            </View>
          )}
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'stats' && styles.tabButtonActive]}
            onPress={() => setActiveTab('stats')}
          >
            <Ionicons 
              name="stats-chart" 
              size={20} 
              color={activeTab === 'stats' ? '#3154A5' : '#6B7280'} 
            />
            <Text
              style={[styles.tabButtonText, activeTab === 'stats' && styles.tabButtonTextActive]}
            >
              Stats
            </Text>
          </TouchableOpacity>
          {coinData.hasChat && (
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'chat' && styles.tabButtonActive]}
              onPress={() => setActiveTab('chat')}
            >
              <Ionicons 
                name="chatbubbles" 
                size={20} 
                color={activeTab === 'chat' ? '#3154A5' : '#6B7280'} 
              />
              <Text
                style={[styles.tabButtonText, activeTab === 'chat' && styles.tabButtonTextActive]}
              >
                Chat
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Content */}
        {activeTab === 'stats' ? (
          <View style={styles.statsContainer}>
            {/* Market Stats */}
            <View style={styles.statsSection}>
              <Text style={styles.statsSectionTitle}>Market Stats</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Market Cap</Text>
                  <Text style={styles.statValue}>{formatLargeNumber(coinData.marketCap)}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>24h Volume</Text>
                  <Text style={styles.statValue}>{formatLargeNumber(coinData.volume24h)}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Market Rank</Text>
                  <Text style={styles.statValue}>#{coinData.rank}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Circulating Supply</Text>
                  <Text style={styles.statValue}>{formatSupply(coinData.circulatingSupply)}</Text>
                </View>
                {coinData.totalSupply > 0 && (
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Total Supply</Text>
                    <Text style={styles.statValue}>{formatSupply(coinData.totalSupply)}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* CO-specific Stats */}
            {(coinData.holdersCreated > 0 || coinData.adaValueDispensed > 0) && (
              <View style={styles.statsSection}>
                <Text style={styles.statsSectionTitle}>CO Dispenser Stats</Text>
                <View style={styles.statsGrid}>
                  {coinData.holdersCreated > 0 && (
                    <View style={styles.statItem}>
                      <Text style={styles.statLabel}>Holders Created</Text>
                      <Text style={styles.statValue}>{coinData.holdersCreated.toLocaleString()}</Text>
                    </View>
                  )}
                  {coinData.adaValueDispensed > 0 && (
                    <View style={styles.statItem}>
                      <Text style={styles.statLabel}>ADA Dispensed</Text>
                      <Text style={styles.statValue}>₳{coinData.adaValueDispensed.toFixed(2)}</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* All-Time Stats */}
            <View style={styles.statsSection}>
              <Text style={styles.statsSectionTitle}>All-Time</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>All-Time High</Text>
                  <Text style={styles.statValue}>{formatPrice(coinData.ath)}</Text>
                  {coinData.athDate && (
                    <Text style={styles.statSubtext}>
                      {new Date(coinData.athDate).toLocaleDateString()}
                    </Text>
                  )}
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>All-Time Low</Text>
                  <Text style={styles.statValue}>{formatPrice(coinData.atl)}</Text>
                  {coinData.atlDate && (
                    <Text style={styles.statSubtext}>
                      {new Date(coinData.atlDate).toLocaleDateString()}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.chatContainer}>
            <View style={styles.chatPlaceholder}>
              <Ionicons name="chatbubbles-outline" size={64} color="#D1D5DB" />
              <Text style={styles.chatPlaceholderTitle}>Live Chat</Text>
              <Text style={styles.chatPlaceholderText}>
                Join the community discussion about {coinData.name}
              </Text>
              <Text style={styles.chatPlaceholderSubtext}>
                Chat feature coming soon...
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#EF4444',
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerButton: {
    padding: 8,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  headerSymbol: {
    fontSize: 14,
    color: '#6B7280',
  },
  content: {
    flex: 1,
  },
  priceSection: {
    backgroundColor: '#fff',
    padding: 24,
    alignItems: 'center',
  },
  currentPrice: {
    fontSize: 36,
    fontWeight: '700',
    color: '#111827',
  },
  priceChangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  priceChange: {
    fontSize: 18,
    fontWeight: '600',
  },
  priceChangeLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  chartSection: {
    backgroundColor: '#fff',
    marginTop: 12,
    padding: 16,
  },
  chartPeriodSelector: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  periodButtonActive: {
    backgroundColor: '#fff',
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  periodButtonTextActive: {
    color: '#3154A5',
  },
  chartPlaceholder: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginTop: 12,
    padding: 4,
    gap: 8,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  tabButtonActive: {
    backgroundColor: '#EEF2FF',
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabButtonTextActive: {
    color: '#3154A5',
  },
  statsContainer: {
    padding: 16,
  },
  statsSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  statsSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  statsGrid: {
    gap: 16,
  },
  statItem: {
    paddingVertical: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  statSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  chatContainer: {
    flex: 1,
    backgroundColor: '#fff',
    marginTop: 12,
    padding: 24,
  },
  chatPlaceholder: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  chatPlaceholderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
  },
  chatPlaceholderText: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 32,
  },
  chatPlaceholderSubtext: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 12,
  },
  backButton: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#3154A5',
    borderRadius: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});

export default CoinDetailScreen;


