import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AWSAuthContext';
import { Ionicons } from '@expo/vector-icons';
const { useFocusEffect } = require('@react-navigation/native');

// Import services
import MiningSystemService from '../services/MiningSystemService';
import PlatformStatsService, { type TimePeriod } from '../services/PlatformStatsService';
import DispenserTokensService from '../services/DispenserTokensService';
import type { OnChainStats, OnlineStats } from '../services/PlatformStatsService';
import type { DispenserToken } from '../services/DispenserTokensService';

// Import components
import HomeHeader from '../components/HomeHeader';
import { MiningButton } from '../components/MiningButton';
import TopDispenserTokensCard from '../components/stats/TopDispenserTokensCard';
import PlatformStatsCard from '../components/stats/PlatformStatsCard';

const HomeScreen: React.FC = () => {
  const { isAuthenticated, user, signOut } = useAuth();
  
  // Mining state
  const [isMining, setIsMining] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [totalClicks, setTotalClicks] = useState(0);
  const [miningRate, setMiningRate] = useState(0);
  
  // Stats state
  const [onChainStats, setOnChainStats] = useState<OnChainStats | null>(null);
  const [onlineStats, setOnlineStats] = useState<OnlineStats | null>(null);
  const [isOnlineMode, setIsOnlineMode] = useState(false);
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('1D');
  const [dispenserTokens, setDispenserTokens] = useState<DispenserToken[]>([]);
  
  // Loading states
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isLoadingTokens, setIsLoadingTokens] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load data on component mount and when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadAllData();
    }, [timePeriod])
  );

  const loadAllData = async () => {
    await Promise.all([
      loadMiningData(),
      loadPlatformStats(),
      loadDispenserTokens(),
    ]);
  };

  const loadMiningData = async () => {
    try {
      if (isAuthenticated) {
        // Load user's mining data
        await MiningSystemService.loadUserMiningData();
        const totalRate = MiningSystemService.calculateTotalMiningRate();
        setMiningRate(totalRate);
        
        // Check if user is verified (simplified for now)
        setIsVerified(true);
      }
    } catch (error) {
      console.error('Error loading mining data:', error);
    }
  };

  const loadPlatformStats = async () => {
    try {
      setIsLoadingStats(true);
      const stats = await PlatformStatsService.getPlatformStats(timePeriod);
      setOnChainStats(stats.onChain);
      setOnlineStats(stats.online);
    } catch (error) {
      console.error('Error loading platform stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const loadDispenserTokens = async () => {
    try {
      setIsLoadingTokens(true);
      const tokensData = await DispenserTokensService.getTopDispenserTokens(timePeriod);
      setDispenserTokens(tokensData.tokens);
    } catch (error) {
      console.error('Error loading dispenser tokens:', error);
    } finally {
      setIsLoadingTokens(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadAllData();
    setIsRefreshing(false);
  };

  const handleMiningClick = (clickCount: number) => {
    if (!isAuthenticated) {
      Alert.alert(
        'Login Required',
        'Please connect your wallet to start mining and access all features.',
        [{ text: 'OK' }]
      );
      return;
    }
    
    setTotalClicks(clickCount);
    
    // Send to server every 1000 clicks
    if (clickCount % 1000 === 0) {
      console.log(`Sending ${clickCount} clicks to server for reward processing`);
      // Update mining data
      loadMiningData();
    }
  };

  const handleStartMining = () => {
    if (!isAuthenticated) {
      Alert.alert(
        'Login Required',
        'Please connect your wallet to start mining and access all features.',
        [{ text: 'OK' }]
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
        'Login Required',
        'Please connect your wallet to start mining and access all features.',
        [{ text: 'OK' }]
      );
      return;
    }
    // Simulate ad verification
    setIsVerified(true);
    console.log('User verified with ad');
  };

  const handleLoginPress = async () => {
    if (isAuthenticated) {
      // Show user menu or sign out
      Alert.alert(
        'Account',
        `Welcome, ${user?.username || 'User'}!`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Sign Out', 
            style: 'destructive',
            onPress: async () => {
              try {
                await signOut();
              } catch (error) {
                console.error('Sign out error:', error);
              }
            }
          }
        ]
      );
    }
  };

  const handleTimePeriodChange = (period: TimePeriod) => {
    setTimePeriod(period);
  };

  const handleToggleMode = () => {
    setIsOnlineMode(!isOnlineMode);
  };

  return (
    <SafeAreaView style={styles.container}>
      <HomeHeader
        onLoginPress={handleLoginPress}
        isAuthenticated={isAuthenticated}
        userDisplayName={user?.username}
        userCOBalance={miningRate} // Using mining rate as CO balance for now
        onInfoPress={() => {}} // Info button handled in HomeHeader
      />
      
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Mining Section */}
        <View style={styles.miningSection}>
          {!isAuthenticated ? (
            <View style={styles.welcomePrompt}>
              <Ionicons name="diamond-outline" size={64} color="#3154A5" />
              <Text style={styles.welcomeTitle}>Welcome to CO Mining!</Text>
              <Text style={styles.welcomeText}>
                Click the "I" button above for instructions on how to get started.
              </Text>
            </View>
          ) : !isVerified ? (
            <View style={styles.verificationPrompt}>
              <Ionicons name="shield-checkmark-outline" size={48} color="#F59E0B" />
              <Text style={styles.verificationTitle}>Verification Required</Text>
              <Text style={styles.verificationText}>
                  Please watch an ad to verify your account and start mining CO
              </Text>
              <View style={styles.verificationButton}>
                <Text style={styles.verificationButtonText} onPress={handleVerification}>
                  Watch Ad & Verify
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.miningContainer}>
                <MiningButton
                  onMiningClick={handleMiningClick}
                  isVerified={isVerified}
                  isMining={isMining}
                  onStartMining={handleStartMining}
                  onStopMining={handleStopMining}
                />

              {/* Mining Stats */}
              <View style={styles.miningStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{totalClicks.toLocaleString()}</Text>
                  <Text style={styles.statLabel}>Total Clicks</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{(totalClicks / 1000 * 0.1).toFixed(1)} CO</Text>
                  <Text style={styles.statLabel}>Total Rewards</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{miningRate.toFixed(1)} CO/h</Text>
                  <Text style={styles.statLabel}>Mining Rate</Text>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Top Dispenser Tokens */}
        <TopDispenserTokensCard
          tokens={dispenserTokens}
          timePeriod={timePeriod}
          onTimePeriodChange={handleTimePeriodChange}
          isLoading={isLoadingTokens}
        />

        {/* Platform Stats */}
        {onChainStats && onlineStats && (
          <PlatformStatsCard
            onChainStats={onChainStats}
            onlineStats={onlineStats}
            isOnlineMode={isOnlineMode}
            onToggleMode={handleToggleMode}
            timePeriod={timePeriod}
            isLoading={isLoadingStats}
          />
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
  scrollView: {
    flex: 1,
    padding: 16,
  },
  miningSection: {
    marginBottom: 24,
  },
  welcomePrompt: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#0EA5E9',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0C4A6E',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 16,
    color: '#0C4A6E',
    textAlign: 'center',
    lineHeight: 24,
  },
  verificationPrompt: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  verificationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#92400E',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  verificationText: {
    fontSize: 16,
    color: '#92400E',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
  },
  verificationButton: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  verificationButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  miningContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  miningStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default HomeScreen;