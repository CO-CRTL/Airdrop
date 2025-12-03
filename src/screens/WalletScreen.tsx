import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Alert,
  Platform,
  Modal,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../context/UnifiedAuthContext';
import { Ionicons } from '@expo/vector-icons';
import { OAUTH_PROVIDERS } from '../config/OAuthProviderConfig';
import { useNavigation } from '@react-navigation/native';
import ClaimAirdropPanel from '../components/ClaimAirdropPanel';
import WindowRewardsPanel from '../components/WindowRewardsPanel';
import CredentialMintPanel from '../components/credential/CredentialMintPanel';
import NFTMintPanel from '../components/dispenser/NFTMintPanel';
import BarcodeMintPanel from '../components/dispenser/BarcodeMintPanel';
import ReferralLayer from '../components/referral/ReferralLayer';
import CompactQueueDisplay from '../components/wallet/CompactQueueDisplay';
import LiveQueueDisplay from '../components/wallet/LiveQueueDisplay';
import CollaborationOrderbook from '../components/wallet/CollaborationOrderbook';
import PYChatTab from '../components/wallet/PYChatTab';
import ProfileViewsTracker from '../components/profile/ProfileViewsTracker';
import UnFrackTab from '../components/unfrack/UnFrackTab';
import ProfileViewsService from '../services/ProfileViewsService';
import DispenserPriceComparisonSection from '../components/dispenser/DispenserPriceComparisonSection';
import UniversalAccessCardManager from '../components/UniversalAccessCardManager';
import EDICalculator from '../components/dispenser/EDICalculator';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainTabParamList } from '../navigation/types';
import { getCurrentUser } from 'aws-amplify/auth';

import Card from '../components/Card';
import LanguageSelector from '../components/LanguageSelector';
import Button from '../components/Button';
import TransactionItem from '../components/TransactionItem';
import AppHeader from '../components/AppHeader';
import InvestmentDisclaimer from '../components/InvestmentDisclaimer';

// Import our new components
import WalletConnectionModal from '../components/wallet/WalletConnectionModal';
import PaymentModal from '../components/wallet/PaymentModal';
import ClaimingProcess from '../components/wallet/ClaimingProcess';
import WalletBalance from '../components/wallet/WalletBalance';
import WalletTabs from '../components/wallet/WalletTabs';
import PortfolioOverview from '../components/wallet/PortfolioOverview';
import PortfolioDaily from '../components/wallet/PortfolioDaily';
import DexHunterSwapModal from '../components/wallet/DexHunterSwapModal';
import PortfolioService, { Timeframe, PortfolioFilterType } from '../services/PortfolioService';
import PortfolioPie from '../components/wallet/PortfolioPie';
import TapToolsService from '../services/TapToolsService';
import PortfolioTokenList from '../components/wallet/PortfolioTokenList';
import PortfolioFilter from '../components/wallet/PortfolioFilter';
import PortfolioToggle, { PortfolioToggleType } from '../components/wallet/PortfolioToggle';
import ZapInModal from '../components/wallet/ZapInModal';
import ZapPositions from '../components/wallet/ZapPositions';
import EnhancedDriveModal from '../components/EnhancedDriveModal';
import DailyGuildEarning from '../components/wallet/DailyGuildEarning';
import GuildLevelsGrid from '../components/wallet/GuildLevelsGrid';
import OAuthConnectionsPage from '../components/OAuthConnectionsPage';
import WalletConnectionsPage from '../components/WalletConnectionsPage';
import ExtendedWalletSelectionModal from '../components/ExtendedWalletSelectionModal';
import OAuthService from '../services/OAuthService';
import ProfileGridPanel from '../components/wallet/ProfileGridPanel';
import WalletProviderService, { WalletId } from '../services/WalletProviderService';
import CrossScreenLivestreamService from '../services/CrossScreenLivestreamService';
import CheckTab from '../components/wallet/CheckTab';
import OperatorTab from '../components/wallet/OperatorTab';
import OAuthManagementScreen from '../components/wallet/OAuthManagementScreen';

// Import new Py system components
import PyBalanceDisplay from '../components/PyBalanceDisplay';
import StakingModal from '../components/StakingModal';
import BridgeModal from '../components/BridgeModal';

// Import CALLERS Credits components
import CreditsDisplayCard from '../components/credits/CreditsDisplayCard';
import EnhancedCreditPurchaseModal from '../components/credits/EnhancedCreditPurchaseModal';
import SnekBurnStats from '../components/credits/SnekBurnStats';

type TabType = 'portfolio' | 'daily' | 'onchain' | 'offchain' | 'dispense' | 'claim' | 'stake' | 'zap' | 'py' | 'bridge' | 'documents' | 'credits' | 'display' | 'showcase' | 'temp' | 'utilities' | 'check' | 'operator';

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
  const [selectedProviderForPane, setSelectedProviderForPane] = useState<string | null>(null);
  const [showOAuthManagement, setShowOAuthManagement] = useState<boolean>(false);
  const [selectedOAuthProvider, setSelectedOAuthProvider] = useState<string>('');
  const [hideSwap, setHideSwap] = useState<boolean>(false);
  const [swapVisible, setSwapVisible] = useState<boolean>(false);
  const [dailyRows, setDailyRows] = useState<any[]>([]);
  const [txRows, setTxRows] = useState<any[]>([]);
  const [pieSlices, setPieSlices] = useState<Array<{ label: string; value: number; color: string }>>([]);
  const [unclaimedTotalAda, setUnclaimedTotalAda] = useState<number>(0);
  const [valueSource, setValueSource] = useState<'wallet'|'unclaimed'>('wallet');
  const [portfolioFilter, setPortfolioFilter] = useState<PortfolioFilterType>('CO');
  const [portfolioToggle, setPortfolioToggle] = useState<PortfolioToggleType>('ALL');
  
  const [epochNumber, setEpochNumber] = useState<number>(0);
  const [liveNowBanner, setLiveNowBanner] = useState<{ title: string; username: string; streamId: string } | null>(null);
  
  // Price states for dollar conversion (live prices)
  const [adaPrice, setAdaPrice] = useState<number>(0.50);
  const [ergPrice, setErgPrice] = useState<number>(0.90);
  const [coAdaPrice, setCoAdaPrice] = useState<number>(0);
  const [coErgPrice, setCoErgPrice] = useState<number>(0);
  
  // EDI Calculator state
  const [showEDICalculator, setShowEDICalculator] = useState(false);

  // Py window popup states
  const [showPyWindow, setShowPyWindow] = useState(false);
  const [pyWindowData, setPyWindowData] = useState<{
    totalPy: number;
    totalCo: number;
    totalAda: number;
    totalErg: number;
    totalAdaDollar: number;
    totalErgDollar: number;
    totalCoAdaDollar: number;
    totalCoErgDollar: number;
    rewards: Array<{
      id: string;
      token: string;
      amount: number;
      adaValue: number;
      ergValue?: number;
      adaDollar?: number;
      ergDollar?: number;
      type: 'mining' | 'airdrop' | 'bonus' | 'donation' | 'raiding' | 'loading' | 'receive';
      description: string;
      source?: string;
    }>;
    influxByType: {
      donations: number;
      raiding: number;
      loading: number;
      airdrops: number;
      receives: number;
      mining: number;
    };
  } | null>(null);
  
  // Documents/Drive states
  const [showDriveModal, setShowDriveModal] = useState(false);
  
  // Py system states
  const [showStakingModal, setShowStakingModal] = useState<boolean>(false);
  const [showBridgeModal, setShowBridgeModal] = useState<boolean>(false);
  
  // CALLERS Credits states
  const [showCreditPurchaseModal, setShowCreditPurchaseModal] = useState<boolean>(false);
  const [showCreditHistory, setShowCreditHistory] = useState<boolean>(false);
  const [userCredits, setUserCredits] = useState<number>(0);
  
  // OAuth states
  const [showOAuthConnectionsModal, setShowOAuthConnectionsModal] = useState(false);
  const [showWalletConnectionsModal, setShowWalletConnectionsModal] = useState(false);
  const [showExtendedWalletModal, setShowExtendedWalletModal] = useState(false);
  const [walletRefreshTrigger, setWalletRefreshTrigger] = useState(0);
  const [connectedOAuthProviders, setConnectedOAuthProviders] = useState<string[]>([]);
  const [totalOAuthProviders] = useState(4); // Google, Discord, Twitter, GitHub
  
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
  
  // ZAP states
  const [showZapModal, setShowZapModal] = useState<boolean>(false);
  const [userTokens, setUserTokens] = useState<Array<{
    id: string;
    symbol: string;
    balance: number;
    adaValue: number;
  }>>([]);
  
  // Load available wallets on component mount
  useEffect(() => {
    const CardanoBlockchainService = require('../services/CardanoBlockchainService').default;
    const wallets = CardanoBlockchainService.getAvailableWallets();
    setAvailableWallets(wallets);
  }, []);

  // Robinhood integration removed

  // Load epoch number
  useEffect(() => {
    const loadEpochInfo = async () => {
      try {
        const BlockfrostService = require('../services/BlockfrostService').default;
        const epoch = await BlockfrostService.getEpochInfo();
        setEpochNumber(epoch.epoch);
      } catch (error) {
        console.error('Error loading epoch info:', error);
        setEpochNumber(0);
      }
    };

    loadEpochInfo();
  }, []);

  // Load live-now banner for Wallet (Feed screen proxy)
  useEffect(() => {
    const loadLiveNow = async () => {
      try {
        if (!isAuthenticated || !currentUserId) return;
        const cross = CrossScreenLivestreamService.getInstance();
        const streams = await cross.getLiveStreamsForScreen('feed', currentUserId);
        if (streams && streams.length > 0) {
          setLiveNowBanner({ title: streams[0].title, username: streams[0].username, streamId: streams[0].id });
        } else {
          setLiveNowBanner(null);
        }
      } catch (e) {
        setLiveNowBanner(null);
      }
    };
    loadLiveNow();
    const interval = setInterval(loadLiveNow, 15000);
    return () => clearInterval(interval);
  }, [isAuthenticated, currentUserId]);

  // Load portfolio data (pie slices, transactions, unclaimed) when address, source, or filter changes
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
        
        // Load ZAP transactions
        const ZapService = require('../services/ZapService').default;
        const zapService = ZapService.getInstance();
        const zapTxs = zapService.getUserTransactions(claimingAddress);
        
        // Combine regular and ZAP transactions
        const allTxs = [...txs, ...zapTxs.map(zapTx => ({
          id: zapTx.id,
          type: zapTx.type,
          adaAmount: zapTx.amountA + zapTx.amountB, // Approximate ADA value
          timestamp: zapTx.timestamp
        }))].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        
        // Apply portfolio filter based on selected type
        let filteredHoldings;
        if (portfolioFilter === 'CO') {
          // CO: Cardano Native Assets (filter to CO-earned assets only)
          filteredHoldings = await portfolio.filterToCOAssets(rawHoldings);
        } else {
          // Py or FUN: Use the new filtering system
          filteredHoldings = await portfolio.getFilteredWalletHoldings(claimingAddress, portfolioFilter);
        }
        
        setPieSlices(filteredHoldings.map((h, i) => ({ label: h.label, value: h.value, color: ['#3154A5','#10B981','#F59E0B','#EC4899','#6366F1','#22D3EE','#84CC16'][i % 7] })));
        setTxRows(allTxs);

        // Load user tokens for ZAP functionality
        const tokens = filteredHoldings.map((holding, i) => ({
          id: holding.label,
          symbol: holding.label,
          balance: holding.value,
          adaValue: holding.value
        }));
        setUserTokens(tokens);

        const unclaimed = await portfolio.getUnclaimedSlices(currentUserId, claimingAddress);
        setUnclaimedTotalAda(unclaimed.totalAda);
        if (valueSource === 'unclaimed') {
          let filteredUnclaimed;
          if (portfolioFilter === 'CO') {
            filteredUnclaimed = await portfolio.filterToCOAssets(unclaimed.slices);
          } else {
            const filtered = await portfolio.getFilteredUnclaimedAssets(currentUserId, claimingAddress, portfolioFilter);
            filteredUnclaimed = filtered.slices;
          }
          setPieSlices(filteredUnclaimed.map((s, i) => ({ label: s.label, value: s.value, color: ['#3154A5','#10B981','#F59E0B','#EC4899','#6366F1','#22D3EE','#84CC16'][i % 7] })));
        }
      } catch (e) {
        console.error('Portfolio load error', e);
      }
    };
    run();
  }, [claimingAddress, currentUserId, valueSource, portfolioFilter]);

  // Load user data
  useEffect(() => {
    loadUserData();
  }, []);

  // Load OAuth providers
  useEffect(() => {
    const loadOAuthProviders = async () => {
      try {
        const oauthService = OAuthService.getInstance();
        // Mock implementation - replace with actual method when available
        const providers = await (oauthService as any).getConnectedProviders?.() || [];
        setConnectedOAuthProviders(providers);
      } catch (error) {
        console.error('Error loading OAuth providers:', error);
        setConnectedOAuthProviders([]);
      }
    };

    if (isAuthenticated) {
      loadOAuthProviders();
    }
  }, [isAuthenticated]);

  // Check for Py window popup on first daily wallet visit OR queue expiration
  useEffect(() => {
    const checkPyWindow = async () => {
      if (!isAuthenticated || !currentUserId || !claimingAddress) return;
      
      try {
        // Check if user has completed Connect verification
        const miningRates = require('../services/MiningSystemService').default.getMiningRates();
        const hasConnected = miningRates?.baseRates?.connect > 0;
        
        if (!hasConnected) return; // Only show for connected users
        
        let shouldShow = false;
        let triggerReason = '';
        
        // Check 1: Queue expiration (1 Py every 24 hours)
        const WalletInfluxService = require('../services/WalletInfluxService').default;
        const queueExpiration = await WalletInfluxService.checkQueueExpiration(claimingAddress);
        
        if (queueExpiration.expired) {
          // Check if we've already shown popup for this expiration
          const lastQueueExpirationKey = `lastQueueExpiration_${currentUserId}`;
          const UserPreferencesService = require('../services/UserPreferencesService').default;
          const lastExpiration = await UserPreferencesService.getInstance().getString(lastQueueExpirationKey);
          const now = Date.now().toString();
          
          // Show if we haven't shown for this expiration yet (or it's been more than 1 hour)
          if (!lastExpiration || (Date.now() - parseInt(lastExpiration)) > 60 * 60 * 1000) {
            shouldShow = true;
            triggerReason = 'queue_expiration';
            await UserPreferencesService.getInstance().setString(lastQueueExpirationKey, now);
          }
        }
        
        // Check 2: First wallet visit today (if queue hasn't already triggered)
        if (!shouldShow) {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        const lastWalletVisitKey = `lastWalletVisit_${currentUserId}`;
        const UserPreferencesService = require('../services/UserPreferencesService').default;
        const lastVisit = await UserPreferencesService.getInstance().getString(lastWalletVisitKey);
        
        if (lastVisit !== today) {
            shouldShow = true;
            triggerReason = 'first_visit';
          await UserPreferencesService.getInstance().setString(lastWalletVisitKey, today);
          }
        }
        
        if (shouldShow) {
          // Load Py window data with all influx types
          await loadPyWindowData(triggerReason);
          setShowPyWindow(true);
        }
      } catch (error) {
        console.error('Error checking Py window:', error);
      }
    };
    
    checkPyWindow();
  }, [isAuthenticated, currentUserId, claimingAddress]);

  // Fetch live prices for ADA, ERG, and CO
  useEffect(() => {
    const fetchLivePrices = async () => {
      try {
        // Fetch ADA price from CoinGecko
        const adaResponse = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=cardano&vs_currencies=usd');
        const adaData = await adaResponse.json();
        setAdaPrice(adaData.cardano?.usd || 0.50);

        // Fetch ERG price from CoinGecko
        const ergResponse = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ergo&vs_currencies=usd');
        const ergData = await ergResponse.json();
        setErgPrice(ergData.ergo?.usd || 0.90);

        // CO price is tied to ADA value (1 CO = tracking value in airdrops)
        // For display, we'll use ADA price for CO
        setCoAdaPrice(adaData.cardano?.usd || 0.50);
        setCoErgPrice(ergData.ergo?.usd || 0.90);
      } catch (error) {
        console.error('Error fetching live prices:', error);
        // Keep fallback prices
      }
    };

    fetchLivePrices();
    // Refresh prices every 30 seconds
    const interval = setInterval(fetchLivePrices, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadPyWindowData = async (triggerReason?: string) => {
    try {
      if (!currentUserId || !claimingAddress) return;
      
      const WalletInfluxService = require('../services/WalletInfluxService').default;
      const PyBalanceService = require('../services/PyBalanceService').default;
      
      // Get yesterday's wallet influx (all types: Donations, Raiding, Loading, Airdrops, Receives)
      const yesterdayInflux = await WalletInfluxService.getYesterdayInflux(currentUserId, claimingAddress);
      
      // Also get total Py balance
      const pyBalance = await PyBalanceService.getUserPyBalance(currentUserId);
      
      // Get CO balance (if available)
      const totalCo = coBalance || 0;
      
      // Calculate ERG equivalent (maintaining value equivalence)
      const totalErg = pyBalance.totalPy * (ergPrice / adaPrice);
      const totalAdaDollar = pyBalance.totalPy * adaPrice;
      const totalErgDollar = totalErg * ergPrice;
      const totalCoAdaDollar = totalCo * coAdaPrice;
      const totalCoErgDollar = totalCo * coErgPrice;

      // Convert influx items to rewards format
      const rewards = yesterdayInflux.items.map(item => {
        const ergValue = item.adaValue * (ergPrice / adaPrice);
        const adaDollar = item.adaValue * adaPrice;
        const ergDollar = ergValue * ergPrice;
        
        // Map influx type to reward type
        let rewardType: 'mining' | 'airdrop' | 'bonus' | 'donation' | 'raiding' | 'loading' | 'receive' = 'mining';
        if (item.type === 'donation') rewardType = 'donation';
        else if (item.type === 'raiding') rewardType = 'raiding';
        else if (item.type === 'loading') rewardType = 'loading';
        else if (item.type === 'airdrop') rewardType = 'airdrop';
        else if (item.type === 'receive') rewardType = 'receive';
        else if (item.type === 'mining') rewardType = 'mining';
        
        return {
          id: item.id,
          token: 'Py',
          amount: item.amount,
          adaValue: item.adaValue,
          ergValue,
          adaDollar,
          ergDollar,
          type: rewardType,
          description: item.description,
          source: item.source,
        };
      });
      
      // If no rewards, add a placeholder
      if (rewards.length === 0) {
        rewards.push({
          id: 'no_rewards',
          token: 'Py',
          amount: 0,
          adaValue: 0,
          ergValue: 0,
          adaDollar: 0,
          ergDollar: 0,
          type: 'mining',
          description: triggerReason === 'queue_expiration' 
            ? 'Queue timer expired - 1 Py reward available!' 
            : 'No rewards yesterday',
        });
      }
      
      setPyWindowData({
        totalPy: pyBalance.totalPy,
        totalCo,
        totalAda: pyBalance.totalPy, // Py and ADA are 1:1 in our system
        totalErg,
        totalAdaDollar,
        totalErgDollar,
        totalCoAdaDollar,
        totalCoErgDollar,
        rewards,
        influxByType: yesterdayInflux.byType,
      });
    } catch (error) {
      console.error('Error loading Py window data:', error);
    }
  };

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

  const handleOAuthStake = (provider: 'google' | 'discord' | 'unity') => {
    // Handle OAuth staking for all supported providers
    if (provider === 'unity') {
      Alert.alert('Unity Staking', 'Unity OAuth 2.0 staking integration - coming soon!');
    } else {
      Alert.alert('OAuth Staking', `Staking for ${provider} users - coming soon!`);
    }
  };

  const renderPortfolioTab = () => (
    <View style={styles.tabContent}>
      {/* 3x7 Profile Panel with +, Gift, Auto-Lock, OAuth and Wallet tiles */}
      <ProfileGridPanel 
        onSelectProvider={(pid) => {
          // Handle wallet provider selection
          if (pid.startsWith('wallet_')) {
            const walletId = pid.replace('wallet_', '');
            setSelectedProviderForPane(`Wallet: ${walletId}`);
          } else {
            // OAuth provider - open management screen
            setSelectedOAuthProvider(pid);
            setShowOAuthManagement(true);
          }
        }}
        onAddWallet={() => setShowExtendedWalletModal(true)}
        refreshTrigger={walletRefreshTrigger}
      />

      <PortfolioToggle
        activeToggle={portfolioToggle}
        onToggleChange={setPortfolioToggle}
      />
      
      <PortfolioFilter
        activeFilter={portfolioFilter}
        onFilterChange={setPortfolioFilter}
      />

      <PortfolioOverview
        walletType={walletConnected ? 'Cardano' : 'None'}
        walletAddress={claimingAddress}
        totalAda={valueSource === 'wallet' ? adaBalance : unclaimedTotalAda}
        pnlAda={0}
        lifetimeInterestAda={125.50} // Mock lifetime interest
        lastEpochReward={2.35} // Mock last epoch reward
        currentEpoch={epochNumber}
        totalPlay={coBalance}
        timesClaimed={0}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        onStakePress={() => handleStakeWallet(selectedWalletProvider)}
        valueSource={valueSource}
        onValueSourceChange={(s) => setValueSource(s)}
        oauthStats={{
          connected: connectedOAuthProviders.length,
          total: totalOAuthProviders,
          onPress: () => setShowOAuthConnectionsModal(true)
        }}
      />

      {/* Left-side provider toggle pane (simple placeholder area) */}
      {selectedProviderForPane && (
        <Card title={`Provider: ${selectedProviderForPane} Settings`}>
          <View style={{ padding: 8 }}>
            <Text style={{ color: '#6B7280', marginBottom: 8 }}>
              Toggle options for {selectedProviderForPane}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title="Enable" onPress={() => Alert.alert('Enabled', `${selectedProviderForPane} enabled`)} />
              <Button title="Disable" onPress={() => Alert.alert('Disabled', `${selectedProviderForPane} disabled`)} />
              <Button title="Close" onPress={() => setSelectedProviderForPane(null)} />
            </View>
          </View>
        </Card>
      )}

      <GuildLevelsGrid userId={currentUserId || ''} onSelectPlatform={(pid) => {
        // Optional: navigate to platform detail if exists
        console.log('Selected platform', pid);
      }} />

      <View style={{ height: 12 }} />

      {pieSlices.length > 0 && (
        <Card title="Portfolio Weighting">
          <PortfolioPie 
            slices={pieSlices} 
            autoCycle={true}
            cycleDuration={3000}
            highlightDuration={800}
          />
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
          },
          onSwapComplete: (provider: string, transaction: any) => {
            console.log(`Swap completed via ${provider}:`, transaction);
            // TODO: Handle swap completion
          }
        })}
      </Card>

      <View style={{ height: 12 }} />

      <Button title="Swap ADA → SNEK" onPress={() => setSwapVisible(true)} />

      <DexHunterSwapModal isVisible={swapVisible} onClose={() => setSwapVisible(false)} />

      <View style={{ height: 16 }} />
      <Text style={{ textAlign: 'center', color: '#6B7280', marginBottom: 8 }}>Ready to up your Crypto knowledge? Trade like a pro with Cardano's best data dealer, TapTools.</Text>
      <Button title="Visit TapTools" onPress={() => {
        const Linking = require('expo-linking');
        Linking.openURL('https://www.taptools.io/');
      }} />
    </View>
  );

  // Profile views tracking
  const [totalViews, setTotalViews] = useState(0);
  const [sectionViews, setSectionViews] = useState<Map<string, number>>(new Map());
  const viewsService = ProfileViewsService.getInstance();

  useEffect(() => {
    if (currentUserId) {
      loadViews();
    }
  }, [currentUserId]);

  const loadViews = async () => {
    if (!currentUserId) return;
    const total = await viewsService.getTotalViews(currentUserId);
    const views = await viewsService.getSectionViews(currentUserId);
    setTotalViews(total);
    setSectionViews(new Map(Object.entries(views)));
  };

  const handleSectionClick = async (sectionId: string) => {
    if (!currentUserId) return;
    await viewsService.trackSectionView(currentUserId, sectionId);
    await loadViews();
  };

  const renderDispenseTab = () => (
    <View style={styles.tabContent}>
      {/* Profile Views Tracker */}
      {currentUserId && (
        <>
          <ProfileViewsTracker
            totalViews={totalViews}
            sectionViews={sectionViews}
            onSectionClick={handleSectionClick}
          />
          <View style={{ height: 16 }} />
        </>
      )}

      <DailyGuildEarning 
        userId={currentUserId || ''} 
        hasActiveTransaction={true} // TODO: Check actual active transaction status
        onGuildEarned={(amount) => {
          console.log(`Guild reward earned: ${amount} Py`);
          // TODO: Refresh wallet data or show success message
        }}
      />
      <ClaimAirdropPanel 
        userId={currentUserId || ''} 
        userAddress={claimingAddress || ''} 
      />
      <WindowRewardsPanel 
        userId={currentUserId || ''} 
      />
      <View style={{ height: 16 }} />
      
      {/* Referral Layer - Prominent display with badges */}
      <ReferralLayer />
      <View style={{ height: 16 }} />
      
      {/* Credential Minting */}
      {claimingAddress && (
        <>
          <CredentialMintPanel walletAddress={claimingAddress} />
          <View style={{ height: 16 }} />
        </>
      )}

      {/* NFT Minting via Dispenser (Ada Anvil, WayUp) */}
      {claimingAddress && (
        <>
          <NFTMintPanel walletAddress={claimingAddress} />
          <View style={{ height: 16 }} />
        </>
      )}

      {/* Bridge Access from Dispenser */}
      <Card title="Bridge Assets">
        <View style={styles.bridgeContainer}>
          <Text style={styles.bridgeDescription}>
            Bridge your assets between different blockchains. Access from Dispenser or Coin Markets.
          </Text>
          <TouchableOpacity
            style={styles.bridgeButton}
            onPress={() => {
              setActiveTab('bridge');
            }}
          >
            <Ionicons name="swap-horizontal" size={20} color="#FFFFFF" />
            <Text style={styles.bridgeButtonText}>Open Bridge</Text>
          </TouchableOpacity>
        </View>
      </Card>
      <View style={{ height: 16 }} />

      {/* Universal Access Cards (0 fees on ERGO) */}
      {claimingAddress && (
        <>
          <UniversalAccessCardManager />
          <View style={{ height: 16 }} />
        </>
      )}

      {/* Barcode Minting (0 fees on ERGO) */}
      {claimingAddress && (
        <>
          <BarcodeMintPanel walletAddress={claimingAddress} />
          <View style={{ height: 16 }} />
        </>
      )}
      
      {/* Un-Frack Tab (Easter egg - appears when expired NFT exists) */}
      {claimingAddress && (
        <>
          <UnFrackTab walletAddress={claimingAddress} />
          <View style={{ height: 16 }} />
        </>
      )}
      
      {/* Collaboration Orderbook */}
      <CollaborationOrderbook />
      
      <View style={{ height: 16 }} />
      
      {/* Discount/Price Comparison Section */}
      {claimingAddress && (
        <>
          <DispenserPriceComparisonSection 
            userId={currentUserId || ''}
            walletAddress={claimingAddress}
          />
          <View style={{ height: 16 }} />
        </>
      )}

      {/* EDI Calculator */}
      <View style={{ padding: 16 }}>
        <TouchableOpacity
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#F3F4F6',
            padding: 16,
            borderRadius: 8,
            gap: 12,
          }}
          onPress={() => setShowEDICalculator(true)}
        >
          <Ionicons name="calculator" size={24} color="#3154A5" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
              EDI Calculator
            </Text>
            <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
              Learn formula, calculate EDI, setup chains
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#6B7280" />
        </TouchableOpacity>
      </View>
      
      <LiveQueueDisplay currentUserId={currentUserId} />

      {/* EDI Calculator Modal */}
      <EDICalculator
        visible={showEDICalculator}
        onClose={() => setShowEDICalculator(false)}
        onSetupChain={(config) => {
          console.log('Chain setup config:', config);
          // TODO: Handle chain setup
        }}
      />
    </View>
  );

  // Off-chain providers (external links; OAuth buttons where supported)
  const offchainProviders: Array<{
    id: string;
    name: string;
    icon: keyof typeof Ionicons.glyphMap;
    url?: string;
    oauth?: boolean | 'refer' | 'rss';
    taxUrl?: string;
  }> = [
    { id: 'stripe', name: 'Stripe', icon: 'card-outline', url: 'https://dashboard.stripe.com', oauth: true, taxUrl: 'https://stripe.com/tax' },
    { id: 'square', name: 'Square', icon: 'square-outline', url: 'https://squareup.com', oauth: true },
    { id: 'paypal', name: 'PayPal', icon: 'wallet-outline', url: 'https://www.paypal.com', oauth: true },
    { id: 'gpay', name: 'Google Pay', icon: 'logo-google', url: 'https://pay.google.com', oauth: false },
    { id: 'applepay', name: 'Apple Pay', icon: 'logo-apple', url: 'https://www.apple.com/apple-pay/', oauth: false },
    { id: 'moonpay', name: 'MoonPay', icon: 'moon', url: 'https://buy.moonpay.com', oauth: false },
    { id: 'monzo', name: 'Monzo', icon: 'card', url: 'https://monzo.com', oauth: 'refer' },
    { id: 'revolut', name: 'Revolut', icon: 'wallet', url: 'https://www.revolut.com', oauth: 'refer' },
    { id: 'sofi', name: 'SoFi', icon: 'trending-up', url: 'https://www.sofi.com', oauth: 'refer' },
    { id: 'starling', name: 'Starling', icon: 'star', url: 'https://www.starlingbank.com', oauth: 'refer' },
    { id: 'chime', name: 'Chime', icon: 'time', url: 'https://www.chime.com', oauth: 'refer' },
    { id: 'wise', name: 'Wise', icon: 'globe-outline', url: 'https://wise.com', oauth: 'refer' },
    { id: 'n26', name: 'N26', icon: 'cash-outline', url: 'https://n26.com', oauth: 'refer' },
    { id: 'venmo', name: 'Venmo', icon: 'people-outline', url: 'https://venmo.com', oauth: 'refer' },
    { id: 'cashapp', name: 'Cash App', icon: 'cash', url: 'https://cash.app', oauth: 'refer' },
    { id: 'zelle', name: 'Zelle', icon: 'send-outline', url: 'https://www.zellepay.com', oauth: 'refer' },
    // Tax / analytics (external)
    { id: 'taptools', name: 'TapTools (RSS)', icon: 'stats-chart', url: 'https://www.taptools.io/', oauth: 'rss' },
    { id: 'sage', name: 'Sage', icon: 'calculator-outline', url: 'https://www.sage.com', oauth: false },
    { id: 'xero', name: 'Xero', icon: 'list-outline', url: 'https://www.xero.com', oauth: false },
    { id: 'quickbooks', name: 'QuickBooks', icon: 'receipt-outline', url: 'https://quickbooks.intuit.com', oauth: false },
  ];

  const renderOffchainTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionHeader}>Payments & Banking (Off-chain)</Text>
      {offchainProviders.map((p) => (
        <View key={p.id} style={styles.providerRow}>
          <Ionicons name={p.icon} size={20} color="#3154A5" />
          <Text style={styles.providerName}>{p.name}</Text>
          {p.taxUrl ? (
            <TouchableOpacity onPress={() => Linking.openURL(p.taxUrl!)}>
              <Text style={styles.providerAction}>Tax</Text>
            </TouchableOpacity>
          ) : null}
          {p.oauth === true ? (
            <TouchableOpacity onPress={async () => {
              try {
                const oauthService = OAuthService.getInstance();
                if (p.id === 'stripe' && (oauthService as any).signInWithStripe) {
                  await (oauthService as any).signInWithStripe();
                } else if (p.id === 'paypal' && (oauthService as any).signInWithPayPal) {
                  await (oauthService as any).signInWithPayPal();
                } else {
                  if (p.url) Linking.openURL(p.url);
                }
              } catch (e) {
                console.error('OAuth error', e);
                if (p.url) Linking.openURL(p.url);
              }
            }}>
              <Text style={styles.providerAction}>OAuth</Text>
            </TouchableOpacity>
          ) : p.url ? (
            <TouchableOpacity onPress={() => Linking.openURL(p.url!)}>
              <Text style={styles.providerAction}>Open</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ))}
      <Text style={styles.disclaimer}>
        Redirects via official providers (OAuth 2.0/API when available). We do not custody funds.
      </Text>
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
      case 'onchain':
        return (
          <View style={styles.tabContent}>
            {/* Lazy import to avoid circular */}
            {React.createElement(require('../components/wallet/PortfolioTransactions').default, { rows: txRows })}
          </View>
        );
      case 'offchain':
        return renderOffchainTab();
      case 'dispense':
        return renderDispenseTab();
      case 'claim':
        return renderClaimTab();
      case 'stake':
        return renderStakeTab();
      case 'zap':
        return renderZapTab();
      case 'py':
        return renderPyTab();
      case 'bridge':
        return renderBridgeTab();
      case 'credits':
        return renderCreditsTab();
      case 'documents':
        return (
          <View style={styles.tabContent}>
            <View style={styles.documentsHeader}>
              <Text style={styles.documentsTitle}>Documents & Drive</Text>
              <Text style={styles.documentsSubtitle}>Create, share, and collaborate on documents</Text>
            </View>
            <TouchableOpacity
              style={styles.openDriveButton}
              onPress={() => setShowDriveModal(true)}
            >
              <Ionicons name="folder-open" size={24} color="#FFFFFF" />
              <Text style={styles.openDriveButtonText}>Open Drive</Text>
            </TouchableOpacity>
          </View>
        );
      case 'display':
        return renderDisplayTab();
      case 'showcase':
        return renderShowcaseTab();
      case 'temp':
        return renderTempTab();
      case 'utilities':
        return (
          <View style={styles.tabContent}>
            {React.createElement(require('../components/wallet/UtilitiesTab').default)}
          </View>
        );
      case 'check':
        return (
          <View style={styles.tabContent}>
            <CheckTab
              userId={currentUserId || ''}
              walletAddress={claimingAddress || ''}
              coBalance={coBalance}
              onCheckIn={() => {
                // Refresh balances after check-in
                loadBalances();
              }}
              onCheckOut={() => {
                // Refresh balances after check-out
                loadBalances();
              }}
            />
          </View>
        );
      case 'operator':
        return (
          <View style={styles.tabContent}>
            <OperatorTab walletAddress={claimingAddress || ''} />
          </View>
        );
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
            Connect your wallet to view your Windows - Each Active Sign (Secret Sign) earns 1 PY on each chain, creating a new Window!
          </Text>
          
          <Button
            title="Connect Wallet"
            onPress={() => setShowWalletConnectionModal(true)}
            style={styles.connectWalletButton}
          />
        </View>
      ) : (
        <View>
          <Card title="Your Windows">
            <Text style={styles.windowsDescription}>
              Each transaction (Active Sign) on each chain opens a new Window. Track your progress:
              🔵 Blue = Cardano (ADA) Windows
              🟠 Orange = ERGO (ERG) Windows
              {'\n\n'}1 Active Sign = 1 PY = 1 Window on that chain!
            </Text>
            
            <View style={styles.windowsSplit}>
              <Text style={styles.windowsLabel}>Your Windows (Active Signs):</Text>
              
              {/* Cardano Windows */}
              <View style={[styles.windowsChainItem, { borderLeftColor: '#0047FF' }]}>
                <View style={[styles.windowsChainIndicator, { backgroundColor: '#0047FF' }]}>
                  <Text style={styles.windowsChainLabel}>ADA</Text>
                </View>
                <Text style={styles.windowsValue}>
                  Window {userNativeAssets?.filter(a => a.asset_name === 'PY' && a.chain === 'cardano').length || 0}: {userNativeAssets?.filter(a => a.asset_name === 'PY' && a.chain === 'cardano').length || 0} PY (ADA)
                </Text>
                <Text style={styles.windowsStreak}>
                  🔥 Chain: {userNativeAssets?.filter(a => a.asset_name === 'PY' && a.chain === 'cardano').length || 0}
                </Text>
              </View>
              
              {/* ERGO Windows */}
              <View style={[styles.windowsChainItem, { borderLeftColor: '#FF6B35' }]}>
                <View style={[styles.windowsChainIndicator, { backgroundColor: '#FF6B35' }]}>
                  <Text style={styles.windowsChainLabel}>ERG</Text>
                </View>
                <Text style={styles.windowsValue}>
                  Window {userNativeAssets?.filter(a => a.asset_name === 'PY' && a.chain === 'ergo').length || 0}: {userNativeAssets?.filter(a => a.asset_name === 'PY' && a.chain === 'ergo').length || 0} PY (ERG)
                </Text>
                <Text style={styles.windowsStreak}>
                  🔥 Chain: {userNativeAssets?.filter(a => a.asset_name === 'PY' && a.chain === 'ergo').length || 0}
                </Text>
              </View>
            </View>
            
            <WindowRewardsPanel />
          </Card>
          
          <View style={{ height: 16 }} />
          
          {/* Compact Queue Display */}
          <CompactQueueDisplay currentUserId={currentUserId} />
          
          <View style={{ height: 16 }} />
          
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
        </View>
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
              Stake using your Google, Discord, or Unity account
            </Text>
            
            <View style={styles.oauthButtonsContainer}>
              {OAUTH_PROVIDERS.map((provider) => {
                return (
                  <Button
                    key={provider.id}
                    title={`${provider.displayName} Stake`}
                    onPress={() => handleOAuthStake(provider.id as any)}
                    style={[
                      styles.oauthButton, 
                      { backgroundColor: provider.color }
                    ]}
                  />
                );
              })}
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

  const renderZapTab = () => (
    <View style={styles.tabContent}>
      {!walletConnected ? ( // TODO: Add !ergoWalletConnected when Ergo wallet integration is complete
        <View style={styles.walletConnectionContainer}>
          <Text style={styles.walletConnectionTitle}>Connect Your Wallet</Text>
          <Text style={styles.walletConnectionSubtitle}>
            Connect your Cardano or Ergo wallet to access ZAP-IN liquidity features and earn yield on your tokens.
          </Text>
          
          <Button
            title="Connect Cardano Wallet"
            onPress={() => setShowWalletConnectionModal(true)}
            style={styles.connectWalletButton}
          />
          <View style={{ height: 8 }} />
          <Button
            title="Connect Ergo Wallet"
            onPress={() => {/* TODO: Connect Ergo wallet */}}
            style={styles.connectWalletButton}
          />
        </View>
      ) : (
        <View>
          <Card title="ZAP-IN Liquidity">
            <View style={styles.zapContainer}>
              <Text style={styles.zapDescription}>
                Provide liquidity to earn yield on your tokens. ZAP-IN converts your tokens into liquidity pool positions that earn fees from trading volume.
              </Text>
              
              <View style={styles.zapChainInfo}>
                <Text style={styles.zapChainInfoText}>
                  🟣 Cardano: MinSwap ZAP-IN | 🟠 Ergo: Ergo DEX ZAP-IN
                </Text>
                <Text style={styles.zapChainInfoSubtext}>
                  NO platform fees - only subject to DEX and on-chain fees
                </Text>
              </View>
              
              <View style={styles.zapHighlight}>
                <Text style={styles.zapHighlightText}>
                  ⚡ You can withdraw at ANY TIME - no lock-in period!
                </Text>
                <Text style={styles.zapHighlightText}>
                  💰 NO minimum amounts - only DEX and network fees
                </Text>
              </View>
              
              <Button
                title="ZAP-IN Tokens"
                onPress={() => setShowZapModal(true)}
                style={styles.zapButton}
              />
            </View>
          </Card>

          <View style={{ height: 16 }} />

          <Card title="Your ZAP Positions">
            <ZapPositions 
              walletAddress={claimingAddress || ''}
              // ergoAddress={ergoClaimingAddress} // TODO: Pass Ergo address when available
            />
          </Card>
        </View>
      )}
    </View>
  );

  const renderPyTab = () => (
    <View style={styles.tabContent}>
      <PyBalanceDisplay 
        showDetails={true}
        onClaimPress={() => {
          // Refresh Py balance after claiming
          console.log('Py claimed successfully');
        }}
        onStakePress={() => setShowStakingModal(true)}
      />
      
      <View style={{ height: 16 }} />
      
      {/* PY Chat - 24 hour rewards */}
      <Card title="Rewards (24h)">
        <PYChatTab walletAddress={claimingAddress} />
      </Card>
      
      <View style={{ height: 16 }} />
      
      <Card title="Py System Overview">
        <View style={styles.pyContainer}>
          <Text style={styles.pyDescription}>
            Py tokens are earned through quests, achievements, and staking. When you claim Py tokens, they become PY tokens that can be staked for additional rewards or transferred off-platform.
          </Text>
          
          <View style={styles.pyHighlight}>
            <Text style={styles.pyHighlightText}>
              💎 Py → PY: Claim unclaimed Py tokens to convert them to PY{'\n'}
              🔒 PY Staking: Stake PY tokens to earn additional Py rewards{'\n'}
              🌉 Bridge: Transfer PY tokens to other chains
            </Text>
          </View>
        </View>
      </Card>
    </View>
  );

  // Display tab state
  const [userScreens, setUserScreens] = useState<any[]>([]);
  const [museumWallets, setMuseumWallets] = useState<any[]>([]);
  const [showBrowse, setShowBrowse] = useState(false);
  const [showCreateScreen, setShowCreateScreen] = useState(false);
  const [selectedMuseum, setSelectedMuseum] = useState<string | null>(null);
  const [displayLoading, setDisplayLoading] = useState(true);

  // Load display data when display tab is active
  useEffect(() => {
    if (activeTab === 'display') {
      loadDisplayData();
    }
  }, [activeTab, currentUserId]);

  const loadDisplayData = async () => {
    try {
      setDisplayLoading(true);
      const CustomWidgetScreenService = (await import('../services/CustomWidgetScreenService')).default;
      
      if (currentUserId) {
        const screens = await CustomWidgetScreenService.getUserScreens(currentUserId);
        setUserScreens(screens);
      }
      
      const museums = await CustomWidgetScreenService.getAllMuseumWallets();
      setMuseumWallets(museums);
    } catch (error) {
      console.error('Error loading display data:', error);
    } finally {
      setDisplayLoading(false);
    }
  };

  const handleCreateScreen = () => {
    // Navigate to custom page builder or show create modal
    navigation.navigate('CustomPageBuilder' as any);
  };

  const handleBrowseScreens = () => {
    setShowBrowse(true);
  };

  const renderShowcaseTab = () => {
    const ShowcaseTab = require('../components/customWidgetScreens/ShowcaseTab').default;
    // Showcase only appears when custom widget screens are public or privately shared
    const hasPublicOrSharedScreens = userScreens.some(s => 
      s.visibility === 'public' || 
      s.coSigners.length > 0
    );
    
    if (!hasPublicOrSharedScreens && !userId) {
      return (
        <View style={styles.tabContent}>
          <View style={styles.emptyContainer}>
            <Ionicons name="grid-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>No Showcase Available</Text>
            <Text style={styles.emptySubtext}>
              Showcase only appears when custom widget screens are public or privately shared with you
            </Text>
          </View>
        </View>
      );
    }
    
    return (
      <View style={styles.tabContent}>
        <ShowcaseTab userId={userId} />
      </View>
    );
  };

  const renderTempTab = () => {
    const TempTab = require('../components/customWidgetScreens/TempTab').default;
    // Temp always appears - this is where you can create temp loadouts
    return (
      <View style={styles.tabContent}>
        <TempTab />
      </View>
    );
  };

  const renderDisplayTab = () => {

    if (showBrowse) {
      const CustomWidgetScreenBrowse = require('../components/customWidgetScreens/CustomWidgetScreenBrowse').default;
      return (
        <View style={styles.tabContent}>
          <View style={styles.browseHeader}>
            <TouchableOpacity onPress={() => setShowBrowse(false)}>
              <Ionicons name="arrow-back" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.browseTitle}>Browse Screens</Text>
          </View>
          <CustomWidgetScreenBrowse
            onSelectScreen={(screen) => {
              // Navigate to screen view
              setShowBrowse(false);
            }}
            onCopyScreen={(screen) => {
              loadDisplayData();
              setShowBrowse(false);
            }}
            onCreateNew={handleCreateScreen}
          />
        </View>
      );
    }

    return (
      <View style={styles.tabContent}>
        {/* Header Actions */}
        <View style={styles.displayHeader}>
          <Text style={styles.displayTitle}>Custom Widget Screens</Text>
          <View style={styles.displayActions}>
            <TouchableOpacity
              style={styles.addButton}
              onPress={handleBrowseScreens}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.addButtonText}>Browse</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addButton, { marginLeft: 8, backgroundColor: '#10B981' }]}
              onPress={handleCreateScreen}
            >
              <Ionicons name="create" size={20} color="#FFFFFF" />
              <Text style={styles.addButtonText}>Create</Text>
            </TouchableOpacity>
          </View>
        </View>

        {displayLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3154A5" />
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Museum Wallets Section */}
            {museumWallets.length > 0 && (
              <Card title="Museum Wallets">
                <View style={styles.museumWalletsContainer}>
                  {museumWallets.map((museum) => (
                    <TouchableOpacity
                      key={museum.id}
                      style={styles.museumCard}
                      onPress={() => setSelectedMuseum(museum.id)}
                    >
                      <View style={styles.museumHeader}>
                        <Ionicons name="library" size={24} color="#3154A5" />
                        <View style={styles.museumInfo}>
                          <Text style={styles.museumName}>{museum.name}</Text>
                          {museum.description && (
                            <Text style={styles.museumDescription} numberOfLines={2}>
                              {museum.description}
                            </Text>
                          )}
                          <Text style={styles.museumRooms}>
                            {museum.rooms.length} {museum.rooms.length === 1 ? 'room' : 'rooms'}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </Card>
            )}

            {/* Museum Room Navigation (if museum selected) */}
            {selectedMuseum && (
              <Card title="Museum Rooms">
                {(() => {
                  const museum = museumWallets.find(m => m.id === selectedMuseum);
                  if (!museum) return null;
                  
                  return (
                    <View style={styles.roomsContainer}>
                      {museum.mainHallScreenId && (
                        <TouchableOpacity
                          style={styles.roomCard}
                          onPress={() => {
                            // Navigate to main hall screen
                            console.log('Navigate to main hall:', museum.mainHallScreenId);
                          }}
                        >
                          <Ionicons name="home" size={24} color="#3154A5" />
                          <Text style={styles.roomName}>Main Hall</Text>
                          <Text style={styles.roomDescription}>Overview</Text>
                        </TouchableOpacity>
                      )}
                      {museum.rooms.map((room: any) => (
                        <TouchableOpacity
                          key={room.id}
                          style={styles.roomCard}
                          onPress={() => {
                            // Navigate to room screen
                            console.log('Navigate to room:', room.screenId);
                          }}
                        >
                          <Ionicons name="cube" size={24} color="#3154A5" />
                          <Text style={styles.roomName}>{room.name}</Text>
                          {room.description && (
                            <Text style={styles.roomDescription}>{room.description}</Text>
                          )}
                        </TouchableOpacity>
                      ))}
                    </View>
                  );
                })()}
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => setSelectedMuseum(null)}
                >
                  <Ionicons name="arrow-back" size={16} color="#6B7280" />
                  <Text style={styles.backButtonText}>Back to Museums</Text>
                </TouchableOpacity>
              </Card>
            )}

            {/* Sites Section - Display/Temp/Custom/Web */}
            {(() => {
              const SiteCreationService = require('../services/SiteCreationService').default;
              const siteService = SiteCreationService.getInstance();
              const userSites = currentUserId ? siteService.getUserSites(currentUserId) : [];
              const collabSites = currentUserId ? siteService.getUserCollabSites(currentUserId, true) : [];
              
              if (userSites.length > 0 || collabSites.length > 0) {
                return (
                  <Card title="Your Sites">
                    <View style={styles.sitesContainer}>
                      {/* User Sites */}
                      {userSites.map((site) => (
                        <TouchableOpacity
                          key={site.id}
                          style={styles.siteCard}
                          onPress={() => {
                            Linking.openURL(site.url);
                          }}
                        >
                          <View style={styles.siteHeader}>
                            <Ionicons 
                              name={site.isAIGenerated ? "sparkles" : "globe"} 
                              size={24} 
                              color={site.isAIGenerated ? "#F59E0B" : "#3154A5"} 
                            />
                            <View style={styles.siteInfo}>
                              <Text style={styles.siteName}>{site.name}</Text>
                              <Text style={styles.siteUrl}>{site.url}</Text>
                              {site.isAIGenerated && (
                                <Text style={styles.aiBadge}>AI Generated</Text>
                              )}
                            </View>
                          </View>
                          <Ionicons name="open-outline" size={20} color="#6B7280" />
                        </TouchableOpacity>
                      ))}
                      
                      {/* Collab Sites */}
                      {collabSites.map((site) => (
                        <TouchableOpacity
                          key={site.id}
                          style={styles.siteCard}
                          onPress={() => {
                            Linking.openURL(site.url);
                          }}
                        >
                          <View style={styles.siteHeader}>
                            <Ionicons name="people" size={24} color="#10B981" />
                            <View style={styles.siteInfo}>
                              <Text style={styles.siteName}>{site.name}</Text>
                              <Text style={styles.siteUrl}>{site.url}</Text>
                              <Text style={styles.collabBadge}>Collab • Trusted</Text>
                            </View>
                          </View>
                          <Ionicons name="open-outline" size={20} color="#6B7280" />
                        </TouchableOpacity>
                      ))}
                    </View>
                  </Card>
                );
              }
              return null;
            })()}

            {/* User's Custom Widget Screens */}
            <Card title="My Custom Widget Screens">
              <View style={styles.screensContainer}>
                {userScreens.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="grid-outline" size={64} color="#D1D5DB" />
                    <Text style={styles.emptyText}>No custom screens yet</Text>
                    <Text style={styles.emptySubtext}>
                      Create your own or browse and copy from others
                    </Text>
                    <TouchableOpacity
                      style={styles.emptyActionButton}
                      onPress={handleBrowseScreens}
                    >
                      <Text style={styles.emptyActionButtonText}>Browse Screens</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  userScreens.map((screen) => (
                    <TouchableOpacity
                      key={screen.id}
                      style={styles.screenCard}
                      onPress={() => {
                        // Navigate to screen view/edit
                        console.log('Navigate to screen:', screen.id);
                      }}
                    >
                      <View style={styles.screenCardHeader}>
                        <View style={styles.screenCardInfo}>
                          <Text style={styles.screenCardName}>{screen.name}</Text>
                          {screen.description && (
                            <Text style={styles.screenCardDescription} numberOfLines={2}>
                              {screen.description}
                            </Text>
                          )}
                          <View style={styles.screenCardMeta}>
                            <View style={styles.screenCardMetaItem}>
                              <Ionicons name="pricetag" size={14} color="#6B7280" />
                              <Text style={styles.screenCardMetaText}>{screen.category}</Text>
                            </View>
                            {screen.visibility === 'public' && (
                              <View style={styles.screenCardMetaItem}>
                                <Ionicons name="globe" size={14} color="#10B981" />
                                <Text style={[styles.screenCardMetaText, { color: '#10B981' }]}>
                                  Public
                                </Text>
                              </View>
                            )}
                            {screen.coSigners.length > 0 && (
                              <View style={styles.screenCardMetaItem}>
                                <Ionicons name="people" size={14} color="#3154A5" />
                                <Text style={styles.screenCardMetaText}>
                                  {screen.coSigners.length} co-signer{screen.coSigners.length !== 1 ? 's' : ''}
                                </Text>
                              </View>
                            )}
                            {screen.trophies.length > 0 && (
                              <View style={styles.screenCardMetaItem}>
                                <Ionicons name="trophy" size={14} color="#F59E0B" />
                                <Text style={[styles.screenCardMetaText, { color: '#F59E0B' }]}>
                                  {screen.trophies.length}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            </Card>
          </ScrollView>
        )}
      </View>
    );
  };

  const renderCreditsTab = () => {
    const KeysTab = require('../components/wallet/KeysTab').default;
    return (
      <View style={styles.tabContent}>
        <KeysTab
          onPurchaseCredits={() => setShowCreditPurchaseModal(true)}
          onViewHistory={() => setShowCreditHistory(true)}
        />
      </View>
    );
  };

  const renderBridgeTab = () => (
    <View style={styles.tabContent}>
      <Card title="Bridge Assets">
        <View style={styles.bridgeContainer}>
          <Text style={styles.bridgeDescription}>
            Bridge your assets between different blockchains. We support stablecoins, cryptocurrencies, gold tokens, and real-world assets from CoinGecko.
          </Text>
          
          <View style={styles.bridgeHighlight}>
            <Text style={styles.bridgeHighlightText}>
              🔗 Cross-chain transfers with one-time addresses{'\n'}
              💵 Support for stablecoins (USDT, USDC, DAI){'\n'}
              🥇 Gold tokens (PAXG, TGOLD){'\n'}
              🏠 Real-world assets (RWA tokens)
            </Text>
          </View>
          
          <Button
            title="Open Bridge"
            onPress={() => setShowBridgeModal(true)}
            style={styles.bridgeButton}
          />
        </View>
      </Card>
    </View>
  );

  // Robinhood tab removed

  // Mock user Py balance
  const userPYBalance = 1250.75;

  // Show welcome message for non-authenticated users
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container}>
      <AppHeader userPYBalance={userPYBalance} title="Wallet" />
        <View style={styles.welcomePrompt}>
          <Text style={styles.welcomeTitle}>Copy (Play): Airdrop CO INDEX Wallet</Text>
          <Text style={styles.welcomeText}>
            Sign in to access your wallet, manage your Py tokens, and track your mining rewards.
          </Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="wallet" size={20} color="#10B981" />
              <Text style={styles.featureText}>Manage your Py tokens</Text>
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
          {liveNowBanner && (
            <Card>
              <View style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="radio" size={18} color="#EF4444" />
                <Text style={{ fontWeight: '700', color: '#111827' }}>Live now</Text>
                <Text style={{ color: '#6B7280' }}>• {liveNowBanner.username}</Text>
              </View>
              <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
                <Text style={{ color: '#111827' }}>{liveNowBanner.title}</Text>
              </View>
            </Card>
          )}
          <InvestmentDisclaimer />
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

      <ZapInModal
        visible={showZapModal}
        onClose={() => setShowZapModal(false)}
        walletAddress={claimingAddress || ''}
        ergoAddress={undefined} // TODO: Add Ergo wallet address when Ergo wallet integration is complete
        userTokens={userTokens}
      />

      {/* Enhanced Drive Modal */}
      <EnhancedDriveModal
        visible={showDriveModal}
        onClose={() => setShowDriveModal(false)}
        onFileSelect={(file) => {
          console.log('File selected:', file);
          setShowDriveModal(false);
        }}
      />

      {/* Py Window Modal */}
      {showPyWindow && pyWindowData && (
        <Modal visible={showPyWindow} transparent animationType="fade" onRequestClose={() => setShowPyWindow(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.pyWindowHeader}>
                <Text style={styles.pyWindowTitle}>🎉 Wallet Influx Summary</Text>
                <Text style={styles.pyWindowSubtitle}>
                  All wallet activity: Donations, Raiding, Loading (Queue), Airdrops, Receives
                </Text>
              </View>
              
              <View style={styles.pyWindowStats}>
                <View style={styles.pyStat}>
                  <Text style={styles.pyStatValue}>{pyWindowData.totalPy.toFixed(2)}</Text>
                  <Text style={styles.pyStatLabel}>Total Py</Text>
                </View>
                <View style={styles.pyStat}>
                  <Text style={styles.pyStatValue}>{pyWindowData.totalCo.toFixed(2)}</Text>
                  <Text style={styles.pyStatLabel}>Total CO</Text>
                </View>
                <View style={styles.pyStat}>
                  <Text style={styles.pyStatValue}>{pyWindowData.totalAda.toFixed(2)}</Text>
                  <Text style={styles.pyStatLabel}>₳ ${pyWindowData.totalAdaDollar.toFixed(2)}</Text>
                </View>
                <View style={styles.pyStat}>
                  <Text style={styles.pyStatValue}>{pyWindowData.totalErg.toFixed(2)}</Text>
                  <Text style={styles.pyStatLabel}>ERG ${pyWindowData.totalErgDollar.toFixed(2)}</Text>
                </View>
              </View>

              {/* Influx Breakdown by Type */}
              {pyWindowData.influxByType && (
                <View style={styles.influxBreakdown}>
                  <Text style={styles.influxBreakdownTitle}>Influx by Type:</Text>
                  <View style={styles.influxTypeGrid}>
                    {pyWindowData.influxByType.donations > 0 && (
                      <View style={styles.influxTypeItem}>
                        <View style={styles.donationSymbolContainer}>
                          <View style={styles.donationSymbolCircle} />
                          <Text style={styles.donationSymbolText}>$</Text>
                        </View>
                        <Text style={styles.influxTypeLabel}>Donations</Text>
                        <Text style={styles.influxTypeValue}>{pyWindowData.influxByType.donations.toFixed(2)} Py</Text>
                      </View>
                    )}
                    {pyWindowData.influxByType.raiding > 0 && (
                      <View style={styles.influxTypeItem}>
                        <Text style={styles.influxTypeLabel}>⚔️ Raiding</Text>
                        <Text style={styles.influxTypeValue}>{pyWindowData.influxByType.raiding.toFixed(2)} Py</Text>
                      </View>
                    )}
                    {pyWindowData.influxByType.loading > 0 && (
                      <View style={styles.influxTypeItem}>
                        <Text style={styles.influxTypeLabel}>⏳ Loading (Queue)</Text>
                        <Text style={styles.influxTypeValue}>{pyWindowData.influxByType.loading.toFixed(2)} Py</Text>
                      </View>
                    )}
                    {pyWindowData.influxByType.airdrops > 0 && (
                      <View style={styles.influxTypeItem}>
                        <Text style={styles.influxTypeLabel}>🎁 Airdrops</Text>
                        <Text style={styles.influxTypeValue}>{pyWindowData.influxByType.airdrops.toFixed(2)} Py</Text>
                      </View>
                    )}
                    {pyWindowData.influxByType.receives > 0 && (
                      <View style={styles.influxTypeItem}>
                        <Text style={styles.influxTypeLabel}>📥 Receives</Text>
                        <Text style={styles.influxTypeValue}>{pyWindowData.influxByType.receives.toFixed(2)} Py</Text>
                      </View>
                    )}
                    {pyWindowData.influxByType.mining > 0 && (
                      <View style={styles.influxTypeItem}>
                        <Text style={styles.influxTypeLabel}>⛏️ Mining</Text>
                        <Text style={styles.influxTypeValue}>{pyWindowData.influxByType.mining.toFixed(2)} Py</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* CO Value Breakdown */}
              {pyWindowData.totalCo > 0 && (
                <View style={styles.coValueBreakdown}>
                  <Text style={styles.coBreakdownLabel}>CO Value:</Text>
                  <Text style={styles.coBreakdownValue}>
                    ${pyWindowData.totalCoAdaDollar.toFixed(2)} (ADA) • ${pyWindowData.totalCoErgDollar.toFixed(2)} (ERG)
                  </Text>
                </View>
              )}

              <View style={styles.pyRewardsList}>
                <Text style={styles.pyRewardsListTitle}>Detailed Transactions:</Text>
                {pyWindowData.rewards.map((reward) => {
                  // Get icon and color based on type
                  const typeConfig = {
                    donation: { icon: '$', useCircle: true, color: '#EC4899' },
                    raiding: { icon: '⚔️', useCircle: false, color: '#F59E0B' },
                    loading: { icon: '⏳', useCircle: false, color: '#3B82F6' },
                    airdrop: { icon: '🎁', useCircle: false, color: '#10B981' },
                    receive: { icon: '📥', useCircle: false, color: '#6366F1' },
                    mining: { icon: '⛏️', useCircle: false, color: '#8B5CF6' },
                    bonus: { icon: '⭐', useCircle: false, color: '#F59E0B' },
                  };
                  const config = typeConfig[reward.type] || typeConfig.mining;
                  
                  return (
                    <View key={reward.id} style={[styles.pyRewardItem, { borderLeftColor: config.color }]}>
                      <View style={styles.pyRewardInfo}>
                        <View style={styles.pyRewardHeader}>
                          {config.useCircle ? (
                            <View style={styles.rewardIconCircleContainer}>
                              <View style={styles.rewardIconCircle} />
                              <Text style={styles.rewardIconCircleText}>{config.icon}</Text>
                            </View>
                          ) : (
                            <Text style={styles.pyRewardIcon}>{config.icon}</Text>
                          )}
                          <Text style={styles.pyRewardToken}>{reward.token}</Text>
                          <Text style={[styles.pyRewardType, { color: config.color }]}>
                            {reward.type.toUpperCase()}
                          </Text>
                        </View>
                        <Text style={styles.pyRewardDescription}>{reward.description}</Text>
                        {reward.source && (
                          <Text style={styles.pyRewardSource}>From: {reward.source}</Text>
                        )}
                      </View>
                      <View style={styles.pyRewardAmounts}>
                        <Text style={styles.pyRewardAmount}>{reward.amount.toFixed(2)} {reward.token}</Text>
                        <Text style={styles.pyRewardAda}>
                          {reward.adaValue.toFixed(2)} ADA ${reward.adaDollar?.toFixed(2) || '0.00'}
                          {reward.ergValue ? ` • ${reward.ergValue.toFixed(2)} ERG $${reward.ergDollar?.toFixed(2) || '0.00'}` : ''}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>

              <TouchableOpacity 
                onPress={() => setShowPyWindow(false)} 
                style={styles.pyWindowButton}
              >
                <Text style={styles.pyWindowButtonText}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* OAuth Connections Modal */}
      <OAuthConnectionsPage
        visible={showOAuthConnectionsModal}
        onClose={() => setShowOAuthConnectionsModal(false)}
      />

      {/* OAuth Management Screen - 3x7 Grid Management */}
      <OAuthManagementScreen
        visible={showOAuthManagement}
        onClose={() => {
          setShowOAuthManagement(false);
          setSelectedOAuthProvider('');
        }}
        oauthProvider={selectedOAuthProvider}
        walletAddress={claimingAddress}
      />

      {/* Wallet Connections Modal */}
      <WalletConnectionsPage
        visible={showWalletConnectionsModal}
        onClose={() => setShowWalletConnectionsModal(false)}
        onWalletChanged={() => setWalletRefreshTrigger(prev => prev + 1)}
      />

      {/* Extended Wallet Selection Modal */}
      <ExtendedWalletSelectionModal
        visible={showExtendedWalletModal}
        onClose={() => setShowExtendedWalletModal(false)}
        onWalletSelected={(walletId: WalletId) => {
          // Open wallet connection page for selected wallet
          setShowExtendedWalletModal(false);
          setShowWalletConnectionsModal(true);
          // TODO: Pre-select the wallet in WalletConnectionsPage
        }}
      />

      {/* Py System Modals */}
      <StakingModal
        visible={showStakingModal}
        onClose={() => setShowStakingModal(false)}
        onStakeComplete={() => {
          console.log('Staking completed successfully');
        }}
      />

      <BridgeModal
        visible={showBridgeModal}
        onClose={() => setShowBridgeModal(false)}
        onBridgeComplete={() => {
          console.log('Bridge transaction completed successfully');
        }}
      />

      {/* CALLERS Credits Modals */}
      <EnhancedCreditPurchaseModal
        visible={showCreditPurchaseModal}
        onClose={() => setShowCreditPurchaseModal(false)}
        onPurchase={(credits, price, method) => {
          console.log(`Purchased ${credits} credits for ${price} using ${method}`);
          setUserCredits(prev => prev + credits);
        }}
        currentCredits={userCredits}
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
  // Off-chain styles
  sectionHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    marginBottom: 8,
  },
  providerName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
    marginLeft: 12,
  },
  providerAction: {
    fontSize: 12,
    color: '#3154A5',
    textDecorationLine: 'underline',
    marginLeft: 12,
  },
  disclaimer: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 16,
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
  // Py Window Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  pyWindowHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  pyWindowTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  pyWindowSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  pyWindowStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    paddingVertical: 16,
    paddingHorizontal: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    gap: 8,
  },
  pyStat: {
    alignItems: 'center',
  },
  pyStatValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  pyStatLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  coValueBreakdown: {
    backgroundColor: '#FFF7ED',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  coBreakdownLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 4,
  },
  coBreakdownValue: {
    fontSize: 16,
    color: '#78350F',
    fontWeight: '600',
  },
  influxBreakdown: {
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  influxBreakdownTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 8,
  },
  influxTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  influxTypeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: '45%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  influxTypeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
    marginRight: 8,
  },
  influxTypeValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B82F6',
  },
  donationSymbolContainer: {
    position: 'relative',
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  donationSymbolCircle: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  donationSymbolText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#3B82F6',
    zIndex: 1,
  },
  rewardIconCircleContainer: {
    position: 'relative',
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  rewardIconCircle: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#EC4899',
  },
  rewardIconCircleText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#EC4899',
    zIndex: 1,
  },
  pyRewardsList: {
    marginBottom: 20,
  },
  pyRewardsListTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  pyRewardItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
  },
  pyRewardInfo: {
    flex: 1,
  },
  pyRewardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  pyRewardIcon: {
    fontSize: 18,
  },
  pyRewardToken: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  pyRewardType: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  pyRewardDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  pyRewardSource: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
    fontStyle: 'italic',
  },
  pyRewardAmounts: {
    alignItems: 'flex-end',
  },
  pyRewardAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  pyRewardAda: {
    fontSize: 14,
    color: '#6B7280',
  },
  pyWindowButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  pyWindowButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  statCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 120,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  // ZAP styles
  zapContainer: {
    padding: 16,
  },
  zapDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  zapButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  zapChainInfo: {
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderRadius: 8,
    marginVertical: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3154A5',
  },
  zapChainInfoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 4,
  },
  zapChainInfoSubtext: {
    fontSize: 12,
    color: '#3B82F6',
  },
  zapHighlight: {
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    marginVertical: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  zapHighlightText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
    textAlign: 'center',
    marginBottom: 4,
  },
  // Py system styles
  pyContainer: {
    padding: 16,
  },
  pyDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  pyHighlight: {
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
    marginVertical: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  pyHighlightText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
    textAlign: 'center',
  },
  // Bridge styles
  bridgeContainer: {
    padding: 16,
  },
  bridgeDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  bridgeHighlight: {
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 8,
    marginVertical: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  bridgeHighlightText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
    textAlign: 'center',
  },
  bridgeButton: {
    backgroundColor: '#10B981',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  documentsHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  documentsTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  documentsSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  openDriveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  openDriveButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  documentsNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  documentsNoteText: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  // CALLERS Credits styles
  creditsContainer: {
    padding: 16,
  },
  creditsDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  creditsHighlight: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#3154A5',
  },
  creditsHighlightText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3154A5',
    textAlign: 'center',
    marginBottom: 4,
  },
  creditsHighlightSubtext: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  freeTierInfo: {
    marginTop: 16,
  },
  freeTierTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  freeTierGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  freeTierItem: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 80,
    flex: 1,
  },
  freeTierService: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 4,
  },
  freeTierLimit: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  // Payment Methods styles
  paymentMethodsInfo: {
    marginTop: 16,
    marginBottom: 16,
  },
  paymentMethodsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  paymentMethodsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  paymentMethodItem: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 80,
    flex: 1,
  },
  paymentMethodIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  paymentMethodName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  paymentMethodNote: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
  },
  windowsDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  windowsSplit: {
    marginTop: 8,
  },
  windowsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  windowsValue: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 16,
    marginBottom: 4,
  },
  windowsChainItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginVertical: 6,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderLeftWidth: 4,
  },
  windowsChainIndicator: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  windowsChainLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  windowsStreak: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F97316',
    marginLeft: 'auto',
    marginTop: 4,
  },
  guildsContainer: {
    padding: 16,
  },
  guildCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  guildHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  guildAvatar: {
    fontSize: 32,
    width: 48,
    height: 48,
    textAlign: 'center',
    lineHeight: 48,
    backgroundColor: '#F3F4F6',
    borderRadius: 24,
  },
  guildInfo: {
    flex: 1,
  },
  guildName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  guildDetails: {
    fontSize: 14,
    color: '#6B7280',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  // Display tab styles
  displayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 8,
  },
  displayTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  displayActions: {
    flexDirection: 'row',
    gap: 8,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  browseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 8,
    gap: 12,
  },
  browseTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  museumWalletsContainer: {
    padding: 16,
  },
  museumCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  museumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  museumInfo: {
    flex: 1,
  },
  museumName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  museumDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  museumRooms: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  roomsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 16,
  },
  roomCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    width: '48%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  roomName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
    marginBottom: 4,
  },
  roomDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginTop: 8,
    gap: 8,
  },
  backButtonText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  screensContainer: {
    padding: 16,
  },
  screenCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  screenCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  screenCardInfo: {
    flex: 1,
  },
  screenCardName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  screenCardDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  screenCardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  screenCardMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  screenCardMetaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  sitesContainer: {
    gap: 12,
  },
  siteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  siteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  siteInfo: {
    flex: 1,
  },
  siteName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  siteUrl: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  aiBadge: {
    fontSize: 10,
    fontWeight: '600',
    color: '#F59E0B',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  collabBadge: {
    fontSize: 10,
    fontWeight: '600',
    color: '#10B981',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  emptyActionButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  emptyActionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default WalletScreen;