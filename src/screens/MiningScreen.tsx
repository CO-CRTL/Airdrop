import React, { useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getCurrentUser } from 'aws-amplify/auth';

// Import existing components
import Card from '../components/Card';
import Button from '../components/Button';
import SubscriptionRenewalModal from '../components/SubscriptionRenewalModal';

// Import our new components
import MiningButton from '../components/mining/MiningButton';
import MiningStats from '../components/mining/MiningStats';
import MiningProgress from '../components/mining/MiningProgress';
import MiningRewards from '../components/mining/MiningRewards';
import MiningInfo from '../components/mining/MiningInfo';

// Import services
import AdService from '../services/AdService';
import RewardCalculationService from '../services/RewardCalculationService';
import ClickService from '../services/ClickService';
import MiningVerificationService from '../services/MiningVerificationService';
import ActivityDataService from '../services/ActivityDataService';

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
      console.error('Error checking last mined:', error);
      return false;
    }
  };

  const completeMining = async () => {
    try {
      setMiningState(MiningState.LOADING);
      
      // Calculate reward
      const rewardService = RewardCalculationService.getInstance();
      const calculatedReward = await rewardService.calculateMiningReward(currentUserId);
      setReward(calculatedReward);
      
      // Update last mined time
      setLastMined(new Date());
      
      // Save mining data
      const activityService = ActivityDataService.getInstance();
      await activityService.recordMiningActivity(currentUserId, calculatedReward);
      
        setMiningState(MiningState.COMPLETED);
      
      // Show success message
      Alert.alert(
        'Mining Complete!',
        `You earned ${calculatedReward.toFixed(4)} CO tokens!`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error completing mining:', error);
      setMiningState(MiningState.ERROR);
      setError('Failed to complete mining. Please try again.');
    }
  };

  const handleStartMining = async () => {
    try {
      setMiningState(MiningState.LOADING);
      
      // Show ad before mining
      const adService = AdService.getInstance();
      const adShown = await adService.showAd();
      
      if (adShown) {
        setAdStatus('Ad completed');
        setMiningState(MiningState.MINING);
        setCountdown(5); // 5 second mining process
      } else {
        setAdStatus('Ad failed');
        setMiningState(MiningState.ERROR);
        setError('Failed to show ad. Please try again.');
      }
    } catch (error) {
      console.error('Error starting mining:', error);
      setMiningState(MiningState.ERROR);
      setError('Failed to start mining. Please try again.');
    }
  };

  const handleRetry = () => {
    setError('');
    setMiningState(MiningState.AD_READY);
  };

  const handleViewHistory = () => {
    // Navigate to mining history screen
    Alert.alert('Mining History', 'Mining history functionality would be implemented here');
  };

  const handleClaimRewards = () => {
    // Navigate to wallet or show claim modal
    Alert.alert('Claim Rewards', 'Claim rewards functionality would be implemented here');
  };

  const handleViewTutorial = () => {
    Alert.alert('Mining Tutorial', 'Tutorial functionality would be implemented here');
  };

  const handleViewFaq = () => {
    Alert.alert('FAQ', 'FAQ functionality would be implemented here');
  };

  const handleViewTerms = () => {
    Alert.alert('Terms & Conditions', 'Terms functionality would be implemented here');
  };

  const handleRenewSubscription = () => {
    setShowRenewalModal(true);
  };

  const handleSubscriptionRenewed = () => {
    setShowRenewalModal(false);
    // Refresh mining state
    initializeMining();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MiningStats
            stats={{
              totalMined: 1250.75,
              todayMined: 25.5,
              streak: 7,
              lastMined: new Date(),
              averagePerDay: 35.2,
              totalSessions: 45
            }}
          />
        </View>

        <Card>
          <MiningProgress
            miningState={MiningState[miningState] as any}
            countdown={countdown}
            error={error}
            adStatus={adStatus}
          />

          <MiningButton
            miningState={MiningState[miningState] as any}
            onStartMining={handleStartMining}
            onRetry={handleRetry}
            onRenewSubscription={handleRenewSubscription}
          />
        </Card>

        <MiningRewards
          reward={reward}
          lastMined={lastMined}
          onViewHistory={handleViewHistory}
          onClaimRewards={handleClaimRewards}
        />

        <MiningInfo
          onViewTutorial={handleViewTutorial}
          onViewFaq={handleViewFaq}
          onViewTerms={handleViewTerms}
        />
      </ScrollView>
      
      <SubscriptionRenewalModal
        visible={showRenewalModal}
        onClose={() => setShowRenewalModal(false)}
        onRenew={handleSubscriptionRenewed}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 16,
  },
});

export default MiningScreen; 