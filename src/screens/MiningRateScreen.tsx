import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Alert,
  Text,
} from 'react-native';
import { useAuth } from '../context/UnifiedAuthContext';
import { Ionicons } from '@expo/vector-icons';
const { useFocusEffect } = require('@react-navigation/native');
import * as RN from 'react-native';
const Share = (RN as any).Share;
const Platform = (RN as any).Platform;

// Import existing components
import LanguageSelector from '../components/LanguageSelector';
import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';
import AppHeader from '../components/AppHeader';
import FailedStatePopup from '../components/FailedStatePopup';

// Import new components
import MiningRateHeader from '../components/mining-rate/MiningRateHeader';
import RateBreakdownCard from '../components/mining-rate/RateBreakdownCard';
import MiningComponentsCard from '../components/mining-rate/MiningComponentsCard';
import BoostersCard from '../components/mining-rate/BoostersCard';
import MiningWindowTimer from '../components/mining-rate/MiningWindowTimer';
import LiveMiningRateDisplay from '../components/mining-rate/LiveMiningRateDisplay';

// Import shared components
import AddMemberModal from '../components/shared/AddMemberModal';

// Import services
import MiningSystemService from '../services/MiningSystemService';
import MiningComponentsService from '../services/MiningComponentsService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import WebVerificationService from '../services/WebVerificationService';
import OnlineStatusService from '../services/OnlineStatusService';
import OfflineStateService from '../services/OfflineStateService';
import type { MiningRates } from '../services/MiningSystemService';
import type { CircleOfTrustMember, Bond, WalletConnection } from '../services/MiningComponentsService';
import type { OnlineStatus } from '../services/OnlineStatusService';
import type { OfflineState, FailedState } from '../services/OfflineStateService';

const PlayRateScreen: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  const [isSharePressed, setIsSharePressed] = useState<boolean>(false);
  const [playingRates, setPlayingRates] = useState<MiningRates | null>(null);
  const [totalRate, setTotalRate] = useState<number>(0);
  const [breakdown, setBreakdown] = useState<any>(null);
  
  // Component data
  const [circleOfTrustMembers, setCircleOfTrustMembers] = useState<CircleOfTrustMember[]>([]);
  const [bonds, setBonds] = useState<Bond[]>([]);
  const [walletConnection, setWalletConnection] = useState<WalletConnection | null>(null);
  // Legacy inputs removed: clicks/steps not used in crypto-first system
  const [onlineStatus, setOnlineStatus] = useState<OnlineStatus | null>(null);
  
  // Offline state management
  const [offlineState, setOfflineState] = useState<OfflineState>({
    isOffline: false,
    lastSyncTime: null,
    cachedMiningData: null,
    cachedUserData: null,
    hasCachedData: false
  });
  const [failedState, setFailedState] = useState<FailedState>({
    hasFailed: false,
    errorMessage: '',
    retryCount: 0,
    lastRetryTime: null
  });
  const [showFailedPopup, setShowFailedPopup] = useState<boolean>(false);
  
  // Modal states
  const [showCircleModal, setShowCircleModal] = useState<boolean>(false);
  const [showBondsModal, setShowBondsModal] = useState<boolean>(false);
  const [showConnectModal, setShowConnectModal] = useState<boolean>(false);
  const [newMemberName, setNewMemberName] = useState<string>('');
  const [newBondName, setNewBondName] = useState<string>('');
  const [walletAddress, setWalletAddress] = useState<string>('');
  
  // Removed epoch countdown; mining settles daily at 00:00 UTC
  const [epochCountdown, setEpochCountdown] = useState<any>(null);
  const [epochEndTime, setEpochEndTime] = useState<number | null>(null);
  
  useEffect(() => {
    initializeOfflineState();
    loadMiningData();
    // Removed epoch data fetching
    
    // Check for expired boosts every minute
    const expirationCheckInterval = setInterval(() => {
      let needsReload = false;
      
      // Check if Connect boost has expired
      if (playingRates?.boosters.connect.connected && !MiningSystemService.getConnectBoostTimeRemaining().isActive) {
        needsReload = true;
      }
      
      // Check if Stake boost has expired (stake status doesn't expire, but we can check for updates)
      // Note: Stake status is persistent and doesn't have time-based expiration like other boosts
      
      if (needsReload) {
        // Boost has expired, reload data to update UI
        loadMiningData();
      }
    }, 60000); // Check every minute

    // No epoch refresh required

    return () => {
      clearInterval(expirationCheckInterval);
      // no-op
    };
  }, [playingRates?.boosters.connect.connected, playingRates?.boosters.stake.isStaked]);

  // No epoch countdown required

  // Refresh data when screen comes into focus (e.g., after mining verification)
  useFocusEffect(
    useCallback(() => {
      loadMiningData();
    }, [])
  );

  const initializeOfflineState = async () => {
    try {
      const offlineState = await OfflineStateService.checkOfflineState();
      setOfflineState(offlineState);
      
      const failedState = OfflineStateService.getFailedState();
      setFailedState(failedState);
      
      if (failedState.hasFailed) {
        setShowFailedPopup(true);
      }
    } catch (error) {
      console.error('Error initializing offline state:', error);
    }
  };

  const loadMiningData = async () => {
    try {
      // Check offline state first
      const currentOfflineState = await OfflineStateService.checkOfflineState();
      setOfflineState(currentOfflineState);
      
      const currentFailedState = OfflineStateService.getFailedState();
      setFailedState(currentFailedState);
      
      if (currentFailedState.hasFailed) {
        setShowFailedPopup(true);
        
        // Try to load cached data if available
        if (OfflineStateService.hasValidCachedData()) {
          const cachedData = OfflineStateService.getCachedMiningData();
          if (cachedData) {
            setPlayingRates(cachedData.miningRates);
            setTotalRate(cachedData.miningSummary.totalRate);
            setBreakdown(cachedData.miningSummary.breakdown);
            
            // Load cached component data
            const [members, bondsData, wallet] = await Promise.all([
        MiningComponentsService.getCircleOfTrustMembers(),
        MiningComponentsService.getBonds(),
        MiningComponentsService.getWalletConnection(),
      ]);
      
      setCircleOfTrustMembers(members);
      setBonds(bondsData);
      setWalletConnection(wallet);
          }
        }
        return;
      }

      // We're online, proceed with normal loading
      const onlineStatus = await OnlineStatusService.checkOnlineStatus();
      setOnlineStatus(onlineStatus);

      // Initialize mining components
      await MiningComponentsService.initializeMiningComponents();
      
      // Get mining summary
      const summary = await MiningComponentsService.getMiningSummary();
      
      setPlayingRates(summary.miningRates);
      setTotalRate(summary.totalRate);
      setBreakdown(summary.breakdown);
      
      // Load component data
            const [members, bondsData, wallet] = await Promise.all([
        MiningComponentsService.getCircleOfTrustMembers(),
        MiningComponentsService.getBonds(),
        MiningComponentsService.getWalletConnection(),
      ]);
      
      setCircleOfTrustMembers(members);
      setBonds(bondsData);
      setWalletConnection(wallet);
      
      // Clear failed state on successful load
      OfflineStateService.clearFailedState();
      setShowFailedPopup(false);
    } catch (error) {
      console.error('Error loading mining data:', error);
      
      // Set failed state
      setFailedState({
        hasFailed: true,
        errorMessage: 'Failed to load mining data',
        retryCount: 0,
        lastRetryTime: new Date()
      });
      setShowFailedPopup(true);
      
      // Try to load cached data
      if (OfflineStateService.hasValidCachedData()) {
        const cachedData = OfflineStateService.getCachedMiningData();
        if (cachedData) {
          setPlayingRates(cachedData.miningRates);
          setTotalRate(cachedData.miningSummary.totalRate);
          setBreakdown(cachedData.miningSummary.breakdown);
        }
      }
    }
  };

  // Fetch epoch data from API (only called periodically)
  const loadEpochData = async () => {
    // No-op: epoch logic removed
    setEpochEndTime(null);
    setEpochCountdown(null);
  };

  // Calculate countdown client-side without API calls
  const calculateCountdownFromEndTime = (endTime: number) => ({ currentEpoch: 0, timeRemaining: { days: 0, hours: 0, minutes: 0, seconds: 0 }, progress: 0 });

  const handleRetryConnection = async () => {
    setShowFailedPopup(false);
    await loadMiningData();
  };

  const handleDismissFailedPopup = () => {
    setShowFailedPopup(false);
    OfflineStateService.clearFailedState();
  };

  const handleShare = async () => {
    try {
      setIsSharePressed(true);
      
      const shareData = {
        title: 'My CO Mining',
        message: `Check out my CO mining rate: ${totalRate.toFixed(1)} CO/hour! Join me in earning CO tokens.`,
        url: 'https://co-app.com', // Replace with actual app URL
      };
      
      await Share.share(shareData);
      
      // Reset share button after 2 seconds
      setTimeout(() => {
        setIsSharePressed(false);
      }, 2000);
    } catch (error) {
      console.error('Error sharing:', error);
      setIsSharePressed(false);
    }
  };

  const handleViewDetails = (component: string) => {
    Alert.alert(
      'Component Details',
      `View details for ${component} component`,
      [{ text: 'OK' }]
    );
  };

  const handleManageCircle = () => {
    setShowCircleModal(true);
  };

  const handleManageBonds = () => {
    setShowBondsModal(true);
  };

  const handleConnectWallet = async () => {
    try {
      if (!isAuthenticated) {
        Alert.alert('Login Required', 'Please sign in and add a wallet first.');
        return;
      }
      if (Platform.OS === 'web') {
        // Web flow: connect and pay via wallet extension
        const connected = await CardanoBlockchainService.connectWallet();
        if (!connected || !connected.address) {
          Alert.alert('Wallet Error', 'Failed to connect to a Cardano wallet.');
          return;
        }

        const webVerify = WebVerificationService.getInstance();
        const feeAda = await webVerify.getVerificationFee();
        const proceed = await new Promise<boolean>((resolve) => {
          Alert.alert(
            'Confirm On-Chain Fee',
            `Pay approximately ${feeAda.toFixed(3)} ADA network fee to activate the Connect boost for this epoch?`,
            [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Pay & Connect', onPress: () => resolve(true) },
            ]
          );
        });
        if (!proceed) return;
        const result = await webVerify.verifyMiningWithTransaction();
        if (!result.success || !result.transactionHash) {
          Alert.alert('Transaction Failed', result.error || 'Could not complete transaction.');
          return;
        }
        const activated = await MiningComponentsService.connectWallet(connected.address, result.transactionHash);
        if (!activated) {
          Alert.alert('Activation Failed', 'Could not activate Connect boost.');
          return;
        }
        Alert.alert('Connected', 'Connect boost activated.');
        await loadMiningData();
      } else {
        // Native flow: prompt user to paste transaction hash after paying network fee in their mobile wallet
        if (!walletConnection?.address) {
          Alert.alert('Wallet Required', 'Add a wallet address in your profile before connecting.');
          return;
        }
    setShowConnectModal(true);
      }
    } catch (error) {
      console.error('Connect flow error:', error);
      Alert.alert('Error', 'Something went wrong while activating Connect boost.');
    }
  };

  // Legacy handlers removed (steps/clicks)

  const handleAddCircleMember = (username: string) => {
    // Add member to circle
    const newMember: CircleOfTrustMember = {
      id: Date.now().toString(),
      name: username,
      avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
      isActive: true,
      trustLevel: 1,
    };
    
    setCircleOfTrustMembers(prev => [...prev, newMember]);
        setShowCircleModal(false);
    
    // Reload mining data to update rates
    loadMiningData();
  };

  const handleAddBond = (username: string) => {
    // Add bond
    const newBond: Bond = {
      id: Date.now().toString(),
      name: username,
      avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
      isActive: true,
      bondStrength: 1,
    };
    
    setBonds(prev => [...prev, newBond]);
    setShowBondsModal(false);
    
    // Reload mining data to update rates
    loadMiningData();
  };

  const handleConnectWalletSubmit = async (input: string) => {
    setShowConnectModal(false);
    if (Platform.OS === 'web') {
      await handleConnectWallet();
      return;
    }
    // Native: treat input as transaction hash
    try {
      if (!walletConnection?.address) {
        Alert.alert('Wallet Required', 'Add a wallet address in your profile before connecting.');
        return;
      }
      if (!input || input.length < 10) {
        Alert.alert('Invalid Hash', 'Please paste a valid transaction hash.');
        return;
      }
      const activated = await MiningComponentsService.connectWallet(walletConnection.address, input.trim());
      if (!activated) {
        Alert.alert('Activation Failed', 'Could not activate Connect boost.');
        return;
      }
      Alert.alert('Connected', 'Connect boost activated.');
      await loadMiningData();
    } catch (error) {
      console.error('Native connect submit error:', error);
      Alert.alert('Error', 'Failed to process the transaction hash.');
    }
  };

  const handleActivateBooster = async (boosterName: string) => {
    if (boosterName.toLowerCase().includes('connect')) {
      await handleConnectWallet();
      return;
    }
    Alert.alert('Booster', `${boosterName} can be managed from its dedicated section.`);
  };

  const handleViewBoosterDetails = (boosterName: string) => {
    Alert.alert(
      'Booster Details',
      `View details for ${boosterName} booster`,
      [{ text: 'OK' }]
    );
  };

  // Prepare buffs data
  const connectTime = MiningSystemService.getConnectBoostTimeRemaining();
  const buffs = playingRates ? [
    {
      name: 'Connect',
      description: 'Login to AD, verifying the wallet holder to sign proof of ownership to earn PLAY online.',
      multiplier: 100,
      boostAmount: 100,
      isActive: playingRates.boosters.connect.connected,
      timeRemaining: connectTime.isActive ? (connectTime.days * 86400 + connectTime.hours * 3600 + connectTime.minutes * 60) : undefined,
      icon: 'wallet',
      color: '#3154A5',
    },
    {
      name: 'Circle of Trust',
      description: 'You must have 7 CoT members connected each day. The magic number Snek has cemented in Cardano culture.',
      multiplier: playingRates.boosters.circleOfTrust.total,
      boostAmount: playingRates.boosters.circleOfTrust.total,
      isActive: playingRates.boosters.circleOfTrust.total > 0,
      timeRemaining: undefined,
      icon: 'people',
      color: '#10B981',
    },
    {
      name: 'Stake',
      description: 'Participate in the decentralised Cardano network by delegating your wallet to a stake pool operator.',
      multiplier: playingRates.boosters.stake.total,
      boostAmount: playingRates.boosters.stake.total,
      isActive: playingRates.boosters.stake.isStaked,
      timeRemaining: undefined,
      icon: 'trending-up',
      color: '#8B5CF6',
    },
  ] : [];

  // Prepare bonuses data
  const bonuses = playingRates ? [
    {
      name: 'Connect',
      description: 'Connect bonus',
      percentage: 100,
      boostAmount: 100,
      isActive: playingRates.boosters.connect.connected,
      icon: 'checkmark-circle',
      color: '#3154A5',
    },
    {
      name: 'Bonds',
      description: 'Bonds are the platform\'s friends list. Once you have 100 bonds connected each day you receive the max bonus.',
      percentage: playingRates.bonuses.bonds.total,
      boostAmount: playingRates.bonuses.bonds.total,
      isActive: playingRates.bonuses.bonds.total > 0,
      icon: 'link',
      color: '#10B981',
    },
    {
      name: 'Chain',
      description: 'Each consecutive day verified rewards a 1% increase, lost if the chain is broken.',
      percentage: playingRates.bonuses.chain.total,
      boostAmount: playingRates.bonuses.chain.total,
      isActive: playingRates.bonuses.chain.total > 0,
      icon: 'flame',
      color: '#F59E0B',
    },
  ] : [];

  // Show welcome message for non-authenticated users
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.welcomePrompt}>
          <Text style={styles.welcomeTitle}>Mining Dashboard</Text>
          <Text style={styles.welcomeText}>
            Sign in to view your personalized mining rates, track your performance, and optimize your CO earnings.
          </Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="flash" size={20} color="#10B981" />
              <Text style={styles.featureText}>Real-time mining rates</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="trending-up" size={20} color="#10B981" />
              <Text style={styles.featureText}>Performance analytics</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="people" size={20} color="#10B981" />
              <Text style={styles.featureText}>Circle of Trust bonuses</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="trophy" size={20} color="#10B981" />
              <Text style={styles.featureText}>Mining boosters</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <MiningRateHeader
              selectedLanguage={selectedLanguage}
          onLanguageChange={setSelectedLanguage}
          onShare={handleShare}
          isSharePressed={isSharePressed}
          totalRate={totalRate}
        />

        {/* Live Playing Display */}
        <LiveMiningRateDisplay
          miningRates={playingRates}
          totalRate={totalRate}
          breakdown={breakdown}
        />

        {/* Rate Breakdown */}
        <RateBreakdownCard
          breakdown={breakdown}
          onViewDetails={handleViewDetails}
        />

        {/* Epoch Progress Card removed; daily settlement at 00:00 UTC */}

        {/* Playing Components */}
        <MiningComponentsCard
          circleOfTrustMembers={circleOfTrustMembers}
          bonds={bonds}
          walletConnection={walletConnection}
          dailyStreak={0}
          onlineStatus={onlineStatus}
          onManageCircle={handleManageCircle}
          onManageBonds={handleManageBonds}
          onConnectWallet={handleConnectWallet}
        />

        {/* BUFFS */}
        <BoostersCard
          boosters={buffs}
          onActivateBooster={handleActivateBooster}
          onViewBoosterDetails={handleViewBoosterDetails}
        />

        {/* BONUSES */}
        <BoostersCard
          boosters={bonuses}
          onActivateBooster={handleActivateBooster}
          onViewBoosterDetails={handleViewBoosterDetails}
        />

        {/* Calculation Breakdown */}
        <Card title="Calculation">
          <View style={{ padding: 8 }}>
            {(() => {
              const calc = MiningSystemService.getCalculationBreakdown();
              return (
                <>
                  <Text style={{ fontSize: 14, color: '#374151', marginBottom: 4 }}>
                    BASE: Connect (1 x 10 = 10) + Active (1 x 10 = 10) = {calc.baseTotal}
                  </Text>
                  <Text style={{ fontSize: 14, color: '#374151', marginBottom: 4 }}>
                    BUFFS: Connect + Circle of Trust + Stake = {Math.round(calc.boosterMultiplier * 100)}%
                  </Text>
                  <Text style={{ fontSize: 14, color: '#374151', marginBottom: 8 }}>
                    BONUSES: Connect + Bonds + Chain = {Math.round(calc.bonusMultiplier * 100)}%
                  </Text>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827' }}>
                    Base x Buffs x Bonuses = {calc.total} PLAY
                  </Text>
                </>
              );
            })()}
          </View>
        </Card>

        {/* Additional Info */}
        <Card title="Playing Tips">
          <View style={styles.tipsContainer}>
            <View style={styles.tipItem}>
              <Ionicons name="bulb-outline" size={20} color="#F59E0B" />
              <Text style={styles.tipText}>
                Complete your Circle of Trust (7 members) to maximize your PLAY rate
              </Text>
            </View>
            <View style={styles.tipItem}>
              <Ionicons name="trending-up-outline" size={20} color="#10B981" />
              <Text style={styles.tipText}>
                Maintain your daily chain for continuous bonuses
              </Text>
            </View>
            <View style={styles.tipItem}>
              <Ionicons name="wallet-outline" size={20} color="#3154A5" />
              <Text style={styles.tipText}>
                Connect your wallet and stake ADA for additional PLAY rewards
              </Text>
            </View>
            <View style={styles.tipItem}>
              <Ionicons name="link-outline" size={20} color="#8B5CF6" />
              <Text style={styles.tipText}>
                Build 100 bonds (friends) to maximize your bonus percentage
              </Text>
            </View>
          </View>
        </Card>

        {/* Mining Window Timer */}
        <MiningWindowTimer />
      </ScrollView>

      {/* Modals */}
      <AddMemberModal
        visible={showCircleModal}
        onClose={() => setShowCircleModal(false)}
        onSubmit={handleAddCircleMember}
        title="Add Circle Member"
        description="Enter the username of the person you want to add to your Circle of Trust."
        placeholder="Enter username"
        submitText="Add Member"
      />

      <AddMemberModal
        visible={showBondsModal}
        onClose={() => setShowBondsModal(false)}
        onSubmit={handleAddBond}
        title="Add Bond"
        description="Enter the username of the person you want to bond with."
        placeholder="Enter username"
        submitText="Add Bond"
      />

      <AddMemberModal
        visible={showConnectModal}
        onClose={() => setShowConnectModal(false)}
        onSubmit={handleConnectWalletSubmit}
        title={Platform.OS === 'web' ? 'Connect Wallet' : 'Enter Transaction Hash'}
        description={Platform.OS === 'web' 
          ? 'Connect your Cardano wallet and pay the on-chain fee to activate the Connect boost.' 
          : 'After sending the small network fee from your mobile wallet, paste the transaction hash here to activate the Connect boost.'}
        placeholder={Platform.OS === 'web' ? '(Not required on web wallets)' : 'Paste transaction hash'}
        submitText={Platform.OS === 'web' ? 'Continue' : 'Activate'}
      />

      {/* Failed State Popup */}
      <FailedStatePopup
        visible={showFailedPopup}
        onRetry={handleRetryConnection}
        onDismiss={handleDismissFailedPopup}
        errorMessage={failedState.errorMessage}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginTop: 16,
    marginBottom: 8,
  },
  errorDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  tipsContainer: {
    gap: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tipText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginLeft: 12,
    flex: 1,
  },
  welcomePrompt: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#F3F4F6',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  featureList: {
    width: '100%',
    maxWidth: 300,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  featureText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#374151',
  },
});

export default PlayRateScreen; 