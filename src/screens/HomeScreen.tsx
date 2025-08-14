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
  Dimensions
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

  useEffect(() => {
    fetchUserStats();
    trackClick();
    checkPedometerAvailability();
    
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

    return () => {
      subscription.remove();
      clearTimeout(animationTimeout);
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
        </View>
      </ScrollView>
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
});

export default HomeScreen; 