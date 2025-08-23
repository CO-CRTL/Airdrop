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
  Linking,
  Animated,
  Dimensions,
  TextInput,
  Modal,
  ActivityIndicator
} from 'react-native';
import { Share } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, MainTabParamList } from '../navigation/types';
import { Pedometer } from 'expo-sensors';
import DynamoDBService from '../services/DynamoDBService';
import { Auth } from 'aws-amplify';

import Card from '../components/Card';
import StatsCard from '../components/StatsCard';
import Button from '../components/Button';
import LanguageSelector from '../components/LanguageSelector';
import { getSelectedLanguageImage } from '../components/LanguageSelector';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList & { 
  Wallet: undefined,
  Main: { screen?: keyof MainTabParamList }
}, 'Main' | 'Mining' | 'Wallet'>;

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
  const [activeMinerCount] = useState<number>(12354); // Will be replaced with actual API data
  const [stats, setStats] = useState<ActivityStats>({
    totalClicks: 1022007,
    dailyClicks: 1432,
    totalSteps: 5525132,
    dailySteps: 10777,
    onlineTime: 0,
    totalCOEarned: 15254.382,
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
  const [showTotalTokens, setShowTotalTokens] = useState<boolean>(false);
  const [cryptoCoins, setCryptoCoins] = useState<CryptoCoin[]>([]);
  const [filteredCoins, setFilteredCoins] = useState<CryptoCoin[]>([]);
  const [isLoadingCrypto, setIsLoadingCrypto] = useState<boolean>(false);
  const [cryptoError, setCryptoError] = useState<string | null>(null);
  const [cryptoSearchQuery, setCryptoSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showCoinDetail, setShowCoinDetail] = useState<boolean>(false);
  const [selectedCoin, setSelectedCoin] = useState<DetailedCoinInfo | null>(null);
  const [isLoadingCoinDetail, setIsLoadingCoinDetail] = useState<boolean>(false);

  const scrollX = useRef(new Animated.Value(0)).current;
  const screenWidth = Dimensions.get('window').width;

  // Format number with commas
  const formatNumber = (num: number): string => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Top bar animated content
  const topBarItems = [
    { 
      id: 'snek-burn', 
      text: 'SNEK burn: 1,379,135,700', 
      color: '#FF8C00',
      backgroundColor: 'rgba(255, 140, 0, 0.1)',
      borderColor: '#FF8C00'
    },
    { 
      id: 'co-dispensed', 
      text: 'CO dispensed: 1,057,810,200', 
      color: '#8B5CF6',
      backgroundColor: 'rgba(139, 92, 246, 0.1)',
      borderColor: '#8B5CF6'
    },
    { 
      id: 'active-miners', 
      text: `${formatNumber(activeMinerCount)} miners online`, 
      color: '#10B981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      borderColor: '#10B981'
    },
    { 
      id: 'total-co', 
      text: 'Total CO earned: 15,254.382', 
      color: '#3154A5',
      backgroundColor: 'rgba(49, 84, 165, 0.1)',
      borderColor: '#3154A5'
    },
    { 
      id: 'daily-clicks', 
      text: 'Daily clicks: 1,432', 
      color: '#F59E0B',
      backgroundColor: 'rgba(245, 158, 11, 0.1)',
      borderColor: '#F59E0B'
    }
  ];

  // Top dispensed tokens with today and total amounts
  const dispensedTokens = [
    { id: 'SNEK', name: 'Snek', symbol: 'SNEK', todayAmount: 12500, totalAmount: 50000, icon: 'color-palette', color: '#00D4AA' },
    { id: 'ADA', name: 'Cardano', symbol: 'ADA', todayAmount: 850.25, totalAmount: 3000.36784, icon: 'logo-bitcoin', color: '#3154A5' },
    { id: 'BBSNEK', name: 'Baby Snek', symbol: 'BBSNEK', todayAmount: 5200, totalAmount: 22760, icon: 'fish', color: '#FF69B4' },
    { id: 'HOSKY', name: 'Hosky', symbol: 'HOSKY', todayAmount: 2850000, totalAmount: 10309246, icon: 'paw', color: '#000000' },
    { id: 'VIPER', name: 'Viper', symbol: 'VIPER', todayAmount: 18500, totalAmount: 61816, icon: 'flash', color: '#FF4500' },
  ];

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

  // Fetch cryptocurrency prices
  const fetchCryptoPrices = async (page: number = 1) => {
    setIsLoadingCrypto(true);
    setCryptoError(null);
    
    try {
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=${page}&sparkline=false&price_change_percentage=24h`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch crypto prices');
      }
      
      const data = await response.json();
      setCryptoCoins(data);
      setFilteredCoins(data);
    } catch (error) {
      console.error('Error fetching crypto prices:', error);
      setCryptoError('Failed to load crypto prices');
      // Set fallback data with more complete information
      const fallbackData = [
        {
          id: 'bitcoin',
          name: 'Bitcoin',
          symbol: 'btc',
          current_price: 115654,
          price_change_percentage_24h: 2.27,
          market_cap_rank: 1,
          image: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png',
          market_cap: 2302711914102,
          total_volume: 82836271997,
          high_24h: 117377.40,
          low_24h: 111678.95,
          price_change_24h: 2564.88,
          market_cap_change_24h: 50000000000,
          market_cap_change_percentage_24h: 2.2,
          circulating_supply: 19910290,
          total_supply: 19910290,
          max_supply: 21000000,
          ath: 124457.12,
          ath_change_percentage: -7.07,
          ath_date: '2025-08-14T00:00:00.000Z',
          atl: 0.04865,
          atl_change_percentage: 237744174.01,
          atl_date: '2010-07-14T00:00:00.000Z'
        },
        {
          id: 'ethereum',
          name: 'Ethereum',
          symbol: 'eth',
          current_price: 4735,
          price_change_percentage_24h: 9.37,
          market_cap_rank: 2,
          image: 'https://assets.coingecko.com/coins/images/279/large/ethereum.png',
          market_cap: 569000000000,
          total_volume: 45000000000,
          high_24h: 4850,
          low_24h: 4200,
          price_change_24h: 405.23,
          market_cap_change_24h: 25000000000,
          market_cap_change_percentage_24h: 9.2,
          circulating_supply: 120280000,
          total_supply: 120280000,
          max_supply: null,
          ath: 4878.26,
          ath_change_percentage: -2.9,
          ath_date: '2021-11-10T00:00:00.000Z',
          atl: 0.432979,
          atl_change_percentage: 1093846.2,
          atl_date: '2015-10-20T00:00:00.000Z'
        },
        {
          id: 'cardano',
          name: 'Cardano',
          symbol: 'ada',
          current_price: 0.919,
          price_change_percentage_24h: 7.76,
          market_cap_rank: 8,
          image: 'https://assets.coingecko.com/coins/images/975/large/cardano.png',
          market_cap: 32000000000,
          total_volume: 2800000000,
          high_24h: 0.95,
          low_24h: 0.84,
          price_change_24h: 0.066,
          market_cap_change_24h: 2000000000,
          market_cap_change_percentage_24h: 7.5,
          circulating_supply: 35000000000,
          total_supply: 45000000000,
          max_supply: 45000000000,
          ath: 3.09,
          ath_change_percentage: -70.3,
          ath_date: '2021-09-02T00:00:00.000Z',
          atl: 0.01925926,
          atl_change_percentage: 4672.1,
          atl_date: '2020-03-13T00:00:00.000Z'
        }
      ];
      setCryptoCoins(fallbackData);
      setFilteredCoins(fallbackData);
    } finally {
      setIsLoadingCrypto(false);
    }
  };

  // Fetch detailed coin information
  const fetchCoinDetails = async (coinId: string) => {
    setIsLoadingCoinDetail(true);
    try {
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch coin details');
      }
      
      const data = await response.json();
      setSelectedCoin(data);
      setShowCoinDetail(true);
    } catch (error) {
      console.error('Error fetching coin details:', error);
      // Create mock detailed data based on the coin from the list
      const coin = cryptoCoins.find(c => c.id === coinId);
      if (coin) {
        const mockDetailedCoin: DetailedCoinInfo = {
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
        setSelectedCoin(mockDetailedCoin);
        setShowCoinDetail(true);
      }
    } finally {
      setIsLoadingCoinDetail(false);
    }
  };

  useEffect(() => {
    fetchUserStats();
    trackClick();
    checkPedometerAvailability();
    fetchCryptoPrices();
    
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

    return () => {
      subscription.remove();
      clearTimeout(animationTimeout);
      clearInterval(cryptoRefreshInterval);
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

  const fetchUserStats = async () => {
    try {
      const user = await Auth.currentAuthenticatedUser();
      if (user) {
        // Get real user stats from DynamoDB
        const userStats = await DynamoDBService.getUserStats(user.username);
        
        if (userStats) {
          setStats({
            totalClicks: userStats.totalClicks || 0,
            dailyClicks: 1432,
            totalSteps: userStats.totalSteps || 0,
            dailySteps: 10777,
            onlineTime: 0,
            totalCOEarned: 15254.382,
          });
          
          if (userStats.lastMined) {
            setLastMined(new Date(userStats.lastMined));
          }
        }
      }
    } catch (error) {
      console.error('Error fetching user stats:', error);
      // Fallback to placeholder data if service fails
      setStats({
        totalClicks: 1022007,
        dailyClicks: 1432,
        totalSteps: 5525132,
        dailySteps: 10777,
        onlineTime: 0,
        totalCOEarned: 15254.382,
      });
    }
  };

  const trackClick = () => {
    const now = Date.now();
    // Check if 1 second has passed since last click
    if (now - lastClickTime < 1000) {
      return; // Ignore click if less than 1 second has passed
    }

    setLastClickTime(now);
    setClickBuffer(prev => {
      const newBuffer = prev + 1;
      
      // If we've reached 1000 clicks, award the reward
      if (newBuffer >= 1000) {
        setStats(prev => {
          // Calculate CO earned from clicking (0.00001 CO per click, bundled every 1000)
          const newCoEarned = 0.00001 * 1000;
          
          return {
            ...prev,
            totalClicks: prev.totalClicks + 1000,
            dailyClicks: prev.dailyClicks + 1000,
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

  const handleMining = () => {
    navigation.navigate('Mining');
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
      const message = 'I\'m mining CO on Cardano Online! Join me.';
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
      setFilteredCoins(cryptoCoins);
    } else {
      const filtered = cryptoCoins.filter(coin => 
        coin.name.toLowerCase().includes(query.toLowerCase()) ||
        coin.symbol.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredCoins(filtered);
    }
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchCryptoPrices(page);
  };

  // Handle coin click
  const handleCoinPress = (coinId: string) => {
    fetchCoinDetails(coinId);
  };



  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.onlineIndicator}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>12,435 Online</Text>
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
                  onPress={handleMining}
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
                    {showTotalStats ? '15,254' : '54.89'}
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
                  {showTotalStats ? '1,022,007' : '1,432'}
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
                  {showTotalStats ? '5,525,132' : '10,777'}
                </Text>
              </TouchableOpacity>
              </View>
            </Card>

          <Card style={styles.dispensedTokensCard}>
            <View style={styles.dispensedTokensHeader}>
              <Text style={styles.dispensedTokensTitle}>Top dispensed tokens</Text>
              <TouchableOpacity 
                style={styles.tokenToggleButton}
                onPress={() => setShowTotalTokens(!showTotalTokens)}
                activeOpacity={0.7}
              >
                <Text style={styles.tokenToggleText}>
                  {showTotalTokens ? 'Total' : 'Today'}
                </Text>
                <Ionicons 
                  name="swap-horizontal" 
                  size={16} 
                  color="#3154A5" 
                />
              </TouchableOpacity>
            </View>
            
            <View style={styles.dispensedTokensList}>
              {dispensedTokens.map((token, index) => (
                <TouchableOpacity 
                  key={token.id} 
                  style={styles.dispensedTokenRow}
                  onPress={() => setShowTotalTokens(!showTotalTokens)}
                  activeOpacity={0.7}
                >
                  <View style={styles.dispensedTokenLeft}>
                    <View style={[styles.dispensedTokenIcon, { backgroundColor: `${token.color}20` }]}>
                      <Ionicons name={token.icon as any} size={16} color={token.color} />
                    </View>
                    <View style={styles.dispensedTokenInfo}>
                      <Text style={styles.dispensedTokenSymbol}>{token.symbol}</Text>
                      <Text style={styles.dispensedTokenName}>{token.name}</Text>
                    </View>
                  </View>
                  <Text style={styles.dispensedTokenAmount}>
                    {formatTokenAmount(showTotalTokens ? token.totalAmount : token.todayAmount)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          <Card style={styles.cryptoCard}>
            <View style={styles.cryptoHeader}>
              <Text style={styles.cryptoTitle}>Top Crypto Coins</Text>
              <TouchableOpacity 
                style={styles.cryptoRefreshButton}
                onPress={() => fetchCryptoPrices(currentPage)}
                disabled={isLoadingCrypto}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name="refresh" 
                  size={20} 
                  color={isLoadingCrypto ? "#9CA3AF" : "#3154A5"} 
                />
              </TouchableOpacity>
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
            
            {isLoadingCrypto ? (
              <View style={styles.cryptoLoadingContainer}>
                <Text style={styles.cryptoLoadingText}>Loading crypto prices...</Text>
              </View>
            ) : cryptoError ? (
              <View style={styles.cryptoErrorContainer}>
                <Text style={styles.cryptoErrorText}>{cryptoError}</Text>
                <TouchableOpacity 
                  style={styles.cryptoRetryButton}
                  onPress={fetchCryptoPrices}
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
                          <Text style={styles.cryptoRankText}>{coin.market_cap_rank}</Text>
                        </View>
                        <View style={styles.cryptoInfo}>
                          <Text style={styles.cryptoSymbol}>{coin.symbol.toUpperCase()}</Text>
                          <Text style={styles.cryptoName}>{coin.name}</Text>
                        </View>
                      </View>
                      <View style={styles.cryptoRight}>
                        <Text style={styles.cryptoPrice}>
                          {formatCryptoPrice(coin.current_price)}
                        </Text>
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
                      <Ionicons name="chevron-back" size={16} color={currentPage === 1 ? "#9CA3AF" : "#3154A5"} />
                      <Text style={[styles.cryptoPaginationText, currentPage === 1 && styles.cryptoPaginationTextDisabled]}>
                        Previous
                      </Text>
                    </TouchableOpacity>
                    
                    <View style={styles.cryptoPaginationInfo}>
                      <Text style={styles.cryptoPaginationPageText}>Page {currentPage}</Text>
                    </View>
                    
                    <TouchableOpacity 
                      style={[styles.cryptoPaginationButton, isLoadingCrypto && styles.cryptoPaginationButtonDisabled]}
                      onPress={() => handlePageChange(currentPage + 1)}
                      disabled={isLoadingCrypto}
                    >
                      <Text style={[styles.cryptoPaginationText, isLoadingCrypto && styles.cryptoPaginationTextDisabled]}>
                        Next
                      </Text>
                      <Ionicons name="chevron-forward" size={16} color={isLoadingCrypto ? "#9CA3AF" : "#3154A5"} />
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
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCoinDetail(false)}
      >
        <View style={styles.coinDetailOverlay}>
          <View style={styles.coinDetailContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.coinDetailHeader}>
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
                <TouchableOpacity 
                  style={styles.coinDetailCloseButton}
                  onPress={() => setShowCoinDetail(false)}
                >
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>
              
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
                    </View>
                  </View>

                  {/* Price Range */}
                  <View style={styles.coinDetailSection}>
                    <Text style={styles.coinDetailSectionTitle}>24h Price Range</Text>
                    <View style={styles.coinDetailPriceRange}>
                      <View style={styles.coinDetailPriceRangeItem}>
                        <Text style={styles.coinDetailPriceRangeLabel}>Low</Text>
                        <Text style={styles.coinDetailPriceRangeValue}>
                          {formatCryptoPrice(selectedCoin.market_data.low_24h.usd)}
                        </Text>
                      </View>
                      <View style={styles.coinDetailPriceRangeBar}>
                        <View style={[
                          styles.coinDetailPriceRangeProgress,
                          { 
                            width: `${((selectedCoin.market_data.current_price.usd - selectedCoin.market_data.low_24h.usd) / 
                                     (selectedCoin.market_data.high_24h.usd - selectedCoin.market_data.low_24h.usd)) * 100}%`
                          }
                        ]} />
                      </View>
                      <View style={styles.coinDetailPriceRangeItem}>
                        <Text style={styles.coinDetailPriceRangeLabel}>High</Text>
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

                  {/* Supply Information */}
                  {(selectedCoin.market_data.total_supply || selectedCoin.market_data.max_supply) && (
                    <View style={styles.coinDetailSection}>
                      <Text style={styles.coinDetailSectionTitle}>Supply Information</Text>
                      <View style={styles.coinDetailSupplyInfo}>
                        {selectedCoin.market_data.total_supply && (
                          <View style={styles.coinDetailSupplyItem}>
                            <Text style={styles.coinDetailSupplyLabel}>Total Supply</Text>
                            <Text style={styles.coinDetailSupplyValue}>
                              {formatSupply(selectedCoin.market_data.total_supply)}
                            </Text>
                          </View>
                        )}
                        {selectedCoin.market_data.max_supply && (
                          <View style={styles.coinDetailSupplyItem}>
                            <Text style={styles.coinDetailSupplyLabel}>Max Supply</Text>
                            <Text style={styles.coinDetailSupplyValue}>
                              {formatSupply(selectedCoin.market_data.max_supply)}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  )}

                  {/* Description */}
                  {selectedCoin.description.en && (
                    <View style={styles.coinDetailSection}>
                      <Text style={styles.coinDetailSectionTitle}>About {selectedCoin.name}</Text>
                      <Text style={styles.coinDetailDescription}>
                        {selectedCoin.description.en.replace(/<[^>]*>/g, '').substring(0, 300)}
                        {selectedCoin.description.en.length > 300 ? '...' : ''}
                      </Text>
                    </View>
                  )}
                </>
              ) : null}
            </ScrollView>
          </View>
        </View>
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
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  onlineText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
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
  tokenToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  tokenToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
    marginRight: 4,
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
  dispensedTokenIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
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
    justifyContent: 'space-between',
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
    marginBottom: 16,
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
  coinDetailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  coinDetailContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  coinDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  coinDetailTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  coinDetailImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  coinDetailTitleInfo: {
    flex: 1,
  },
  coinDetailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 2,
  },
  coinDetailSymbol: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  coinDetailCloseButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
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
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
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
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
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
});

export default HomeScreen; 