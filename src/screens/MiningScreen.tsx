import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Image,
  Alert
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
// import MiningButton from '../components/MiningButton'; // Not used in this implementation
import Card from '../components/Card';
import Button from '../components/Button';
import SubscriptionRenewalModal from '../components/SubscriptionRenewalModal';
import AdService from '../services/AdService';
import RewardCalculationService from '../services/RewardCalculationService';
import ClickService from '../services/ClickService';
import MiningVerificationService from '../services/MiningVerificationService';
import ActivityDataService from '../services/ActivityDataService';
import { getCurrentUser } from 'aws-amplify/auth';

enum MiningState {
  READY,
  LOADING,
  AD_READY,
  MINING,
  COMPLETED,
  ERROR
}

const MiningScreen: React.FC = () => {
  const navigation = useNavigation();
  const [miningState, setMiningState] = useState<MiningState>(MiningState.MINING);
  const [lastMined, setLastMined] = useState<Date | null>(null);
  const [reward, setReward] = useState<number>(0);
  const [countdown, setCountdown] = useState<number>(5);
  const [error, setError] = useState<string>('');
  const [adStatus, setAdStatus] = useState<string>('Ready');
  const [showRenewalModal, setShowRenewalModal] = useState<boolean>(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  useEffect(() => {
    // Initialize mining state
    initializeMining();
  }, []);

  const initializeMining = async () => {
    try {
      setMiningState(MiningState.LOADING);
      
      // Check if user has already mined today
      const hasMinedToday = await checkLastMined();
      if (hasMinedToday) {
        return;
      }
      
      // Preload ad for better user experience
      const adService = AdService.getInstance();
      await adService.preloadAd();
      
      setMiningState(MiningState.AD_READY);
    } catch (error) {
      console.error('Error initializing mining:', error);
      setMiningState(MiningState.ERROR);
      setError('Failed to initialize mining. Please try again.');
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;

    if (miningState === MiningState.MINING && countdown > 0) {
      interval = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (miningState === MiningState.MINING && countdown === 0) {
      completeMining();
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [miningState, countdown]);

  const checkLastMined = async () => {
    try {
      // Check if user has already mined today
      const today = new Date().toDateString();
      const lastMinedDate = lastMined ? lastMined.toDateString() : null;
      
      if (lastMinedDate === today) {
        setMiningState(MiningState.COMPLETED);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error checking verification status:', error);
      return false;
    }
  };

  const startMining = async () => {
    try {
      // Check if user has already mined today
      const hasMinedToday = await checkLastMined();
      if (hasMinedToday) {
        return;
      }

      // Check for subscription expiry before mining
      const user = await getCurrentUser();
      if (user) {
        setCurrentUserId(user.userId);
        
        const verificationService = MiningVerificationService.getInstance();
        const verificationResult = await verificationService.verifyMining();
        
        if (!verificationResult.success && verificationResult.requiresRenewal) {
          setShowRenewalModal(true);
          return;
        }
      }

      setMiningState(MiningState.MINING);
      setCountdown(5);
      
      // Start the mining process with real ad integration
      const miningSuccess = await performMining();
      
      if (miningSuccess) {
        const calculatedReward = await calculateMiningReward();
        setReward(calculatedReward);
        setLastMined(new Date());
        setMiningState(MiningState.COMPLETED);
      } else {
        setError('Mining failed. Please try again.');
        setMiningState(MiningState.ERROR);
      }
      
    } catch (error) {
      console.error('Error during mining:', error);
      setError('An error occurred during mining. Please try again.');
      setMiningState(MiningState.ERROR);
    }
  };

  const performMining = async (): Promise<boolean> => {
    try {
      // Show rewarded ad for mining - this is REQUIRED for verification
      const adService = AdService.getInstance();
      console.log('Starting ad verification for mining...');
      setAdStatus('Loading ad...');
      
      const adCompleted = await adService.showRewardedAd();
      
      if (!adCompleted) {
        console.log('Ad not completed - mining cannot be verified');
        setError('Ad must be fully watched to verify mining session');
        setAdStatus('Ad verification failed');
        return false;
      }
      
      console.log('Ad verification successful - mining can proceed');
      setAdStatus('Ad verified successfully!');
      return true;
    } catch (error) {
      console.error('Error during mining process:', error);
      setError('Ad verification failed. Please try again.');
      setAdStatus('Ad error occurred');
      return false;
    }
  };

  const calculateMiningReward = async (): Promise<number> => {
    try {
      const verificationService = MiningVerificationService.getInstance();
      
      // Get current user's real activity data from HomeScreen stats
      const realUserData = await getUserActivityData();
      
      // Verify mining session with ad watching requirement
      const verificationResult = await verificationService.verifyMining();
      
      if (!verificationResult.success) {
        throw new Error(verificationResult.error || 'Mining verification failed');
      }
      
      // Calculate reward based on user activity
      const baseReward = 10; // Base reward for being online
      const walkingReward = Math.min(Math.floor(realUserData.stepsCount / 1000) * 0.1, 10);
      const clickingReward = Math.min(Math.floor(realUserData.clicksCount / 1000) * 0.1, 10);
      
      return baseReward + walkingReward + clickingReward;
    } catch (error) {
      console.error('Error calculating mining reward:', error);
      // Fallback reward calculation
      return 10;
    }
  };

  const getUserActivityData = async (): Promise<{ stepsCount: number; clicksCount: number }> => {
    try {
      // Use ActivityDataService to get real user data
      const activityService = ActivityDataService.getInstance();
      const todayData = await activityService.getTodayActivityData();
      
      return {
        stepsCount: todayData.stepsCount,
        clicksCount: todayData.clicksCount
      };
    } catch (error) {
      console.error('Error getting user activity data:', error);
      // Fallback to minimal values if data fetch fails
      return {
        stepsCount: 100,
        clicksCount: 10
      };
    }
  };

  const completeMining = () => {
    setMiningState(MiningState.COMPLETED);
  };

  const handleBackPress = () => {
    if (miningState === MiningState.MINING) {
      Alert.alert(
        'Mining in Progress',
        'Are you sure you want to cancel the mining process?',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Yes', 
            onPress: () => {
              navigation.goBack();
            }
          }
        ]
      );
      return true;
    }
    return false;
  };

  const renderContent = () => {
    switch (miningState) {
      case MiningState.LOADING:
        return (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#3154A5" />
            <Text style={styles.loadingText}>Preparing mining session...</Text>
          </View>
        );
        
      case MiningState.AD_READY:
        return (
          <View style={styles.centerContent}>
            <Text style={styles.headerText}>Ready to Mine</Text>
            <Text style={styles.subtitleText}>
              Watch a short ad to earn your daily CO tokens
            </Text>
            <View style={styles.adPlaceholder}>
              <Ionicons name="play-circle-outline" size={64} color="#3154A5" />
              <Text style={styles.adText}>Ad Ready to Play</Text>
              <Text style={styles.adStatusText}>Status: {adStatus}</Text>
            </View>
            <Button
              title="Start Mining"
              onPress={startMining}
              style={styles.startButton}
            />
          </View>
        );
        
      case MiningState.MINING:
        return (
          <View style={styles.centerContent}>
            <Text style={styles.headerText}>Watch Advertisement</Text>
            <Text style={styles.subtitleText}>
              Watch this short advertisement to earn 10 CO tokens
            </Text>
            <View style={styles.adPlaceholder}>
              <Ionicons name="videocam" size={64} color="#3154A5" />
              <Text style={styles.adText}>Advertisement Playing</Text>
            </View>
            <View style={styles.progressContainer}>
              <Text style={styles.progressText}>
                Advertisement ends in {countdown} seconds
              </Text>
              <View style={styles.progressBarContainer}>
                <View 
                  style={[
                    styles.progressBar, 
                    { width: `${((5 - countdown) / 5) * 100}%` }
                  ]} 
                />
              </View>
            </View>
          </View>
        );
        
      case MiningState.COMPLETED:
        return (
          <View style={styles.centerContent}>
            <Text style={styles.headerText}>Mining Completed!</Text>
            <Text style={styles.subtitleText}>
              Congratulations! You've earned tokens today
            </Text>
            <View style={styles.rewardContainer}>
              <View style={styles.thumbsUpContainer}>
                <Ionicons name="thumbs-up" size={64} color="#3154A5" />
              </View>
              <Text style={styles.rewardAmount}>{reward} CO</Text>
              <Text style={styles.rewardText}>Tokens Added to Your Wallet</Text>
            </View>
            <Button
              title="Return to Home"
              onPress={() => navigation.goBack()}
              style={styles.returnButton}
            />
          </View>
        );
        
      case MiningState.ERROR:
        return (
          <View style={styles.centerContent}>
            <Text style={styles.headerText}>Mining Error</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Button
              title="Try Again"
              onPress={startMining}
              style={styles.tryAgainButton}
            />
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {(miningState !== MiningState.MINING && miningState !== MiningState.COMPLETED) && (
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333333" />
        </TouchableOpacity>
      )}
      {renderContent()}
      
      <SubscriptionRenewalModal
        isOpen={showRenewalModal}
        onClose={() => setShowRenewalModal(false)}
        onRenew={() => {
          setShowRenewalModal(false);
          // Navigate to profile or subscription purchase
          navigation.navigate('Profile' as never);
        }}
        userId={currentUserId}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? 40 : 0,
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 40 : 20,
    left: 20,
    zIndex: 10,
    padding: 8,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  headerText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 32,
    textAlign: 'center',
  },

  loadingText: {
    marginTop: 24,
    fontSize: 16,
    color: '#6B7280',
  },
  adPlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  adText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  adStatusText: {
    marginTop: 8,
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
  },
  startButton: {
    width: 200,
  },
  returnButton: {
    width: 200,
    marginTop: 24,
  },
  tryAgainButton: {
    width: 200,
    marginTop: 24,
  },

  adVideoContainer: {
    width: '100%',
    aspectRatio: 16/9,
    marginVertical: 24,
    backgroundColor: '#000000',
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedImage: {
    width: 100,
    height: 100,
    marginBottom: 16,
  },
  progressContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  progressText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  progressBarContainer: {
    width: '80%',
    height: 20,
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#3154A5',
  },
  rewardContainer: {
    alignItems: 'center',
  },
  rewardAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3154A5',
    marginBottom: 8,
  },
  rewardText: {
    fontSize: 14,
    color: '#6B7280',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 24,
  },
  thumbsUpContainer: {
    width: 100,
    height: 100,
    backgroundColor: '#F3F4F6',
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },

});

export default MiningScreen; 