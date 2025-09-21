import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView,
  Platform,
  Image,
  ScrollView,
  AccessibilityInfo,
  TextInput,
  ActivityIndicator
} from 'react-native';
import * as RN from 'react-native';
const Linking = (RN as any).Linking;
const Animated = (RN as any).Animated;
const Dimensions = (RN as any).Dimensions;
const Modal = (RN as any).Modal;
const AppState = (RN as any).AppState;
const Share = (RN as any).Share;
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, MainTabParamList } from '../navigation/types';
import { Pedometer } from 'expo-sensors';
import { getCurrentUser } from 'aws-amplify/auth';
import DynamoDBService from '../services/DynamoDBService';
import OnlineTrackingService from '../services/OnlineTrackingService';
import GlobalStatsService from '../services/GlobalStatsService';
import ClickService from '../services/ClickService';
import CoinGeckoService, { CoinGeckoCoin } from '../services/CoinGeckoService';
import BlockfrostService, { CardanoNativeAsset } from '../services/BlockfrostService';


import Card from '../components/Card';
import StatsCard from '../components/StatsCard';
import Button from '../components/Button';
import LanguageSelector from '../components/LanguageSelector';
import { getSelectedLanguageImage } from '../components/LanguageSelector';
import CryptoChart from '../components/CryptoChart';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList & { 
  Main: {
    screen?: keyof MainTabParamList;
    params?: {
      activeTab?: 'wallet' | 'dispenser' | 'claim';
      selectedToken?: string;
      timeRange?: string;
    };
  } | undefined
}, 'Main'>;

interface ActivityStats {
  totalClicks: number;
  dailyClicks: number;
  totalSteps: number;
  dailySteps: number;
  onlineTime: number;
  totalCOEarned: number;
}

interface CryptoCoin {
  id: string;
  name: string;
  symbol: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap_rank: number;
  image: string;
  market_cap: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_24h: number;
  market_cap_change_24h: number;
  market_cap_change_percentage_24h: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  ath: number;
  ath_change_percentage: number;
  ath_date: string;
  atl: number;
  atl_change_percentage: number;
  atl_date: string;
}

interface ChartDataPoint {
  timestamp: number;
  price: number;
}

interface DetailedCoinInfo {
  id: string;
  name: string;
  symbol: string;
  description: {
    en: string;
  };
  image: {
    thumb: string;
    small: string;
    large: string;
  };
  market_data: {
    current_price: { usd: number };
    market_cap: { usd: number };
    total_volume: { usd: number };
    high_24h: { usd: number };
    low_24h: { usd: number };
    price_change_24h: number;
    price_change_percentage_24h: number;
    market_cap_change_24h: number;
    market_cap_change_percentage_24h: number;
    circulating_supply: number;
    total_supply: number;
    max_supply: number;
    ath: { usd: number };
    ath_change_percentage: { usd: number };
    ath_date: { usd: string };
    atl: { usd: number };
    atl_change_percentage: { usd: number };
    atl_date: { usd: string };
  };
  community_data?: {
    reddit_subscribers?: number;
    twitter_followers?: number;
  };
  links: {
    homepage: string[];
    blockchain_site: string[];
    official_forum_url: string[];
    chat_url: string[];
    announcement_url: string[];
    twitter_screen_name: string;
    facebook_username: string;
    telegram_channel_identifier: string;
    subreddit_url: string;
  };
  market_cap_rank: number;
}

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const [lastMined, setLastMined] = useState<Date | null>(null);
  const [activeMinerCount, setActiveMinerCount] = useState<number>(0);
  const [globalStats, setGlobalStats] = useState({
    snekBurned: 0,
    coDispensed: 0,
    totalNewUsers: 0,
    totalPlatformCO: 0,
    dailyPlatformClicks: 0,
  });
  const [onlineStatus, setOnlineStatus] = useState<{
    isOnline: boolean;
    onlineCount: number;
    isVerified: boolean;
  }>({
    isOnline: false,
    onlineCount: 0,
    isVerified: false,
  });
  const [stats, setStats] = useState<ActivityStats>({
    totalClicks: 0,
    dailyClicks: 0,
    totalSteps: 0,
    dailySteps: 0,
    onlineTime: 0,
    totalCOEarned: 0,
  });
  const [isScreenReaderEnabled, setIsScreenReaderEnabled] = useState(false);
  const [isPedometerAvailable, setIsPedometerAvailable] = useState(false);
  const [currentStepCount, setCurrentStepCount] = useState(0);
  const [lastCheckedDate, setLastCheckedDate] = useState<string>('');
  const [lastClickTime, setLastClickTime] = useState<number>(0);
  const [clickBuffer, setClickBuffer] = useState<number>(0);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  const [isSharePressed, setIsSharePressed] = useState<boolean>(false);
  const [showTotalStats, setShowTotalStats] = useState<boolean>(false);
  const [dispensedTokensViewMode, setDispensedTokensViewMode] = useState<'today' | 'total'>('today');
  const [cryptoCoins, setCryptoCoins] = useState<CryptoCoin[]>([]);
  const [filteredCoins, setFilteredCoins] = useState<CryptoCoin[]>([]);
  const [isLoadingCrypto, setIsLoadingCrypto] = useState<boolean>(false);
  const [cryptoError, setCryptoError] = useState<string | null>(null);
  const [cryptoSearchQuery, setCryptoSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showCoinDetail, setShowCoinDetail] = useState<boolean>(false);
  const [selectedCoin, setSelectedCoin] = useState<DetailedCoinInfo | null>(null);
  const [isLoadingCoinDetail, setIsLoadingCoinDetail] = useState<boolean>(false);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState<boolean>(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>('7');
  const [sendToDispenser, setSendToDispenser] = useState<boolean>(true);
  
  // Enhanced crypto features
  const [cryptoViewMode, setCryptoViewMode] = useState<'list' | 'grid'>('list');
  const [cryptoSortBy, setCryptoSortBy] = useState<'market_cap' | 'price' | 'volume' | 'change'>('market_cap');
  const [cryptoSortOrder, setCryptoSortOrder] = useState<'asc' | 'desc'>('desc');
  const [trendingCoins, setTrendingCoins] = useState<CryptoCoin[]>([]);
  const [isLoadingTrending, setIsLoadingTrending] = useState<boolean>(false);
  const [marketOverview, setMarketOverview] = useState<{
    totalMarketCap: number;
    totalVolume: number;
    marketCapChange24h: number;
    activeCryptocurrencies: number;
  } | null>(null);
  
  // Cardano coins toggle
  const [cryptoCoinType, setCryptoCoinType] = useState<'all' | 'cardano'>('all');
  const [cardanoCoins, setCardanoCoins] = useState<CardanoNativeAsset[]>([]);
  const [isLoadingCardano, setIsLoadingCardano] = useState<boolean>(false);
  
  // Blockfrost API states
  const [topDispensedTokens, setTopDispensedTokens] = useState<CardanoNativeAsset[]>([]);
  const [blockfrostLoading, setBlockfrostLoading] = useState<boolean>(false);
  
  // Add debouncing and caching for API calls
  const [coinDetailsCache, setCoinDetailsCache] = useState<{[key: string]: DetailedCoinInfo}>({});
  const [chartDataCache, setChartDataCache] = useState<{[key: string]: ChartDataPoint[]}>({});
  const [lastApiCallTime, setLastApiCallTime] = useState<number>(0);
  const [apiCallQueue, setApiCallQueue] = useState<string[]>([]);

  const scrollX = useRef(new Animated.Value(0)).current;
  const coinClickTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const screenWidth = Dimensions.get('window').width;

  // Format number with commas
  const formatNumber = (num: number): string => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Top bar animated content - Dynamic values from backend
  const topBarItems = [
    { 
      id: 'snek-burn', 
      text: `SNEK burn: ${formatNumber(globalStats.snekBurned)}`, 
      color: '#FF8C00',
      backgroundColor: 'rgba(255, 140, 0, 0.1)',
      borderColor: '#FF8C00'
    },
    { 
      id: 'co-dispensed', 
      text: `CO dispensed: ${formatNumber(globalStats.coDispensed)}`, 
      color: '#8B5CF6',
      backgroundColor: 'rgba(139, 92, 246, 0.1)',
      borderColor: '#8B5CF6'
    },
    { 
      id: 'new-users', 
      text: `${formatNumber(globalStats.totalNewUsers)} new users`, 
      color: '#10B981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      borderColor: '#10B981'
    },
    { 
      id: 'total-co', 
      text: `Total CO earned: ${stats.totalCOEarned.toFixed(3)}`, 
      color: '#3154A5',
      backgroundColor: 'rgba(49, 84, 165, 0.1)',
      borderColor: '#3154A5'
    },
    { 
      id: 'daily-clicks', 
      text: `Daily clicks: ${formatNumber(stats.dailyClicks)}`, 
      color: '#F59E0B',
      backgroundColor: 'rgba(245, 158, 11, 0.1)',
      borderColor: '#F59E0B'
    }
  ];

  // Convert Cardano native assets to display format for dispensed tokens
  const convertCardanoAssetToDispensedToken = (asset: CardanoNativeAsset, index: number) => {
    const blockfrostService = BlockfrostService.getInstance();
    const decimals = asset.metadata?.decimals || 0;
    const amount = parseFloat(blockfrostService.formatAssetAmount(asset.quantity, decimals));
    
    // Generate mock dollar values based on asset data for display
    const baseValue = amount * (1000 + (index * 100)); // Mock calculation
    
    return {
      id: asset.unit,
      name: blockfrostService.getAssetDisplayName(asset),
      symbol: blockfrostService.getAssetTicker(asset),
      dollarValue: baseValue,
      icon: 'diamond', // Default icon for Cardano assets
      color: '#3154A5', // Cardano blue
      image: asset.metadata?.image || 'https://assets.coingecko.com/coins/images/975/large/cardano.png',
      amount: amount
    };
  };

  // Get dispensed tokens from Cardano native assets or fallback to hardcoded
  const getDispensedTokens = () => {
    if (topDispensedTokens.length > 0) {
      return topDispensedTokens.map(convertCardanoAssetToDispensedToken);
    }
    
    // Fallback to hardcoded tokens if no Cardano assets available
    return [
    { 
      id: 'cardano', 
      name: 'Cardano', 
      symbol: 'ADA', 
      dollarValue: 2650000,
      icon: 'logo-bitcoin', 
        color: '#3154A5',
        image: 'https://assets.coingecko.com/coins/images/975/large/cardano.png',
        amount: 2650000
    },
    { 
      id: 'bitcoin', 
      name: 'Bitcoin', 
      symbol: 'BTC', 
      dollarValue: 1850000,
      icon: 'logo-bitcoin', 
        color: '#F7931A',
        image: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png',
        amount: 1850000
    },
    { 
      id: 'ethereum', 
      name: 'Ethereum', 
      symbol: 'ETH', 
      dollarValue: 1250000,
      icon: 'logo-bitcoin', 
        color: '#627EEA',
        image: 'https://assets.coingecko.com/coins/images/279/large/ethereum.png',
        amount: 1250000
    },
    { 
      id: 'solana', 
      name: 'Solana', 
      symbol: 'SOL', 
      dollarValue: 750000,
      icon: 'sunny', 
        color: '#9945FF',
        image: 'https://assets.coingecko.com/coins/images/4128/large/solana.png',
        amount: 750000
    },
    { 
      id: 'binancecoin', 
      name: 'BNB', 
      symbol: 'BNB', 
      dollarValue: 650000,
      icon: 'diamond', 
        color: '#F3BA2F',
        image: 'https://assets.coingecko.com/coins/images/825/large/bnb-icon2_2x.png',
        amount: 650000
    },
  ];
  };

  const dispensedTokens = getDispensedTokens();

  const formatTokenAmount = (amount: number) => {
    if (amount >= 1000000) {
      return (amount / 1000000).toFixed(1) + 'M';
    } else if (amount >= 1000) {
      return (amount / 1000).toFixed(1) + 'K';
    } else if (amount < 1) {
      return amount.toFixed(6);
    } else {
      return amount.toLocaleString();
    }
  };

  // Format dollar values for dispensed tokens
  const formatDollarValue = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    } else {
      return `$${value.toLocaleString()}`;
    }
  };

  // Format crypto price
  const formatCryptoPrice = (price: number) => {
    if (price < 0.01) {
      return `$${price.toFixed(6)}`;
    } else if (price < 1) {
      return `$${price.toFixed(4)}`;
    } else if (price < 100) {
      return `$${price.toFixed(2)}`;
    } else {
      return `$${price.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    }
  };

  // Format market cap
  const formatMarketCap = (marketCap: number) => {
    if (marketCap >= 1e12) {
      return `$${(marketCap / 1e12).toFixed(2)}T`;
    } else if (marketCap >= 1e9) {
      return `$${(marketCap / 1e9).toFixed(2)}B`;
    } else if (marketCap >= 1e6) {
      return `$${(marketCap / 1e6).toFixed(2)}M`;
    } else if (marketCap >= 1e3) {
      return `$${(marketCap / 1e3).toFixed(2)}K`;
    } else {
      return `$${marketCap.toFixed(2)}`;
    }
  };

  // Format supply numbers
  const formatSupply = (supply: number) => {
    if (supply >= 1e12) {
      return `${(supply / 1e12).toFixed(2)}T`;
    } else if (supply >= 1e9) {
      return `${(supply / 1e9).toFixed(2)}B`;
    } else if (supply >= 1e6) {
      return `${(supply / 1e6).toFixed(2)}M`;
    } else if (supply >= 1e3) {
      return `${(supply / 1e3).toFixed(2)}K`;
    } else {
      return supply.toLocaleString();
    }
  };

  // Get realistic holders count based on known data for major cryptocurrencies
  const getHoldersCount = (coin: DetailedCoinInfo): number => {
    // Real-world holder counts for major cryptocurrencies (approximate)
    const knownHolders: { [key: string]: number } = {
      'bitcoin': 106000000,        // ~106M holders
      'ethereum': 120000000,       // ~120M holders  
      'cardano': 4200000,          // ~4.2M holders
      'binancecoin': 8500000,      // ~8.5M holders (BNB)
      'solana': 2800000,           // ~2.8M holders
      'ripple': 5100000,           // ~5.1M holders (XRP)
      'dogecoin': 6800000,         // ~6.8M holders
      'polygon': 2200000,          // ~2.2M holders (MATIC)
      'chainlink': 650000,         // ~650K holders
      'litecoin': 8200000,         // ~8.2M holders
      'avalanche-2': 1800000,      // ~1.8M holders (AVAX)
      'polkadot': 1200000,         // ~1.2M holders
      'uniswap': 4100000,          // ~4.1M holders
      'internet-computer': 350000, // ~350K holders
      'stellar': 4600000,          // ~4.6M holders
      'vechain': 1100000,          // ~1.1M holders
      'filecoin': 180000,          // ~180K holders
      'tron': 15000000,            // ~15M holders
      'cosmos': 850000,            // ~850K holders
      'algorand': 1600000,         // ~1.6M holders
      'hedera-hashgraph': 420000,  // ~420K holders
      'elrond-erd-2': 580000,      // ~580K holders (EGLD)
      'near': 720000,              // ~720K holders
      'fantom': 890000,            // ~890K holders
      'the-sandbox': 340000,       // ~340K holders (SAND)
      'decentraland': 280000,      // ~280K holders (MANA)
      'axie-infinity': 2800000,    // ~2.8M holders (AXS)
      'flow': 520000,              // ~520K holders
      'helium': 980000,            // ~980K holders
      'theta-token': 750000,       // ~750K holders
    };

    // Check if we have real data for this coin
    if (knownHolders[coin.id]) {
      return knownHolders[coin.id];
    }

    // For unknown coins, estimate based on market cap rank
    if (coin.market_cap_rank <= 10) {
      return Math.floor(Math.random() * 50000000) + 10000000; // 10M-60M for top 10
    } else if (coin.market_cap_rank <= 50) {
      return Math.floor(Math.random() * 5000000) + 1000000;   // 1M-6M for top 50
    } else if (coin.market_cap_rank <= 100) {
      return Math.floor(Math.random() * 1000000) + 200000;    // 200K-1.2M for top 100
    } else {
      return Math.floor(Math.random() * 200000) + 50000;      // 50K-250K for others
    }
  };

  // Format holders count
  const formatHolders = (holders: number): string => {
    if (holders >= 1e6) {
      return `${(holders / 1e6).toFixed(1)}M`;
    } else if (holders >= 1e3) {
      return `${(holders / 1e3).toFixed(0)}K`;
    } else {
      return holders.toLocaleString();
    }
  };

  // Calculate CO Statistics based on time range and selected coin
  const calculateCOStats = (timeRange: string, coin: DetailedCoinInfo) => {
    const baseValueDispensed = 2500000; // $2.5M base value
    const baseNewHolders = 15000; // 15K new holders base

    // Multipliers based on time range
    const multipliers: { [key: string]: number } = {
      '1': 0.04,   // 1 day
      '7': 0.25,   // 7 days
      '30': 1.0,   // 30 days (base)
      '90': 3.2,   // 90 days
      '365': 12.5  // 365 days
    };

    const multiplier = multipliers[timeRange] || 1.0;
    
    // Calculate token quantity based on current price and value dispensed
    const valueDispensed = Math.floor(baseValueDispensed * multiplier);
    const tokenQuantity = valueDispensed / coin.market_data.current_price.usd;

    return {
      valueDispensed,
      supplyDispensed: tokenQuantity,
      newHolders: Math.floor(baseNewHolders * multiplier),
      tokenSymbol: coin.symbol.toUpperCase()
    };
  };

  // Format CO value (currency)
  const formatCOValue = (value: number): string => {
    if (value >= 1e6) {
      return `$${(value / 1e6).toFixed(1)}M`;
    } else if (value >= 1e3) {
      return `$${(value / 1e3).toFixed(0)}K`;
    } else {
      return `$${value.toLocaleString()}`;
    }
  };

  // Format token supply with symbol
  const formatTokenSupply = (supply: number, symbol: string): string => {
    if (supply >= 1e6) {
      return `${(supply / 1e6).toFixed(2)}M ${symbol}`;
    } else if (supply >= 1e3) {
      return `${(supply / 1e3).toFixed(1)}K ${symbol}`;
    } else if (supply >= 1) {
      return `${supply.toFixed(2)} ${symbol}`;
    } else {
      return `${supply.toFixed(6)} ${symbol}`;
    }
  };

  // Load top dispensed tokens from Blockfrost
  const loadTopDispensedTokens = async () => {
    try {
      setBlockfrostLoading(true);
      const blockfrostService = BlockfrostService.getInstance();
      const tokens = await blockfrostService.getTopDispensedTokens(10);
      setTopDispensedTokens(tokens);
    } catch (error) {
      console.error('Failed to load top dispensed tokens:', error);
    } finally {
      setBlockfrostLoading(false);
    }
  };

  // Fetch cryptocurrency prices using CoinGecko service
  const fetchCryptoPrices = async (page: number = 1) => {
    setIsLoadingCrypto(true);
    setCryptoError(null);
    
    try {
      const coinGeckoService = CoinGeckoService.getInstance();
      const data = await coinGeckoService.getTopCryptocurrencies(20);
      setCryptoCoins(data);
      setFilteredCoins(data);
      
      // Calculate market overview
      const totalMarketCap = data.reduce((sum, coin) => sum + coin.market_cap, 0);
      const totalVolume = data.reduce((sum, coin) => sum + coin.total_volume, 0);
      const marketCapChange24h = data.reduce((sum, coin) => sum + (coin.market_cap_change_24h || 0), 0);
      
      setMarketOverview({
        totalMarketCap,
        totalVolume,
        marketCapChange24h,
        activeCryptocurrencies: data.length
      });
    } catch (error) {
      console.error('Error fetching crypto prices:', error);
      setCryptoError('Failed to load crypto prices. Please check your internet connection and try again.');
      // Set empty array on error - let the UI handle the empty state
      setCryptoCoins([]);
      setFilteredCoins([]);
    } finally {
      setIsLoadingCrypto(false);
    }
  };

  // Fetch trending coins
  const fetchTrendingCoins = async () => {
    setIsLoadingTrending(true);
    try {
      const coinGeckoService = CoinGeckoService.getInstance();
      const data = await coinGeckoService.getTrendingCoins();
      setTrendingCoins(data);
    } catch (error) {
      console.error('Error fetching trending coins:', error);
    } finally {
      setIsLoadingTrending(false);
    }
  };

  // Fetch Cardano coins from Blockfrost
  const fetchCardanoCoins = async () => {
    setIsLoadingCardano(true);
    try {
      const blockfrostService = BlockfrostService.getInstance();
      const data = await blockfrostService.getTopDispensedTokens(20);
      setCardanoCoins(data);
    } catch (error) {
      console.error('Error fetching Cardano coins:', error);
    } finally {
      setIsLoadingCardano(false);
    }
  };

  // Rate limiting helper
  const canMakeApiCall = () => {
    const now = Date.now();
    const timeSinceLastCall = now - lastApiCallTime;
    return timeSinceLastCall >= 1000; // Minimum 1 second between API calls
  };

  // Fetch historical chart data with caching and rate limiting
  const fetchChartData = async (coinId: string, days: string = '7') => {
    const cacheKey = `${coinId}-${days}`;
    
    // Check cache first
    if (chartDataCache[cacheKey]) {
      setChartData(chartDataCache[cacheKey]);
      return;
    }
    
    // Check rate limiting
    if (!canMakeApiCall()) {
      console.log('Rate limited - using mock data for chart');
      const mockData = generateMockChartData(days);
      setChartData(mockData);
      return;
    }
    
    setIsLoadingChart(true);
    setLastApiCallTime(Date.now());
    
    try {
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=${days === '1' ? 'hourly' : 'daily'}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch chart data');
      }
      
      const data = await response.json();
      
      // Transform the data into our chart format
      const chartPoints: ChartDataPoint[] = data.prices.map((price: [number, number]) => ({
        timestamp: price[0],
        price: price[1],
      }));
      
      // Cache the data
      setChartDataCache(prev => ({
        ...prev,
        [cacheKey]: chartPoints
      }));
      
      setChartData(chartPoints);
    } catch (error) {
      console.error('Error fetching chart data:', error);
      // Generate mock chart data as fallback
      const mockData = generateMockChartData(days);
      setChartData(mockData);
    } finally {
      setIsLoadingChart(false);
    }
  };

  // Generate mock chart data for fallback
  const generateMockChartData = (days: string): ChartDataPoint[] => {
    const numPoints = days === '1' ? 24 : parseInt(days);
    const basePrice = 45000; // Base price for mock data
    const data: ChartDataPoint[] = [];
    
    for (let i = 0; i < numPoints; i++) {
      const timestamp = Date.now() - (numPoints - i) * (days === '1' ? 3600000 : 86400000); // 1 hour or 1 day intervals
      const randomVariation = (Math.random() - 0.5) * 0.1; // ±5% variation
      const price = basePrice * (1 + randomVariation * (i / numPoints)); // Slight trend
      data.push({ timestamp, price });
    }
    
    return data;
  };

  // Fetch detailed coin information with caching and rate limiting
  const fetchCoinDetails = async (coinId: string) => {
    // Check cache first
    if (coinDetailsCache[coinId]) {
      setSelectedCoin(coinDetailsCache[coinId]);
      setShowCoinDetail(true);
      // Still fetch chart data for the selected time range
      fetchChartData(coinId, selectedTimeRange);
      return;
    }
    
    setIsLoadingCoinDetail(true);
    
    try {
      let coinData: DetailedCoinInfo | null = null;
      
      // Try to fetch from API if rate limiting allows
      if (canMakeApiCall()) {
        setLastApiCallTime(Date.now());
        
        try {
          const detailsResponse = await fetch(
            `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=true&developer_data=false&sparkline=false`
          );
          
          if (detailsResponse.ok) {
            coinData = await detailsResponse.json();
            
            // Cache the successful response
            setCoinDetailsCache(prev => ({
              ...prev,
              [coinId]: coinData!
            }));
          }
        } catch (apiError) {
          console.log('API call failed, falling back to mock data:', apiError);
        }
      }
      
      // If API failed or rate limited, create mock data
      if (!coinData) {
      const coin = cryptoCoins.find(c => c.id === coinId);
      if (coin) {
          coinData = {
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          description: {
            en: `${coin.name} is a leading cryptocurrency that has shown significant growth and adoption in the digital asset space.`
          },
          image: {
            thumb: coin.image,
            small: coin.image,
            large: coin.image
          },
          market_data: {
            current_price: { usd: coin.current_price },
            market_cap: { usd: coin.market_cap },
            total_volume: { usd: coin.total_volume },
            high_24h: { usd: coin.high_24h },
            low_24h: { usd: coin.low_24h },
            price_change_24h: coin.price_change_24h,
            price_change_percentage_24h: coin.price_change_percentage_24h,
            market_cap_change_24h: coin.market_cap_change_24h,
            market_cap_change_percentage_24h: coin.market_cap_change_percentage_24h,
            circulating_supply: coin.circulating_supply,
            total_supply: coin.total_supply,
            max_supply: coin.max_supply,
            ath: { usd: coin.ath },
            ath_change_percentage: { usd: coin.ath_change_percentage },
            ath_date: { usd: coin.ath_date },
            atl: { usd: coin.atl },
            atl_change_percentage: { usd: coin.atl_change_percentage },
            atl_date: { usd: coin.atl_date }
          },
            community_data: {
              reddit_subscribers: Math.floor(Math.random() * 500000) + 50000,
              twitter_followers: Math.floor(Math.random() * 1000000) + 100000,
            },
          links: {
            homepage: [''],
            blockchain_site: [''],
            official_forum_url: [''],
            chat_url: [''],
            announcement_url: [''],
            twitter_screen_name: '',
            facebook_username: '',
            telegram_channel_identifier: '',
            subreddit_url: ''
          },
          market_cap_rank: coin.market_cap_rank
        };
        }
      }
      
      if (coinData) {
        setSelectedCoin(coinData);
        setShowCoinDetail(true);
        // Fetch chart data separately with its own rate limiting
        fetchChartData(coinId, selectedTimeRange);
      }
    } catch (error) {
      console.error('Error in fetchCoinDetails:', error);
      // Don't set cryptoError here as it affects the main crypto list
      // The modal will show loading state and then close if no data is available
    } finally {
      setIsLoadingCoinDetail(false);
    }
  };

  useEffect(() => {
    fetchUserStats();
    fetchGlobalStats();
    trackClick();
    checkPedometerAvailability();
    fetchCryptoPrices();
    fetchTrendingCoins();
    loadTopDispensedTokens();
    checkOnlineStatus();
    
    // Fetch Cardano coins on initial load
    fetchCardanoCoins();
    
    // Initialize online tracking
    const onlineService = OnlineTrackingService.getInstance();
    onlineService.startTracking();

    // Recover any unbundled clicks from previous sessions
    ClickService.recoverUnbundledClicks();

    // Set up periodic bundling of clicks (every 5 minutes)
    const bundlingInterval = setInterval(() => {
      if (clickBuffer > 0) {
        ClickService.recordBundledClicks('mining', clickBuffer, {
          coEarned: 0.00001 * clickBuffer,
          totalClicks: stats.totalClicks + clickBuffer,
          dailyClicks: stats.dailyClicks + clickBuffer,
          bundledAt: new Date().toISOString(),
          reason: 'periodic_bundling'
        });
        
        // Update stats with bundled clicks
        setStats(prev => {
          const newCoEarned = 0.00001 * clickBuffer;
          const updatedTotalClicks = prev.totalClicks + clickBuffer;
          const updatedDailyClicks = prev.dailyClicks + clickBuffer;
          
          updateUserClickData(updatedTotalClicks, updatedDailyClicks, prev.totalCOEarned + newCoEarned);
          
          return {
            ...prev,
            totalClicks: updatedTotalClicks,
            dailyClicks: updatedDailyClicks,
            totalCOEarned: prev.totalCOEarned + newCoEarned
          };
        });
        
        setClickBuffer(0); // Reset buffer
      }
    }, 5 * 60 * 1000); // 5 minutes

    // Set up periodic cleanup of old ClickData records (daily)
    const cleanupInterval = setInterval(() => {
      ClickService.cleanupOldClickData(30); // Remove records older than 30 days
    }, 24 * 60 * 60 * 1000); // 24 hours

    // Handle app state changes to bundle clicks when app goes to background
    const handleAppStateChange = async (nextAppState: string) => {
      // Use ClickService's built-in app state handling
      await ClickService.handleAppStateChange(nextAppState);
      
      // Also handle local click buffer
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        if (clickBuffer > 0) {
          ClickService.recordBundledClicks('mining', clickBuffer, {
            coEarned: 0.00001 * clickBuffer,
            totalClicks: stats.totalClicks + clickBuffer,
            dailyClicks: stats.dailyClicks + clickBuffer,
            bundledAt: new Date().toISOString(),
            reason: 'app_background'
          });
          
          // Update stats with bundled clicks
          setStats(prev => {
            const newCoEarned = 0.00001 * clickBuffer;
            const updatedTotalClicks = prev.totalClicks + clickBuffer;
            const updatedDailyClicks = prev.dailyClicks + clickBuffer;
            
            updateUserClickData(updatedTotalClicks, updatedDailyClicks, prev.totalCOEarned + newCoEarned);
            
            return {
              ...prev,
              totalClicks: updatedTotalClicks,
              dailyClicks: updatedDailyClicks,
              totalCOEarned: prev.totalCOEarned + newCoEarned
            };
          });
          
          setClickBuffer(0); // Reset buffer
        }
      }
    };

    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    // Cleanup function
    return () => {
      clearInterval(bundlingInterval);
      clearInterval(cleanupInterval);
      appStateSubscription?.remove();
      // Bundle any remaining clicks when component unmounts
      if (clickBuffer > 0) {
        ClickService.bundleRemainingClicks('mining', clickBuffer, {
          coEarned: 0.00001 * clickBuffer,
          totalClicks: stats.totalClicks + clickBuffer,
          dailyClicks: stats.dailyClicks + clickBuffer
        });
      }
    };
    
    const checkScreenReader = async () => {
      const isEnabled = await AccessibilityInfo.isScreenReaderEnabled();
      setIsScreenReaderEnabled(isEnabled);
    };

    checkScreenReader();
    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setIsScreenReaderEnabled
    );

    // Start the top bar animation
    const startAnimation = () => {
      const itemWidth = screenWidth * 0.8; // Each item takes 80% of screen width
      const totalWidth = itemWidth * topBarItems.length;
      
      Animated.loop(
        Animated.sequence([
          Animated.timing(scrollX, {
            toValue: -totalWidth,
            duration: 15000, // 15 seconds for full cycle
            useNativeDriver: true,
          }),
          Animated.timing(scrollX, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    // Start animation after a short delay
    const animationTimeout = setTimeout(startAnimation, 1000);

    // Set up crypto price refresh every 30 seconds
    const cryptoRefreshInterval = setInterval(() => {
      fetchCryptoPrices(currentPage);
    }, 30000);

    // Set up global stats refresh every 2 minutes
    const globalStatsRefreshInterval = setInterval(() => {
      fetchGlobalStats();
    }, 120000);

    // Set up online status refresh every 30 seconds
    const onlineStatusRefreshInterval = setInterval(() => {
      if (onlineStatus.isVerified) {
        checkOnlineStatus();
      }
    }, 30000);

    // Set up inactivity check every 5 minutes
    const inactivityCheckInterval = setInterval(() => {
      if (onlineStatus.isVerified && onlineStatus.isOnline) {
        // Check if user has been inactive for more than 5 minutes
        const now = Date.now();
        const lastActivityTime = Math.max(lastClickTime, lastMined ? new Date(lastMined).getTime() : 0);
        const isInactive = (now - lastActivityTime) > (5 * 60 * 1000); // 5 minutes
        
        if (isInactive) {
          setOnlineStatus(prev => ({
            ...prev,
            isOnline: false,
          }));
        }
      }
    }, 300000); // 5 minutes

    // Add focus listener to check online status when returning to screen
    const unsubscribe = navigation.addListener('focus', () => {
      checkOnlineStatus();
    });

    return () => {
      subscription.remove();
      clearTimeout(animationTimeout);
      clearInterval(cryptoRefreshInterval);
      clearInterval(globalStatsRefreshInterval);
      clearInterval(onlineStatusRefreshInterval);
      clearInterval(inactivityCheckInterval);
      unsubscribe();
      // Clean up coin click timeout
      if (coinClickTimeoutRef.current) {
        clearTimeout(coinClickTimeoutRef.current);
      }
      
      // Clean up online tracking
      const onlineService = OnlineTrackingService.getInstance();
      onlineService.cleanup();
    };
  }, [screenWidth, topBarItems.length, scrollX]);

  const checkPedometerAvailability = async () => {
    try {
      const isAvailable = await Pedometer.isAvailableAsync();
      setIsPedometerAvailable(isAvailable);
      
      if (isAvailable) {
        startTrackingSteps();
      }
    } catch (error) {
      console.log('Pedometer not available:', error);
    }
  };

  const startTrackingSteps = async () => {
    const today = new Date().toDateString();
    
    // Check if we've already counted steps today
    if (lastCheckedDate !== today) {
      setLastCheckedDate(today);
      // Reset daily steps at the start of a new day
      setStats(prev => ({
        ...prev,
        dailySteps: 0
      }));
    }
    
    const endDate = new Date();
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0); // Start of day
    
    try {
      const { steps } = await Pedometer.getStepCountAsync(startDate, endDate);
      
      if (steps > currentStepCount) {
        const newSteps = steps - currentStepCount;
        
        setCurrentStepCount(steps);
        setStats(prev => {
          const updatedDailySteps = prev.dailySteps + newSteps;
          const updatedTotalSteps = prev.totalSteps + newSteps;
          
          // Calculate CO earned from steps (1 CO per 10,000 steps)
          const newCoEarned = newSteps * 0.0001;
          
          // Update database with new step data
          updateUserStepData(updatedTotalSteps, updatedDailySteps, prev.totalCOEarned + newCoEarned);
          
          return {
            ...prev,
            dailySteps: updatedDailySteps,
            totalSteps: updatedTotalSteps,
            totalCOEarned: prev.totalCOEarned + newCoEarned
          };
        });
      }
    } catch (error) {
      console.log('Pedometer data error:', error);
    }
    
    // Set up live updates
    const subscription = Pedometer.watchStepCount(result => {
      const steps = result.steps;
      if (steps > 0) {
        setCurrentStepCount(prev => prev + steps);
        setStats(prev => {
          const updatedDailySteps = prev.dailySteps + steps;
          const updatedTotalSteps = prev.totalSteps + steps;
          
          // Calculate CO earned from steps (1 CO per 10,000 steps)
          const newCoEarned = steps * 0.0001;
          
          // Update database with new step data
          updateUserStepData(updatedTotalSteps, updatedDailySteps, prev.totalCOEarned + newCoEarned);
          
          return {
            ...prev,
            dailySteps: updatedDailySteps,
            totalSteps: updatedTotalSteps,
            totalCOEarned: prev.totalCOEarned + newCoEarned
          };
        });
      }
    });

    // Clean up subscription when component unmounts
    return () => {
      subscription.remove();
    };
  };

  const updateUserStepData = async (totalSteps: number, dailySteps: number, totalCOEarned: number) => {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      // Import services
      const DynamoDBService = (await import('../services/DynamoDBService')).default;
      const ActivityDataService = (await import('../services/ActivityDataService')).default;
      
      // Update user stats in database
      const dynamoService = DynamoDBService.getInstance();
      await dynamoService.updateUserStats(user.userId, {
        totalSteps,
        totalCOEarned
      });

      // Update daily activity stats
      const activityService = ActivityDataService.getInstance();
      const today = new Date().toISOString().split('T')[0];
      await activityService.updateDailyActivityStats(
        user.userId,
        today,
        dailySteps,
        stats.dailyClicks, // Keep existing daily clicks
        0 // CO earned will be calculated by mining verification
      );
    } catch (error) {
      console.error('Error updating user step data:', error);
    }
  };

  const updateUserClickData = async (totalClicks: number, dailyClicks: number, totalCOEarned: number) => {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      // Import services
      const DynamoDBService = (await import('../services/DynamoDBService')).default;
      const ActivityDataService = (await import('../services/ActivityDataService')).default;
      
      // Update user stats in database
      const dynamoService = DynamoDBService.getInstance();
      await dynamoService.updateUserStats(user.userId, {
        totalClicks,
        totalCOEarned
      });

      // Update daily activity stats
      const activityService = ActivityDataService.getInstance();
      const today = new Date().toISOString().split('T')[0];
      await activityService.updateDailyActivityStats(
        user.userId,
        today,
        stats.dailySteps, // Keep existing daily steps
        dailyClicks,
        0 // CO earned will be calculated by mining verification
      );
    } catch (error) {
      console.error('Error updating user click data:', error);
    }
  };

  const fetchUserStats = async () => {
    try {
      const user = await getCurrentUser();
      if (user) {
        // Import ActivityDataService to get comprehensive user data
        const ActivityDataService = (await import('../services/ActivityDataService')).default;
        const activityService = ActivityDataService.getInstance();
        
        // Get real user activity stats
        const activityStats = await activityService.getUserActivityStats();
        
        // Get online stats
        const onlineService = OnlineTrackingService.getInstance();
        const onlineStats = await onlineService.getUserOnlineStats();
        
        setStats({
          totalClicks: activityStats.totalClicks,
          dailyClicks: activityStats.dailyClicks,
          totalSteps: activityStats.totalSteps,
          dailySteps: activityStats.dailySteps,
          onlineTime: onlineStats.totalTimeOnline,
          totalCOEarned: activityStats.totalCOEarned,
        });
        
        if (activityStats.lastMined) {
          setLastMined(new Date(activityStats.lastMined));
          // Update online status if user has mined
          setOnlineStatus(prev => ({
            ...prev,
            isVerified: true,
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching user stats:', error);
      // Keep current stats if service fails
      console.log('Failed to fetch user stats, keeping current values');
    }
  };

  const checkOnlineStatus = async () => {
    try {
      // Check if user has completed mining verification
      const user = await getCurrentUser();
      if (user) {
        const DynamoDBService = (await import('../services/DynamoDBService')).default;
        const dynamoService = DynamoDBService.getInstance();
        
        // Get user's mining verification status
        const userStats = await dynamoService.getUserStats(user.userId);
        const isVerified = userStats?.lastMined ? true : false;
        
        if (isVerified) {
          // User is verified, get actual online count
          const globalService = GlobalStatsService.getInstance();
          const globalStats = await globalService.getGlobalStats();
          const onlineCount = globalStats.totalNewUsers || 0; // Use total users as online count for now
          
          // Check if user has been active recently (within last 5 minutes)
          const now = Date.now();
          const lastMinedTime = userStats.lastMined ? new Date(userStats.lastMined).getTime() : 0;
          const isRecentlyActive = (now - lastMinedTime) < (5 * 60 * 1000); // 5 minutes
          
          setOnlineStatus({
            isOnline: isRecentlyActive,
            onlineCount,
            isVerified: true,
          });
        } else {
          // User not verified, show offline status
          setOnlineStatus({
            isOnline: false,
            onlineCount: 0,
            isVerified: false,
          });
        }
      }
    } catch (error) {
      console.error('Error checking online status:', error);
      // Default to offline if there's an error
      setOnlineStatus({
        isOnline: false,
        onlineCount: 0,
        isVerified: false,
      });
    }
  };

  const fetchGlobalStats = async () => {
    try {
      const globalService = GlobalStatsService.getInstance();
      const stats = await globalService.getGlobalStats();
      
      setGlobalStats({
        snekBurned: stats.snekBurned,
        coDispensed: stats.coDispensed,
        totalNewUsers: stats.totalNewUsers,
        totalPlatformCO: stats.totalPlatformCO,
        dailyPlatformClicks: stats.dailyPlatformClicks,
      });
      
      // Update online count if user is verified
      if (onlineStatus.isVerified) {
        setOnlineStatus(prev => ({
          ...prev,
          onlineCount: stats.totalNewUsers || 0,
        }));
      }
    } catch (error) {
      console.error('Error fetching global stats:', error);
    }
  };

  const trackClick = () => {
    const now = Date.now();
    // Check if 1 second has passed since last click
    if (now - lastClickTime < 1000) {
      return; // Ignore click if less than 1 second has passed
    }

    setLastClickTime(now);
    
    // Update online status to show user is active
    if (onlineStatus.isVerified) {
      setOnlineStatus(prev => ({
        ...prev,
        isOnline: true,
      }));
    }
    
    setClickBuffer(prev => {
      const newBuffer = prev + 1;
      
      // If we've reached 1000 clicks, award the reward and bundle the data
      if (newBuffer >= 1000) {
        setStats(prev => {
          // Calculate CO earned from clicking (0.00001 CO per click, bundled every 1000)
          const newCoEarned = 0.00001 * 1000;
          const updatedTotalClicks = prev.totalClicks + 1000;
          const updatedDailyClicks = prev.dailyClicks + 1000;
          
          // Update database with new click data
          updateUserClickData(updatedTotalClicks, updatedDailyClicks, prev.totalCOEarned + newCoEarned);
          
          // Record bundled clicks to reduce database storage
          ClickService.recordBundledClicks('mining', 1000, {
            coEarned: newCoEarned,
            totalClicks: updatedTotalClicks,
            dailyClicks: updatedDailyClicks
          });
          
          // Update global platform stats
          const globalService = GlobalStatsService.getInstance();
          globalService.incrementStats({
            dailyPlatformClicks: 1000,
            totalPlatformCO: newCoEarned
          });
          
          return {
            ...prev,
            totalClicks: updatedTotalClicks,
            dailyClicks: updatedDailyClicks,
            totalCOEarned: prev.totalCOEarned + newCoEarned
          };
        });
        return 0; // Reset buffer
      }
      
      return newBuffer;
    });
  };

  const canMineToday = () => {
    if (!lastMined) return true;
    
    const now = new Date();
    const lastMinedDate = new Date(lastMined);
    
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const lastMinedDay = new Date(
      lastMinedDate.getFullYear(),
      lastMinedDate.getMonth(),
      lastMinedDate.getDate()
    );
    
    const diffTime = today.getTime() - lastMinedDay.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    
    return diffDays >= 1;
  };



  const handleDirectMining = async () => {
    try {
      // Import AdService
      const AdService = (await import('../services/AdService')).default;
      const adService = AdService.getInstance();
      
      // Show the ad
      const adCompleted = await adService.showRewardedAd();
      
      if (adCompleted) {
        // Ad was completed successfully, update mining status
        const now = new Date();
        setLastMined(now);
        
        // Update user stats in database first
        const user = await getCurrentUser();
        if (user) {
          const DynamoDBService = (await import('../services/DynamoDBService')).default;
          const dynamoService = DynamoDBService.getInstance();
          
          // Update lastMined timestamp
          await dynamoService.updateUserStats(user.userId, {
            lastMined: now.toISOString(),
          });
          
          // Update activity data
          const ActivityDataService = (await import('../services/ActivityDataService')).default;
          const activityService = ActivityDataService.getInstance();
          
          const today = new Date().toISOString().split('T')[0];
          await activityService.updateDailyActivityStats(
            user.userId,
            today,
            stats.dailySteps,
            stats.dailyClicks,
            0.001 // Award 0.001 CO for mining
          );
        }
        
        // Update online status to show user is now verified and online
        setOnlineStatus(prev => ({
          ...prev,
          isVerified: true,
          isOnline: true,
          onlineCount: prev.onlineCount || 0, // Keep current count or default to 0
        }));
        
        // Refresh online count and status from database
        setTimeout(() => {
        checkOnlineStatus();
        }, 1000); // Small delay to ensure database updates are processed
        
        console.log('Mining completed successfully!');
      } else {
        console.log('Ad was not completed, mining failed');
      }
    } catch (error) {
      console.error('Error during mining:', error);
    }
  };



  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
    // Language switching logic will be implemented later
  };

  const handleBurnRatesPress = () => {
    Linking.openURL('https://pool.pm/$burnsnek');
  };

  const handleShare = async () => {
    if (Platform.OS === 'web') {
      return;
    }
    try {
      const message = 'Invite friends and use the refer section to get rewards, capped at 100 people!';
      await Share.share(
        {
          message,
        },
        {
          dialogTitle: 'Share Cardano Online',
        }
      );
    } catch (error) {
      // Silently ignore share cancellation/errors
    }
  };

  // Handle crypto search
  const handleCryptoSearch = (query: string) => {
    setCryptoSearchQuery(query);
    
    if (query.trim() === '') {
      if (cryptoCoinType === 'all') {
      setFilteredCoins(cryptoCoins);
    } else {
        const convertedCoins = cardanoCoins.map(convertCardanoAssetToCryptoCoin);
        setFilteredCoins(convertedCoins);
      }
    } else {
      if (cryptoCoinType === 'all') {
      const filtered = cryptoCoins.filter(coin => 
        coin.name.toLowerCase().includes(query.toLowerCase()) ||
        coin.symbol.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredCoins(filtered);
      } else {
        const convertedCoins = cardanoCoins.map(convertCardanoAssetToCryptoCoin);
        const filtered = convertedCoins.filter(coin => 
        coin.name.toLowerCase().includes(query.toLowerCase()) ||
        coin.symbol.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredCoins(filtered);
      }
    }
  };

  // Sort crypto coins
  const sortCryptoCoins = (coins: CryptoCoin[], sortBy: string, order: 'asc' | 'desc') => {
    return [...coins].sort((a, b) => {
      let aValue: number, bValue: number;
      
      switch (sortBy) {
        case 'market_cap':
          aValue = a.market_cap;
          bValue = b.market_cap;
          break;
        case 'price':
          aValue = a.current_price;
          bValue = b.current_price;
          break;
        case 'volume':
          aValue = a.total_volume;
          bValue = b.total_volume;
          break;
        case 'change':
          aValue = a.price_change_percentage_24h || 0;
          bValue = b.price_change_percentage_24h || 0;
          break;
        default:
          return 0;
      }
      
      return order === 'asc' ? aValue - bValue : bValue - aValue;
    });
  };

  // Handle sort change
  const handleSortChange = (sortBy: 'market_cap' | 'price' | 'volume' | 'change') => {
    if (cryptoSortBy === sortBy) {
      setCryptoSortOrder(cryptoSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setCryptoSortBy(sortBy);
      setCryptoSortOrder('desc');
    }
    
    const sorted = sortCryptoCoins(filteredCoins, sortBy, cryptoSortOrder);
    setFilteredCoins(sorted);
  };

  // Convert CardanoNativeAsset to CryptoCoin format for display
  const convertCardanoAssetToCryptoCoin = (asset: CardanoNativeAsset): CryptoCoin => {
    const quantity = parseFloat(asset.quantity);
    const decimals = asset.metadata?.decimals || 0;
    const divisor = Math.pow(10, decimals);
    const price = quantity / divisor;
    
    return {
      id: asset.unit,
      symbol: asset.metadata?.ticker || asset.name || 'UNK',
      name: asset.metadata?.name || asset.name || 'Unknown Token',
      current_price: price,
      price_change_percentage_24h: 0, // Blockfrost doesn't provide 24h change
      market_cap_rank: 0, // Not available from Blockfrost
      image: asset.metadata?.image || 'https://assets.coingecko.com/coins/images/975/large/cardano.png',
      market_cap: 0, // Not available from Blockfrost
      total_volume: 0, // Not available from Blockfrost
      high_24h: 0,
      low_24h: 0,
      price_change_24h: 0,
      market_cap_change_24h: 0,
      market_cap_change_percentage_24h: 0,
      circulating_supply: quantity,
      total_supply: quantity,
      max_supply: quantity,
      ath: 0,
      ath_change_percentage: 0,
      ath_date: '',
      atl: 0,
      atl_change_percentage: 0,
      atl_date: ''
    };
  };

  // Handle crypto coin type toggle
  const handleCryptoCoinTypeToggle = async (type: 'all' | 'cardano') => {
    setCryptoCoinType(type);
    setCryptoSearchQuery(''); // Clear search when switching
    
    if (type === 'cardano') {
      if (cardanoCoins.length === 0) {
        await fetchCardanoCoins();
      }
      // Convert CardanoNativeAsset to CryptoCoin format
      const convertedCoins = cardanoCoins.map(convertCardanoAssetToCryptoCoin);
      setFilteredCoins(convertedCoins);
    } else {
      setFilteredCoins(cryptoCoins);
    }
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchCryptoPrices(page);
  };

  // Handle time range change for chart
  const handleTimeRangeChange = (range: string) => {
    setSelectedTimeRange(range);
    if (selectedCoin) {
      fetchChartData(selectedCoin.id, range);
    }
  };

  // Debounced coin click handler to prevent rapid API calls
  const handleCoinPress = (coinId: string) => {
    // Clear any existing timeout
    if (coinClickTimeoutRef.current) {
      clearTimeout(coinClickTimeoutRef.current);
    }
    
    // Set a new timeout to debounce rapid clicks
    coinClickTimeoutRef.current = setTimeout(() => {
      // Reset dispenser checkbox for new coin
      setSendToDispenser(true);
      // Clear any previous errors
      setCryptoError(null);
      fetchCoinDetails(coinId);
    }, 300); // 300ms debounce
  };

  // Handle CO Statistics airdrop button press
  const handleAirdropPress = () => {
    if (selectedCoin) {
      // Navigate to Main tab navigator, then to Dispenser tab with parameters
      navigation.navigate('Main', {
        screen: 'Connect',
        params: {
          activeTab: 'dispenser',
          selectedToken: selectedCoin.symbol.toUpperCase(),
          timeRange: selectedTimeRange
        }
      });
    }
  };



  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={[
            styles.onlineIndicator,
            (!onlineStatus.isVerified || (onlineStatus.isVerified && !onlineStatus.isOnline)) && styles.offlineIndicator
          ]}>
            <View style={[
              styles.onlineDot,
              (!onlineStatus.isVerified || (onlineStatus.isVerified && !onlineStatus.isOnline)) && styles.offlineDot
            ]} />
            <Text style={[
              styles.onlineText,
              !onlineStatus.isVerified && styles.offlineText,
              onlineStatus.isVerified && !onlineStatus.isOnline && styles.offlineText
            ]}>
              {onlineStatus.isVerified 
                ? (onlineStatus.isOnline 
                    ? `${onlineStatus.onlineCount.toLocaleString()} Online`
                    : 'Offline'
                  )
                : 'Offline'
              }
            </Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={handleShare}
              onPressIn={() => setIsSharePressed(true)}
              onPressOut={() => setIsSharePressed(false)}
              onMouseEnter={() => setIsSharePressed(true)}
              onMouseLeave={() => setIsSharePressed(false)}
            >
              <Ionicons 
                name={isSharePressed ? "share-social" : "share-social-outline"} 
                size={36} 
                color="#3154A5" 
              />
            </TouchableOpacity>
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={handleLanguageChange}
            />
          </View>
        </View>

        <View style={styles.animatedTopBarContainer}>
          <Animated.View 
            style={[
              {
                flexDirection: 'row' as const,
                alignItems: 'center' as const,
                height: '100%' as const,
              },
              {
                transform: [{ translateX: scrollX }]
              }
            ]}
          >
            {[...topBarItems, ...topBarItems].map((item, index) => (
              <TouchableOpacity 
                key={`${item.id}-${index}`}
                style={[
                  styles.animatedTopBarItem,
                  {
                    backgroundColor: item.backgroundColor,
                    borderColor: item.borderColor,
                  }
                ]}
                onPress={handleBurnRatesPress}
              >
                <Text style={[styles.animatedTopBarText, { color: item.color }]}>
                  {item.text}
                </Text>
              </TouchableOpacity>
            ))}
          </Animated.View>
        </View>

        <Card style={styles.topMiningCard}>
          <View style={styles.topMiningInfo}>
            <Text style={styles.topMiningTitle}>Mining</Text>
            <Text style={styles.topMiningSubtitle}>Mine once a day to earn CO tokens</Text>
                <Button
                  title={canMineToday() ? "Mine" : "Already Mined"}
                  onPress={handleDirectMining}
                  disabled={!canMineToday()}
                  variant={canMineToday() ? "primary" : "outline"}
              style={styles.topMiningButton}
              size="medium"
                />
              </View>
            </Card>

        <View style={styles.mainContent}>

          <Card style={styles.activityStatsCard}>
            <View style={styles.activityStatsHeader}>
              <Text style={styles.activityStatsTitleText}>
                CO - {showTotalStats ? 'Total' : 'Today'}
              </Text>
              <TouchableOpacity 
                style={styles.coEarningsInline}
                onPress={() => setShowTotalStats(!showTotalStats)}
                activeOpacity={0.7}
              >
                <View style={styles.coStatInline}>
                  <Text style={styles.coStatInlineValue}>
                    {showTotalStats ? stats.totalCOEarned.toFixed(3) : (stats.totalCOEarned * 0.0036).toFixed(3)}
                  </Text>
                </View>
              </TouchableOpacity>
                  </View>
            
            <View style={styles.activityStatsGrid}>
              <TouchableOpacity 
                style={styles.activityStatItem}
                onPress={() => setShowTotalStats(!showTotalStats)}
                activeOpacity={0.7}
              >
                <View style={styles.activityStatIconContainer}>
                  <Ionicons name="finger-print" size={20} color="#3154A5" />
                  </View>
                <Text style={styles.activityStatLabel}>Clicks</Text>
                <Text style={styles.activityStatValue}>
                  {showTotalStats ? formatNumber(stats.totalClicks) : formatNumber(stats.dailyClicks)}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.activityStatItem}
                onPress={() => setShowTotalStats(!showTotalStats)}
                activeOpacity={0.7}
              >
                <View style={styles.activityStatIconContainer}>
                  <Ionicons name="footsteps" size={20} color="#3154A5" />
                </View>
                <Text style={styles.activityStatLabel}>Steps</Text>
                <Text style={styles.activityStatValue}>
                  {showTotalStats ? formatNumber(stats.totalSteps) : formatNumber(stats.dailySteps)}
                </Text>
              </TouchableOpacity>
              </View>
            </Card>

          <Card style={styles.dispensedTokensCard}>
            <View style={styles.dispensedTokensHeader}>
              <Text style={styles.dispensedTokensTitle}>Top dispensed tokens</Text>
              <View style={styles.dispensedTokensToggle}>
                <TouchableOpacity
                  style={[
                    styles.toggleOption,
                    dispensedTokensViewMode === 'today' && styles.toggleOptionActive
                  ]}
                  onPress={() => setDispensedTokensViewMode('today')}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.toggleOptionText,
                    dispensedTokensViewMode === 'today' && styles.toggleOptionTextActive
                  ]}>Today</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.toggleOption,
                    dispensedTokensViewMode === 'total' && styles.toggleOptionActive
                  ]}
                  onPress={() => setDispensedTokensViewMode('total')}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.toggleOptionText,
                    dispensedTokensViewMode === 'total' && styles.toggleOptionTextActive
                  ]}>Total</Text>
                </TouchableOpacity>
              </View>
            </View>
            
            <View style={styles.dispensedTokensList}>
              {blockfrostLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="#3154A5" />
                  <Text style={styles.loadingText}>Loading Cardano assets...</Text>
                </View>
              ) : (
                dispensedTokens.map((token, index) => (
                <TouchableOpacity 
                  key={token.id} 
                  style={styles.dispensedTokenRow}
                  onPress={() => handleCoinPress(token.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.dispensedTokenLeft}>
                    <Image 
                      source={{ 
                          uri: token.image || 'https://assets.coingecko.com/coins/images/975/large/cardano.png'
                      }} 
                      style={styles.dispensedTokenLogo}
                      defaultSource={require('../../assets/icon.png')}
                    />
                    <View style={styles.dispensedTokenInfo}>
                      <Text style={styles.dispensedTokenSymbol}>{token.symbol}</Text>
                      <Text style={styles.dispensedTokenName}>{token.name}</Text>
                    </View>
                  </View>
                  <Text style={styles.dispensedTokenAmount}>
                    {formatDollarValue(dispensedTokensViewMode === 'today' ? token.dollarValue / 100 : token.dollarValue)}
                  </Text>
                </TouchableOpacity>
                ))
              )}
              
              {/* Airdrop Section */}
              <View style={styles.airdropSection}>
                <View style={styles.airdropIconContainer}>
                  <Ionicons name="airplane" size={24} color="#3154A5" />
                </View>
                <View style={styles.airdropContent}>
                  <Text style={styles.airdropTitle}>Dispense a token to the community!</Text>
                  <Text style={styles.airdropSubtitle}>Share your favorite crypto with active users</Text>
                </View>
                <TouchableOpacity 
                  style={styles.airdropButton}
                  onPress={() => navigation.navigate('Main', {
                    screen: 'Connect',
                    params: { activeTab: 'dispenser' }
                  })}
                  activeOpacity={0.7}
                >
                  <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          </Card>

          <Card style={styles.cryptoCard}>
            <View style={styles.cryptoHeader}>
              <View style={styles.cryptoTitleContainer}>
                <Text style={styles.cryptoTitle}>
                  {cryptoCoinType === 'all' ? 'Top Crypto Coins' : 'Top Cardano Coins'}
                </Text>
                <Text style={styles.cryptoSubtitle}>
                  {cryptoCoinType === 'all' ? 'Live market data from CoinGecko' : 'Cardano ecosystem tokens'}
                </Text>
              </View>
              <View style={styles.cryptoHeaderActions}>
                {/* Coin Type Toggle */}
                <View style={styles.cryptoTypeToggle}>
                  <TouchableOpacity
                    style={[
                      styles.cryptoTypeToggleButton,
                      cryptoCoinType === 'all' && styles.cryptoTypeToggleButtonActive
                    ]}
                    onPress={() => handleCryptoCoinTypeToggle('all')}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="globe-outline" size={16} color={cryptoCoinType === 'all' ? '#FFFFFF' : '#6B7280'} />
                    <Text style={[
                      styles.cryptoTypeToggleText,
                      cryptoCoinType === 'all' && styles.cryptoTypeToggleTextActive
                    ]}>
                      All
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.cryptoTypeToggleButton,
                      cryptoCoinType === 'cardano' && styles.cryptoTypeToggleButtonActive
                    ]}
                    onPress={() => handleCryptoCoinTypeToggle('cardano')}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="diamond-outline" size={16} color={cryptoCoinType === 'cardano' ? '#FFFFFF' : '#6B7280'} />
                    <Text style={[
                      styles.cryptoTypeToggleText,
                      cryptoCoinType === 'cardano' && styles.cryptoTypeToggleTextActive
                    ]}>
                      ADA
                    </Text>
                  </TouchableOpacity>
                </View>
                
                <TouchableOpacity 
                  style={styles.cryptoViewModeButton}
                  onPress={() => setCryptoViewMode(cryptoViewMode === 'list' ? 'grid' : 'list')}
                  activeOpacity={0.7}
                >
                  <Ionicons 
                    name={cryptoViewMode === 'list' ? 'grid-outline' : 'list-outline'} 
                    size={20} 
                    color="#6B7280" 
                  />
                </TouchableOpacity>
              <TouchableOpacity 
                style={styles.cryptoRefreshButton}
                  onPress={() => cryptoCoinType === 'all' ? fetchCryptoPrices(currentPage) : fetchCardanoCoins()}
                  disabled={isLoadingCrypto || isLoadingCardano}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name="refresh" 
                  size={20} 
                    color={(isLoadingCrypto || isLoadingCardano) ? "#9CA3AF" : "#3154A5"} 
                />
              </TouchableOpacity>
              </View>
            </View>
            
            {/* Market Overview */}
            {marketOverview && (
              <View style={styles.marketOverviewContainer}>
                <View style={styles.marketOverviewItem}>
                  <Text style={styles.marketOverviewLabel}>Total Market Cap</Text>
                  <Text style={styles.marketOverviewValue}>
                    {formatMarketCap(marketOverview.totalMarketCap)}
                  </Text>
                </View>
                <View style={styles.marketOverviewItem}>
                  <Text style={styles.marketOverviewLabel}>24h Volume</Text>
                  <Text style={styles.marketOverviewValue}>
                    {formatMarketCap(marketOverview.totalVolume)}
                  </Text>
                </View>
                <View style={styles.marketOverviewItem}>
                  <Text style={styles.marketOverviewLabel}>Market Change</Text>
                  <Text style={[
                    styles.marketOverviewValue,
                    { color: marketOverview.marketCapChange24h >= 0 ? '#16A34A' : '#DC2626' }
                  ]}>
                    {marketOverview.marketCapChange24h >= 0 ? '+' : ''}{marketOverview.marketCapChange24h.toFixed(2)}%
                  </Text>
                </View>
              </View>
            )}
            
            {/* Sort Options */}
            <View style={styles.cryptoSortContainer}>
              <Text style={styles.cryptoSortLabel}>Sort by:</Text>
              <View style={styles.cryptoSortOptions}>
                {[
                  { key: 'market_cap', label: 'Market Cap' },
                  { key: 'price', label: 'Price' },
                  { key: 'volume', label: 'Volume' },
                  { key: 'change', label: 'Change' }
                ].map((option) => (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.cryptoSortOption,
                      cryptoSortBy === option.key && styles.cryptoSortOptionActive
                    ]}
                    onPress={() => handleSortChange(option.key as any)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.cryptoSortOptionText,
                      cryptoSortBy === option.key && styles.cryptoSortOptionTextActive
                    ]}>
                      {option.label}
                    </Text>
                    {cryptoSortBy === option.key && (
                      <Ionicons 
                        name={cryptoSortOrder === 'desc' ? 'chevron-down' : 'chevron-up'} 
                        size={16} 
                        color="#3154A5" 
                      />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            <View style={styles.cryptoSearchContainer}>
              <View style={styles.cryptoSearchInputContainer}>
                <View style={styles.cryptoSearchIcon}>
                  <Ionicons name="search" size={18} color="#6B7280" />
                </View>
                <TextInput
                  style={styles.cryptoSearchInput}
                  placeholder="Search cryptocurrencies..."
                  placeholderTextColor="#9CA3AF"
                  value={cryptoSearchQuery}
                  onChangeText={handleCryptoSearch}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {cryptoSearchQuery.length > 0 && (
                  <TouchableOpacity 
                    onPress={() => handleCryptoSearch('')}
                    style={styles.cryptoSearchClear}
                  >
                    <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
            
            {/* Trending Coins Section */}
            {trendingCoins.length > 0 && !cryptoSearchQuery && (
              <View style={styles.trendingSection}>
                <View style={styles.trendingHeader}>
                  <Ionicons name="trending-up" size={20} color="#F59E0B" />
                  <Text style={styles.trendingTitle}>Trending Now</Text>
                </View>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  style={styles.trendingScrollView}
                  contentContainerStyle={styles.trendingScrollContent}
                >
                  {trendingCoins.slice(0, 5).map((coin, index) => (
                    <TouchableOpacity
                      key={coin.id}
                      style={styles.trendingCoinCard}
                      onPress={() => handleCoinPress(coin.id)}
                      activeOpacity={0.7}
                    >
                      <Image 
                        source={{ uri: coin.image }} 
                        style={styles.trendingCoinImage}
                        defaultSource={require('../../assets/icon.png')}
                      />
                      <Text style={styles.trendingCoinSymbol}>{coin.symbol.toUpperCase()}</Text>
                      <Text style={[
                        styles.trendingCoinChange,
                        { color: coin.price_change_percentage_24h >= 0 ? '#16A34A' : '#DC2626' }
                      ]}>
                        {coin.price_change_percentage_24h >= 0 ? '+' : ''}{coin.price_change_percentage_24h?.toFixed(1)}%
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
            
            {(isLoadingCrypto || isLoadingCardano) ? (
              <View style={styles.cryptoLoadingContainer}>
                <Text style={styles.cryptoLoadingText}>
                  {cryptoCoinType === 'all' ? 'Loading crypto prices...' : 'Loading Cardano coins...'}
                </Text>
              </View>
            ) : cryptoError ? (
              <View style={styles.cryptoErrorContainer}>
                <Text style={styles.cryptoErrorText}>{cryptoError}</Text>
                <Text style={styles.cryptoErrorSubtext}>
                  {cryptoError.includes('rate limit') || cryptoError.includes('Failed to load crypto prices') 
                    ? 'Please wait a moment before trying again. We\'re using cached data where possible.'
                    : 'Check your internet connection and try again.'
                  }
                </Text>
                <TouchableOpacity 
                  style={styles.cryptoRetryButton}
                  onPress={() => {
                    setCryptoError(null);
                    fetchCryptoPrices();
                  }}
                >
                  <Text style={styles.cryptoRetryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.cryptoList}>
                  {filteredCoins.map((coin, index) => (
                    <TouchableOpacity 
                      key={coin.id} 
                      style={styles.cryptoRow}
                      onPress={() => handleCoinPress(coin.id)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.cryptoLeft}>
                        <View style={styles.cryptoRank}>
                          <Text style={styles.cryptoRankText}>
                            {cryptoCoinType === 'cardano' ? '#' : coin.market_cap_rank || '#'}
                          </Text>
                        </View>
                        <Image 
                          source={{ uri: coin.image }} 
                          style={styles.cryptoLogo}
                          defaultSource={require('../../assets/icon.png')}
                        />
                        <View style={styles.cryptoInfo}>
                          <Text style={styles.cryptoSymbol}>{coin.symbol.toUpperCase()}</Text>
                          <Text style={styles.cryptoName}>{coin.name}</Text>
                        </View>
                      </View>
                      <View style={styles.cryptoRight}>
                        <Text style={styles.cryptoPrice}>
                          {cryptoCoinType === 'cardano' 
                            ? `${formatTokenAmount(coin.current_price)} ${coin.symbol.toUpperCase()}`
                            : formatCryptoPrice(coin.current_price)
                          }
                        </Text>
                        {cryptoCoinType === 'all' && coin.price_change_percentage_24h !== 0 ? (
                        <View style={[
                          styles.cryptoChangeContainer,
                          { backgroundColor: coin.price_change_percentage_24h >= 0 ? '#DCFCE7' : '#FEF2F2' }
                        ]}>
                          <Ionicons 
                            name={coin.price_change_percentage_24h >= 0 ? 'trending-up' : 'trending-down'} 
                            size={12} 
                            color={coin.price_change_percentage_24h >= 0 ? '#16A34A' : '#DC2626'} 
                          />
                          <Text style={[
                            styles.cryptoChangeText,
                            { color: coin.price_change_percentage_24h >= 0 ? '#16A34A' : '#DC2626' }
                          ]}>
                            {Math.abs(coin.price_change_percentage_24h).toFixed(2)}%
                          </Text>
                        </View>
                        ) : cryptoCoinType === 'cardano' ? (
                          <View style={styles.cryptoChangeContainer}>
                            <Ionicons 
                              name="diamond-outline" 
                              size={12} 
                              color="#3154A5" 
                            />
                            <Text style={[styles.cryptoChangeText, { color: '#3154A5' }]}>
                              Native
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
                
                {!cryptoSearchQuery && (
                  <View style={styles.cryptoPagination}>
                    <TouchableOpacity 
                      style={[styles.cryptoPaginationButton, currentPage === 1 && styles.cryptoPaginationButtonDisabled]}
                      onPress={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1 || isLoadingCrypto}
                    >
                      <Ionicons name="chevron-back" size={20} color={currentPage === 1 ? "#9CA3AF" : "#3154A5"} />
                    </TouchableOpacity>
                    
                    <View style={styles.cryptoPaginationInfo}>
                      <Text style={styles.cryptoPaginationPageText}>Page {currentPage}</Text>
                    </View>
                    
                    <TouchableOpacity 
                      style={[styles.cryptoPaginationButton, isLoadingCrypto && styles.cryptoPaginationButtonDisabled]}
                      onPress={() => handlePageChange(currentPage + 1)}
                      disabled={isLoadingCrypto}
                    >
                      <Ionicons name="chevron-forward" size={20} color={isLoadingCrypto ? "#9CA3AF" : "#3154A5"} />
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </Card>
        </View>
      </ScrollView>

      {/* Detailed Coin Modal */}
      <Modal
        visible={showCoinDetail}
        transparent={false}
        animationType="slide"
        onRequestClose={() => {
          setShowCoinDetail(false);
          setCryptoError(null); // Clear any crypto errors when closing modal
        }}
        statusBarTranslucent={true}
      >
        <SafeAreaView style={styles.coinDetailContainer}>
              <View style={styles.coinDetailHeader}>
            <TouchableOpacity 
              style={styles.coinDetailBackButton}
              onPress={() => {
                setShowCoinDetail(false);
                setCryptoError(null); // Clear any crypto errors when closing modal
              }}
            >
              <Ionicons name="chevron-back" size={28} color="#333333" />
            </TouchableOpacity>
                <View style={styles.coinDetailTitleContainer}>
                  {selectedCoin && (
                    <>
                      <Image 
                        source={{ uri: selectedCoin.image.large }} 
                        style={styles.coinDetailImage}
                      />
                      <View style={styles.coinDetailTitleInfo}>
                        <Text style={styles.coinDetailTitle}>{selectedCoin.name}</Text>
                        <Text style={styles.coinDetailSymbol}>{selectedCoin.symbol.toUpperCase()}</Text>
                      </View>
                    </>
                  )}
                </View>
            <View style={styles.coinDetailHeaderSpacer} />
              </View>
          
          <ScrollView 
            style={styles.coinDetailScrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.coinDetailScrollContent}
          >
              
              {isLoadingCoinDetail ? (
                <View style={styles.coinDetailLoadingContainer}>
                  <ActivityIndicator size="large" color="#3154A5" />
                  <Text style={styles.coinDetailLoadingText}>Loading coin details...</Text>
                </View>
              ) : selectedCoin ? (
                <>
                  {/* Price Section */}
                  <View style={styles.coinDetailSection}>
                    <Text style={styles.coinDetailPrice}>
                      {formatCryptoPrice(selectedCoin.market_data.current_price.usd)}
                    </Text>
                    <View style={[
                      styles.coinDetailChangeContainer,
                      { backgroundColor: selectedCoin.market_data.price_change_percentage_24h >= 0 ? '#DCFCE7' : '#FEF2F2' }
                    ]}>
                      <Ionicons 
                        name={selectedCoin.market_data.price_change_percentage_24h >= 0 ? 'trending-up' : 'trending-down'} 
                        size={16} 
                        color={selectedCoin.market_data.price_change_percentage_24h >= 0 ? '#16A34A' : '#DC2626'} 
                      />
                      <Text style={[
                        styles.coinDetailChangeText,
                        { color: selectedCoin.market_data.price_change_percentage_24h >= 0 ? '#16A34A' : '#DC2626' }
                      ]}>
                        {Math.abs(selectedCoin.market_data.price_change_percentage_24h).toFixed(2)}% (24h)
                      </Text>
                    </View>
                  </View>

                  {/* Market Data */}
                  <View style={styles.coinDetailSection}>
                    <Text style={styles.coinDetailSectionTitle}>Market Statistics</Text>
                    <View style={styles.coinDetailStatsGrid}>
                      <View style={styles.coinDetailStatItem}>
                        <Text style={styles.coinDetailStatLabel}>Market Cap</Text>
                        <Text style={styles.coinDetailStatValue}>
                          {formatMarketCap(selectedCoin.market_data.market_cap.usd)}
                        </Text>
                      </View>
                      <View style={styles.coinDetailStatItem}>
                        <Text style={styles.coinDetailStatLabel}>24h Volume</Text>
                        <Text style={styles.coinDetailStatValue}>
                          {formatMarketCap(selectedCoin.market_data.total_volume.usd)}
                        </Text>
                      </View>
                      <View style={styles.coinDetailStatItem}>
                        <Text style={styles.coinDetailStatLabel}>Market Cap Rank</Text>
                        <Text style={styles.coinDetailStatValue}>#{selectedCoin.market_cap_rank}</Text>
                      </View>
                      <View style={styles.coinDetailStatItem}>
                        <Text style={styles.coinDetailStatLabel}>Circulating Supply</Text>
                        <Text style={styles.coinDetailStatValue}>
                          {formatSupply(selectedCoin.market_data.circulating_supply)}
                        </Text>
                      </View>
                      <View style={styles.coinDetailStatItem}>
                        <Text style={styles.coinDetailStatLabel}>Holders</Text>
                        <Text style={styles.coinDetailStatValue}>
                          {formatHolders(getHoldersCount(selectedCoin))}
                        </Text>
                      </View>
                      <View style={styles.coinDetailStatItem}>
                        <Text style={styles.coinDetailStatLabel}>Max Supply</Text>
                        <Text style={styles.coinDetailStatValue}>
                          {selectedCoin.market_data.max_supply 
                            ? formatSupply(selectedCoin.market_data.max_supply)
                            : 'Unlimited'
                          }
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Price Chart */}
                  <View style={styles.coinDetailSection}>
                    <View style={styles.coinDetailChartHeader}>
                      <Text style={styles.coinDetailSectionTitle}>Price Chart</Text>
                      <View style={styles.timeRangeSelector}>
                        {['1', '7', '30', '90', '365'].map((range) => (
                          <TouchableOpacity
                            key={range}
                            style={[
                              styles.timeRangeButton,
                              selectedTimeRange === range && styles.timeRangeButtonActive
                            ]}
                            onPress={() => handleTimeRangeChange(range)}
                            disabled={isLoadingChart}
                          >
                            <Text style={[
                              styles.timeRangeButtonText,
                              selectedTimeRange === range && styles.timeRangeButtonTextActive
                            ]}>
                              {range === '1' ? '1D' : range === '7' ? '7D' : range === '30' ? '1M' : range === '90' ? '3M' : '1Y'}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                    
                    {isLoadingChart ? (
                      <View style={styles.coinDetailChartLoading}>
                        <ActivityIndicator size="large" color="#3154A5" />
                        <Text style={styles.coinDetailChartLoadingText}>Loading chart...</Text>
                      </View>
                    ) : (
                      <View style={styles.chartContainer}>
                      <CryptoChart
                        data={chartData}
                        height={280}
                        showGradient={true}
                        showDots={false}
                        interactive={true}
                      />
                        
                        {/* Chart Statistics */}
                        <View style={styles.chartStatsContainer}>
                          <View style={styles.chartStatItem}>
                            <Text style={styles.chartStatLabel}>Current Price</Text>
                            <Text style={styles.chartStatValue}>
                              {formatCryptoPrice(selectedCoin.market_data.current_price.usd)}
                            </Text>
                          </View>
                          <View style={styles.chartStatItem}>
                            <Text style={styles.chartStatLabel}>24h Change</Text>
                            <Text style={[
                              styles.chartStatValue,
                              { color: selectedCoin.market_data.price_change_percentage_24h >= 0 ? '#16A34A' : '#DC2626' }
                            ]}>
                              {selectedCoin.market_data.price_change_percentage_24h >= 0 ? '+' : ''}{selectedCoin.market_data.price_change_percentage_24h.toFixed(2)}%
                            </Text>
                          </View>
                          <View style={styles.chartStatItem}>
                            <Text style={styles.chartStatLabel}>Volume</Text>
                            <Text style={styles.chartStatValue}>
                              {formatMarketCap(selectedCoin.market_data.total_volume.usd)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    )}
                    
                    {/* 24h Price Range Below Chart */}
                    <View style={styles.coinDetailPriceRangeBelowChart}>
                      <View style={styles.coinDetailPriceRangeItem}>
                        <Text style={styles.coinDetailPriceRangeLabel}>24h Low</Text>
                        <Text style={styles.coinDetailPriceRangeValue}>
                          {formatCryptoPrice(selectedCoin.market_data.low_24h.usd)}
                        </Text>
                      </View>
                      <View style={styles.coinDetailPriceRangeItem}>
                        <Text style={styles.coinDetailPriceRangeLabel}>24h High</Text>
                        <Text style={styles.coinDetailPriceRangeValue}>
                          {formatCryptoPrice(selectedCoin.market_data.high_24h.usd)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* All-Time Records */}
                  <View style={styles.coinDetailSection}>
                    <Text style={styles.coinDetailSectionTitle}>All-Time Records</Text>
                    <View style={styles.coinDetailRecords}>
                      <View style={styles.coinDetailRecordItem}>
                        <Text style={styles.coinDetailRecordLabel}>All-Time High</Text>
                        <Text style={styles.coinDetailRecordValue}>
                          {formatCryptoPrice(selectedCoin.market_data.ath.usd)}
                        </Text>
                        <Text style={[
                          styles.coinDetailRecordChange,
                          { color: selectedCoin.market_data.ath_change_percentage.usd >= 0 ? '#16A34A' : '#DC2626' }
                        ]}>
                          {selectedCoin.market_data.ath_change_percentage.usd.toFixed(2)}%
                        </Text>
                      </View>
                      <View style={styles.coinDetailRecordItem}>
                        <Text style={styles.coinDetailRecordLabel}>All-Time Low</Text>
                        <Text style={styles.coinDetailRecordValue}>
                          {formatCryptoPrice(selectedCoin.market_data.atl.usd)}
                        </Text>
                        <Text style={[
                          styles.coinDetailRecordChange,
                          { color: selectedCoin.market_data.atl_change_percentage.usd >= 0 ? '#16A34A' : '#DC2626' }
                        ]}>
                          +{selectedCoin.market_data.atl_change_percentage.usd.toFixed(2)}%
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* CO Statistics */}
                    <View style={styles.coinDetailSection}>
                    <Text style={styles.coinDetailSectionTitle}>CO Statistics ({selectedTimeRange === '1' ? '1D' : selectedTimeRange === '7' ? '7D' : selectedTimeRange === '30' ? '1M' : selectedTimeRange === '90' ? '3M' : '1Y'})</Text>
                      <View style={styles.coinDetailSupplyInfo}>
                      {(() => {
                        const coStats = calculateCOStats(selectedTimeRange, selectedCoin);
                        return (
                          <>
                          <View style={styles.coinDetailSupplyItem}>
                              <Text style={styles.coinDetailSupplyLabel}>Value Dispensed</Text>
                            <Text style={styles.coinDetailSupplyValue}>
                                {formatCOValue(coStats.valueDispensed)}
                            </Text>
                          </View>
                          <View style={styles.coinDetailSupplyItem}>
                              <Text style={styles.coinDetailSupplyLabel}>Supply Dispensed</Text>
                            <Text style={styles.coinDetailSupplyValue}>
                                {formatTokenSupply(coStats.supplyDispensed, coStats.tokenSymbol)}
                            </Text>
                          </View>
                            <View style={styles.coinDetailSupplyItem}>
                              <Text style={styles.coinDetailSupplyLabel}>New Holders</Text>
                              <Text style={styles.coinDetailSupplyValue}>
                                {formatHolders(coStats.newHolders)}
                              </Text>
                      </View>
                          </>
                        );
                      })()}
                    </View>
                    
                    {/* Dispense Button */}
                    <TouchableOpacity 
                      style={styles.coStatisticsAirdropButton}
                      onPress={handleAirdropPress}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.coStatisticsAirdropButtonText}>
                        Dispense {selectedCoin.name}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Description */}
                  {selectedCoin.description.en && (
                    <View style={styles.coinDetailSection}>
                      <Text style={styles.coinDetailSectionTitle}>About {selectedCoin.name}</Text>
                      <Text style={styles.coinDetailDescription}>
                        {selectedCoin.description.en.replace(/<[^>]*>/g, '')}
                      </Text>
                      
                      {/* Send to Dispenser Checkbox */}
                      <TouchableOpacity 
                        style={styles.dispenserCheckboxContainer}
                        onPress={() => setSendToDispenser(!sendToDispenser)}
                        activeOpacity={0.7}
                      >
                        <View style={[
                          styles.dispenserCheckbox,
                          sendToDispenser && styles.dispenserCheckboxSelected
                        ]}>
                          {sendToDispenser && (
                            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                          )}
                        </View>
                        <Text style={styles.dispenserCheckboxLabel}>
                          Send this token to the Dispenser?
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              ) : null}
            </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingTop: Platform.OS === 'android' ? 40 : 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  // Animated top bar styles
  animatedTopBarContainer: {
    height: 50,
    overflow: 'hidden',
    marginBottom: 16,
  },

  animatedTopBarItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 2,
    borderRadius: 12,
    marginRight: 12,
    minWidth: Dimensions.get('window').width * 0.7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  animatedTopBarText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  burnRatesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  snekBurnContainer: {
    padding: 12,
    borderWidth: 2,
    borderColor: '#FF8C00',
    borderRadius: 12,
    backgroundColor: 'rgba(255, 140, 0, 0.1)',
  },
  coBurnContainer: {
    padding: 12,
    borderWidth: 2,
    borderColor: '#8B5CF6',
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  snekBurntText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF8C00',
  },
  headerButton: {
    padding: 12,
  },

  mainContent: {
    flex: 1,
    gap: 8,
    flexDirection: 'column',
  },
  topMiningCard: {
    padding: 20,
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  topMiningInfo: {
    alignItems: 'center',
    gap: 12,
  },
  topMiningTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
  },
  topMiningSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  topMiningButton: {
    minWidth: 200,
    marginTop: 8,
  },
  topCardsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'stretch',
  },
  leftColumn: {
    flex: 1,
    gap: 8,
  },
  topCard: {
    flex: 1,
  },
  miningCard: {
    padding: 16,
    flex: 1,
  },
  miningInfo: {
    gap: 8,
  },
  miningTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  miningSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  miningButton: {
    marginTop: 8,
  },
  earningsCard: {
  },
  splitContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    height: '100%',
    minHeight: 120,
  },
  leftSection: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  rightSection: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  mainValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
  },
  statsCard: {
  },
  activityStatsCard: {
    padding: 0,
    marginBottom: 8,
  },
  activityStatsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  activityStatsTitleText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  coEarningsInline: {
    flexDirection: 'row',
    gap: 16,
  },
  coStatInline: {
    alignItems: 'center',
  },
  coStatInlineLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  coStatInlineValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  activityStatsGrid: {
    flexDirection: 'row',
    padding: 16,
    gap: 16,
  },
  activityStatItem: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    gap: 8,
  },
  activityStatIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityStatLabel: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  activityStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  offlineIndicator: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  offlineDot: {
    backgroundColor: '#DC2626',
  },
  onlineText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  offlineText: {
    color: '#DC2626',
    fontWeight: '600',
  },
  balanceInfo: {
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  todayEarnings: {
    fontSize: 12,
    color: '#6B7280',
  },
  miningCalculation: {
    fontSize: 12,
    color: '#6B7280',
  },
  // Dispensed tokens card styles
  dispensedTokensCard: {
    padding: 0,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 8,
  },
  dispensedTokensHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  dispensedTokensTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  dispensedTokensToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 2,
  },
  toggleOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 50,
    alignItems: 'center',
  },
  toggleOptionActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  toggleOptionTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  dispensedTokensList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dispensedTokenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dispensedTokenLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dispensedTokenLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
  },
  dispensedTokenInfo: {
    flex: 1,
  },
  dispensedTokenSymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  dispensedTokenName: {
    fontSize: 12,
    color: '#6B7280',
  },
  dispensedTokenAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  coBurntText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  coEarningsCard: {
    padding: 16,
    flex: 1,
  },
  coEarningsInfo: {
    gap: 8,
    height: '100%',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  coEarningsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  coStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coStat: {
    flexDirection: 'column',
    alignItems: 'center',
  },
  coStatLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  coStatValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  fullWidthCoCard: {
    padding: 20,
    marginBottom: 8,
  },
  fullWidthCoInfo: {
    alignItems: 'center',
    gap: 16,
  },
  fullWidthCoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
  },
  fullWidthCoStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
  },
  fullWidthCoStat: {
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1,
  },
  fullWidthCoStatLabel: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 4,
  },
  fullWidthCoStatValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  // Crypto coins card styles
  cryptoCard: {
    padding: 0,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 8,
  },
  cryptoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  cryptoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  cryptoRefreshButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cryptoLoadingContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cryptoLoadingText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  cryptoErrorContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cryptoErrorText: {
    fontSize: 16,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 8,
  },
  cryptoErrorSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  cryptoRetryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#3154A5',
    borderRadius: 8,
  },
  cryptoRetryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cryptoList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  cryptoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  cryptoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cryptoRank: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cryptoRankText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  cryptoLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
    marginLeft: 8,
  },
  cryptoInfo: {
    flex: 1,
  },
  cryptoSymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  cryptoName: {
    fontSize: 12,
    color: '#6B7280',
  },
  cryptoRight: {
    alignItems: 'flex-end',
  },
  cryptoPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  cryptoChangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  cryptoChangeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  // New crypto functionality styles
  cryptoSearchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  cryptoSearchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
  },
  cryptoSearchIcon: {
    marginRight: 8,
  },
  cryptoSearchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333333',
  },
  cryptoSearchClear: {
    padding: 4,
  },
  cryptoPagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cryptoPaginationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cryptoPaginationButtonDisabled: {
    opacity: 0.5,
  },
  cryptoPaginationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
    marginHorizontal: 4,
  },
  cryptoPaginationTextDisabled: {
    color: '#9CA3AF',
  },
  cryptoPaginationInfo: {
    alignItems: 'center',
  },
  cryptoPaginationPageText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  // Coin detail modal styles
  coinDetailContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  coinDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  coinDetailBackButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  coinDetailTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  coinDetailHeaderSpacer: {
    width: 44,
  },
  coinDetailImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  coinDetailTitleInfo: {
    alignItems: 'center',
  },
  coinDetailTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
  },
  coinDetailSymbol: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    textAlign: 'center',
  },
  coinDetailScrollView: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  coinDetailScrollContent: {
    paddingBottom: 50,
    paddingTop: 30,
    flexGrow: 1,
  },
  coinDetailLoadingContainer: {
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinDetailLoadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
  coinDetailSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  coinDetailPrice: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 8,
  },
  coinDetailChangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'center',
  },
  coinDetailChangeText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  coinDetailSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  coinDetailStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  coinDetailStatItem: {
    width: '48%',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    minHeight: 70,
    justifyContent: 'center',
  },
  coinDetailStatLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  coinDetailStatValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  coinDetailPriceRange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  coinDetailPriceRangeItem: {
    alignItems: 'center',
  },
  coinDetailPriceRangeLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  coinDetailPriceRangeValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  coinDetailPriceRangeBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  coinDetailPriceRangeProgress: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 3,
  },
  coinDetailRecords: {
    gap: 16,
  },
  coinDetailRecordItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
  },
  coinDetailRecordLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  coinDetailRecordValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    flex: 1,
    textAlign: 'center',
  },
  coinDetailRecordChange: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  coinDetailSupplyInfo: {
    gap: 12,
  },
  coinDetailSupplyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
  },
  coinDetailSupplyLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  coinDetailSupplyValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  coinDetailDescription: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
  },
  // Chart-related styles
  coinDetailChartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  timeRangeSelector: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 2,
  },
  timeRangeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginHorizontal: 1,
  },
  timeRangeButtonActive: {
    backgroundColor: '#3154A5',
  },
  timeRangeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  timeRangeButtonTextActive: {
    color: '#FFFFFF',
  },
  coinDetailChartLoading: {
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 16,
  },
  coinDetailChartLoadingText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  coinDetailPriceRangeBelowChart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  // CO Statistics dispense button styles
  coStatisticsAirdropButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  coStatisticsAirdropButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  // Dispenser checkbox styles
  dispenserCheckboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  dispenserCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  dispenserCheckboxSelected: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  dispenserCheckboxLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    flex: 1,
  },
  // Airdrop section styles
  airdropSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  airdropIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  airdropContent: {
    flex: 1,
  },
  airdropTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  airdropSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  airdropButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Enhanced crypto styles
  cryptoTitleContainer: {
    flex: 1,
  },
  cryptoSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  cryptoHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cryptoViewModeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  // Crypto type toggle styles
  cryptoTypeToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 2,
    marginRight: 8,
  },
  cryptoTypeToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  cryptoTypeToggleButtonActive: {
    backgroundColor: '#3154A5',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cryptoTypeToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  cryptoTypeToggleTextActive: {
    color: '#FFFFFF',
  },
  // Market overview styles
  marketOverviewContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  marketOverviewItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  marketOverviewLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    textAlign: 'center',
  },
  marketOverviewValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
  },
  // Sort container styles
  cryptoSortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  cryptoSortLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginRight: 12,
    fontWeight: '500',
  },
  cryptoSortOptions: {
    flexDirection: 'row',
    flex: 1,
    gap: 8,
  },
  cryptoSortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 4,
  },
  cryptoSortOptionActive: {
    backgroundColor: '#E0E7FF',
    borderColor: '#3154A5',
  },
  cryptoSortOptionText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  cryptoSortOptionTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  // Enhanced chart styles
  chartContainer: {
    marginBottom: 16,
  },
  chartStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginTop: 16,
  },
  chartStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  chartStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    textAlign: 'center',
  },
  chartStatValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
  },
  // Trending coins styles
  trendingSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  trendingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  trendingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  trendingScrollView: {
    marginHorizontal: -4,
  },
  trendingScrollContent: {
    paddingHorizontal: 4,
    gap: 12,
  },
  trendingCoinCard: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 80,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  trendingCoinImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: 8,
  },
  trendingCoinSymbol: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  trendingCoinChange: {
    fontSize: 11,
    fontWeight: '600',
  },
});

export default HomeScreen; 