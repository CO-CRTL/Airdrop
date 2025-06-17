import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView,
  Platform,
  Image,
  ScrollView,
  AccessibilityInfo
} from 'react-native';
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

    return () => {
      subscription.remove();
    };
  }, []);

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
            dailyClicks: userStats.dailyClicks || 0,
            totalSteps: userStats.totalSteps || 0,
            dailySteps: userStats.dailySteps || 0,
            onlineTime: userStats.onlineTime || 0,
            totalCOEarned: userStats.totalMined || 0,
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
        totalClicks: 0,
        dailyClicks: 0,
        totalSteps: 0,
        dailySteps: 0,
        onlineTime: 0,
        totalCOEarned: 0,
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

  // Format number with commas
  const formatNumber = (num: number): string => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
    // Language switching logic will be implemented later
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.headerRight}>
            <View style={styles.onlineIndicator}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>{formatNumber(activeMinerCount)} online</Text>
            </View>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={() => {/* Share functionality */}}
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

        <View style={styles.mainContent}>
          <View style={styles.topCardsRow}>
            <Card style={{...styles.miningCard, ...styles.topCard}}>
              <View style={styles.miningInfo}>
                <Text style={styles.miningTitle}>Mining</Text>
                <Text style={styles.miningSubtitle}>Mine once a day to earn CO tokens</Text>
                <Button
                  title={canMineToday() ? "Mine" : "Already Mined"}
                  onPress={handleMining}
                  disabled={!canMineToday()}
                  variant={canMineToday() ? "primary" : "outline"}
                  style={styles.miningButton}
                  size="small"
                />
              </View>
            </Card>

            <Card style={{...styles.earningsCard, ...styles.topCard}}>
              <View style={styles.splitContainer}>
                <TouchableOpacity 
                  style={styles.leftSection}
                  onPress={() => navigation.navigate('Wallet')}
                >
                  <Text style={styles.sectionLabel}>CO Today</Text>
                  <Text style={styles.mainValue}>54.8869419</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.rightSection}
                  onPress={() => navigation.navigate('Wallet')}
                >
                  <Text style={styles.sectionLabel}>CO balance</Text>
                  <Text style={styles.mainValue}>{stats.totalCOEarned.toFixed(2)}</Text>
                </TouchableOpacity>
              </View>
            </Card>
          </View>

          <StatsCard
            title="Activity Stats"
            style={styles.statsCard}
            stats={[
              { 
                label: 'Total Clicks',
                value: stats.totalClicks,
                icon: <Ionicons name="finger-print" size={20} color="#3154A5" />
              },
              { 
                label: 'Today\'s Clicks',
                value: stats.dailyClicks,
                icon: <Ionicons name="today" size={20} color="#3154A5" />
              },
              { 
                label: 'Total Steps',
                value: stats.totalSteps,
                icon: <Ionicons name="footsteps" size={20} color="#3154A5" />
              },
              { 
                label: 'Today\'s Steps',
                value: stats.dailySteps,
                icon: <Ionicons name="stopwatch" size={20} color="#3154A5" />
              },
            ]}
          />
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
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButton: {
    padding: 12,
  },

  mainContent: {
    flex: 1,
    gap: 8,
    flexDirection: 'column',
  },
  topCardsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  topCard: {
    flex: 1,
  },
  miningCard: {
    padding: 16,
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
    padding: 16,
  },
  earningsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  earningValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
  },
  walletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  walletButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  statsCard: {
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
  splitContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  leftSection: {
    flex: 1,
    alignItems: 'flex-start',
  },
  rightSection: {
    alignItems: 'flex-end',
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
});

export default HomeScreen; 