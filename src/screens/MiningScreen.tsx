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
import RainbowMineButton from '../components/RainbowMineButton';
import SignProofModal from '../components/SignProofModal';
import MiningStats from '../components/mining/MiningStats';
import MiningProgress from '../components/mining/MiningProgress';
import MiningRewards from '../components/mining/MiningRewards';
import MiningInfo from '../components/mining/MiningInfo';

// Import services
import AdService from '../services/AdService';
import MiningVerificationService from '../services/MiningVerificationService';
import MiningSystemService from '../services/MiningSystemService';
import MiningComponentsService from '../services/MiningComponentsService';
import S3StorageService from '../services/S3StorageService';
import UserPreferencesService from '../services/UserPreferencesService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import NotificationService from '../services/NotificationService';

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
  const [miningState, setMiningState] = useState<MiningState>(MiningState.READY);
  const [lastMined, setLastMined] = useState<Date | null>(null);
  const [reward, setReward] = useState<number>(0);
  const [countdown, setCountdown] = useState<number>(5);
  const [error, setError] = useState<string>('');
  const [adStatus, setAdStatus] = useState<string>('Ready');
  const [showRenewalModal, setShowRenewalModal] = useState<boolean>(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  
  // Two-step mining state
  const [isSecondClick, setIsSecondClick] = useState<boolean>(false);
  const [showSignProofModal, setShowSignProofModal] = useState<boolean>(false);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [hasProofOfOwnership, setHasProofOfOwnership] = useState<boolean>(false);
  const [miningVerificationMethod, setMiningVerificationMethod] = useState<'online' | 'onchain'>('online');

  useEffect(() => {
    // Initialize mining state
    initializeMining();
    loadUserPreferences();
  }, []);

  const loadUserPreferences = async () => {
    try {
      const preferencesService = UserPreferencesService.getInstance();
      const verificationMethod = await preferencesService.getMiningVerificationMethod();
      setMiningVerificationMethod(verificationMethod);
    } catch (error) {
      console.error('Error loading user preferences:', error);
    }
  };

  const initializeMining = async () => {
    try {
      setMiningState(MiningState.LOADING);
      
      // Get wallet address from authentication context
      // For now, we'll use a mock wallet address
      // In a real implementation, this would come from the authentication context
      const mockWalletAddress = `addr1${Math.random().toString(36).substr(2, 50)}`;
      setWalletAddress(mockWalletAddress);
      
      // Check if user already has proof of ownership
      const proof = await CardanoBlockchainService.getProofOfOwnership(mockWalletAddress);
      if (proof) {
        setHasProofOfOwnership(true);
        setIsSecondClick(true);
      }
      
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
      
      // Get current user
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }
      
      // Calculate reward using MiningSystem (Base × Boosters × Bonuses)
      const miningSystem = MiningSystemService;
      const miningRates = miningSystem.getMiningRates();
      const calculatedReward = miningSystem.calculateTotalMiningRate();
      setReward(calculatedReward);
      
      // Update last mined time
      setLastMined(new Date());
      
      // Save mining data to S3 and create MiningVerification record
      const s3Service = S3StorageService.getInstance();
      const today = new Date().toISOString().split('T')[0];
      await s3Service.uploadMiningData(user.userId, {
        date: today,
        coEarned: calculatedReward,
        isVerified: true,
        adWatched: true
      });
      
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
      
      if (!isSecondClick) {
        // First click: Show sign proof modal
        setShowSignProofModal(true);
        setMiningState(MiningState.READY);
      } else {
        // Second click: Sign transaction
        await handleSignTransaction();
      }
    } catch (error) {
      console.error('Error starting mining:', error);
      setMiningState(MiningState.ERROR);
      setError('Failed to start mining. Please try again.');
    }
  };

  const handleSignProofSuccess = async () => {
    try {
      setShowSignProofModal(false);
      setHasProofOfOwnership(true);
      setIsSecondClick(true);
      setMiningState(MiningState.READY);
      
      // Calculate Connect phase reward (10 CO)
      const connectReward = 10;
      setReward(connectReward);
      
      // Send Connected notification
      await NotificationService.sendConnectedNotification();
      
      Alert.alert(
        'Proof Signed!',
        `You earned ${connectReward} CO for proving wallet ownership. Click Mine again to sign the transaction for another 10 CO!`,
        [{ text: 'Continue' }]
      );
    } catch (error) {
      console.error('Error handling sign proof success:', error);
    }
  };

  const handleSignTransaction = async () => {
    try {
      setMiningState(MiningState.LOADING);
      
      // Sign the mining transaction (1 ADA + fee)
      const txHash = await CardanoBlockchainService.signMiningTransaction(walletAddress, 1);
      
      if (txHash) {
        setMiningState(MiningState.MINING);
        setCountdown(5); // 5 second mining process
        
        // Calculate total reward (Connect + Active = 20 CO base)
        const totalReward = 20; // 10 for Connect + 10 for Active
        setReward(totalReward);
        
        // Send Active notification
        await NotificationService.sendActiveNotification();
        
        // Complete mining after countdown
        setTimeout(() => {
          setMiningState(MiningState.COMPLETED);
          setLastMined(new Date());
        }, 5000);
      } else {
        throw new Error('Failed to sign transaction');
      }
    } catch (error) {
      console.error('Error signing transaction:', error);
      setMiningState(MiningState.ERROR);
      setError('Failed to sign transaction. Please try again.');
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

  const handleToggleVerification = async (method: 'online' | 'onchain') => {
    setMiningVerificationMethod(method);
    try {
      const preferencesService = UserPreferencesService.getInstance();
      await preferencesService.setMiningVerificationMethod(method);
      console.log('Mining verification method changed to:', method);
    } catch (error) {
      console.error('Error saving mining verification preference:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MiningStats
            stats={{
              totalMined: 1250.75,
              todayMined: reward,
              streak: 7,
              lastMined: lastMined,
              averagePerDay: 50.25,
              totalSessions: 25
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

          <RainbowMineButton
            state={MiningState[miningState] as any}
            onPress={handleStartMining}
            verificationMethod={miningVerificationMethod}
            onToggleVerification={handleToggleVerification}
            isSecondClick={isSecondClick}
            reward={reward}
            countdown={countdown}
            error={error}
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
        isOpen={showRenewalModal}
        onClose={() => setShowRenewalModal(false)}
        onRenew={handleSubscriptionRenewed}
        userId={currentUserId}
      />
      
      <SignProofModal
        visible={showSignProofModal}
        onClose={() => setShowSignProofModal(false)}
        onSuccess={handleSignProofSuccess}
        walletAddress={walletAddress}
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