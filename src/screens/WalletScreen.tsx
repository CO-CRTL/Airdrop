import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { useAuth } from '../context/AWSAuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ClaimAirdropPanel from '../components/ClaimAirdropPanel';
import WindowRewardsPanel from '../components/WindowRewardsPanel';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainTabParamList } from '../navigation/types';
import { getCurrentUser } from 'aws-amplify/auth';

import Card from '../components/Card';
import LanguageSelector from '../components/LanguageSelector';
import Button from '../components/Button';
import TransactionItem from '../components/TransactionItem';

// Import our new components
import WalletConnectionModal from '../components/wallet/WalletConnectionModal';
import PaymentModal from '../components/wallet/PaymentModal';
import ClaimingProcess from '../components/wallet/ClaimingProcess';
import WalletBalance from '../components/wallet/WalletBalance';
import WalletTabs from '../components/wallet/WalletTabs';

type TabType = 'portfolio' | 'dispenser' | 'claim';

const WalletScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<MainTabParamList>>();
  const { isAuthenticated } = useAuth();
  
  // Language state
  const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'es' | 'fr' | 'de' | 'it' | 'pt' | 'ru'>('en');
  
  // Tab state for wallet section
  const [activeTab, setActiveTab] = useState<TabType>('portfolio');
  
  // Wallet connection states
  const [showWalletConnectionModal, setShowWalletConnectionModal] = useState<boolean>(false);
  const [walletConnected, setWalletConnected] = useState<boolean>(false);
  const [selectedWalletProvider, setSelectedWalletProvider] = useState<string>('');
  const [walletConnectionLoading, setWalletConnectionLoading] = useState<boolean>(false);
  
  // Balance states
  const [coBalance, setCoBalance] = useState<number>(0);
  const [adaBalance, setAdaBalance] = useState<number>(0);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  
  // Claiming system states
  const [claimingMode, setClaimingMode] = useState<'native' | 'co' | null>(null);
  const [claimingStep, setClaimingStep] = useState<'select' | 'confirm' | 'payment' | 'complete'>('select');
  const [selectedClaimTokens, setSelectedClaimTokens] = useState<{[key: string]: boolean}>({
    'BBSNEK': true
  });
  const [totalAdaRequired, setTotalAdaRequired] = useState<number>(0);
  const [claimingAddress, setClaimingAddress] = useState<string>('');
  const [claimingLoading, setClaimingLoading] = useState<boolean>(false);
  
  // Payment modal states
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [paymentAddress] = useState<string>('addr1qxy2lwangkj27ul8x9drrz65lmph3ntf8f8a6pk5qm8dmf9k82mfhxllcax8p92f8v3hvqhm7q3mg42j6xkxey8rdacas7sjm5');
  const [timeRemaining, setTimeRemaining] = useState<number>(30 * 60);
  
  // Blockfrost API states
  const [userNativeAssets, setUserNativeAssets] = useState<any[]>([]);
  const [blockfrostLoading, setBlockfrostLoading] = useState<boolean>(false);
  
  // Available wallet providers
  const [availableWallets, setAvailableWallets] = useState<Array<{id: string, name: string, icon: string, isAvailable: boolean, platform: 'mobile' | 'web' | 'both'}>>([]);
  
  // Current user ID
  const [currentUserId, setCurrentUserId] = useState<string>('');
  
  // Load available wallets on component mount
  useEffect(() => {
    const CardanoBlockchainService = require('../services/CardanoBlockchainService').default;
    const wallets = CardanoBlockchainService.getAvailableWallets();
    setAvailableWallets(wallets);
  }, []);

  // Load user data
  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const user = await getCurrentUser();
      if (user?.userId) {
        setCurrentUserId(user.userId);
        // Load user balance and other data
        setCoBalance(1250.75);
        setAdaBalance(45.20);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUserData();
    setRefreshing(false);
  };

  const handleWalletConnect = async (walletId: string) => {
    setWalletConnectionLoading(true);
    try {
      // Simulate wallet connection
      await new Promise(resolve => setTimeout(resolve, 2000));
      setSelectedWalletProvider(walletId);
      setWalletConnected(true);
      setShowWalletConnectionModal(false);
      Alert.alert('Success', 'Wallet connected successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to connect wallet');
    } finally {
      setWalletConnectionLoading(false);
    }
  };

  const handleTokenToggle = (tokenId: string) => {
    setSelectedClaimTokens(prev => ({
      ...prev,
      [tokenId]: !prev[tokenId]
    }));
  };

  const handleStepChange = (step: 'select' | 'confirm' | 'payment' | 'complete') => {
    setClaimingStep(step);
    if (step === 'payment') {
      setShowPaymentModal(true);
    }
  };

  const handleClaimingComplete = () => {
    setClaimingStep('complete');
    setShowPaymentModal(false);
  };

  const handleLanguageChange = (language: 'en' | 'es' | 'fr' | 'de' | 'it' | 'pt' | 'ru') => {
    setSelectedLanguage(language);
  };

  const renderPortfolioTab = () => (
    <View style={styles.tabContent}>
      <WalletBalance
        coBalance={coBalance}
        adaBalance={adaBalance}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />
      
      <Card title="Recent Transactions">
        <View style={styles.transactionsContainer}>
          <TransactionItem
            transaction={{
              id: '1',
              type: 'mining',
              amount: 25.5,
              date: new Date(),
              description: 'Daily mining reward'
            }}
          />
          <TransactionItem
            transaction={{
              id: '2',
              type: 'referral',
              amount: 10.0,
              date: new Date(Date.now() - 86400000),
              description: 'Referral bonus'
            }}
          />
        </View>
      </Card>
    </View>
  );

  const renderDispenserTab = () => (
    <View style={styles.tabContent}>
      <ClaimAirdropPanel 
        userId={currentUserId || ''} 
        userAddress={claimingAddress || ''} 
      />
      <WindowRewardsPanel 
        userId={currentUserId || ''} 
      />
    </View>
  );

  const renderClaimTab = () => (
    <View style={styles.tabContent}>
      {!walletConnected ? (
        <View style={styles.walletConnectionContainer}>
          <Text style={styles.walletConnectionTitle}>Connect Your Wallet</Text>
          <Text style={styles.walletConnectionSubtitle}>
            Connect your Cardano wallet to access transaction features, claim tokens, and manage your portfolio.
          </Text>
          
          <Button
            title="Connect Wallet"
            onPress={() => setShowWalletConnectionModal(true)}
            style={styles.connectWalletButton}
          />
        </View>
      ) : (
        <ClaimingProcess
          claimingMode={claimingMode}
          claimingStep={claimingStep}
          selectedClaimTokens={selectedClaimTokens}
          onTokenToggle={handleTokenToggle}
          onStepChange={handleStepChange}
          onClaimingComplete={handleClaimingComplete}
          userNativeAssets={userNativeAssets}
          blockfrostLoading={blockfrostLoading}
          totalAdaRequired={totalAdaRequired}
          claimingAddress={claimingAddress}
          claimingLoading={claimingLoading}
        />
      )}
    </View>
  );

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'portfolio':
        return renderPortfolioTab();
      case 'dispenser':
        return renderDispenserTab();
      case 'claim':
        return renderClaimTab();
      default:
        return renderPortfolioTab();
    }
  };

  // Show welcome message for non-authenticated users
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.welcomePrompt}>
          <Text style={styles.welcomeTitle}>CO Wallet</Text>
          <Text style={styles.welcomeText}>
            Sign in to access your wallet, manage your CO tokens, and track your mining rewards.
          </Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="wallet" size={20} color="#10B981" />
              <Text style={styles.featureText}>Manage your CO tokens</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="trending-up" size={20} color="#10B981" />
              <Text style={styles.featureText}>Track mining rewards</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="swap-horizontal" size={20} color="#10B981" />
              <Text style={styles.featureText}>Transfer and trade</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="shield-checkmark" size={20} color="#10B981" />
              <Text style={styles.featureText}>Secure wallet management</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Wallet</Text>
          <LanguageSelector
            selectedLanguage={selectedLanguage}
            onLanguageChange={handleLanguageChange}
          />
        </View>

        <View style={styles.content}>
          <Card>
            <View style={styles.walletContent}>
              <WalletTabs
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />
              
              {renderActiveTab()}
            </View>
          </Card>
        </View>
      </ScrollView>

      {/* Modals */}
      <WalletConnectionModal
        visible={showWalletConnectionModal}
        onClose={() => setShowWalletConnectionModal(false)}
        onWalletConnect={handleWalletConnect}
        availableWallets={availableWallets}
        loading={walletConnectionLoading}
      />

      <PaymentModal
        visible={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        paymentAddress={paymentAddress}
        totalAdaRequired={totalAdaRequired}
        timeRemaining={timeRemaining}
        onPaymentComplete={handleClaimingComplete}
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
    paddingTop: Platform.OS === 'android' ? 40 : 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333333',
  },
  content: {
    flex: 1,
  },
  walletContent: {
    padding: 16,
  },
  tabContent: {
    flex: 1,
  },
  transactionsContainer: {
    padding: 8,
  },
  walletConnectionContainer: {
    alignItems: 'center',
    padding: 40,
  },
  walletConnectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  walletConnectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  connectWalletButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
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
});

export default WalletScreen;