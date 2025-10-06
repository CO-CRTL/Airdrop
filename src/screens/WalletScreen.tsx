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
import { useAuth } from '../context/UnifiedAuthContext';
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
import AppHeader from '../components/AppHeader';

// Import our new components
import WalletConnectionModal from '../components/wallet/WalletConnectionModal';
import PaymentModal from '../components/wallet/PaymentModal';
import ClaimingProcess from '../components/wallet/ClaimingProcess';
import WalletBalance from '../components/wallet/WalletBalance';
import WalletTabs from '../components/wallet/WalletTabs';
import PortfolioOverview from '../components/wallet/PortfolioOverview';
import PortfolioDaily from '../components/wallet/PortfolioDaily';
import DexHunterSwapModal from '../components/wallet/DexHunterSwapModal';
import PortfolioService, { Timeframe } from '../services/PortfolioService';
import PortfolioPie from '../components/wallet/PortfolioPie';
import TapToolsService from '../services/TapToolsService';
import PortfolioTokenList from '../components/wallet/PortfolioTokenList';

type TabType = 'portfolio' | 'daily' | 'transactions' | 'airdrop' | 'claim' | 'stake';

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

  // Portfolio states
  const [timeframe, setTimeframe] = useState<Timeframe>('1D');
  const [hideSwap, setHideSwap] = useState<boolean>(false);
  const [swapVisible, setSwapVisible] = useState<boolean>(false);
  const [dailyRows, setDailyRows] = useState<any[]>([]);
  const [txRows, setTxRows] = useState<any[]>([]);
  const [pieSlices, setPieSlices] = useState<Array<{ label: string; value: number; color: string }>>([]);
  const [unclaimedTotalAda, setUnclaimedTotalAda] = useState<number>(0);
  const [valueSource, setValueSource] = useState<'wallet'|'unclaimed'>('wallet');
  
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
  
  // Stake states
  const [stakeStatus, setStakeStatus] = useState<{
    isStaked: boolean;
    poolId?: string;
    epoch?: number;
    lastChecked?: string;
  }>({ isStaked: false });
  const [epochInfo, setEpochInfo] = useState<{
    epoch: number;
    startTime: number;
    endTime: number;
    progress: number;
  } | null>(null);
  const [stakeLoading, setStakeLoading] = useState<boolean>(false);
  
  // Load available wallets on component mount
  useEffect(() => {
    const CardanoBlockchainService = require('../services/CardanoBlockchainService').default;
    const wallets = CardanoBlockchainService.getAvailableWallets();
    setAvailableWallets(wallets);
  }, []);

  // Load portfolio data (pie slices, transactions, unclaimed) when address or source changes
  useEffect(() => {
    const run = async () => {
      try {
        if (!claimingAddress) return;
        const portfolio = PortfolioService;
        const tap = TapToolsService; // default export is an instance
        const [rawHoldings, txs] = await Promise.all([
          portfolio.getWalletHoldingsSlices(claimingAddress),
          tap.getAddressTransactions(claimingAddress, 50),
        ]);
        // Filter to CO-earned assets only
        const holdings = await portfolio.filterToCOAssets(rawHoldings);
        setPieSlices(holdings.map((h, i) => ({ label: h.label, value: h.value, color: ['#3154A5','#10B981','#F59E0B','#EC4899','#6366F1','#22D3EE','#84CC16'][i % 7] })));
        setTxRows(txs);

        const unclaimed = await portfolio.getUnclaimedSlices(currentUserId, claimingAddress);
        setUnclaimedTotalAda(unclaimed.totalAda);
        if (valueSource === 'unclaimed') {
          const coOnly = await portfolio.filterToCOAssets(unclaimed.slices);
          setPieSlices(coOnly.map((s, i) => ({ label: s.label, value: s.value, color: ['#3154A5','#10B981','#F59E0B','#EC4899','#6366F1','#22D3EE','#84CC16'][i % 7] })));
        }
      } catch (e) {
        console.error('Portfolio load error', e);
      }
    };
    run();
  }, [claimingAddress, currentUserId, valueSource]);

  // Load user data
  useEffect(() => {
    loadUserData();
  }, []);

  // Load epoch info and stake status when stake tab is active
  useEffect(() => {
    if (activeTab === 'stake') {
      loadEpochInfo();
      loadStakeStatus();
    }
  }, [activeTab, claimingAddress]);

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

  // Stake functions
  const loadStakeStatus = async () => {
    if (!claimingAddress) return;
    
    setStakeLoading(true);
    try {
      const MiningSystemService = require('../services/MiningSystemService').default;
      const stakeInfo = await MiningSystemService.checkWalletStaking(claimingAddress);
      setStakeStatus({
        isStaked: stakeInfo.isStaked,
        poolId: stakeInfo.stakePoolId,
        epoch: stakeInfo.epoch,
        lastChecked: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error loading stake status:', error);
    } finally {
      setStakeLoading(false);
    }
  };

  const loadEpochInfo = async () => {
    try {
      const BlockfrostService = require('../services/BlockfrostService').default;
      const epoch = await BlockfrostService.getEpochInfo();
      setEpochInfo(epoch);
    } catch (error) {
      console.error('Error loading epoch info:', error);
    }
  };

  const handleStakeWallet = (walletId: string) => {
    // Open external wallet app for staking
    const WalletDeepLinkService = require('../services/WalletDeepLinkService').default;
    WalletDeepLinkService.openWalletForStaking(walletId);
  };

  const handleOAuthStake = (provider: 'google' | 'discord') => {
    // Handle OAuth staking for Google/Discord users
    Alert.alert('OAuth Staking', `Staking for ${provider} users - coming soon!`);
  };

  const renderPortfolioTab = () => (
    <View style={styles.tabContent}>
      <PortfolioOverview
        walletType={walletConnected ? 'Cardano' : 'None'}
        walletAddress={claimingAddress}
        totalAda={valueSource === 'wallet' ? adaBalance : unclaimedTotalAda}
        pnlAda={0}
        lifetimeInterestAda={0}
        totalPlay={coBalance}
        timesClaimed={0}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        onStakePress={() => handleStakeWallet(selectedWalletProvider)}
        valueSource={valueSource}
        onValueSourceChange={(s) => setValueSource(s)}
      />

      <View style={{ height: 12 }} />

      {pieSlices.length > 0 && (
        <Card title="Portfolio Weighting">
          <PortfolioPie slices={pieSlices} />
        </Card>
      )}

      <View style={{ height: 12 }} />

      <Card title="Tokens">
        {React.createElement(PortfolioTokenList, {
          tokens: pieSlices.map(s => ({ id: s.label, symbol: s.label, adaValue: s.value })),
          onPress: (t: any) => {
            const navigation = require('@react-navigation/native').useNavigation();
            // @ts-ignore
            navigation.navigate('CoinDetail', { coinId: t.id, coinData: { name: t.symbol }, sourceTab: 'cnas', unit: t.id });
          }
        })}
      </Card>

      <View style={{ height: 12 }} />

      <Button title="Swap ADA → SNEK" onPress={() => setSwapVisible(true)} />

      <DexHunterSwapModal visible={swapVisible} onClose={() => setSwapVisible(false)} buyerAddress={claimingAddress} />

      <View style={{ height: 16 }} />
      <Text style={{ textAlign: 'center', color: '#6B7280', marginBottom: 8 }}>Ready to up your Crypto knowledge? Trade like a pro with Cardano's best data dealer, TapTools.</Text>
      <Button title="Visit TapTools" onPress={() => {
        const Linking = require('expo-linking');
        Linking.openURL('https://www.taptools.io/');
      }} />
    </View>
  );

  const renderAirdropTab = () => (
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

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'portfolio':
        return renderPortfolioTab();
      case 'daily':
        return (
          <View style={styles.tabContent}>
            <PortfolioDaily rows={dailyRows} />
          </View>
        );
      case 'transactions':
        return (
          <View style={styles.tabContent}>
            {/* Lazy import to avoid circular */}
            {React.createElement(require('../components/wallet/PortfolioTransactions').default, { rows: txRows })}
          </View>
        );
      case 'airdrop':
        return renderAirdropTab();
      case 'claim':
        return renderClaimTab();
      case 'stake':
        return renderStakeTab();
      default:
        return renderPortfolioTab();
    }
  };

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

  const renderStakeTab = () => (
    <View style={styles.tabContent}>
      <Card title="Stake Your ADA">
        <View style={styles.stakeContainer}>
          {/* Epoch Progress Bar */}
          {epochInfo && (
            <View style={styles.epochProgressContainer}>
              <Text style={styles.epochTitle}>Current Epoch: {epochInfo.epoch}</Text>
              <View style={styles.progressBarContainer}>
                <View style={[styles.progressBar, { width: `${epochInfo.progress}%` }]} />
              </View>
              <Text style={styles.epochProgressText}>
                {Math.round(epochInfo.progress)}% complete
              </Text>
            </View>
          )}

          {/* Stake Status */}
          <View style={styles.stakeStatusContainer}>
            <View style={styles.stakeStatusHeader}>
              <Ionicons 
                name={stakeStatus.isStaked ? "checkmark-circle" : "close-circle"} 
                size={24} 
                color={stakeStatus.isStaked ? "#10B981" : "#EF4444"} 
              />
              <Text style={styles.stakeStatusTitle}>
                {stakeStatus.isStaked ? "Staked" : "Not Staked"}
              </Text>
            </View>
            
            {stakeStatus.isStaked && (
              <View style={styles.stakeDetails}>
                <Text style={styles.stakeDetailText}>
                  Pool ID: {stakeStatus.poolId?.substring(0, 20)}...
                </Text>
                <Text style={styles.stakeDetailText}>
                  Epoch: {stakeStatus.epoch}
                </Text>
                <Text style={styles.stakeDetailText}>
                  Last checked: {stakeStatus.lastChecked ? new Date(stakeStatus.lastChecked).toLocaleString() : 'Never'}
                </Text>
              </View>
            )}
          </View>

          {/* OAuth Staking Options */}
          <View style={styles.oauthStakeContainer}>
            <Text style={styles.oauthStakeTitle}>OAuth Staking</Text>
            <Text style={styles.oauthStakeSubtitle}>
              Stake using your Google or Discord account
            </Text>
            
            <View style={styles.oauthButtonsContainer}>
              <Button
                title="Google Stake"
                onPress={() => handleOAuthStake('google')}
                style={[styles.oauthButton, { backgroundColor: '#4285F4' }]}
              />
              <Button
                title="Discord Stake"
                onPress={() => handleOAuthStake('discord')}
                style={[styles.oauthButton, { backgroundColor: '#5865F2' }]}
              />
            </View>
          </View>

          {/* Wallet Staking Options */}
          <View style={styles.walletStakeContainer}>
            <Text style={styles.walletStakeTitle}>Wallet Staking</Text>
            <Text style={styles.walletStakeSubtitle}>
              Stake using external Cardano wallets
            </Text>
            
            <View style={styles.walletButtonsContainer}>
              {availableWallets.map((wallet) => (
                <Button
                  key={wallet.id}
                  title={wallet.name}
                  onPress={() => handleStakeWallet(wallet.id)}
                  style={[styles.walletButton, { opacity: wallet.isAvailable ? 1 : 0.5 }]}
                  disabled={!wallet.isAvailable}
                />
              ))}
            </View>
          </View>

          {/* Refresh Button */}
          <Button
            title={stakeLoading ? "Checking..." : "Refresh Stake Status"}
            onPress={loadStakeStatus}
            style={styles.refreshButton}
            disabled={stakeLoading}
          />
        </View>
      </Card>
    </View>
  );

  // Mock user PY balance
  const userPYBalance = 1250.75;

  // Show welcome message for non-authenticated users
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container}>
      <AppHeader userPYBalance={userPYBalance} title="Wallet" />
        <View style={styles.welcomePrompt}>
          <Text style={styles.welcomeTitle}>Copy (Play): Airdrop Coins Online Wallet</Text>
          <Text style={styles.welcomeText}>
            Sign in to access your wallet, manage your PY tokens, and track your mining rewards.
          </Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="wallet" size={20} color="#10B981" />
              <Text style={styles.featureText}>Manage your PY tokens</Text>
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
      <AppHeader userPYBalance={userPYBalance} title="Wallet" />
      <ScrollView style={styles.scrollView}>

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
  // Stake section styles
  stakeContainer: {
    padding: 16,
  },
  epochProgressContainer: {
    marginBottom: 20,
  },
  epochTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 4,
  },
  epochProgressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'right',
  },
  stakeStatusContainer: {
    marginBottom: 20,
  },
  stakeStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  stakeStatusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  stakeDetails: {
    marginLeft: 32,
  },
  stakeDetailText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  oauthStakeContainer: {
    marginBottom: 20,
  },
  oauthStakeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  oauthStakeSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  oauthButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  oauthButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  walletStakeContainer: {
    marginBottom: 20,
  },
  walletStakeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  walletStakeSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  walletButtonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  walletButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  refreshButton: {
    backgroundColor: '#6B7280',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
});

export default WalletScreen;