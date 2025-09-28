import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Alert,
  Text,
} from 'react-native';
import { useAuth } from '../context/AWSAuthContext';
import { Ionicons } from '@expo/vector-icons';
const { useFocusEffect } = require('@react-navigation/native');
import * as RN from 'react-native';
const Share = (RN as any).Share;

// Import existing components
import LanguageSelector from '../components/LanguageSelector';
import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';

// Import new components
import MiningRateHeader from '../components/mining-rate/MiningRateHeader';
import RateBreakdownCard from '../components/mining-rate/RateBreakdownCard';
import MiningComponentsCard from '../components/mining-rate/MiningComponentsCard';
import BoostersCard from '../components/mining-rate/BoostersCard';
import MiningWindowTimer from '../components/mining-rate/MiningWindowTimer';

// Import shared components
import AddMemberModal from '../components/shared/AddMemberModal';

// Import services
import MiningSystemService from '../services/MiningSystemService';
import MiningComponentsService from '../services/MiningComponentsService';
import OnlineStatusService from '../services/OnlineStatusService';
import type { MiningRates } from '../services/MiningSystemService';
import type { CircleOfTrustMember, Bond, WalletConnection } from '../services/MiningComponentsService';
import type { OnlineStatus } from '../services/OnlineStatusService';

const MiningRateScreen: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  const [isSharePressed, setIsSharePressed] = useState<boolean>(false);
  const [miningRates, setMiningRates] = useState<MiningRates | null>(null);
  const [totalRate, setTotalRate] = useState<number>(0);
  const [breakdown, setBreakdown] = useState<any>(null);
  
  // Component data
  const [circleOfTrustMembers, setCircleOfTrustMembers] = useState<CircleOfTrustMember[]>([]);
  const [bonds, setBonds] = useState<Bond[]>([]);
  const [walletConnection, setWalletConnection] = useState<WalletConnection | null>(null);
  const [dailyStreak, setDailyStreak] = useState<number>(0);
  const [totalSteps, setTotalSteps] = useState<number>(0);
  const [totalClicks, setTotalClicks] = useState<number>(0);
  const [onlineStatus, setOnlineStatus] = useState<OnlineStatus | null>(null);
  const [canAccessMiningRates, setCanAccessMiningRates] = useState<boolean>(false);
  
  // Modal states
  const [showCircleModal, setShowCircleModal] = useState<boolean>(false);
  const [showBondsModal, setShowBondsModal] = useState<boolean>(false);
  const [showConnectModal, setShowConnectModal] = useState<boolean>(false);
  const [newMemberName, setNewMemberName] = useState<string>('');
  const [newBondName, setNewBondName] = useState<string>('');
  const [walletAddress, setWalletAddress] = useState<string>('');
  
  useEffect(() => {
    loadMiningData();
    
    // Check for expired connections every minute
    const expirationCheckInterval = setInterval(() => {
      if (miningRates?.boosters.connect.connected && !MiningSystemService.getConnectBoostTimeRemaining().isActive) {
        // Boost has expired, reload data to update UI
        loadMiningData();
      }
    }, 60000); // Check every minute

    return () => clearInterval(expirationCheckInterval);
  }, [miningRates?.boosters.connect.connected]);

  // Refresh data when screen comes into focus (e.g., after mining verification)
  useFocusEffect(
    useCallback(() => {
      loadMiningData();
    }, [])
  );

  const loadMiningData = async () => {
    try {
      // First check online status
      const onlineStatus = await OnlineStatusService.checkOnlineStatus();
      setOnlineStatus(onlineStatus);
      setCanAccessMiningRates(onlineStatus.canAccessMiningRates);

      // Initialize mining components
      await MiningComponentsService.initializeMiningComponents();
      
      // Get mining summary
      const summary = await MiningComponentsService.getMiningSummary();
      
      setMiningRates(summary.miningRates);
      setTotalRate(summary.totalRate);
      setBreakdown(summary.breakdown);
      
      // Load component data
      const [members, bondsData, wallet, streak, steps, clicks] = await Promise.all([
        MiningComponentsService.getCircleOfTrustMembers(),
        MiningComponentsService.getBonds(),
        MiningComponentsService.getWalletConnection(),
        MiningComponentsService.getDailyStreak(),
        MiningComponentsService.getTotalSteps(),
        MiningComponentsService.getTotalClicks(),
      ]);
      
      setCircleOfTrustMembers(members);
      setBonds(bondsData);
      setWalletConnection(wallet);
      setDailyStreak(streak);
      setTotalSteps(steps);
      setTotalClicks(clicks);
    } catch (error) {
      console.error('Error loading mining data:', error);
      Alert.alert('Error', 'Failed to load mining data. Please try again.');
    }
  };

  const handleShare = async () => {
    try {
      setIsSharePressed(true);
      
      const shareData = {
        title: 'My CO Mining Rate',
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

  const handleConnectWallet = () => {
    setShowConnectModal(true);
  };

  const handleViewSteps = () => {
    Alert.alert('Steps Details', 'View detailed steps information');
  };

  const handleViewClicks = () => {
    Alert.alert('Clicks Details', 'View detailed clicks information');
  };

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

  const handleConnectWalletSubmit = (address: string) => {
    // Connect wallet
    const newWalletConnection: WalletConnection = {
      address,
      isConnected: true,
      connectedAt: new Date(),
      boostRemaining: 24 * 60 * 60, // 24 hours in seconds
    };
    
    setWalletConnection(newWalletConnection);
    setShowConnectModal(false);
    
    // Reload mining data to update rates
    loadMiningData();
  };

  const handleActivateBooster = (boosterName: string) => {
    Alert.alert(
      'Activate Booster',
      `Activate ${boosterName} booster?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Activate', onPress: () => {
          // Activate booster logic
          console.log(`Activating ${boosterName} booster`);
          loadMiningData(); // Reload to update rates
        }}
      ]
    );
  };

  const handleViewBoosterDetails = (boosterName: string) => {
    Alert.alert(
      'Booster Details',
      `View details for ${boosterName} booster`,
      [{ text: 'OK' }]
    );
  };

  // Prepare boosters data
  const boosters = miningRates ? [
    {
      name: 'Connect Boost',
      description: 'Connect your wallet to get a 2x mining rate boost',
      isActive: miningRates.boosters.connect.connected,
      timeRemaining: miningRates.boosters.connect.timeRemaining,
      boostAmount: 50,
      icon: 'wallet',
      color: '#3154A5',
    },
    {
      name: 'Circle Boost',
      description: 'Complete your Circle of Trust for additional rewards',
      isActive: miningRates.boosters.circle.active,
      timeRemaining: miningRates.boosters.circle.timeRemaining,
      boostAmount: 25,
      icon: 'people',
      color: '#10B981',
    },
    {
      name: 'Streak Boost',
      description: 'Maintain your daily streak for continuous bonuses',
      isActive: miningRates.boosters.streak.active,
      timeRemaining: miningRates.boosters.streak.timeRemaining,
      boostAmount: 15,
      icon: 'flame',
      color: '#F59E0B',
    },
  ] : [];

  if (!canAccessMiningRates) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="wifi-outline" size={64} color="#6B7280" />
          <Text style={styles.errorTitle}>Offline</Text>
          <Text style={styles.errorDescription}>
            You need to be online to access mining rates. Please check your connection and try again.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show welcome message for non-authenticated users
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.welcomePrompt}>
          <Text style={styles.welcomeTitle}>Mining Rate Dashboard</Text>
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

        {/* Rate Breakdown */}
        <RateBreakdownCard
          breakdown={breakdown}
          onViewDetails={handleViewDetails}
        />

        {/* Mining Components */}
        <MiningComponentsCard
          circleOfTrustMembers={circleOfTrustMembers}
          bonds={bonds}
          walletConnection={walletConnection}
          dailyStreak={dailyStreak}
          totalSteps={totalSteps}
          totalClicks={totalClicks}
          onlineStatus={onlineStatus}
          onManageCircle={handleManageCircle}
          onManageBonds={handleManageBonds}
          onConnectWallet={handleConnectWallet}
          onViewSteps={handleViewSteps}
          onViewClicks={handleViewClicks}
        />

        {/* Boosters */}
        <BoostersCard
          boosters={boosters}
          onActivateBooster={handleActivateBooster}
          onViewBoosterDetails={handleViewBoosterDetails}
        />

        {/* Additional Info */}
        <Card title="Mining Tips">
          <View style={styles.tipsContainer}>
            <View style={styles.tipItem}>
              <Ionicons name="bulb-outline" size={20} color="#F59E0B" />
              <Text style={styles.tipText}>
                Complete your Circle of Trust to maximize your mining rate
              </Text>
            </View>
            <View style={styles.tipItem}>
              <Ionicons name="trending-up-outline" size={20} color="#10B981" />
              <Text style={styles.tipText}>
                Maintain your daily streak for continuous bonuses
              </Text>
            </View>
            <View style={styles.tipItem}>
              <Ionicons name="wallet-outline" size={20} color="#3154A5" />
              <Text style={styles.tipText}>
                Connect your wallet for additional mining rewards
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
        title="Connect Wallet"
        description="Enter your Cardano wallet address to connect and boost your mining rate."
                  placeholder="Enter wallet address"
        submitText="Connect"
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

export default MiningRateScreen; 