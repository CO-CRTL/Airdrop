import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity, 
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
  TextInput
} from 'react-native';
import * as RN from 'react-native';
const Linking = (RN as any).Linking;
const Clipboard = (RN as any).Clipboard;
const Modal = (RN as any).Modal;
const Share = (RN as any).Share;
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ClaimAirdropPanel from '../components/ClaimAirdropPanel';
import WindowRewardsPanel from '../components/WindowRewardsPanel';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainTabParamList } from '../navigation/types';
import { getCurrentUser } from 'aws-amplify/auth';
import DynamoDBService from '../services/DynamoDBService';
import AirdropService, { AirdropClaim } from '../services/AirdropService';
import BlockfrostService, { CardanoNativeAsset } from '../services/BlockfrostService';

import Card from '../components/Card';
import LanguageSelector from '../components/LanguageSelector';
import Button from '../components/Button';
import InputField from '../components/InputField';
import TransactionItem from '../components/TransactionItem';

interface Transaction {
  id: string;
  type: 'mining' | 'referral' | 'gift' | 'purchase';
  amount: number;
  window: number;
  date: Date;
  description: string;
}

interface WindowTransaction {
  window: number;
  amount: number;
  type: 'mining' | 'referral' | 'gift' | 'purchase';
  description: string;
  date: Date;
  isActive: boolean;
}



type NavigationProp = StackNavigationProp<any>;

const WalletScreen: React.FC<{ route?: any }> = ({ route }) => {
  const navigation = useNavigation<NavigationProp>();
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  const [isSharePressed, setIsSharePressed] = useState<boolean>(false);
  
  // PIN input refs
  const pinInputRefs = useRef<(any | null)[]>([null, null, null, null]);
  const [balance, setBalance] = useState<number>(0);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [isWalletConnected, setIsWalletConnected] = useState<boolean>(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [windowTransactions, setWindowTransactions] = useState<WindowTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [claimAmount, setClaimAmount] = useState<string>('');
  const [claimLoading, setClaimLoading] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [claimableAirdrops, setClaimableAirdrops] = useState<AirdropClaim[]>([]);
  const [airdropLoading, setAirdropLoading] = useState<boolean>(false);
  const [expandedWindows, setExpandedWindows] = useState<{[key: number]: boolean}>({});
  
  // Helper function to detect web platform
  const isWebPlatform = () => {
    const platformOS = Platform.OS;
    const hasWindow = typeof window !== 'undefined' && window.location;
    const isWeb = platformOS === 'web' || hasWindow;
    
    // Debug logging
    console.log('Platform detection:', {
      PlatformOS: platformOS,
      hasWindow: hasWindow,
      isWeb: isWeb
    });
    
    return isWeb;
  };
  
  // PIN entry states
  const [showPinEntry, setShowPinEntry] = useState<boolean>(false);
  const [pinValues, setPinValues] = useState<string[]>(['', '', '', '']);
  const [pinLoading, setPinLoading] = useState<boolean>(false);
  
  // Tab state for wallet section
  const [activeTab, setActiveTab] = useState<'portfolio' | 'dispenser' | 'claim'>('portfolio');
  
  // Wallet action state
  const [walletAction, setWalletAction] = useState<'claim' | 'deposit' | 'settings'>('claim');
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<string>('');
  
  // Wallet connection states
  const [showWalletConnectionModal, setShowWalletConnectionModal] = useState<boolean>(false);
  const [walletConnected, setWalletConnected] = useState<boolean>(false);
  const [selectedWalletProvider, setSelectedWalletProvider] = useState<string>('');
  const [walletConnectionLoading, setWalletConnectionLoading] = useState<boolean>(false);
  const [hoveredWallet, setHoveredWallet] = useState<string>('');
  
  // Airdrop states
  const [autoDispenseEnabled, setAutoDispenseEnabled] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedToken, setSelectedToken] = useState<string>('');
  const [airdropQuantity, setAirdropQuantity] = useState<number>(50);
  const [airdropDuration, setAirdropDuration] = useState<number>(1);
  const [customQuantity, setCustomQuantity] = useState<string>('');
  const [customDuration, setCustomDuration] = useState<string>('');
  const [showCustomQuantity, setShowCustomQuantity] = useState<boolean>(false);
  const [showCustomDuration, setShowCustomDuration] = useState<boolean>(false);
  
  // Airdrop confirmation modal states
  const [showWalletModal, setShowWalletModal] = useState<boolean>(false);
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [userWalletAddress, setUserWalletAddress] = useState<string>('');
  const [paymentAddress] = useState<string>('addr1qxy2lwangkj27ul8x9drrz65lmph3ntf8f8a6pk5qm8dmf9k82mfhxllcax8p92f8v3hvqhm7q3mg42j6xkxey8rdacas7sjm5');
  const [timeRemaining, setTimeRemaining] = useState<number>(30 * 60); // 30 minutes in seconds
  
  // Claim states
  const [selectedClaimTokens, setSelectedClaimTokens] = useState<{[key: string]: boolean}>({
    'BBSNEK': true // BBSNEK is selected by default as shown in the image
  });
  
  // Claiming system states
  const [claimingMode, setClaimingMode] = useState<'native' | 'co' | null>(null);
  const [claimingStep, setClaimingStep] = useState<'select' | 'confirm' | 'payment' | 'complete'>('select');
  const [randomAdaAmount, setRandomAdaAmount] = useState<number>(0);
  const [serviceFee, setServiceFee] = useState<number>(1.0); // Fixed 1 ADA service fee
  const [onChainFee, setOnChainFee] = useState<number>(0.17); // Estimated on-chain fee
  const [eutxoRequirement, setEutxoRequirement] = useState<number>(1.0); // ADA for eUTXO requirement
  const [totalAdaRequired, setTotalAdaRequired] = useState<number>(0);
  const [claimingAddress, setClaimingAddress] = useState<string>('');
  const [claimingLoading, setClaimingLoading] = useState<boolean>(false);
  const [claimCondition, setClaimCondition] = useState<'native' | 'native-and-co' | null>(null);
  const [showClaimModal, setShowClaimModal] = useState<boolean>(false);
  
  // Epoch boost states
  const [epochBoostActive, setEpochBoostActive] = useState<boolean>(false);
  const [epochBoostExpires, setEpochBoostExpires] = useState<Date | null>(null);
  const [walletConnectionExpires, setWalletConnectionExpires] = useState<Date | null>(null);
  const [showConnectWalletModal, setShowConnectWalletModal] = useState<boolean>(false);
  
  // Airdrop settlement states
  const [airdropSettlementAddress, setAirdropSettlementAddress] = useState<string>('');
  const [showAirdropSettlementModal, setShowAirdropSettlementModal] = useState<boolean>(false);
  const [airdropSettlementLoading, setAirdropSettlementLoading] = useState<boolean>(false);
  const [selectedAirdropTokens, setSelectedAirdropTokens] = useState<{[key: string]: number}>({});
  
  // Blockfrost API states
  const [userNativeAssets, setUserNativeAssets] = useState<CardanoNativeAsset[]>([]);
  const [topDispensedTokens, setTopDispensedTokens] = useState<CardanoNativeAsset[]>([]);
  const [blockfrostLoading, setBlockfrostLoading] = useState<boolean>(false);
  
  // Available tokens for airdrop
  const availableTokens = [
    { id: 'BTC', name: 'Bitcoin', symbol: 'BTC', icon: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png', color: '#F7931A' },
    { id: 'ADA', name: 'Cardano', symbol: 'ADA', icon: 'https://assets.coingecko.com/coins/images/975/large/cardano.png', color: '#3154A5' },
    { id: 'SNEK', name: 'Snek', symbol: 'SNEK', icon: 'color-palette', color: '#00D4AA' },
    { id: 'USDM', name: 'USDM', symbol: 'USDM', icon: 'https://assets.coingecko.com/coins/images/31719/large/usdm.png', color: '#10B981' },
  ];

  // Get available wallet providers from CardanoBlockchainService
  const [availableWallets, setAvailableWallets] = useState<Array<{id: string, name: string, icon: string, isAvailable: boolean, platform: 'mobile' | 'web' | 'both'}>>([]);
  
  // Load available wallets on component mount
  useEffect(() => {
    const CardanoBlockchainService = require('../services/CardanoBlockchainService').default;
    const wallets = CardanoBlockchainService.getAvailableWallets();
    setAvailableWallets(wallets);
  }, []);

  // Get wallet color based on wallet ID
  const getWalletColor = (walletId: string): string => {
    const colors: {[key: string]: string} = {
      'lace': '#EC4899',
      'vespr': '#06B6D4',
      'flint': '#F59E0B',
      'adalite': '#3B82F6',
      'yoroi': '#3B82F6',
      'exodus': '#7C3AED',
      'eternl': '#10B981',
      'atomic': '#EF4444',
      'nami': '#3154A5',
      'gero': '#8B5CF6',
      'typhon': '#EF4444',
      'nufi': '#84CC16',
      'begin': '#F97316',
    };
    return colors[walletId] || '#6B7280';
  };

  // Organize wallets by platform
  const mobileWallets = availableWallets.filter(wallet => wallet.platform === 'both');
  const desktopWallets = availableWallets.filter(wallet => wallet.platform === 'web');

  // Generate claimable tokens from Blockfrost data
  const getClaimableTokens = () => {
    const blockfrostService = BlockfrostService.getInstance();
    
    // Combine user's native assets and top dispensed tokens
    const allAssets = [...userNativeAssets, ...topDispensedTokens];
    
    // Convert to claimable token format
    return allAssets.map(asset => {
      const decimals = asset.metadata?.decimals || 0;
      const amount = parseFloat(blockfrostService.formatAssetAmount(asset.quantity, decimals));
      
      return {
        id: asset.unit,
        name: blockfrostService.getAssetDisplayName(asset),
        symbol: blockfrostService.getAssetTicker(asset),
        amount: amount,
        icon: blockfrostService.getAssetImage(asset) || 'diamond',
        color: '#3154A5', // Default Cardano color
        selected: false
      };
    });
  };

  const claimableTokens = getClaimableTokens();
  
  // Window constants
  const TOTAL_WINDOWS = 364;
  const ITEMS_PER_PAGE = 20;
  
  // Reward profiles based on spreadsheet
  const REWARD_PROFILES = {
    DEFAULT: 10.0,      // Window 1-9: New user
    BEGINNER: 11.54,    // Window 10-29: Friend introduction
    AVERAGE: 22.5,      // Window 30-49: Average user (estimated)
    ACTIVE: 31.17,      // Window 50-99: Active crypto user
    TOP: 59.4           // Window 100+: Top influencer (mixed with active)
  };

  const loadClaimableAirdrops = async () => {
    try {
      const user = await getCurrentUser();
      if (user) {
        const airdropService = AirdropService.getInstance();
        const airdrops = await airdropService.getUserAirdropClaims(user.username);
        setClaimableAirdrops(airdrops);
      }
    } catch (error) {
      console.error('Error loading claimable airdrops:', error);
    }
  };

  // Generate 364 windows with appropriate reward profiles
  const generateWindowTransactions = (): WindowTransaction[] => {
    const windows: WindowTransaction[] = [];
    const today = new Date();
    
    // CNA names pool for generating airdrop data
    const cnaNames = [
      'AlexCrypto', 'BlockchainBob', 'CardanoCarl', 'DeFiDave', 'EthanETH',
      'FridaFi', 'GenesisGary', 'HashHannah', 'IvanIota', 'JuliaJava',
      'KryptoKev', 'LunaLedger', 'MikeMinswap', 'NinaNFT', 'OliverOracle',
      'PetraPay', 'QuinnQR', 'RyanRPC', 'SarahSnek', 'TonyToken',
      'UmaUTXO', 'VioletValidator', 'WalletWill', 'XavierXRP', 'YaraYield',
      'ZackZero', 'AdaAmbassador', 'BlockBella', 'CoinCarter', 'DigitalDiana'
    ];
    
    for (let i = 1; i <= TOTAL_WINDOWS; i++) {
      // Calculate date (going backwards from today)
      const windowDate = new Date(today);
      windowDate.setDate(today.getDate() - (TOTAL_WINDOWS - i));
      
      // Determine reward amount based on window number
      let rewardAmount: number;
      let profileType: string;
      
      if (i <= 9) {
        rewardAmount = REWARD_PROFILES.DEFAULT;
        profileType = 'Default';
      } else if (i <= 29) {
        rewardAmount = REWARD_PROFILES.BEGINNER;
        profileType = 'Beginner';
      } else if (i <= 49) {
        rewardAmount = REWARD_PROFILES.AVERAGE;
        profileType = 'Average';
      } else if (i <= 99) {
        rewardAmount = REWARD_PROFILES.ACTIVE;
        profileType = 'Active';
      } else {
        // Mix of Top and Active for windows 100+
        const isTopProfile = Math.random() > 0.4; // 60% chance of top profile
        rewardAmount = isTopProfile ? REWARD_PROFILES.TOP : REWARD_PROFILES.ACTIVE;
        profileType = isTopProfile ? 'Top' : 'Active';
      }
      
      // Add some realistic variation (±5%)
      const variation = 0.9 + (Math.random() * 0.2);
      let finalAmount = Math.round((rewardAmount * variation) * 100) / 100;
      
      // Ensure CO rewards never go below 10.0
      finalAmount = Math.max(finalAmount, 10.0);
      
      // Add random third decimal place (0-9)
      const randomThirdDecimal = Math.floor(Math.random() * 10);
      finalAmount = Math.round(finalAmount * 100) / 100 + (randomThirdDecimal / 1000);
      
      // Special case for page 19, window 3 (which is window 347 in our system: 364 - (19-1)*20 - 2 = 347)
      if (i === 347) {
        finalAmount = 10.170;
      }
      
      // Special case for window 2
      if (i === 2) {
        finalAmount = 10.107;
      }
      
      // Generate CNA airdrop data
      const numAirdrops = Math.floor(Math.random() * 5) + 1; // 1-5 airdrops per window
      const cnaAirdrops = [];
      
      for (let j = 0; j < numAirdrops; j++) {
        const randomCNA = cnaNames[Math.floor(Math.random() * cnaNames.length)];
        const randomToken = claimableTokens[Math.floor(Math.random() * claimableTokens.length)];
        const randomAmount = (Math.random() * 1000 + 10).toFixed(2);
        
        cnaAirdrops.push(`${randomCNA}: ${randomAmount} ${randomToken.symbol}`);
      }
      
      const airdropDescription = `CNAs airdropped:\n${cnaAirdrops.join('\n')}`;
      
      windows.push({
        window: i,
        amount: finalAmount,
        type: 'mining',
        description: airdropDescription,
        date: windowDate,
        isActive: true
      });
    }
    
    return windows.reverse(); // Most recent first
  };

  useEffect(() => {
    // Load data immediately
    const loadData = async () => {
      try {
        await loadClaimableAirdrops();
        await loadTopDispensedTokens();
        
        // Generate 364 windows of transaction data
        const generatedWindows = generateWindowTransactions();
        setWindowTransactions(generatedWindows);
        
        // Use consistent balance across all screens (3 decimal places)
        setBalance(15254.382);
        
      } catch (error) {
        console.error('Error loading wallet data:', error);
        // Fallback to placeholder if services fail
        const fallbackWindows = generateWindowTransactions();
        setWindowTransactions(fallbackWindows);
        // Use consistent balance across all screens (3 decimal places)
        setBalance(15254.382);
      }
    };
    
    loadData();
  }, []);

  // Track user id for claim wiring
  useEffect(() => {
    (async () => {
      try {
        const { getCurrentUser } = await import('aws-amplify/auth');
        const user = await getCurrentUser();
        if (user?.username) setCurrentUserId(user.username);
      } catch {}
    })();
  }, []);

  // Load user native assets when wallet is connected
  useEffect(() => {
    if (isWalletConnected && walletAddress) {
      loadUserNativeAssets();
    }
  }, [isWalletConnected, walletAddress]);

  // Handle navigation parameters
  useEffect(() => {
    if (route.params) {
      const { activeTab, selectedToken, timeRange } = route.params;
      
      if (activeTab) {
        setActiveTab(activeTab);
      }
      
      if (selectedToken && activeTab === 'dispenser') {
        // Find the token in available tokens and select it
        const tokenToSelect = availableTokens.find(
          token => token.symbol.toUpperCase() === selectedToken.toUpperCase()
        );
        if (tokenToSelect) {
          setSelectedToken(tokenToSelect.id);
        }
      }
      
      // Note: timeRange could be used to adjust airdrop duration
      // For now, we'll just log it for potential future use
      if (timeRange) {
        console.log('Time range from HomeScreen:', timeRange);
      }
    }
  }, [route.params]);

  const connectWallet = async () => {
    // PIN entry is now the first step - no separate connect step
    // This function is now only called when PIN verification succeeds
  };

  const handlePinChange = (index: number, value: string) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newPinValues = [...pinValues];
      newPinValues[index] = value;
      setPinValues(newPinValues);
      
      // Auto-focus to next input
      if (value && index < 3) {
        pinInputRefs.current[index + 1]?.focus();
      }
      
      // Auto-confirm when all 4 digits are entered
      if (value && index === 3) {
        const completedPin = [...newPinValues];
        if (completedPin.every(pin => pin !== '')) {
          // Use longer delay for Android and pass the completed PIN directly
          const delay = Platform.OS === 'android' ? 300 : 100;
          setTimeout(() => {
            verifyPinAndConnect(completedPin);
          }, delay);
        }
      }
    }
  };

  const handlePinKeyPress = (index: number, key: string) => {
    // Handle backspace to move to previous input
    if (key === 'Backspace' && pinValues[index] === '' && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
  };

  const verifyPinAndConnect = async (providedPin?: string[]) => {
    try {
      setPinLoading(true);
      
      // Use provided PIN values or current state
      const pinToCheck = providedPin || pinValues;
      
      // Check if all PIN fields are filled
      const isComplete = pinToCheck.every(pin => pin !== '');
      if (!isComplete) {
        Alert.alert('Incomplete PIN', 'Please enter all 4 digits of your PIN.');
        return;
      }

      // Simulate PIN verification (any 4 digits work for now)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Simulate wallet connection
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Generate a real wallet address or connect to actual wallet
      const walletAddress = await generateWalletAddress();
      setWalletAddress(walletAddress);
      setIsWalletConnected(true);
      setWalletConnected(true);
      setPinValues(['', '', '', '']); // Reset PIN
    } catch (error) {
      Alert.alert(
        'Connection Failed',
        'Failed to connect wallet. Please try again.'
      );
    } finally {
      setPinLoading(false);
    }
  };

  const clearPinEntry = () => {
    setPinValues(['', '', '', '']);
    // Focus back to first input after clearing
    setTimeout(() => {
      pinInputRefs.current[0]?.focus();
    }, 100);
  };

  const copyWalletAddress = () => {
    Clipboard.setString(walletAddress);
    Alert.alert('Copied!', 'Wallet address copied to clipboard');
  };

  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
  };

  const generateWalletAddress = async (): Promise<string> => {
    try {
      // Generate a Cardano wallet address
      // This is a simplified version - in production, you'd use a proper wallet library
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 15);
      return `addr1q9nxf2m20d3jww4ctr26amxpclkgjfv2742vv829t9e4zdx3hlgsg0k3p2h07vh68wflqwgxg78naf5p7vrteumy6tjqg56dwv${timestamp}${random}`;
    } catch (error) {
      console.error('Error generating wallet address:', error);
      // Fallback address
      return 'addr1q9nxf2m20d3jww4ctr26amxpclkgjfv2742vv829t9e4zdx3hlgsg0k3p2h07vh68wflqwgxg78naf5p7vrteumy6tjqg56dwv';
    }
  };

  const handleShare = async () => {
    if (isWebPlatform()) return;
    try {
      await Share.share(
        { message: "Invite friends and use the refer section to get rewards, capped at 100 people!" },
        { dialogTitle: 'Share Cardano Online' }
      );
    } catch {}
  };

  const disconnectWallet = () => {
    Alert.alert(
      'Disconnect Wallet',
      'Are you sure you want to disconnect your wallet? You will need to re-enter your PIN to reconnect.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Disconnect',
          onPress: () => {
            setWalletAddress('');
            setIsWalletConnected(false);
            setPinValues(['', '', '', '']); // Reset PIN for next connection
            Alert.alert('Wallet Disconnected', 'Your wallet has been successfully disconnected.');
          },
          style: 'destructive'
        }
      ]
    );
  };

  const handleClaim = async () => {
    try {
    const amount = parseFloat(claimAmount);
    if (isNaN(amount) || amount <= 0) {
        Alert.alert('Invalid Amount', 'Please enter a valid amount greater than 0.');
      return;
    }
    
    if (amount > balance) {
        Alert.alert('Insufficient Balance', `Your claim amount (${amount} CO) exceeds your available balance (${balance} CO).`);
      return;
    }
    
      if (!isWalletConnected || !walletAddress) {
        Alert.alert(
          'Wallet Not Connected',
          'Please connect a Cardano wallet first to claim your tokens.',
          [
            {
              text: 'Cancel',
              style: 'cancel'
            },
            {
              text: 'Connect Wallet',
              onPress: connectWallet
            }
          ]
        );
      return;
    }
    
    setClaimLoading(true);
    
      // Simulate claim process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Update balance
      setBalance(prevBalance => {
        const newBalance = prevBalance - amount;
        if (newBalance < 0) throw new Error('Insufficient balance');
        return newBalance;
      });
      
      // Add window transaction
      const newWindowTransaction: WindowTransaction = {
        window: TOTAL_WINDOWS + 1,
        type: 'mining',
        amount,
        date: new Date(),
        description: `Claimed ${amount} CO tokens to wallet`,
        isActive: true
      };
      
      setWindowTransactions(prevTransactions => [newWindowTransaction, ...prevTransactions]);
      setClaimAmount('');
      
      Alert.alert(
        'Claim Successful',
        `You have successfully claimed ${amount} CO tokens to your Cardano wallet.`
      );
    } catch (error) {
      Alert.alert(
        'Claim Failed',
        error instanceof Error ? error.message : 'There was an error processing your claim. Please try again.'
      );
    } finally {
      setClaimLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getTransactionIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'mining':
        return <Ionicons name="hammer" size={24} color="#3154A5" />;
      case 'referral':
        return <Ionicons name="people-outline" size={24} color="#3154A5" />;
      case 'gift':
        return <Ionicons name="gift" size={24} color="#3154A5" />;
      case 'purchase':
        return <Ionicons name="card-outline" size={24} color="#3154A5" />;
      default:
        return <Ionicons name="ellipsis-horizontal-circle" size={24} color="#3154A5" />;
    }
  };

  const getTransactionLabel = (type: Transaction['type']) => {
    switch (type) {
      case 'mining':
        return 'Mining Reward';
      case 'referral':
        return 'Referral Bonus';
      case 'gift':
        return 'Welcome Bonus';
      case 'purchase':
        return 'Profile Upgrade';
      default:
        return 'Transaction';
    }
  };

  const getPaginatedWindows = () => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return windowTransactions.slice(startIndex, endIndex);
  };

  const getTotalPages = () => {
    return Math.ceil(windowTransactions.length / ITEMS_PER_PAGE);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const renderArrowNavigation = () => {
    const totalPages = getTotalPages();
    if (totalPages <= 1) return null;

    return (
      <Text style={styles.pageIndicator}>
        Page {currentPage} of {totalPages}
      </Text>
    );
  };

  const renderPaginationControls = () => {
    const totalPages = getTotalPages();
    if (totalPages <= 1) return null;

    const pageNumbers = [];
    for (let i = 1; i <= totalPages; i++) {
      pageNumbers.push(i);
    }

    return (
      <View style={styles.paginationContainer}>
        <TouchableOpacity
          style={[styles.arrowButton, currentPage === 1 && styles.arrowButtonDisabled]}
          onPress={() => currentPage > 1 && handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          <Ionicons 
            name="chevron-back" 
            size={20} 
            color={currentPage === 1 ? '#D1D5DB' : '#3154A5'} 
          />
        </TouchableOpacity>
        
        {pageNumbers.map(page => (
          <TouchableOpacity
            key={page}
            style={[
              styles.paginationButton,
              currentPage === page && styles.paginationButtonActive
            ]}
            onPress={() => handlePageChange(page)}
          >
            <Text style={[
              styles.paginationText,
              currentPage === page && styles.paginationTextActive
            ]}>
              {page}
            </Text>
          </TouchableOpacity>
        ))}
        
        <TouchableOpacity
          style={[styles.arrowButton, currentPage === totalPages && styles.arrowButtonDisabled]}
          onPress={() => currentPage < totalPages && handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          <Ionicons 
            name="chevron-forward" 
            size={20} 
            color={currentPage === totalPages ? '#D1D5DB' : '#3154A5'} 
          />
        </TouchableOpacity>
      </View>
    );
  };

  const renderWindowTransactions = () => {
    const paginatedWindows = getPaginatedWindows();

    return paginatedWindows.map((windowTx, index) => {
      // Calculate actual window number (364 down to 1, most recent first)
      const actualWindowNumber = TOTAL_WINDOWS - ((currentPage - 1) * ITEMS_PER_PAGE + index);
      
      return (
        <View key={`window-${actualWindowNumber}`} style={styles.windowRow}>
        <View style={styles.windowInfo}>
          <View style={styles.windowHeader}>
              <Text style={styles.windowNumber}>Window {actualWindowNumber}</Text>
            <View style={styles.windowRightSection}>
              <Text style={[
                styles.transactionAmount,
                { color: windowTx.amount >= 0 ? '#10B981' : '#EF4444' }
              ]}>
                  +{windowTx.amount.toFixed(3)} CO
              </Text>
              <TouchableOpacity 
                style={styles.dropdownButton}
                  onPress={() => toggleWindowExpansion(actualWindowNumber)}
              >
                <Ionicons 
                    name={expandedWindows[actualWindowNumber] ? "chevron-down" : "chevron-forward"} 
                  size={16} 
                  color="#6B7280" 
                />
              </TouchableOpacity>
            </View>
            </View>
            {expandedWindows[actualWindowNumber] && (
              <View style={styles.windowDetails}>
                <Text style={styles.windowDescription}>{windowTx.description}</Text>
                <Text style={styles.windowDate}>{formatDate(windowTx.date)}</Text>
              </View>
            )}
          </View>
        </View>
      );
    });
  };

  const toggleWindowExpansion = (windowNumber: number) => {
    setExpandedWindows(prev => ({
      ...prev,
      [windowNumber]: !prev[windowNumber]
    }));
  };

  const getFilteredTokens = () => {
    if (!searchQuery.trim()) {
      return [];
    }
    return availableTokens.filter(token => 
      token.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      token.symbol.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const toggleAutoDispense = () => {
    setAutoDispenseEnabled(prev => !prev);
  };

  const selectToken = (tokenId: string) => {
    // Allow deselection if clicking the same token
    if (selectedToken === tokenId) {
      setSelectedToken('');
    } else {
      setSelectedToken(tokenId);
    }
    setSearchQuery('');
  };

  const toggleClaimToken = (tokenId: string) => {
    setSelectedClaimTokens(prev => ({
      ...prev,
      [tokenId]: !prev[tokenId]
    }));
  };

  const areAllTokensSelected = () => {
    return claimableTokens.every(token => selectedClaimTokens[token.id]);
  };

  const toggleAllClaimTokens = () => {
    if (areAllTokensSelected()) {
      // Deselect all
      setSelectedClaimTokens({});
    } else {
      // Select all
      const allSelected: {[key: string]: boolean} = {};
      claimableTokens.forEach(token => {
        allSelected[token.id] = true;
      });
      setSelectedClaimTokens(allSelected);
    }
  };

  // Airdrop slider functions
  const airdropQuantityValues = [50, 500, 1000, 10000, 50000];
  const airdropDurationValues = [1, 10, 20, 200, 1000];

  const getEffectiveQuantity = () => {
    return showCustomQuantity && customQuantity ? parseInt(customQuantity) || 0 : airdropQuantity;
  };

  const getEffectiveDuration = () => {
    return showCustomDuration && customDuration ? parseInt(customDuration) || 0 : airdropDuration;
  };

  const getAdaPerWindow = () => {
    const quantity = getEffectiveQuantity();
    const duration = getEffectiveDuration();
    return duration > 0 ? quantity / duration : 0;
  };

  const isValidConfiguration = () => {
    return getAdaPerWindow() >= 50 && selectedToken !== '';
  };

  const cycleQuantityValue = () => {
    if (showCustomQuantity) {
      // If already in custom mode, cycle back to first value
      setAirdropQuantity(airdropQuantityValues[0]);
      setShowCustomQuantity(false);
      setCustomQuantity('');
    } else {
      const currentIndex = airdropQuantityValues.indexOf(airdropQuantity);
      if (currentIndex === airdropQuantityValues.length - 1) {
        // At max value, enable custom input
        setShowCustomQuantity(true);
        setCustomQuantity('');
      } else {
        const nextIndex = currentIndex + 1;
        const newQuantity = airdropQuantityValues[nextIndex];
        setAirdropQuantity(newQuantity);
      }
    }
  };

  const cycleDurationValue = () => {
    if (showCustomDuration) {
      // If already in custom mode, cycle back to first value
      setAirdropDuration(airdropDurationValues[0]);
      setShowCustomDuration(false);
      setCustomDuration('');
    } else {
      const currentIndex = airdropDurationValues.indexOf(airdropDuration);
      if (currentIndex === airdropDurationValues.length - 1) {
        // At max value, enable custom input
        setShowCustomDuration(true);
        setCustomDuration('');
      } else {
        const nextIndex = currentIndex + 1;
        const newDuration = airdropDurationValues[nextIndex];
        setAirdropDuration(newDuration);
      }
    }
  };

  const handleCustomQuantityChange = (value: string) => {
    setCustomQuantity(value);
  };

  const handleCustomDurationChange = (value: string) => {
    setCustomDuration(value);
  };

  const getQuantitySliderPosition = () => {
    if (showCustomQuantity) return 1; // Max position for custom
    const index = airdropQuantityValues.indexOf(airdropQuantity);
    return index / (airdropQuantityValues.length - 1);
  };

  const getDurationSliderPosition = () => {
    if (showCustomDuration) return 1; // Max position for custom
    const index = airdropDurationValues.indexOf(airdropDuration);
    return index / (airdropDurationValues.length - 1);
  };

  const getSelectedClaimTokensCount = () => {
    return Object.values(selectedClaimTokens).filter(Boolean).length;
  };

  const formatTokenAmount = (amount: number) => {
    if (amount >= 1000000) {
      return (amount / 1000000).toFixed(1) + 'M';
    } else if (amount >= 1000) {
      return (amount / 1000).toFixed(1) + 'K';
    } else if (amount < 1) {
      return amount.toFixed(6);
    } else {
      return amount.toLocaleString();
    }
  };

  const openURL = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(
          'Unable to Open Link',
          'Cannot open the link. Please check your internet connection.'
        );
      }
    } catch (error) {
      Alert.alert(
        'Error',
        'Failed to open the link. Please try again.'
      );
    }
  };

  // Airdrop confirmation functions
  const handleAirdropConfirm = () => {
    if (isWebPlatform()) {
      if (walletConnected) {
    setShowWalletModal(true);
      } else {
        setShowWalletConnectionModal(true);
      }
    } else {
      // For mobile, show web-only message
      Alert.alert(
        'Web Only Feature',
        'Airdrop configuration is only available on the web version. Please visit our website to configure airdrops.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Visit Website', onPress: () => openURL('https://cardano-online.com') }
        ]
      );
    }
  };

  const handleWalletSubmit = () => {
    if (!userWalletAddress.trim()) {
      Alert.alert('Error', 'Please enter your wallet address');
      return;
    }
    
    // Validate wallet address format (basic validation)
    if (userWalletAddress.length < 50) {
      Alert.alert('Error', 'Please enter a valid Cardano wallet address');
      return;
    }
    
    setShowWalletModal(false);
    setShowPaymentModal(true);
    
    // Start countdown timer
    setTimeRemaining(30 * 60);
  };

  const copyPaymentAddress = () => {
    Clipboard.setString(paymentAddress);
    Alert.alert('Copied!', 'Payment address copied to clipboard');
  };

  const closePaymentModal = () => {
    setShowPaymentModal(false);
    setUserWalletAddress('');
    setTimeRemaining(30 * 60);
  };

  // Wallet connection functions
  const handleWalletConnection = async (providerId: string) => {
    try {
      setWalletConnectionLoading(true);
      setSelectedWalletProvider(providerId);
      
      if (isWebPlatform()) {
        // For web, try to connect to specific Cardano wallet
        const CardanoBlockchainService = (await import('../services/CardanoBlockchainService')).default;
        const wallet = await CardanoBlockchainService.connectWallet(providerId);
        
        if (wallet) {
          setWalletConnected(true);
          setIsWalletConnected(true);
          setWalletAddress(wallet.address);
          setShowWalletConnectionModal(false);
          setSelectedWalletProvider('');
          Alert.alert('Success', `${providerId.charAt(0).toUpperCase() + providerId.slice(1)} wallet connected successfully!`);
        } else {
          Alert.alert('Error', `Failed to connect ${providerId} wallet. Please try again.`);
        }
      } else {
        // For mobile, show web-only message
        Alert.alert(
          'Web Only Feature',
          'Wallet connection is only available on the web version. Please visit our website to connect your Cardano wallet.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Visit Website', onPress: () => openURL('https://cardano-online.com') }
          ]
        );
        setShowWalletConnectionModal(false);
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      Alert.alert('Error', `Failed to connect ${providerId} wallet: ${error.message || 'Please try again.'}`);
    } finally {
      setWalletConnectionLoading(false);
      setSelectedWalletProvider('');
    }
  };

  const closeWalletConnectionModal = () => {
    setShowWalletConnectionModal(false);
  };

  const formatTimeRemaining = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Generate random fee between 0.01 and 0.2 ADA
  const generateRandomFee = (): number => {
    return Math.random() * (0.2 - 0.01) + 0.01;
  };

  // Calculate total ADA required for claim
  const calculateClaimAdaRequired = (): number => {
    const baseFee = serviceFee + onChainFee + eutxoRequirement;
    return baseFee + randomAdaAmount;
  };

  // Check if epoch boost is active
  const isEpochBoostActive = (): boolean => {
    if (!epochBoostExpires) return false;
    return new Date() < epochBoostExpires;
  };

  // Check if wallet connection is active
  const isWalletConnectionActive = (): boolean => {
    if (!walletConnectionExpires) return false;
    return new Date() < walletConnectionExpires;
  };

  // Get time remaining for epoch boost
  const getEpochBoostTimeRemaining = (): { days: number; hours: number; minutes: number; isActive: boolean } => {
    if (!epochBoostExpires) return { days: 0, hours: 0, minutes: 0, isActive: false };
    
    const now = new Date();
    const diff = epochBoostExpires.getTime() - now.getTime();
    
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, isActive: false };
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return { days, hours, minutes, isActive: true };
  };

  // Get time remaining for wallet connection
  const getWalletConnectionTimeRemaining = (): { days: number; hours: number; minutes: number; isActive: boolean } => {
    if (!walletConnectionExpires) return { days: 0, hours: 0, minutes: 0, isActive: false };
    
    const now = new Date();
    const diff = walletConnectionExpires.getTime() - now.getTime();
    
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, isActive: false };
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return { days, hours, minutes, isActive: true };
  };

  // Claiming system functions
  const calculateAdaRequired = () => {
    const selectedTokens = claimableTokens.filter(token => selectedClaimTokens[token.id]);
    const tokenCount = selectedTokens.length;
    
    // Base calculation: 0.1 ADA per token + service fee + transaction fee
    const baseAdaPerToken = 0.1;
    const transactionFee = 0.2; // Estimated transaction fee
    const totalAda = (tokenCount * baseAdaPerToken) + serviceFee + transactionFee;
    
    setTotalAdaRequired(totalAda);
    return totalAda;
  };

  const handleClaimingModeSelect = (mode: 'native' | 'co') => {
    setClaimingMode(mode);
    setClaimingStep('confirm');
    calculateAdaRequired();
  };

  const handleClaimingConfirm = () => {
    if (claimingMode === 'native') {
      // For native tokens, show CNA claiming options
      setClaimingStep('confirm');
    } else {
      // For CO claiming, proceed to payment
      setClaimingStep('payment');
    }
  };

  // Handle claim condition selection
  const handleClaimConditionSelect = (condition: 'native' | 'native-and-co') => {
    setClaimCondition(condition);
    // Generate random fee when condition is selected
    const randomFee = generateRandomFee();
    setRandomAdaAmount(randomFee);
    setTotalAdaRequired(calculateClaimAdaRequired());
  };

  // Handle wallet address input for claim
  const handleClaimWalletAddressInput = (address: string) => {
    setClaimingAddress(address);
    // Generate random fee when address is entered
    if (claimCondition && randomAdaAmount === 0) {
      const randomFee = generateRandomFee();
      setRandomAdaAmount(randomFee);
      setTotalAdaRequired(calculateClaimAdaRequired());
    }
  };

  // Handle claim process
  const handleClaimProcess = async () => {
    if (!claimingAddress || !claimCondition) return;
    
    setClaimingLoading(true);
    try {
      // Simulate claim process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Trigger epoch boost for current epoch
      const now = new Date();
      const epochEnd = new Date(now.getTime() + (5 * 24 * 60 * 60 * 1000)); // 5 days
      setEpochBoostExpires(epochEnd);
      setEpochBoostActive(true);
      
      setClaimingStep('complete');
    } catch (error) {
      console.error('Claim process failed:', error);
    } finally {
      setClaimingLoading(false);
    }
  };

  // Handle wallet connection
  const handleConnectWallet = async (address: string) => {
    try {
      // Simulate wallet connection
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const now = new Date();
      const connectionEnd = new Date(now.getTime() + (5 * 24 * 60 * 60 * 1000)); // 5 days
      setWalletConnectionExpires(connectionEnd);
      setWalletAddress(address);
      setIsWalletConnected(true);
      setShowConnectWalletModal(false);
      
      // Trigger epoch boost
      setEpochBoostExpires(connectionEnd);
      setEpochBoostActive(true);
    } catch (error) {
      console.error('Wallet connection failed:', error);
    }
  };

  // Handle airdrop settlement
  const handleAirdropSettlement = async () => {
    if (!airdropSettlementAddress) return;
    
    setAirdropSettlementLoading(true);
    try {
      // Simulate settlement process
      await new Promise(resolve => setTimeout(resolve, 2000));
      setShowAirdropSettlementModal(false);
      setAirdropSettlementAddress('');
      setSelectedAirdropTokens({});
    } catch (error) {
      console.error('Airdrop settlement failed:', error);
    } finally {
      setAirdropSettlementLoading(false);
    }
  };

  const handleClaimingPayment = () => {
    setClaimingStep('payment');
  };

  const resetClaimingProcess = () => {
    setClaimingMode(null);
    setClaimingStep('select');
    setClaimingAddress('');
    setClaimingLoading(false);
  };

  // Blockfrost API functions
  const loadUserNativeAssets = async () => {
    if (!walletAddress) return;
    
    try {
      setBlockfrostLoading(true);
      const blockfrostService = BlockfrostService.getInstance();
      const assets = await blockfrostService.getUserNativeAssets(walletAddress);
      setUserNativeAssets(assets);
    } catch (error) {
      console.error('Failed to load user native assets:', error);
    } finally {
      setBlockfrostLoading(false);
    }
  };

  const loadTopDispensedTokens = async () => {
    try {
      setBlockfrostLoading(true);
      const blockfrostService = BlockfrostService.getInstance();
      const tokens = await blockfrostService.getTopDispensedTokens(10);
      setTopDispensedTokens(tokens);
    } catch (error) {
      console.error('Failed to load top dispensed tokens:', error);
    } finally {
      setBlockfrostLoading(false);
    }
  };

  const convertNativeAssetToClaimableToken = (asset: CardanoNativeAsset) => {
    const blockfrostService = BlockfrostService.getInstance();
    const decimals = asset.metadata?.decimals || 0;
    const amount = parseFloat(blockfrostService.formatAssetAmount(asset.quantity, decimals));
    
    return {
      id: asset.unit,
      name: blockfrostService.getAssetDisplayName(asset),
      symbol: blockfrostService.getAssetTicker(asset),
      amount: amount,
      icon: blockfrostService.getAssetImage(asset) || 'diamond',
      color: '#3154A5', // Default Cardano color
      selected: false
    };
  };

  const getClaimableNativeAssets = () => {
    return userNativeAssets.map(convertNativeAssetToClaimableToken);
  };

  // Web only component for mobile users
  const WebOnlyMessage = () => (
    <View style={styles.webOnlyContainer}>
      <View style={styles.webOnlyIconContainer}>
        <Ionicons name="globe-outline" size={48} color="#3154A5" />
      </View>
      <Text style={styles.webOnlyTitle}>Web Only Feature</Text>
      <Text style={styles.webOnlyDescription}>
        This feature is only available on the web version. Please visit our website to connect your Cardano wallet and access advanced features.
      </Text>
      <TouchableOpacity 
        style={styles.webOnlyButton}
        onPress={() => openURL('https://cardano-online.com')}
      >
        <Text style={styles.webOnlyButtonText}>Visit Website</Text>
        <Ionicons name="open-outline" size={16} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.topHeader}>
          <View style={styles.onlineIndicator}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>12,435 Online</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={handleShare}
              onPressIn={() => setIsSharePressed(true)}
              onPressOut={() => setIsSharePressed(false)}
              onMouseEnter={() => setIsSharePressed(true)}
              onMouseLeave={() => setIsSharePressed(false)}
            >
              <Ionicons 
                name={isSharePressed ? 'share-social' : 'share-social-outline'}
                size={36}
                color="#3154A5"
              />
            </TouchableOpacity>
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={handleLanguageChange}
            />
          </View>
        </View>
        <View style={!isWalletConnected ? styles.centerWrap : undefined}>
          <Card>
            <View style={styles.walletContent}>
            {!isWalletConnected ? (
              <View style={styles.pinContainer}>
                <Text style={styles.pinTitle}>Enter Security PIN</Text>
                <Text style={styles.pinSubtitle}>Please enter your 4-digit PIN to access wallet features</Text>
                
                <View style={styles.pinInputContainer}>
                  {pinValues.map((pin, index) => (
                    <TextInput
                      key={index}
                      ref={(ref) => (pinInputRefs.current[index] = ref)}
                      style={styles.pinInput}
                      value={pin}
                      onChangeText={(value) => handlePinChange(index, value)}
                      onKeyPress={({ nativeEvent }) => handlePinKeyPress(index, nativeEvent.key)}
                      keyboardType="numeric"
                      maxLength={1}
                      secureTextEntry
                      textAlign="center"
                      autoFocus={index === 0}
                      selectTextOnFocus
                      // Android-specific improvements
                      autoComplete="off"
                      autoCorrect={false}
                      spellCheck={false}
                      contextMenuHidden={true}
                      // Prevent keyboard prediction issues on Android
                      {...(Platform.OS === 'android' && {
                        textContentType: 'none',
                        returnKeyType: 'next',
                      })}
                    />
                  ))}
                </View>
                
                <View style={styles.pinButtonContainer}>
                <TouchableOpacity 
                    style={styles.pinCancelButton}
                    onPress={clearPinEntry}
                >
                    <Text style={styles.pinCancelText}>Clear</Text>
                </TouchableOpacity>
                  
                <Button
                    title="Verify PIN"
                    onPress={verifyPinAndConnect}
                    loading={pinLoading}
                    disabled={!pinValues.every(pin => pin !== '')}
                    style={styles.pinVerifyButton}
                />
                </View>
                </View>
              ) : (
              <>
                {/* Tab Navigation - always show */}
                <View style={styles.tabContainer}>
          <TouchableOpacity 
                        style={[styles.tab, activeTab === 'portfolio' && styles.activeTab]}
                        onPress={() => setActiveTab('portfolio')}
          >
                        <Text style={[styles.tabText, activeTab === 'portfolio' && styles.activeTabText]}>
                          Portfolio
                    </Text>
          </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.tab, activeTab === 'dispenser' && styles.activeTab]}
                    onPress={() => setActiveTab('dispenser')}
                  >
                    <Text style={[styles.tabText, activeTab === 'dispenser' && styles.activeTabText]}>
                      Dispenser
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                        style={[styles.tab, activeTab === 'claim' && styles.activeTab]}
                        onPress={() => setActiveTab('claim')}
                  >
                        <Text style={[styles.tabText, activeTab === 'claim' && styles.activeTabText]}>
                          Claim
                    </Text>
          </TouchableOpacity>
        </View>
        
                {/* Tab Content - show based on wallet connection status */}
                {activeTab === 'portfolio' ? (
                  isWalletConnected ? (
                    <View style={styles.tabContent}>
                      {/* CO Balance Card */}
                      <View style={styles.balanceCard}>
                        <View style={styles.balanceTextContainer}>
                          <Text style={styles.balanceLabel}>Your CO Balance</Text>
                          <View style={styles.balanceAmountContainer}>
                            <Image 
                              source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                              style={styles.balanceLogo}
                            />
                            <Text style={styles.balanceAmount}>{balance.toFixed(3)}</Text>
                          </View>
                        </View>
                      </View>

                      {/* Portfolio Dashboard */}
                      <View style={styles.portfolioDashboard}>
                        <Text style={styles.portfolioTitle}>Portfolio Dashboard</Text>
                        <Text style={styles.portfolioSubtitle}>Cardano Native Tokens from Circle of Trust</Text>
                        
                        <View style={styles.tokenPortfolioGrid}>
                          {claimableTokens.slice(0, 6).map((token) => (
                            <View key={token.id} style={styles.tokenPortfolioCard}>
                              <View style={[styles.tokenPortfolioIcon, { backgroundColor: `${token.color}20` }]}>
                                {token.icon.startsWith('http') ? (
                                  <Image 
                                    source={{ uri: token.icon }} 
                                    style={styles.tokenPortfolioIconImage}
                                    defaultSource={require('../../assets/icon.png')}
                                  />
                                ) : (
                                  <Ionicons name={token.icon as any} size={24} color={token.color} />
                                )}
                              </View>
                              <Text style={styles.tokenPortfolioSymbol}>{token.symbol}</Text>
                              <Text style={styles.tokenPortfolioAmount}>{formatTokenAmount(token.amount)}</Text>
                              <Text style={styles.tokenPortfolioValue}>
                                ₳{(token.amount * 0.5).toFixed(2)}
                              </Text>
                            </View>
                          ))}
                        </View>
                        
                        <View style={styles.portfolioTotal}>
                          <Text style={styles.portfolioTotalLabel}>Total Portfolio Value</Text>
                          <Text style={styles.portfolioTotalValue}>
                            ₳{claimableTokens.slice(0, 6).reduce((total, token) => total + (token.amount * 0.5), 0).toFixed(2)}
                          </Text>
                        </View>
                      </View>

                      {/* Windows History Section */}
                      <View style={styles.historySection}>
            <View style={styles.transactionHeader}>
              <Text style={styles.transactionTitle}>Mining Windows History</Text>
              <Text style={styles.transactionSubtitle}>Your online activity and rewards earned</Text>
            </View>
            <View style={styles.transactionsContainer}>
              {windowTransactions.length > 0 ? (
                renderWindowTransactions()
              ) : (
                <Text style={styles.emptyText}>No transactions found</Text>
                          )}
                        </View>
                        {renderPaginationControls()}
                      </View>
                    </View>
                  ) : (
                    <View style={styles.tabContent}>
                  <View style={styles.walletConnectionContainer}>
                    <Text style={styles.walletConnectionTitle}>Connect Your Wallet</Text>
                    <Text style={styles.walletConnectionSubtitle}>
                          Connect your Cardano wallet to view your transaction history and portfolio.
                    </Text>
                    
                    {/* Mobile & Desktop Wallets */}
                    {mobileWallets.length > 0 && (
                      <>
                        <Text style={styles.walletSectionTitle}>Mobile & Desktop</Text>
                        <View style={styles.walletProvidersGrid}>
                          {mobileWallets.map((provider) => (
                            <TouchableOpacity
                              key={provider.id}
                              style={[
                                styles.walletProviderCard,
                                !provider.isAvailable && styles.walletProviderCardDisabled,
                                hoveredWallet === provider.id && styles.walletProviderCardHovered
                              ]}
                              onPress={() => provider.isAvailable ? handleWalletConnection(provider.id) : null}
                              disabled={!provider.isAvailable || walletConnectionLoading}
                              onMouseEnter={() => {
                                if (isWebPlatform() && provider.isAvailable && !walletConnectionLoading) {
                                  setHoveredWallet(provider.id);
                                }
                              }}
                              onMouseLeave={() => {
                                if (isWebPlatform()) {
                                  setHoveredWallet('');
                                }
                              }}
                            >
                              <View style={styles.walletProviderCardContent}>
                                <View style={[styles.walletProviderCardIcon, { backgroundColor: `${getWalletColor(provider.id)}15` }]}>
                                  <Ionicons name={provider.icon as any} size={32} color={getWalletColor(provider.id)} />
                                </View>
                                <Text style={styles.walletProviderCardName}>{provider.name}</Text>
                                {walletConnectionLoading && selectedWalletProvider === provider.id ? (
                                  <View style={styles.walletProviderLoading}>
                                    <ActivityIndicator size="small" color={getWalletColor(provider.id)} />
                                    <Text style={styles.walletProviderLoadingText}>Connecting...</Text>
                                  </View>
                                ) : (
                                  <View style={[
                                    styles.walletProviderConnectOverlay,
                                    hoveredWallet === provider.id && styles.walletProviderConnectOverlayVisible
                                  ]}>
                                    <Text style={styles.walletProviderConnectText}>Connect</Text>
                                    <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                                  </View>
                                )}
                              </View>
                              {!provider.isAvailable && (
                                <View style={styles.walletProviderUnavailableOverlay}>
                                  <Ionicons name="close-circle" size={20} color="#EF4444" />
                                  <Text style={styles.walletProviderUnavailableText}>Not Available</Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          ))}
                        </View>
                      </>
                    )}
                    
                    {/* Desktop Only Wallets */}
                    {isWebPlatform() && desktopWallets.length > 0 && (
                      <>
                        <Text style={styles.walletSectionTitle}>Desktop Only</Text>
                        <View style={styles.walletProvidersGrid}>
                          {desktopWallets.map((provider) => (
                            <TouchableOpacity
                              key={provider.id}
                              style={[
                                styles.walletProviderCard,
                                !provider.isAvailable && styles.walletProviderCardDisabled,
                                hoveredWallet === provider.id && styles.walletProviderCardHovered
                              ]}
                              onPress={() => provider.isAvailable ? handleWalletConnection(provider.id) : null}
                              disabled={!provider.isAvailable || walletConnectionLoading}
                              onMouseEnter={() => {
                                if (isWebPlatform() && provider.isAvailable && !walletConnectionLoading) {
                                  setHoveredWallet(provider.id);
                                }
                              }}
                              onMouseLeave={() => {
                                if (isWebPlatform()) {
                                  setHoveredWallet('');
                                }
                              }}
                            >
                              <View style={styles.walletProviderCardContent}>
                                <View style={[styles.walletProviderCardIcon, { backgroundColor: `${getWalletColor(provider.id)}15` }]}>
                                  <Ionicons name={provider.icon as any} size={32} color={getWalletColor(provider.id)} />
                                </View>
                                <Text style={styles.walletProviderCardName}>{provider.name}</Text>
                                {walletConnectionLoading && selectedWalletProvider === provider.id ? (
                                  <View style={styles.walletProviderLoading}>
                                    <ActivityIndicator size="small" color={getWalletColor(provider.id)} />
                                    <Text style={styles.walletProviderLoadingText}>Connecting...</Text>
                                  </View>
                                ) : (
                                  <View style={[
                                    styles.walletProviderConnectOverlay,
                                    hoveredWallet === provider.id && styles.walletProviderConnectOverlayVisible
                                  ]}>
                                    <Text style={styles.walletProviderConnectText}>Connect</Text>
                                    <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                                  </View>
                                )}
                              </View>
                              {!provider.isAvailable && (
                                <View style={styles.walletProviderUnavailableOverlay}>
                                  <Ionicons name="close-circle" size={20} color="#EF4444" />
                                  <Text style={styles.walletProviderUnavailableText}>Not Available</Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          ))}
                        </View>
                      </>
                    )}
                    
                    <Text style={styles.walletConnectionNote}>
                      Don't have a Cardano wallet? Download one from your app store or browser extension store.
                    </Text>
                  </View>
        </View>
                  )
                ) : activeTab === 'dispenser' ? (
                  <View style={styles.tabContent}>
                    {isWebPlatform() ? (
                      <View style={styles.airdropContainer}>
                        <Text style={styles.airdropDescriptionBlock}>
                          Dispense means you're committing to distribute tokens to active CO users starting from the next mining window.
                        </Text>
                      

                      
                      {/* Token Selection */}
                      <View style={styles.tokenSelectionContainer}>
                        <Text style={styles.tokenSelectionTitle}>Select Token for Dispense</Text>
                        
                        {/* Search for Tokens */}
                        <View style={styles.searchContainer}>
                          <TextInput
                            style={styles.searchInput}
                            placeholder="Search tokens..."
                            placeholderTextColor="#9CA3AF"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                          />
                        </View>
                        <Text style={styles.verifiedNote}>
                          <Ionicons name="checkmark-circle" size={16} color="#3154A5" /> Only verified tokens will appear.
                        </Text>
                        
                        {/* Default Token Options - filtered by search */}
                        <View style={styles.defaultTokensList}>
                          {availableTokens
                            .filter(token => 
                              searchQuery.trim() === '' || 
                              token.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              token.symbol.toLowerCase().includes(searchQuery.toLowerCase())
                            )
                            .map((token) => (
                            <TouchableOpacity 
                              key={token.id}
                              style={[
                                styles.defaultTokenOption,
                                selectedToken === token.id && styles.selectedTokenOption
                              ]}
                              onPress={() => selectToken(token.id)}
                            >
                              <View style={styles.tokenOptionLeft}>
                                <View style={[styles.tokenIcon, { backgroundColor: `${token.color}20` }]}>
                                  <Image 
                                    source={{ uri: token.icon }} 
                                    style={styles.tokenIconImage}
                                    defaultSource={require('../../assets/icon.png')}
                                  />
                                </View>
                                <Text style={styles.tokenName}>{token.name} ({token.symbol})</Text>
                              </View>
                              <View style={[
                                styles.tokenCheckbox,
                                selectedToken === token.id && styles.tokenCheckboxSelected
                              ]}>
                                {selectedToken === token.id && (
                                  <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                                )}
                              </View>
                            </TouchableOpacity>
                          ))}
                          {availableTokens
                            .filter(token => 
                              searchQuery.trim() === '' || 
                              token.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              token.symbol.toLowerCase().includes(searchQuery.toLowerCase())
                            ).length === 0 && searchQuery.trim() !== '' && (
                            <Text style={styles.noResultsText}>No tokens found</Text>
                          )}
                        </View>
                      </View>
                      
                      {/* Dispense Configuration */}
                      <View style={styles.configSection}>
                        <Text style={styles.configTitle}>1. Dispense (ADA) quantity</Text>
                        <View style={styles.sliderContainer}>
                          <TouchableOpacity style={styles.sliderTrack} onPress={cycleQuantityValue}>
                            <View style={[styles.sliderFill, { width: `${getQuantitySliderPosition() * 100}%` }]} />
                            <View style={[styles.sliderThumb, { left: `${getQuantitySliderPosition() * 100}%` }]} />
                          </TouchableOpacity>
                          <View style={styles.sliderLabels}>
                            <Text style={styles.sliderLabel}>₳50</Text>
                            <Text style={styles.sliderLabel}>₳500</Text>
                            <Text style={styles.sliderLabel}>₳1K</Text>
                            <Text style={styles.sliderLabel}>₳10K</Text>
                            <Text style={styles.sliderLabel}>₳50K</Text>
                          </View>
                          <View style={styles.customQuantityContainer}>
                            {showCustomQuantity ? (
                              <View style={styles.customInputContainer}>
                                <TextInput
                                  style={styles.customQuantityInput}
                                  value={customQuantity}
                                  onChangeText={handleCustomQuantityChange}
                                  placeholder="Enter amount"
                                  keyboardType="numeric"
                                  placeholderTextColor="#9CA3AF"
                                  autoFocus={true}
                                />
                                <Text style={styles.customInputLabel}>Enter custom amount</Text>
                              </View>
                            ) : (
                              <TouchableOpacity style={styles.customQuantityButton}>
                                <Text style={styles.customQuantityValue}>
                                  {airdropQuantity === 50000 ? 'Custom' : `₳${airdropQuantity.toLocaleString()}`}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                      
                      <View style={styles.configSection}>
                        <Text style={styles.configTitle}>2. Dispense duration (Windows)</Text>
                        <View style={styles.sliderContainer}>
                          <TouchableOpacity style={styles.sliderTrack} onPress={cycleDurationValue}>
                            <View style={[styles.sliderFill, { width: `${getDurationSliderPosition() * 100}%` }]} />
                            <View style={[styles.sliderThumb, { left: `${getDurationSliderPosition() * 100}%` }]} />
                          </TouchableOpacity>
                          <View style={styles.sliderLabels}>
                            <Text style={styles.sliderLabel}>1 W</Text>
                            <Text style={styles.sliderLabel}>10 W</Text>
                            <Text style={styles.sliderLabel}>20 W</Text>
                            <Text style={styles.sliderLabel}>200 W</Text>
                            <Text style={styles.sliderLabel}>1000 W</Text>
                          </View>
                          <View style={styles.customQuantityContainer}>
                            {showCustomDuration ? (
                              <View style={styles.customInputContainer}>
                                <TextInput
                                  style={styles.customQuantityInput}
                                  value={customDuration}
                                  onChangeText={handleCustomDurationChange}
                                  placeholder="Enter windows"
                                  keyboardType="numeric"
                                  placeholderTextColor="#9CA3AF"
                                  autoFocus={true}
                                />
                                <Text style={styles.customInputLabel}>Enter custom windows</Text>
                              </View>
                            ) : (
                              <TouchableOpacity style={styles.customQuantityButton}>
                                <Text style={styles.customQuantityValue}>
                                  {airdropDuration === 1000 ? 'Custom' : `${airdropDuration} Window${airdropDuration > 1 ? 's' : ''}`}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                      
                      {/* Validation Info */}
                      <View style={styles.validationContainer}>
                        <Text style={[
                          styles.validationText,
                          { color: isValidConfiguration() ? '#10B981' : '#EF4444' }
                        ]}>
                          ₳{getAdaPerWindow().toFixed(2)} per window
                          {getAdaPerWindow() < 50 && ' (Minimum ₳50 required)'}
                          {selectedToken === '' && ' • Please select a token'}
                        </Text>
                      </View>

                      {/* Settlement Section */}
                      {isValidConfiguration() && (
                        <View style={styles.settlementSection}>
                          <Text style={styles.settlementTitle}>Settlement Required</Text>
                          <Text style={styles.settlementDescription}>
                            To complete your dispense, you must send the exact token amount and ADA to the settlement address.
                          </Text>
                          
                          <View style={styles.settlementDetails}>
                            <Text style={styles.settlementDetailTitle}>Required Payment:</Text>
                            <View style={styles.settlementDetailRow}>
                              <Text style={styles.settlementDetailLabel}>Token Amount:</Text>
                              <Text style={styles.settlementDetailValue}>
                                {airdropQuantity.toFixed(2)} {availableTokens.find(t => t.id === selectedToken)?.symbol || 'tokens'}
                              </Text>
                            </View>
                            <View style={styles.settlementDetailRow}>
                              <Text style={styles.settlementDetailLabel}>ADA Amount:</Text>
                              <Text style={styles.settlementDetailValue}>
                                {getAdaPerWindow().toFixed(2)} ADA
                              </Text>
                            </View>
                            <View style={styles.settlementDetailRow}>
                              <Text style={styles.settlementDetailLabel}>Duration:</Text>
                              <Text style={styles.settlementDetailValue}>
                                {airdropDuration} window{airdropDuration > 1 ? 's' : ''}
                              </Text>
                            </View>
                          </View>

                          <TouchableOpacity 
                            style={styles.settlementButton}
                            onPress={() => setShowAirdropSettlementModal(true)}
                          >
                            <Text style={styles.settlementButtonText}>Connect Wallet for Settlement</Text>
                            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                    ) : (
                      <WebOnlyMessage />
                    )}
                  </View>
                    ) : activeTab === 'claim' ? (
                      // Claim tab
                      <>
                        {walletAddress && currentUserId ? (
                          <ClaimAirdropPanel userId={currentUserId} userAddress={walletAddress} />
                        ) : (
                          <Text style={{ color: '#666', marginTop: 12 }}>
                            Connect a wallet to build your claim.
                          </Text>
                        )}
                        {currentUserId ? (
                          <div style={{ marginTop: 16 }}>
                            <WindowRewardsPanel userId={currentUserId} onSelectWindow={(id) => setActiveTab('claim')} />
                          </div>
                        ) : null}
                      </>
                  <View style={styles.tabContent}>
                    {isWalletConnected ? (
                      isWebPlatform() ? (
                      <>
                            {/* CO Balance (transact tab only) */}
                    <View style={styles.balanceCard}>
                      <View style={styles.balanceTextContainer}>
                        <Text style={styles.balanceLabel}>Your CO Balance</Text>
                        <View style={styles.balanceAmountContainer}>
                          <Image 
                            source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                            style={styles.balanceLogo}
                          />
                          <Text style={styles.balanceAmount}>{balance.toFixed(3)}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Connect Wallet Section */}
                    <View style={styles.connectWalletCard}>
                      <View style={styles.connectWalletHeader}>
                        <Ionicons name="link" size={24} color="#3154A5" />
                        <Text style={styles.connectWalletTitle}>Connect Wallet</Text>
                      </View>
                      
                      {isWalletConnectionActive() ? (
                        <View style={styles.walletConnectedStatus}>
                          <View style={styles.walletStatusRow}>
                            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                            <Text style={styles.walletStatusText}>Wallet Connected</Text>
                          </View>
                          <Text style={styles.walletAddressText}>{walletAddress}</Text>
                          <Text style={styles.walletTimeText}>
                            Boost active for {getWalletConnectionTimeRemaining().days}d {getWalletConnectionTimeRemaining().hours}h {getWalletConnectionTimeRemaining().minutes}m
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.walletDisconnectedStatus}>
                          <Text style={styles.walletDisconnectedText}>
                            Connect your Cardano wallet to get 100% mining boost for 5 days
                          </Text>
                          <TouchableOpacity 
                            style={styles.connectWalletButton}
                            onPress={() => setShowConnectWalletModal(true)}
                          >
                            <Text style={styles.connectWalletButtonText}>Connect Wallet</Text>
                            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>

                    {/* Claiming System */}
                    {claimingStep === 'select' ? (
                      <View style={styles.claimingSelectionContainer}>
                        <Text style={styles.claimingTitle}>Choose Claiming Method</Text>
                        <Text style={styles.claimingSubtitle}>
                          Select how you want to claim your rewards. Both methods burn 50% of your CO balance.
                        </Text>
                        
                        {/* Wallet Address Input */}
                        <View style={styles.walletAddressInputContainer}>
                          <Text style={styles.walletAddressLabel}>Cardano Wallet Address</Text>
                          <TextInput
                            style={styles.walletAddressInput}
                            placeholder="Enter your Cardano wallet address"
                            value={claimingAddress}
                            onChangeText={handleClaimWalletAddressInput}
                            multiline={false}
                          />
                        </View>

                        {/* Claim Condition Selection */}
                        {claimingAddress && (
                          <View style={styles.claimConditionContainer}>
                            <Text style={styles.claimConditionSectionTitle}>Select Claim Condition</Text>
                            <TouchableOpacity 
                              style={[
                                styles.claimConditionCard,
                                claimCondition === 'native' && styles.claimConditionCardSelected
                              ]}
                              onPress={() => handleClaimConditionSelect('native')}
                            >
                              <View style={styles.claimConditionIcon}>
                                <Ionicons name="diamond-outline" size={24} color="#3154A5" />
                              </View>
                              <View style={styles.claimConditionContent}>
                                <Text style={styles.claimConditionItemTitle}>Cardano Native Assets Only</Text>
                                <Text style={styles.claimConditionDescription}>
                                  Claim only Cardano native assets (CNAs) earned from Circle of Trust
                                </Text>
                                <Text style={styles.claimConditionFee}>
                                  Fee: {totalAdaRequired.toFixed(2)} ADA (1 ADA service + {onChainFee} ADA on-chain + {eutxoRequirement} ADA eUTXO + {randomAdaAmount.toFixed(2)} ADA random)
                                </Text>
                              </View>
                              {claimCondition === 'native' && (
                                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                              )}
                            </TouchableOpacity>
                            
                            <TouchableOpacity 
                              style={[
                                styles.claimConditionCard,
                                claimCondition === 'native-and-co' && styles.claimConditionCardSelected
                              ]}
                              onPress={() => handleClaimConditionSelect('native-and-co')}
                            >
                              <View style={styles.claimConditionIcon}>
                                <Ionicons name="diamond" size={24} color="#8B5CF6" />
                              </View>
                              <View style={styles.claimConditionContent}>
                                <Text style={styles.claimConditionItemTitle}>Native Assets + CO</Text>
                                <Text style={styles.claimConditionDescription}>
                                  Claim both Cardano native assets and CO tokens
                                </Text>
                                <Text style={styles.claimConditionFee}>
                                  Fee: {totalAdaRequired.toFixed(2)} ADA (1 ADA service + {onChainFee} ADA on-chain + {eutxoRequirement} ADA eUTXO + {randomAdaAmount.toFixed(2)} ADA random)
                                </Text>
                              </View>
                              {claimCondition === 'native-and-co' && (
                                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                              )}
                            </TouchableOpacity>
                          </View>
                        )}

                        {/* Proceed Button */}
                        {claimingAddress && claimCondition && (
                          <TouchableOpacity 
                            style={styles.claimProceedButton}
                            onPress={() => setClaimingStep('confirm')}
                          >
                            <Text style={styles.claimProceedButtonText}>Proceed to Confirmation</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ) : claimingStep === 'confirm' ? (
                      <View style={styles.claimingConfirmContainer}>
                        <Text style={styles.claimingTitle}>
                          {claimingMode === 'native' ? 'Claim Native Tokens (CNAs)' : 'Claim CO Tokens'}
                        </Text>

                        {claimingMode === 'native' && (
                          <View style={styles.cnaSelectionContainer}>
                            <Text style={styles.cnaSelectionTitle}>Select CNAs to Claim</Text>
                            {blockfrostLoading ? (
                              <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color="#3154A5" />
                                <Text style={styles.loadingText}>Loading your Cardano native assets...</Text>
                              </View>
                            ) : (
                        <ScrollView style={styles.tokenListContainer} showsVerticalScrollIndicator={false}>
                                {getClaimableNativeAssets().length > 0 ? (
                                  getClaimableNativeAssets().map((token) => (
                            <TouchableOpacity
                              key={token.id}
                              style={styles.claimTokenRow}
                              onPress={() => toggleClaimToken(token.id)}
                            >
                              <View style={styles.claimTokenLeft}>
                                <View style={[styles.claimTokenIcon, { backgroundColor: `${token.color}20` }]}>
                                  {token.icon.startsWith('http') ? (
                                    <Image 
                                      source={{ uri: token.icon }} 
                                      style={styles.claimTokenIconImage}
                                      defaultSource={require('../../assets/icon.png')}
                                    />
                                  ) : (
                                    <Ionicons name={token.icon as any} size={24} color={token.color} />
                                  )}
                                </View>
                                <View style={styles.claimTokenInfo}>
                                  <Text style={styles.claimTokenAmount}>{formatTokenAmount(token.amount)}</Text>
                                  <Text style={styles.claimTokenSymbol}>{token.symbol}</Text>
                                </View>
                              </View>
                              <View style={[
                                styles.claimTokenCheckbox, 
                                selectedClaimTokens[token.id] && styles.claimTokenCheckboxSelected
                              ]}>
                                {selectedClaimTokens[token.id] && (
                                  <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                                )}
                              </View>
                            </TouchableOpacity>
                                  ))
                                ) : (
                                  <View style={styles.emptyAssetsContainer}>
                                    <Ionicons name="diamond-outline" size={48} color="#6B7280" />
                                    <Text style={styles.emptyAssetsTitle}>No Native Assets Found</Text>
                                    <Text style={styles.emptyAssetsDescription}>
                                      You don't have any Cardano native assets to claim. Connect a wallet with native assets or earn them through Circle of Trust.
                                    </Text>
                                  </View>
                                )}
                        </ScrollView>
                            )}
                          </View>
                        )}
                        
                        <View style={styles.claimingSummary}>
                          <Text style={styles.claimingSummaryTitle}>Claiming Summary</Text>
                          <View style={styles.claimingSummaryRow}>
                            <Text style={styles.claimingSummaryLabel}>Method:</Text>
                            <Text style={styles.claimingSummaryValue}>
                              {claimingMode === 'native' ? 'Native Tokens (CNAs)' : 'CO Tokens'}
                            </Text>
                          </View>
                          <View style={styles.claimingSummaryRow}>
                            <Text style={styles.claimingSummaryLabel}>CO Balance Burn:</Text>
                            <Text style={styles.claimingSummaryValue}>50%</Text>
                          </View>
                          <View style={styles.claimingSummaryRow}>
                            <Text style={styles.claimingSummaryLabel}>Service Fee:</Text>
                            <Text style={styles.claimingSummaryValue}>1 ADA</Text>
                          </View>
                          <View style={styles.claimingSummaryRow}>
                            <Text style={styles.claimingSummaryLabel}>Total ADA Required:</Text>
                            <Text style={styles.claimingSummaryValue}>~{totalAdaRequired.toFixed(2)} ADA</Text>
                          </View>
                        </View>
                        
                        <View style={styles.claimingButtonContainer}>
                          <TouchableOpacity 
                            style={styles.claimingBackButton}
                            onPress={resetClaimingProcess}
                          >
                            <Text style={styles.claimingBackButtonText}>Back</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={styles.claimingConfirmButton}
                            onPress={handleClaimingPayment}
                          >
                            <Text style={styles.claimingConfirmButtonText}>Proceed to Payment</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : claimingStep === 'payment' ? (
                      <View style={styles.claimingPaymentContainer}>
                        <Text style={styles.claimingTitle}>Payment Required</Text>
                        <Text style={styles.claimingPaymentDescription}>
                          Send exactly <Text style={styles.claimingPaymentAmount}>{totalAdaRequired.toFixed(2)} ADA</Text> to the address below to complete your claim.
                          </Text>
                        
                        <View style={styles.paymentAddressContainer}>
                          <Text style={styles.paymentAddressLabel}>Payment Address:</Text>
                          <View style={styles.paymentAddressRow}>
                            <Text style={styles.paymentAddressValue}>{paymentAddress}</Text>
                          <TouchableOpacity 
                              style={styles.copyPaymentButton}
                              onPress={copyPaymentAddress}
                          >
                            <Ionicons name="copy-outline" size={16} color="#3154A5" />
                          </TouchableOpacity>
                          </View>
                        </View>
                        
                        <View style={styles.paymentBreakdown}>
                          <Text style={styles.paymentBreakdownTitle}>Payment Breakdown:</Text>
                          <View style={styles.paymentBreakdownRow}>
                            <Text style={styles.paymentBreakdownLabel}>Service Fee:</Text>
                            <Text style={styles.paymentBreakdownValue}>1.00 ADA</Text>
                          </View>
                          <View style={styles.paymentBreakdownRow}>
                            <Text style={styles.paymentBreakdownLabel}>Token Validation:</Text>
                            <Text style={styles.paymentBreakdownValue}>{(totalAdaRequired - serviceFee - 0.2).toFixed(2)} ADA</Text>
                        </View>
                          <View style={styles.paymentBreakdownRow}>
                            <Text style={styles.paymentBreakdownLabel}>Transaction Fee:</Text>
                            <Text style={styles.paymentBreakdownValue}>0.20 ADA</Text>
                      </View>
                          <View style={[styles.paymentBreakdownRow, styles.paymentBreakdownTotal]}>
                            <Text style={styles.paymentBreakdownTotalLabel}>Total:</Text>
                            <Text style={styles.paymentBreakdownTotalValue}>{totalAdaRequired.toFixed(2)} ADA</Text>
                          </View>
                        </View>
                        
                        <View style={styles.claimingButtonContainer}>
                          <TouchableOpacity 
                            style={styles.claimingBackButton}
                            onPress={() => setClaimingStep('confirm')}
                          >
                            <Text style={styles.claimingBackButtonText}>Back</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={styles.claimingCompleteButton}
                            onPress={() => setClaimingStep('complete')}
                          >
                            <Text style={styles.claimingCompleteButtonText}>I've Sent Payment</Text>
                          </TouchableOpacity>
                            </View>
                            </View>
                    ) : (
                      <View style={styles.claimingCompleteContainer}>
                        <View style={styles.claimingCompleteIcon}>
                          <Ionicons name="checkmark-circle" size={64} color="#10B981" />
                        </View>
                        <Text style={styles.claimingCompleteTitle}>Claim Submitted!</Text>
                        <Text style={styles.claimingCompleteDescription}>
                          Your claim has been submitted and is being processed. You will receive your tokens once the payment is confirmed on-chain.
                        </Text>
                        <TouchableOpacity 
                          style={styles.claimingNewClaimButton}
                          onPress={resetClaimingProcess}
                        >
                          <Text style={styles.claimingNewClaimButtonText}>Start New Claim</Text>
                          </TouchableOpacity>
                      </View>
                    )}
                      </>
                    ) : (
                      <WebOnlyMessage />
                    )
                    ) : (
                      <View style={styles.tabContent}>
                        <View style={styles.walletConnectionContainer}>
                          <Text style={styles.walletConnectionTitle}>Connect Your Wallet</Text>
                          <Text style={styles.walletConnectionSubtitle}>
                            Connect your Cardano wallet to access transaction features, claim tokens, and manage your portfolio.
                          </Text>
                          
                          {/* Mobile & Desktop Wallets */}
                          {mobileWallets.length > 0 && (
                            <>
                              <Text style={styles.walletSectionTitle}>Mobile & Desktop</Text>
                              <View style={styles.walletProvidersGrid}>
                                {mobileWallets.map((provider) => (
                          <TouchableOpacity 
                                    key={provider.id}
                                    style={[
                                      styles.walletProviderCard,
                                      !provider.isAvailable && styles.walletProviderCardDisabled,
                                      hoveredWallet === provider.id && styles.walletProviderCardHovered
                                    ]}
                                    onPress={() => provider.isAvailable ? handleWalletConnection(provider.id) : null}
                                    disabled={!provider.isAvailable || walletConnectionLoading}
                                    onMouseEnter={() => {
                                      if (isWebPlatform() && provider.isAvailable && !walletConnectionLoading) {
                                        setHoveredWallet(provider.id);
                                      }
                                    }}
                                    onMouseLeave={() => {
                                      if (isWebPlatform()) {
                                        setHoveredWallet('');
                                      }
                                    }}
                                  >
                                    <View style={styles.walletProviderCardContent}>
                                      <View style={[styles.walletProviderCardIcon, { backgroundColor: `${getWalletColor(provider.id)}15` }]}>
                                        <Ionicons name={provider.icon as any} size={32} color={getWalletColor(provider.id)} />
                            </View>
                                      <Text style={styles.walletProviderCardName}>{provider.name}</Text>
                                      {walletConnectionLoading && selectedWalletProvider === provider.id ? (
                                        <View style={styles.walletProviderLoading}>
                                          <ActivityIndicator size="small" color={getWalletColor(provider.id)} />
                                          <Text style={styles.walletProviderLoadingText}>Connecting...</Text>
                            </View>
                                      ) : (
                                        <View style={[
                                          styles.walletProviderConnectOverlay,
                                          hoveredWallet === provider.id && styles.walletProviderConnectOverlayVisible
                                        ]}>
                                          <Text style={styles.walletProviderConnectText}>Connect</Text>
                                          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                                        </View>
                    )}
                  </View>
                                    {!provider.isAvailable && (
                                      <View style={styles.walletProviderUnavailableOverlay}>
                                        <Ionicons name="close-circle" size={20} color="#EF4444" />
                                        <Text style={styles.walletProviderUnavailableText}>Not Available</Text>
                                      </View>
                                    )}
                          </TouchableOpacity>
                                ))}
                              </View>
                  </>
                )}
                          
                          {/* Desktop Only Wallets */}
                          {isWebPlatform() && desktopWallets.length > 0 && (
                            <>
                              <Text style={styles.walletSectionTitle}>Desktop Only</Text>
                              <View style={styles.walletProvidersGrid}>
                                {desktopWallets.map((provider) => (
                          <TouchableOpacity 
                                    key={provider.id}
                                    style={[
                                      styles.walletProviderCard,
                                      !provider.isAvailable && styles.walletProviderCardDisabled,
                                      hoveredWallet === provider.id && styles.walletProviderCardHovered
                                    ]}
                                    onPress={() => provider.isAvailable ? handleWalletConnection(provider.id) : null}
                                    disabled={!provider.isAvailable || walletConnectionLoading}
                                    onMouseEnter={() => {
                                      if (isWebPlatform() && provider.isAvailable && !walletConnectionLoading) {
                                        setHoveredWallet(provider.id);
                                      }
                                    }}
                                    onMouseLeave={() => {
                                      if (isWebPlatform()) {
                                        setHoveredWallet('');
                                      }
                                    }}
                                  >
                                    <View style={styles.walletProviderCardContent}>
                                      <View style={[styles.walletProviderCardIcon, { backgroundColor: `${getWalletColor(provider.id)}15` }]}>
                                        <Ionicons name={provider.icon as any} size={32} color={getWalletColor(provider.id)} />
                            </View>
                                      <Text style={styles.walletProviderCardName}>{provider.name}</Text>
                                      {walletConnectionLoading && selectedWalletProvider === provider.id ? (
                                        <View style={styles.walletProviderLoading}>
                                          <ActivityIndicator size="small" color={getWalletColor(provider.id)} />
                                          <Text style={styles.walletProviderLoadingText}>Connecting...</Text>
                            </View>
                                      ) : (
                                        <View style={[
                                          styles.walletProviderConnectOverlay,
                                          hoveredWallet === provider.id && styles.walletProviderConnectOverlayVisible
                                        ]}>
                                          <Text style={styles.walletProviderConnectText}>Connect</Text>
                                          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                        </View>
                                      )}
                                    </View>
                                    {!provider.isAvailable && (
                                      <View style={styles.walletProviderUnavailableOverlay}>
                                        <Ionicons name="close-circle" size={20} color="#EF4444" />
                                        <Text style={styles.walletProviderUnavailableText}>Not Available</Text>
                      </View>
                        )}
                                  </TouchableOpacity>
                                ))}
                              </View>
                            </>
                          )}
                          
                          <Text style={styles.walletConnectionNote}>
                            Don't have a Cardano wallet? Download one from your app store or browser extension store.
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                    ) : null}
                        </>
                      )}
            </View>
          </Card>
        </View>
      </ScrollView>

      {/* Wallet Address Input Modal */}
      <Modal
        visible={showWalletModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowWalletModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Enter Your Wallet Address</Text>
            <Text style={styles.modalSubtitle}>
              Please enter the Cardano wallet address where you want to receive the airdrop tokens.
            </Text>
            
            <TextInput
              style={styles.walletAddressInput}
              value={userWalletAddress}
              onChangeText={setUserWalletAddress}
              placeholder="addr1q9nxf2..."
              placeholderTextColor="#9CA3AF"
              multiline={true}
              numberOfLines={3}
              textAlignVertical="top"
            />
            
            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowWalletModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleWalletSubmit}
              >
                <Text style={styles.modalConfirmText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Wallet Connection Modal */}
      <Modal
        visible={showWalletConnectionModal}
        transparent={true}
        animationType="slide"
        onRequestClose={closeWalletConnectionModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Connect Cardano Wallet</Text>
            <Text style={styles.modalSubtitle}>
              {isWebPlatform()
                ? 'Connect your Cardano wallet to access advanced features and manage your tokens.'
                : 'Wallet connection is only available on the web version. Please visit our website to connect your Cardano wallet.'
              }
            </Text>
            
            {isWebPlatform() ? (
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleWalletConnection}
              >
                <Text style={styles.modalConfirmText}>Connect Wallet</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={() => {
                  closeWalletConnectionModal();
                  openURL('https://cardano-online.com');
                }}
              >
                <Text style={styles.modalConfirmText}>Visit Website</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={closeWalletConnectionModal}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Payment Instructions Modal */}
      <Modal
        visible={showPaymentModal}
        transparent={true}
        animationType="slide"
        onRequestClose={closePaymentModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.timerContainer}>
              <Ionicons name="time-outline" size={24} color="#EF4444" />
              <Text style={styles.timerText}>{formatTimeRemaining(timeRemaining)}</Text>
            </View>
            
            <Text style={styles.modalTitle}>Payment Required</Text>
            <Text style={styles.paymentInstructions}>
              You have 30 minutes to send{' '}
              <Text style={styles.highlightText}>₳{getEffectiveQuantity().toLocaleString()}</Text>
              {' '}to the address below:
            </Text>
            
            <View style={styles.addressContainer}>
              <Text style={styles.paymentAddressText}>{paymentAddress}</Text>
              <TouchableOpacity
                style={styles.copyAddressButton}
                onPress={copyPaymentAddress}
              >
                <Ionicons name="copy-outline" size={20} color="#3154A5" />
                <Text style={styles.copyButtonText}>Copy</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.warningContainer}>
              <Ionicons name="warning-outline" size={20} color="#F59E0B" />
              <Text style={styles.warningText}>
                Make sure to send the exact amount from your registered wallet address.
              </Text>
            </View>
            
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={closePaymentModal}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Connect Wallet Modal */}
      <Modal
        visible={showConnectWalletModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowConnectWalletModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Connect Wallet</Text>
            <Text style={styles.modalDescription}>
              Connect your Cardano wallet to gain 100% mining boost for 5 days (1 epoch)
            </Text>
            
            {isWalletConnectionActive() && (
              <View style={styles.connectionStatusContainer}>
                <Text style={styles.connectionStatusText}>
                  Wallet Connected: {walletAddress}
                </Text>
                <Text style={styles.connectionTimeText}>
                  Time remaining: {getWalletConnectionTimeRemaining().days}d {getWalletConnectionTimeRemaining().hours}h {getWalletConnectionTimeRemaining().minutes}m
                </Text>
              </View>
            )}
            
            {!isWalletConnectionActive() && (
              <View style={styles.walletInputContainer}>
                <TextInput
                  style={styles.walletAddressInput}
                  placeholder="Enter your Cardano wallet address"
                  value={walletAddress}
                  onChangeText={setWalletAddress}
                  multiline={false}
                />
                <TouchableOpacity 
                  style={styles.connectWalletButton}
                  onPress={() => handleConnectWallet(walletAddress)}
                >
                  <Text style={styles.connectWalletButtonText}>Connect Wallet</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowConnectWalletModal(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Airdrop Settlement Modal */}
      <Modal
        visible={showAirdropSettlementModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAirdropSettlementModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Airdrop Settlement</Text>
            <Text style={styles.modalDescription}>
              Enter your wallet address to receive settlement instructions
            </Text>
            
            <View style={styles.settlementInputContainer}>
              <TextInput
                style={styles.walletAddressInput}
                placeholder="Enter your Cardano wallet address"
                value={airdropSettlementAddress}
                onChangeText={setAirdropSettlementAddress}
                multiline={false}
              />
              <TouchableOpacity 
                style={styles.settlementConfirmButton}
                onPress={handleAirdropSettlement}
                disabled={!airdropSettlementAddress || airdropSettlementLoading}
              >
                {airdropSettlementLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.settlementConfirmButtonText}>Get Settlement Instructions</Text>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowAirdropSettlementModal(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  scrollContent: {
    flexGrow: 1,
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButton: {
    padding: 12,
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  onlineText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  balanceCard: {
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#3154A5',
    height: 144,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  balanceTextContainer: {
    padding: 24,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  balanceLogo: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  balanceLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 8,
    opacity: 0.9,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  walletContent: {
    padding: 16,
  },
  addressContainer: {
    marginBottom: 16,
  },
  addressLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addressValue: {
    fontSize: 16,
    color: '#333333',
    flex: 1,
  },
  copyButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#EBF5FF',
    marginLeft: 8,
  },
  disconnectButton: {
    alignSelf: 'flex-end',
  },
  disconnectText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '500',
  },
  connectContainer: {
    alignItems: 'center',
    padding: 16,
  },
  connectText: {
    textAlign: 'center',
    marginBottom: 16,
    color: '#6B7280',
  },
  connectButton: {
    minWidth: 200,
  },
  claimContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  claimTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  claimButton: {
    marginTop: 8,
  },
  burnWarning: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
  transactionsContainer: {
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 16,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 24,
  },
  actionButton: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    width: '45%',
  },
  actionText: {
    marginTop: 8,
    fontSize: 12,
    color: '#333333',
  },
  dayGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
  },
  dayHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginRight: 12,
  },
  dayTotal: {
    fontSize: 14,
    color: '#6B7280',
  },
  dayTransactions: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  transactionDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionType: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 2,
  },
  transactionDescription: {
    fontSize: 12,
    color: '#6B7280',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  transactionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
  },
  transactionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  // Portfolio Dashboard styles
  portfolioDashboard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  portfolioTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
    textAlign: 'center',
  },
  portfolioSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  tokenPortfolioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  tokenPortfolioCard: {
    width: '48%',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  tokenPortfolioIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  tokenPortfolioIconImage: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  tokenPortfolioSymbol: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  tokenPortfolioAmount: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  tokenPortfolioValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  portfolioTotal: {
    backgroundColor: '#EBF5FF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3154A5',
  },
  portfolioTotalLabel: {
    fontSize: 14,
    color: '#3154A5',
    marginBottom: 4,
  },
  portfolioTotalValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  paginationButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  paginationButtonActive: {
    // No visual styling for active state
  },
  paginationText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  paginationTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  windowRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  windowInfo: {
    padding: 16,
  },
  windowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  windowNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
  },
  windowRightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownButton: {
    padding: 4,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
  },
  windowDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    lineHeight: 16,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  windowCalculation: {
    fontSize: 11,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  windowDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  windowDetails: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  // PIN entry styles
  pinContainer: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
  },
  pinTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  pinSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  pinInputContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
  },
  pinInput: {
    width: 50,
    height: 50,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
  },
  pinButtonContainer: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
    justifyContent: 'center',
  },
  pinCancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  pinCancelText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  pinVerifyButton: {
    minWidth: 120,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  tab: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  activeTab: {
    backgroundColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  tabContent: {
    padding: 16,
  },
  actionButtonsContainer: {
    marginBottom: 16,
  },
  tabActionButton: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  tabActionText: {
    marginTop: 8,
    fontSize: 12,
    color: '#333333',
  },
  historySection: {
    marginTop: 16,
  },
  walletActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
    marginHorizontal: -16,
  },
  walletActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  activeWalletTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3154A5',
  },
  walletActionText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  activeWalletText: {
    color: '#3154A5',
    fontWeight: 'bold',
  },
  featureDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  qrContainer: {
    alignItems: 'center',
    marginTop: 24,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
  },
  qrLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
    textAlign: 'center',
  },
  qrCodeWrapper: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 16,
  },
  qrCode: {
    width: 200,
    height: 200,
  },
  qrDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  snekServicesContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  snekServicesTitleContainer: {
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  snekServicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  snekServiceButton: {
    width: '48%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  snekServiceText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3154A5',
  },
  arrowNavigationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  arrowButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  arrowButtonDisabled: {
    backgroundColor: '#F9FAFB',
    borderColor: '#F3F4F6',
  },
  pageIndicator: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  airdropContainer: {
    flex: 1,
  },
  airdropTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 16,
  },
  airdropDescriptionBlock: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  airdropDescription: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  airdropDescriptionText: {
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 20,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    backgroundColor: '#10B981',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  checkboxUnchecked: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#333333',
    flex: 1,
    lineHeight: 20,
  },
  tokenSelectionContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  tokenSelectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
    textAlign: 'center',
  },
  defaultTokensList: {
    marginBottom: 20,
  },
  defaultTokenOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  selectedTokenOption: {
    borderColor: '#3154A5',
    backgroundColor: '#EBF5FF',
  },
  tokenOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  tokenCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tokenCheckboxSelected: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  searchContainer: {
    marginBottom: 12,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  verifiedNote: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tokenOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectedToken: {
    borderColor: '#3154A5',
    backgroundColor: '#EBF5FF',
  },
  tokenName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
  },
  tokenIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tokenIconImage: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  configSection: {
    marginBottom: 24,
  },
  configTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  sliderContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  sliderTrack: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    position: 'relative',
    marginBottom: 12,
  },
  sliderFill: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 3,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  sliderThumb: {
    width: 20,
    height: 20,
    backgroundColor: '#3154A5',
    borderRadius: 10,
    position: 'absolute',
    top: -7,
    marginLeft: -10,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sliderLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  customQuantityContainer: {
    alignSelf: 'flex-end',
  },
  customQuantityButton: {
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  customInputContainer: {
    alignItems: 'center',
  },
  customQuantityInput: {
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
    minWidth: 80,
    marginBottom: 4,
  },
  customInputLabel: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
  },
  customQuantityValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  estimationContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  estimationLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  estimationValue: {
    fontSize: 24,
    fontWeight: '600',
    color: '#3B82F6',
    marginBottom: 4,
  },
  estimationPer: {
    fontSize: 12,
    color: '#6B7280',
  },
  confirmButton: {
    backgroundColor: '#3B82F6',
    marginTop: 8,
  },
  confirmButtonDisabled: {
    backgroundColor: '#D1D5DB',
    opacity: 0.6,
  },
  validationContainer: {
    alignItems: 'center',
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  validationText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  tokenSearchResults: {
    marginTop: 12,
  },
  noResultsText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 16,
  },
  selectedTokenContainer: {
    marginTop: 12,
  },
  snekServicesTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#3154A5',
    textAlign: 'center',
  },
  // Claim section styles
  claimSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  claimActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 12,
  },
  historyButton: {
    flex: 1,
    backgroundColor: '#EBF5FF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  historyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
  },
  selectAllButton: {
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  selectAllButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  tokenListContainer: {
    maxHeight: 400,
    marginBottom: 20,
  },
  claimTokenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  claimTokenLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  claimTokenIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  claimTokenIconImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  claimTokenInfo: {
    flex: 1,
  },
  claimTokenAmount: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  claimTokenSymbol: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  claimTokenCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  claimTokenCheckboxSelected: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  claimButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    gap: 12,
  },
  claimMainButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  claimMainButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginRight: 12,
  },
  cardanoIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Ecosystem section styles
  ecosystemContainer: {
    marginTop: 20,
  },
  ecosystemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  ecosystemIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  ecosystemInfo: {
    flex: 1,
  },
  ecosystemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  ecosystemDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 18,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  walletAddressInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
    fontSize: 14,
    color: '#333333',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
    height: 80,
    textAlignVertical: 'top',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalConfirmButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  timerText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#EF4444',
    marginLeft: 8,
  },
  paymentInstructions: {
    fontSize: 16,
    color: '#333333',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  highlightText: {
    fontWeight: '600',
    color: '#3154A5',
  },
  paymentAddressText: {
    fontSize: 14,
    color: '#333333',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  copyAddressButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EBF5FF',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  copyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
    marginLeft: 8,
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFBEB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  warningText: {
    fontSize: 14,
    color: '#D97706',
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
  },
  modalCloseButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  adaSymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
  },
  // Web only message styles
  webOnlyContainer: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    marginVertical: 20,
  },
  webOnlyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  webOnlyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
    textAlign: 'center',
  },
  webOnlyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    maxWidth: 300,
  },
  webOnlyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    gap: 8,
  },
  webOnlyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // Settings section styles
  settingsContainer: {
    marginTop: 20,
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  settingsIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingsInfo: {
    flex: 1,
  },
  settingsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  settingsDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 18,
  },
  // Wallet connection container styles
  walletConnectionContainer: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    marginVertical: 20,
  },
  walletConnectionTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  walletConnectionSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  walletConnectionNote: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    fontStyle: 'italic',
  },
  walletSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
    marginTop: 24,
    textAlign: 'center',
  },
  // Wallet provider grid styles
  walletProvidersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  walletProviderCard: {
    width: 160,
    height: 160,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    position: 'relative',
    overflow: 'hidden',
  },
  walletProviderCardDisabled: {
    backgroundColor: '#F9FAFB',
    borderColor: '#F3F4F6',
    opacity: 0.6,
  },
  walletProviderCardHovered: {
    transform: [{ translateY: -4 }],
    shadowOpacity: 0.15,
    borderColor: '#3154A5',
  },
  walletProviderCardContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    position: 'relative',
  },
  walletProviderCardIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  walletProviderCardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 8,
  },
  walletProviderConnectOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#3154A5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    opacity: 0,
    transform: [{ translateY: 20 }],
  },
  walletProviderConnectOverlayVisible: {
    opacity: 1,
    transform: [{ translateY: 0 }],
  },
  walletProviderLoading: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F3F4F6',
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  walletProviderLoadingText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  walletProviderConnectText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  walletProviderUnavailableOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  walletProviderUnavailableText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#FFFFFF',
    marginTop: 4,
  },
  // Claiming system styles
  claimingSelectionContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  claimingTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 8,
  },
  claimingSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  claimingOptionsContainer: {
    gap: 16,
  },
  claimingOptionCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 24,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  claimingOptionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  claimingOptionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  claimingOptionDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 20,
  },
  claimingOptionBalance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
    textAlign: 'center',
  },
  claimingConfirmContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cnaSelectionContainer: {
    marginBottom: 20,
  },
  cnaSelectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  claimingSummary: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  claimingSummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  claimingSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  claimingSummaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  claimingSummaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  claimingButtonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  claimingBackButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  claimingBackButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  claimingConfirmButton: {
    flex: 2,
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  claimingConfirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  claimingPaymentContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  claimingPaymentDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  claimingPaymentAmount: {
    fontSize: 18,
    fontWeight: '600',
    color: '#3154A5',
  },
  paymentAddressContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  paymentAddressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  paymentAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paymentAddressValue: {
    fontSize: 12,
    color: '#6B7280',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    flex: 1,
    marginRight: 8,
  },
  copyPaymentButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#EBF5FF',
  },
  paymentBreakdown: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  paymentBreakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  paymentBreakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  paymentBreakdownLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  paymentBreakdownValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  paymentBreakdownTotal: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 8,
    marginTop: 8,
  },
  paymentBreakdownTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  paymentBreakdownTotalValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
  },
  claimingCompleteButton: {
    flex: 2,
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  claimingCompleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  claimingCompleteContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    alignItems: 'center',
  },
  claimingCompleteIcon: {
    marginBottom: 20,
  },
  claimingCompleteTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
    textAlign: 'center',
  },
  claimingCompleteDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  claimingNewClaimButton: {
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  claimingNewClaimButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // Loading and empty states
  loadingContainer: {
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
    textAlign: 'center',
  },
  emptyAssetsContainer: {
    alignItems: 'center',
    padding: 32,
  },
  emptyAssetsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyAssetsDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  // New claim system styles
  walletAddressInputContainer: {
    marginBottom: 20,
  },
  walletAddressLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  claimConditionContainer: {
    marginBottom: 20,
  },
  claimConditionSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  claimConditionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  claimConditionCardSelected: {
    borderColor: '#3154A5',
    backgroundColor: '#F0F4FF',
  },
  claimConditionIcon: {
    marginRight: 12,
  },
  claimConditionContent: {
    flex: 1,
  },
  claimConditionItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  claimConditionDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  claimConditionFee: {
    fontSize: 12,
    color: '#8B5CF6',
    fontWeight: '500',
  },
  claimProceedButton: {
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  claimProceedButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Settlement styles
  settlementSection: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  settlementTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  settlementDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  settlementDetails: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  settlementDetailTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  settlementDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  settlementDetailLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  settlementDetailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  settlementButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
  },
  settlementButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Connect wallet styles
  connectWalletCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  connectWalletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  connectWalletTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
  },
  walletConnectedStatus: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 12,
  },
  walletStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  walletStatusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
  walletAddressText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  walletTimeText: {
    fontSize: 12,
    color: '#059669',
  },
  walletDisconnectedStatus: {
    alignItems: 'center',
  },
  walletDisconnectedText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  connectWalletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
  },
  connectWalletButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Modal styles
  connectionStatusContainer: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  connectionStatusText: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
    marginBottom: 4,
  },
  connectionTimeText: {
    fontSize: 12,
    color: '#059669',
  },
  walletInputContainer: {
    marginBottom: 16,
  },
  settlementInputContainer: {
    marginBottom: 16,
  },
  settlementConfirmButton: {
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  settlementConfirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Additional modal styles
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    textAlign: 'center',
  },
});

export default WalletScreen; 