import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  BackHandler,
  Image,
  Alert
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import VerificationService from '../services/VerificationService';
import RewardCalculationService from '../services/RewardCalculationService';
import MiningButton from '../components/MiningButton';
import Card from '../components/Card';
import Button from '../components/Button';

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

  useEffect(() => {
    // Check if user has already mined today
    checkLastMined();

    // Handle back button on Android
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress
    );

    return () => backHandler.remove();
  }, []);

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
      const isVerifying = await VerificationService.checkVerificationStatus();
      if (isVerifying) {
        setMiningState(MiningState.MINING);
        return;
      }
    } catch (error) {
      console.error('Error checking verification status:', error);
    }
  };

  const startMining = async () => {
    try {
      setMiningState(MiningState.MINING);
      setCountdown(5);
      
      const result = await VerificationService.startVerification();
      
      if (result.success && result.data) {
        setReward(result.data.steps + result.data.clicks);
        setLastMined(new Date(result.data.timestamp));
        setMiningState(MiningState.COMPLETED);
      } else {
        setError(result.error || 'Failed to complete verification');
        setMiningState(MiningState.ERROR);
      }
    } catch (error) {
      console.error('Error during mining:', error);
      setError('An error occurred during mining. Please try again.');
      setMiningState(MiningState.ERROR);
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
              setMiningState(MiningState.READY);
              setCountdown(5);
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
      case MiningState.READY:
        return (
          <View style={styles.centerContent}>
            <Text style={styles.headerText}>Daily Mining</Text>
            <Text style={styles.subtitleText}>
              Mine once a day by watching a short ad to earn CO tokens
            </Text>
            <Image 
              source={require('../../assets/MiningRate/MiningRate.png')} 
              style={styles.miningImage}
              resizeMode="contain"
            />
            <View style={styles.miningButtonContainer}>
              <MiningButton
                onPress={startMining}
                isAvailable={true}
                lastMined={lastMined}
              />
            </View>
            <Card style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="information-circle-outline" size={24} color="#3154A5" />
                <Text style={styles.infoText}>
                  You can mine once every 24 hours
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={24} color="#3154A5" />
                <Text style={styles.infoText}>
                  Each mining session takes only a few seconds
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="wallet-outline" size={24} color="#3154A5" />
                <Text style={styles.infoText}>
                  Earn CO tokens based on: Base Rate × Booster × Bonuses
                </Text>
              </View>
                              <View style={styles.rewardStructure}>
                  <Text style={styles.rewardTitle}>Reward Structure:</Text>
                  <Text style={styles.rewardDetail}>• Base: Steps (bundled/1000) + Clicks (bundled/1000) + Mine (10 CO)</Text>
                  <Text style={styles.rewardDetail}>• Booster: Circle of Trust (max 7) × Shares</Text>
                  <Text style={styles.rewardDetail}>• Bonuses: Bonds × Streak (up to 100%)</Text>
                </View>
            </Card>
          </View>
        );
        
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
  miningButtonContainer: {
    marginBottom: 32,
  },
  infoCard: {
    width: '100%',
    marginTop: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#6B7280',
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
  miningImage: {
    width: 200,
    height: 200,
    marginBottom: 16,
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
  rewardStructure: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    width: '100%',
  },
  rewardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
    marginBottom: 8,
  },
  rewardDetail: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    lineHeight: 16,
  },
});

export default MiningScreen; 