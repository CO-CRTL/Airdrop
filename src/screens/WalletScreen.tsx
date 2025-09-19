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
import { StackNavigationProp } from '@react-navigation/stack';
import { MainTabParamList } from '../navigation/types';
import { getCurrentUser } from 'aws-amplify/auth';
import DynamoDBService from '../services/DynamoDBService';
import AirdropService, { AirdropClaim } from '../services/AirdropService';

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
  const [activeTab, setActiveTab] = useState<'portfolio' | 'airdrop' | 'transact'>('portfolio');
  
  // Wallet action state
  const [walletAction, setWalletAction] = useState<'claim' | 'deposit' | 'settings'>('claim');
  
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
  
  // Available tokens for airdrop
  const availableTokens = [
    { id: 'BTC', name: 'Bitcoin', symbol: 'BTC', icon: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png', color: '#F7931A' },
    { id: 'ADA', name: 'Cardano', symbol: 'ADA', icon: 'https://assets.coingecko.com/coins/images/975/large/cardano.png', color: '#3154A5' },
    { id: 'SNEK', name: 'Snek', symbol: 'SNEK', icon: 'color-palette', color: '#00D4AA' },
    { id: 'USDM', name: 'USDM', symbol: 'USDM', icon: 'https://assets.coingecko.com/coins/images/31719/large/usdm.png', color: '#10B981' },
  ];

  // Get available wallet providers from CardanoBlockchainService
  const [availableWallets, setAvailableWallets] = useState<Array<{id: string, name: string, icon: string, isAvailable: boolean}>>([]);
  
  // Load available wallets on component mount
  useEffect(() => {
    if (isWebPlatform()) {
      const CardanoBlockchainService = require('../services/CardanoBlockchainService').default;
      const wallets = CardanoBlockchainService.getAvailableWallets();
      setAvailableWallets(wallets);
    }
  }, []);

  // Get wallet color based on wallet ID
  const getWalletColor = (walletId: string): string => {
    const colors: {[key: string]: string} = {
      'nami': '#3154A5',
      'eternl': '#10B981',
      'flint': '#F59E0B',
      'gero': '#8B5CF6',
      'typhon': '#EF4444',
      'yoroi': '#3B82F6',
      'vespr': '#06B6D4',
      'lace': '#EC4899',
      'nufi': '#84CC16',
      'begin': '#F97316',
    };
    return colors[walletId] || '#6B7280';
  };

  // Available claimable tokens
  const claimableTokens = [
    // Priority tokens at the top
    { id: 'BTC', name: 'Bitcoin', symbol: 'BTC', amount: 0.025, icon: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png', color: '#F7931A', selected: false },
    { id: 'ETH', name: 'Ethereum', symbol: 'ETH', amount: 1.245, icon: 'https://assets.coingecko.com/coins/images/279/large/ethereum.png', color: '#627EEA', selected: false },
    { id: 'ADA', name: 'Cardano', symbol: 'ADA', amount: 3000.36784, icon: 'https://assets.coingecko.com/coins/images/975/large/cardano.png', color: '#3154A5', selected: false },
    { id: 'SOL', name: 'Solana', symbol: 'SOL', amount: 125.789, icon: 'https://assets.coingecko.com/coins/images/4128/large/solana.png', color: '#9945FF', selected: false },
    { id: 'BNB', name: 'Binance Coin', symbol: 'BNB', amount: 8.567, icon: 'https://assets.coingecko.com/coins/images/825/large/bnb-icon2_2x.png', color: '#F3BA2F', selected: false },
    { id: 'SNEK', name: 'Snek', symbol: 'SNEK', amount: 50000, icon: 'color-palette', color: '#00D4AA', selected: false },
    { id: 'IAG', name: 'Indigo', symbol: 'IAG', amount: 2500, icon: 'fish', color: '#6366F1', selected: false },
    { id: 'USDM', name: 'USDM', symbol: 'USDM', amount: 1500.50, icon: 'https://assets.coingecko.com/coins/images/31719/large/usdm.png', color: '#10B981', selected: false },
    // Other tokens
    { id: 'BBSNEK', name: 'Baby Snek', symbol: 'BBSNEK', amount: 22760, icon: 'fish', color: '#FF69B4', selected: true },
    { id: 'CLAY', name: 'Clay', symbol: 'CLAY', amount: 395.12, icon: 'cube', color: '#8B4513', selected: false },
    { id: 'COPIUM', name: 'Copium', symbol: 'COPIUM', amount: 253405730, icon: 'happy', color: '#FFD700', selected: false },
    { id: 'FREN', name: 'Fren', symbol: 'FREN', amount: 288568, icon: 'people', color: '#32CD32', selected: false },
    { id: 'HOSKY', name: 'Hosky', symbol: 'HOSKY', amount: 10309246, icon: 'paw', color: '#000000', selected: false },
    { id: 'SHARDS', name: 'Shards', symbol: 'SHARDS', amount: 1.766627, icon: 'diamond', color: '#4169E1', selected: false },
    { id: 'SUGR', name: 'Sugar', symbol: 'SUGR', amount: 1112, icon: 'cafe', color: '#FF6347', selected: false },
    { id: 'TALOS', name: 'Talos', symbol: 'TALOS', amount: 78, icon: 'shield', color: '#708090', selected: false },
    { id: 'VIPER', name: 'Viper', symbol: 'VIPER', amount: 61816, icon: 'flash', color: '#FF4500', selected: false },
    { id: 'RUNEV2', name: 'Rune V2', symbol: 'RUNEV2', amount: 15000, icon: 'thunderstorm', color: '#9333EA', selected: false },
  ];
  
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

  // Handle navigation parameters
  useEffect(() => {
    if (route.params) {
      const { activeTab, selectedToken, timeRange } = route.params;
      
      if (activeTab) {
        setActiveTab(activeTab);
      }
      
      if (selectedToken && activeTab === 'airdrop') {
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
      setShowWalletConnectionModal(true);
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
                {/* Wallet Connection Interface */}
                {!walletConnected ? (
                  <View style={styles.walletConnectionContainer}>
                    <Text style={styles.walletConnectionTitle}>Connect Your Wallet</Text>
                    <Text style={styles.walletConnectionSubtitle}>
                      Choose a Cardano wallet to connect and access your portfolio, airdrops, and transactions.
                    </Text>
                    
                    <View style={styles.walletProvidersGrid}>
                      {availableWallets.map((provider) => (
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
                    
                    <Text style={styles.walletConnectionNote}>
                      Don't have a Cardano wallet? Download Nami or Vespr from your browser's extension store.
                    </Text>
                  </View>
                ) : (
                  <>
                    {/* Tab Navigation - only show when wallet is connected */}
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
                        style={[styles.tab, activeTab === 'airdrop' && styles.activeTab]}
                        onPress={() => setActiveTab('airdrop')}
                      >
                        <Text style={[styles.tabText, activeTab === 'airdrop' && styles.activeTabText]}>
                          Airdrop
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.tab, activeTab === 'transact' && styles.activeTab]}
                        onPress={() => setActiveTab('transact')}
                      >
                        <Text style={[styles.tabText, activeTab === 'transact' && styles.activeTabText]}>
                          Transact
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
        
                {/* Tab Content - only show when wallet is connected */}
                {walletConnected && (
                  <>
                    {activeTab === 'portfolio' ? (
                      <View style={styles.tabContent}>
                        <View style={styles.historySection}>
                          <View style={styles.transactionHeader}>
                            <Text style={styles.transactionTitle}>Transaction History</Text>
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
                    ) : activeTab === 'airdrop' ? (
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

                      {/* Confirm Button */}
                      <Button
                        title="Confirm"
                        onPress={handleAirdropConfirm}
                        style={[
                          styles.confirmButton,
                          !isValidConfiguration() && styles.confirmButtonDisabled
                        ]}
                        disabled={!isValidConfiguration()}
                      />
                    </View>
                    ) : (
                      <WebOnlyMessage />
                    )}
                  </View>
                    ) : activeTab === 'transact' ? (
                      <View style={styles.tabContent}>
                        {isWebPlatform() ? (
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

                    {/* Wallet Action Tabs */}
                    <View style={styles.walletActionsContainer}>
                      <TouchableOpacity 
                        style={[styles.walletActionButton, walletAction === 'claim' && styles.activeWalletTab]}
                        onPress={() => setWalletAction('claim')}
                      >
                        <Ionicons 
                          name="gift-outline" 
                          size={24} 
                          color={walletAction === 'claim' ? '#3154A5' : '#6B7280'} 
                        />
                        <Text style={[styles.walletActionText, walletAction === 'claim' && styles.activeWalletText]}>
                          Claim
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.walletActionButton, walletAction === 'deposit' && styles.activeWalletTab]}
                        onPress={() => setWalletAction('deposit')}
                      >
                        <Ionicons 
                          name="add-circle-outline" 
                          size={24} 
                          color={walletAction === 'deposit' ? '#3154A5' : '#6B7280'} 
                        />
                        <Text style={[styles.walletActionText, walletAction === 'deposit' && styles.activeWalletText]}>
                          Deposit
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.walletActionButton, walletAction === 'settings' && styles.activeWalletTab]}
                        onPress={() => setWalletAction('settings')}
                      >
                        <Ionicons 
                          name="settings-outline" 
                          size={24} 
                          color={walletAction === 'settings' ? '#3154A5' : '#6B7280'} 
                        />
                        <Text style={[styles.walletActionText, walletAction === 'settings' && styles.activeWalletText]}>
                          Settings
                        </Text>
                      </TouchableOpacity>
                    </View>
                    
                    {/* Wallet Action Content */}
                    {walletAction === 'claim' && (
                      <View style={styles.claimContainer}>
                        <Text style={styles.burnWarning}>⚠️ WARNING: Transaction Burn Policy</Text>
                        <Text style={styles.featureDescription}>
                          Any transactions made from this wallet will automatically burn 50% of your CO balance. This is a permanent action and cannot be reversed.
                        </Text>

                        {/* Token List */}
                        <ScrollView style={styles.tokenListContainer} showsVerticalScrollIndicator={false}>
                          {claimableTokens.map((token) => (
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
                          ))}
                        </ScrollView>

                        {/* Action Buttons */}
                        <View style={styles.claimButtonContainer}>
                          <TouchableOpacity 
                            style={styles.selectAllButton}
                            onPress={toggleAllClaimTokens}
                          >
                            <Text style={styles.selectAllButtonText}>
                              {areAllTokensSelected() ? 'Deselect all' : 'Select all'}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.claimMainButton}>
                            <Text style={styles.claimMainButtonText}>
                              Claim ~{getSelectedClaimTokensCount() > 0 ? '7,001.235' : '0'}
                            </Text>
                            <View style={styles.cardanoIcon}>
                              <Text style={styles.adaSymbol}>₳</Text>
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    {walletAction === 'deposit' && (
                      <View style={styles.addressContainer}>
                        <Text style={styles.addressLabel}>Connected Wallet</Text>
                        <View style={styles.addressRow}>
                          <Text style={styles.addressValue}>
                            {walletAddress ? `${walletAddress.slice(0, 20)}...${walletAddress.slice(-10)}` : 'Not connected'}
                          </Text>
                          <TouchableOpacity 
                            style={styles.copyButton}
                            onPress={copyWalletAddress}
                          >
                            <Ionicons name="copy-outline" size={16} color="#3154A5" />
                          </TouchableOpacity>
                        </View>
                        
                        {/* QR Code */}
                        <View style={styles.qrContainer}>
                          <Text style={styles.qrLabel}>Scan to receive</Text>
                          <View style={styles.qrCodeWrapper}>
                            <Image 
                              source={{ uri: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(walletAddress || '')}` }}
                              style={styles.qrCode}
                              resizeMode="contain"
                            />
                          </View>
                        </View>
                      </View>
                    )}

                    {walletAction === 'settings' && (
                      <View style={styles.claimContainer}>
                        <Text style={styles.claimTitle}>Wallet Settings</Text>
                        <Text style={styles.featureDescription}>
                          Manage your wallet preferences and security settings.
                        </Text>
                        
                        <View style={styles.settingsContainer}>
                          <TouchableOpacity 
                            style={styles.settingsButton}
                            onPress={() => Alert.alert('Coming Soon', 'This feature will be available soon.')}
                          >
                            <View style={styles.settingsIconContainer}>
                              <Ionicons name="shield-outline" size={24} color="#3154A5" />
                            </View>
                            <View style={styles.settingsInfo}>
                              <Text style={styles.settingsTitle}>Security Settings</Text>
                              <Text style={styles.settingsDescription}>Manage PIN, biometrics, and security preferences</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                          </TouchableOpacity>
                          
                          <TouchableOpacity 
                            style={styles.settingsButton}
                            onPress={() => Alert.alert('Coming Soon', 'This feature will be available soon.')}
                          >
                            <View style={styles.settingsIconContainer}>
                              <Ionicons name="notifications-outline" size={24} color="#3154A5" />
                            </View>
                            <View style={styles.settingsInfo}>
                              <Text style={styles.settingsTitle}>Notifications</Text>
                              <Text style={styles.settingsDescription}>Configure transaction and balance alerts</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                          </TouchableOpacity>
                          
                          <TouchableOpacity 
                            style={styles.settingsButton}
                            onPress={() => Alert.alert('Coming Soon', 'This feature will be available soon.')}
                          >
                            <View style={styles.settingsIconContainer}>
                              <Ionicons name="help-circle-outline" size={24} color="#3154A5" />
                            </View>
                            <View style={styles.settingsInfo}>
                              <Text style={styles.settingsTitle}>Help & Support</Text>
                              <Text style={styles.settingsDescription}>Get help with your wallet and transactions</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                          </>
                        ) : (
                          <WebOnlyMessage />
                        )}
                      </View>
                    ) : null}
                  </>
                )}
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
});

export default WalletScreen; 