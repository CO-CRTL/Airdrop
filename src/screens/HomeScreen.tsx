import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AWSAuthContext';
import { MiningButton } from '../components/MiningButton';
import TrueCOLogo from '../../assets/BalanceDashboard/trueCOlogo.png';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const { isAuthenticated } = useAuth();
  const [isMining, setIsMining] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [totalClicks, setTotalClicks] = useState(0);

  const handleMiningClick = (clickCount: number) => {
    if (!isAuthenticated) {
      Alert.alert(
        'Wallet Required',
        'Please connect your wallet to start mining CO tokens.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Connect Wallet', onPress: () => navigation.navigate('AuthStack' as never) }
        ]
      );
      return;
    }
    
    setTotalClicks(clickCount);
    
    // Send to server every 1000 clicks
    if (clickCount % 1000 === 0) {
      console.log(`Sending ${clickCount} clicks to server for reward processing`);
      // TODO: Call your Lambda function here
    }
  };

  const handleStartMining = () => {
    if (!isAuthenticated) {
      Alert.alert(
        'Wallet Required',
        'Please connect your wallet to start mining CO tokens.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Connect Wallet', onPress: () => navigation.navigate('AuthStack' as never) }
        ]
      );
      return;
    }
    setIsMining(true);
  };

  const handleStopMining = () => {
    setIsMining(false);
  };

  const handleVerification = () => {
    if (!isAuthenticated) {
      Alert.alert(
        'Wallet Required',
        'Please connect your wallet to verify your account.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Connect Wallet', onPress: () => navigation.navigate('AuthStack' as never) }
        ]
      );
      return;
    }
    // Simulate ad verification
    setIsVerified(true);
    console.log('User verified with ad');
  };

  const handleConnectWallet = () => {
    navigation.navigate('AuthStack' as never);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Image
            source={TrueCOLogo}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>CO Mining Dashboard</Text>
        </View>

        {/* Wallet Connection Prompt */}
        {!isAuthenticated && (
          <View style={styles.walletPrompt}>
            <Ionicons name="wallet-outline" size={48} color="#007AFF" />
            <Text style={styles.walletPromptTitle}>Connect Your Wallet</Text>
            <Text style={styles.walletPromptDescription}>
              Connect your Cardano wallet to start mining CO tokens and earning rewards
            </Text>
            <TouchableOpacity
              style={styles.connectWalletButton}
              onPress={handleConnectWallet}
            >
              <Ionicons name="wallet" size={20} color="#fff" />
              <Text style={styles.connectWalletButtonText}>Connect Wallet</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Verification Section */}
        {isAuthenticated && !isVerified && (
          <View style={styles.verificationSection}>
            <Ionicons name="warning" size={24} color="#856404" />
            <Text style={styles.verificationTitle}>Verification Required</Text>
            <Text style={styles.verificationDescription}>
              Please watch an ad to verify your account and start mining CO
            </Text>
            <TouchableOpacity
              style={styles.verifyButton}
              onPress={handleVerification}
            >
              <Text style={styles.verifyButtonText}>Watch Ad & Verify</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Mining Section */}
        {isAuthenticated && isVerified && (
          <View style={styles.miningSection}>
            <MiningButton
              onMiningClick={handleMiningClick}
              isVerified={isVerified}
              isMining={isMining}
              onStartMining={handleStartMining}
              onStopMining={handleStopMining}
            />

            {/* Quick Stats */}
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Total Clicks</Text>
                <Text style={styles.statValue}>{totalClicks}</Text>
              </View>
              
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Total Rewards</Text>
                <Text style={styles.statValue}>
                  {(totalClicks / 1000 * 0.1).toFixed(1)} CO
                </Text>
              </View>
              
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Status</Text>
                <Text style={[
                  styles.statValue,
                  { color: isMining ? '#28a745' : '#6c757d' }
                ]}>
                  {isMining ? 'Mining Active' : 'Mining Inactive'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>How to Mine CO</Text>
          <View style={styles.instructionSteps}>
            <View style={styles.instructionStep}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.stepText}>Connect your Cardano wallet</Text>
            </View>
            <View style={styles.instructionStep}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepText}>Watch an ad to verify your account</Text>
            </View>
            <View style={styles.instructionStep}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.stepText}>Click "Start Mining" to begin</Text>
            </View>
            <View style={styles.instructionStep}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>4</Text>
              </View>
              <Text style={styles.stepText}>Click the mining area to earn CO (1 click per second max)</Text>
            </View>
            <View style={styles.instructionStep}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>5</Text>
              </View>
              <Text style={styles.stepText}>Earn 0.1 CO for every 1000 clicks</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa'
  },
  scrollContainer: {
    padding: 16
  },
  header: {
    alignItems: 'center',
    marginBottom: 32
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 16
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center'
  },
  walletPrompt: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  walletPromptTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8
  },
  walletPromptDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22
  },
  connectWalletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8
  },
  connectWalletButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
  verificationSection: {
    backgroundColor: '#fff3cd',
    borderWidth: 1,
    borderColor: '#ffeaa7',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    alignItems: 'center'
  },
  verificationTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#856404',
    marginTop: 8,
    marginBottom: 8
  },
  verificationDescription: {
    fontSize: 16,
    color: '#856404',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22
  },
  verifyButton: {
    backgroundColor: '#ffc107',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6
  },
  verifyButtonText: {
    color: '#212529',
    fontSize: 16,
    fontWeight: 'bold'
  },
  miningSection: {
    marginBottom: 24
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center'
  },
  statLabel: {
    fontSize: 14,
    color: '#007bff',
    marginBottom: 8,
    fontWeight: '600'
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333'
  },
  instructionsContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  instructionsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16
  },
  instructionSteps: {
    gap: 12
  },
  instructionStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#007bff',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepNumberText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  stepText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    lineHeight: 22
  }
});