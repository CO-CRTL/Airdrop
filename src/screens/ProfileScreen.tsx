import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  Text,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/UnifiedAuthContext';
import AuthenticationService, { AuthUser } from '../services/AuthenticationService';
import NicknameGenerationService from '../services/NicknameGenerationService';
import SubscriptionService, { Subscription } from '../services/SubscriptionService';
import UserPreferencesService from '../services/UserPreferencesService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import WebVerificationService from '../services/WebVerificationService';
import MiningComponentsService from '../services/MiningComponentsService';

// Import existing modals
import WalletAddressModal from '../components/WalletAddressModal';
import ProfileStatsModal from '../components/ProfileStatsModal';
import SubscriptionPurchaseModal from '../components/SubscriptionPurchaseModal';
import AvatarPickerModal from '../components/AvatarPickerModal';
import DailyRewardsModal from '../components/DailyRewardsModal';
import DiscordConnectionModal from '../components/DiscordConnectionModal';

// Import our new components
import AppHeader from '../components/AppHeader';
import ProfileHeader from '../components/profile/ProfileHeader';
import ADAHandleService from '../services/ADAHandleService';
import ProfileStats from '../components/profile/ProfileStats';
import ADAPanels from '../components/profile/ADAPanels';
import ProfileHighlights from '../components/profile/ProfileHighlights';
import PortfolioService from '../services/PortfolioService';
import { client } from '../aws-config';
import MiningSystemService from '../services/MiningSystemService';
import AirdropService from '../services/AirdropService';
import DiscordService, { DiscordUser, DiscordGuild } from '../services/DiscordService';
import DiscordSection from '../components/profile/DiscordSection';
import SubscriptionSection from '../components/profile/SubscriptionSection';
import WalletSection from '../components/profile/WalletSection';
import SettingsSection from '../components/profile/SettingsSection';
import BondsSection from '../components/profile/BondsSection';
import PrivacySettingsSection from '../components/profile/PrivacySettingsSection';

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const { isAuthenticated } = useAuth();
  // TODO: Get userId from route params when profile viewing is implemented
  const userId = undefined;
  const authService = AuthenticationService.getInstance();
  // AccountDeletionService removed per wallet-only, data-minimization policy
  // WalletGenerationService removed
  const nicknameService = NicknameGenerationService.getInstance();
  const subscriptionService = SubscriptionService.getInstance();
  
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWalletAddress, setShowWalletAddress] = useState(false);
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  // DeleteDataModal removed
  const [showAvatarPickerModal, setShowAvatarPickerModal] = useState(false);
  const [showProfileStatsModal, setShowProfileStatsModal] = useState(false);
  const [showBondsModal, setShowBondsModal] = useState(false);
  const [currentNickname, setCurrentNickname] = useState('');
  const [newNickname, setNewNickname] = useState('');
  const [lastNicknameChangeAt, setLastNicknameChangeAt] = useState<string | null>(null);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [avatarType, setAvatarType] = useState<'picture' | 'nft'>('picture');
  const [nftData, setNftData] = useState<any>(null);
  const [adaHandle, setAdaHandle] = useState<string | null>(null);
  const [circleOfTrust, setCircleOfTrust] = useState<string[]>([]);
  const [bonds, setBonds] = useState<Array<{id: string, name: string, avatar?: string, isOnline?: boolean}>>([]);
  const [blockedBonds, setBlockedBonds] = useState<string[]>([]);
  const [favouriteBonds, setFavouriteBonds] = useState<string[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [profileViews, setProfileViews] = useState<number>(0);
  const [timesClaimed, setTimesClaimed] = useState<number>(0);
  const [totalAdaReward, setTotalAdaReward] = useState<number>(0);
  const [biggestWinAda, setBiggestWinAda] = useState<number>(0);
  const [timeOnline, setTimeOnline] = useState<number>(0); // minutes online today
  const [playsAda, setPlaysAda] = useState<number>(0); // ADA earned from plays
  const [holdingsAda, setHoldingsAda] = useState<number>(0); // ADA currently held
  const [walletViewMode, setWalletViewMode] = useState<'holdings' | 'plays'>('holdings');
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [joinDateIso, setJoinDateIso] = useState<string>(new Date().toISOString());
  
  // Daily rewards modal states
  const [showDailyRewardsModal, setShowDailyRewardsModal] = useState(false);
  const [dailyRewards, setDailyRewards] = useState<Array<{
    id: string;
    token: string;
    amount: number;
    adaValue: number;
    type: 'mining' | 'airdrop' | 'bonus';
    description: string;
  }>>([]);
  const [totalDailyPy, setTotalDailyPy] = useState<number>(0);
  const [totalDailyAda, setTotalDailyAda] = useState<number>(0);
  
  // Discord states
  const [showDiscordModal, setShowDiscordModal] = useState(false);
  const [discordUser, setDiscordUser] = useState<DiscordUser | null>(null);
  const [discordGuilds, setDiscordGuilds] = useState<DiscordGuild[]>([]);
  
  // Settings states
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [miningVerificationMethod, setMiningVerificationMethod] = useState<'online' | 'onchain'>('online');

  useEffect(() => {
    loadUserData();
    loadUserPreferences();
    loadMiningChainStats();
    loadDiscordData();
  }, []);

  const [chainDays, setChainDays] = useState<number>(0);
  const [chainPy, setChainPy] = useState<number>(0);

  const loadMiningChainStats = async () => {
    try {
      // Ensure mining rates are available
      const mining = MiningSystemService;
      const rates = mining.getMiningRates();
      const totalPerDay = mining.calculateTotalMiningRate();
      const days = rates.bonuses.chain.consecutiveDays || 0;
      setChainDays(days);
      setChainPy(totalPerDay * days);
    } catch (e) {
      console.error('Chain stats error', e);
      setChainDays(0);
      setChainPy(0);
    }
  };

  const checkDailyRewards = async () => {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const lastVisitKey = `lastWalletVisit_${user?.userId || 'anonymous'}`;
      const lastVisit = await UserPreferencesService.getInstance().getString(lastVisitKey);
      
      // Show daily rewards if first visit today
      if (lastVisit !== today) {
        await loadDailyRewards();
        setShowDailyRewardsModal(true);
        // Mark today as visited
        await UserPreferencesService.getInstance().setString(lastVisitKey, today);
      }
    } catch (error) {
      console.error('Error checking daily rewards:', error);
    }
  };

  const loadDailyRewards = async () => {
    try {
      if (!user?.userId) return;

      // Get yesterday's data from portfolio service
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      // Get daily breakdown for yesterday
      const dailyBreakdown = await PortfolioService.getDailyBreakdown(user.userId);
      
      // Process rewards from yesterday's data
      const rewards: Array<{
        id: string;
        token: string;
        amount: number;
        adaValue: number;
        type: 'mining' | 'airdrop' | 'bonus';
        description: string;
      }> = [];

      let totalPy = 0;
      let totalAda = 0;

      // Process each day's data
      dailyBreakdown.forEach(day => {
        day.items.forEach(item => {
          if (item.label.toLowerCase().includes('mining') || 
              item.label.toLowerCase().includes('play') || 
              item.label.toLowerCase().includes('earn')) {
            
            // Determine token type and amount
            const isPy = item.label.toLowerCase().includes('py') || 
                        item.label.toLowerCase().includes('mining');
            const token = isPy ? 'Py' : 'CO';
            const amount = Math.abs(item.adaAmount) * (isPy ? 1 : 0.1); // Convert ADA to Py/CO
            
            if (amount > 0) {
              rewards.push({
                id: `${token}_${item.label}_${Date.now()}`,
                token,
                amount,
                adaValue: Math.abs(item.adaAmount),
                type: item.label.toLowerCase().includes('bonus') ? 'bonus' : 
                      item.label.toLowerCase().includes('airdrop') ? 'airdrop' : 'mining',
                description: item.label,
              });

              if (isPy) {
                totalPy += amount;
              }
              totalAda += Math.abs(item.adaAmount);
            }
          }
        });
      });

      // If no rewards found, create a placeholder
      if (rewards.length === 0) {
        rewards.push({
          id: 'no_rewards',
          token: 'Py',
          amount: 0,
          adaValue: 0,
          type: 'mining',
          description: 'No rewards yesterday',
        });
      }

      setDailyRewards(rewards);
      setTotalDailyPy(totalPy);
      setTotalDailyAda(totalAda);
    } catch (error) {
      console.error('Error loading daily rewards:', error);
      // Set empty rewards on error
      setDailyRewards([]);
      setTotalDailyPy(0);
      setTotalDailyAda(0);
    }
  };

  const loadDiscordData = async () => {
    try {
      if (DiscordService.isAuthenticated()) {
        const user = DiscordService.getCurrentUser();
        const guilds = DiscordService.getUserGuilds();
        setDiscordUser(user);
        setDiscordGuilds(guilds);
      }
    } catch (error) {
      console.error('Error loading Discord data:', error);
    }
  };

  const handleDiscordConnected = (user: DiscordUser, guilds: DiscordGuild[]) => {
    setDiscordUser(user);
    setDiscordGuilds(guilds);
    setShowDiscordModal(false);
    Alert.alert('Success', 'Discord account connected successfully!');
  };

  const loadUserPreferences = async () => {
    try {
      const preferencesService = UserPreferencesService.getInstance();
      const [verificationMethod, notifications, darkMode] = await Promise.all([
        preferencesService.getMiningVerificationMethod(),
        preferencesService.getNotificationsEnabled(),
        preferencesService.getDarkModeEnabled(),
      ]);
      
      setMiningVerificationMethod(verificationMethod);
      setNotificationsEnabled(notifications);
      setDarkModeEnabled(darkMode);
    } catch (error) {
      console.error('Error loading user preferences:', error);
    }
  };

  const loadUserData = async () => {
    try {
      const currentUser = await authService.getCurrentAuthUser();
      setUser(currentUser);
      
      // Generate nickname if user has wallet address
      if (currentUser?.walletAddress) {
        const nickname = nicknameService.generateNicknameFromWallet(currentUser.walletAddress);
        setCurrentNickname(nickname);

        // Resolve ADA Handle (best-effort)
        try {
          const handleSvc = ADAHandleService.getInstance();
          const handle = await handleSvc.getFirstHandleForAddress(currentUser.walletAddress);
          if (handle) setAdaHandle(handle);
        } catch {}

        // Calculate time online today (placeholder - replace with real tracking)
        try {
          // For now, estimate based on app usage patterns
          // TODO: Implement proper online time tracking
          const estimatedMinutes = Math.floor(Math.random() * 120) + 30; // 30-150 minutes
          setTimeOnline(estimatedMinutes);
        } catch {}

        // Calculate Plays ADA (earned from mining/plays)
        try {
          const portfolio = PortfolioService;
          const rows = await portfolio.getDailyBreakdown(currentUser.userId);
          // Sum ADA from mining/play activities (filter by type if available)
          const playsTotal = rows.reduce((sum, r) => {
            const playItems = r.items.filter(item => 
              item.label.toLowerCase().includes('mining') || 
              item.label.toLowerCase().includes('play') ||
              item.label.toLowerCase().includes('earn')
            );
            return sum + playItems.reduce((itemSum, item) => itemSum + item.adaAmount, 0);
          }, 0);
          setPlaysAda(playsTotal);
        } catch (e) {
          console.error('Failed to calculate plays ADA', e);
          setPlaysAda(0);
        }

        // Calculate Holdings ADA (current wallet balance)
        try {
          // TODO: Implement real wallet balance fetching
          // For now, use a placeholder based on total rewards
          setHoldingsAda(totalAdaReward * 0.3); // Assume 30% is held
        } catch (e) {
          console.error('Failed to calculate holdings ADA', e);
          setHoldingsAda(0);
        }
      }

      // Load subscription data
      if (currentUser?.userId) {
        const userSubscription = await subscriptionService.getUserSubscription(currentUser.userId);
        setSubscription(userSubscription);

        // Best-effort: load profile views counter and increment
        try {
          // Placeholder local counter; replace with backend when available
          setProfileViews(prev => prev + 1);
        } catch {}

        // Load Times Claimed and Biggest Win from airdrop claims
        try {
          const svc = AirdropService.getInstance();
          const claims = await svc.getUserAirdropClaims(currentUser.userId);
          const completedClaims = (claims || []).filter(c => c.status === 'completed');
          setTimesClaimed(completedClaims.length);
          
          // Calculate biggest win (largest single claim amount)
          const biggestWin = completedClaims.reduce((max, claim) => 
            Math.max(max, claim.amount || 0), 0
          );
          setBiggestWinAda(biggestWin);
        } catch (e) {
          console.error('Failed to load airdrop claims', e);
          setTimesClaimed(0);
          setBiggestWinAda(0);
        }

        // Compute Total ADA reward from daily breakdown (claims + PLAY ADA value)
        try {
          const portfolio = PortfolioService;
          const rows = await portfolio.getDailyBreakdown(currentUser.userId);
          const total = rows.reduce((sum, r) => sum + (r.totalAda || 0), 0);
          setTotalAdaReward(total);
        } catch (e) {
          console.error('Failed to compute total ADA reward', e);
          setTotalAdaReward(0);
        }

        // Check for daily rewards popup (first visit today)
        await checkDailyRewards();

        // Resolve Join Date: first day with Connect completed, then +1 day at 00:00 UTC
        try {
          const { data: activities } = await (client as any).models.DailyActivity.list({
            filter: {
              userId: { eq: currentUser.userId },
              connectCompleted: { eq: true },
            },
          });
          if (activities && activities.length > 0) {
            const firstConnectDate = activities
              .map((a: any) => a.date || a.timestamp)
              .filter(Boolean)
              .sort((a: string, b: string) => (a < b ? -1 : 1))[0];
            if (firstConnectDate) {
              // Compute the next day at 00:00 UTC
              const d = new Date(`${firstConnectDate.slice(0, 10)}T00:00:00Z`);
              const nextDayMs = d.getTime() + 24 * 60 * 60 * 1000;
              const nextDay = new Date(nextDayMs);
              setJoinDateIso(nextDay.toISOString());
            }
          }
        } catch (e) {
          console.error('Failed to resolve connect-based join date', e);
        }
      }

      // Load mock data for now - in production, fetch from API
      setBonds([
        { id: '1', name: 'Alice', avatar: 'https://via.placeholder.com/50', isOnline: true },
        { id: '2', name: 'Bob', avatar: 'https://via.placeholder.com/50', isOnline: false },
        { id: '3', name: 'Charlie', avatar: 'https://via.placeholder.com/50', isOnline: true },
        { id: '4', name: 'Diana', avatar: 'https://via.placeholder.com/50', isOnline: false },
        { id: '5', name: 'Eve', avatar: 'https://via.placeholder.com/50', isOnline: true },
        { id: '6', name: 'Frank', avatar: 'https://via.placeholder.com/50', isOnline: false },
        { id: '7', name: 'Grace', avatar: 'https://via.placeholder.com/50', isOnline: true },
        { id: '8', name: 'Henry', avatar: 'https://via.placeholder.com/50', isOnline: false },
      ]);
      
      // Load circle of trust (first 7 bonds by default)
      setCircleOfTrust(['1', '2', '3', '4', '5', '6', '7']);
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await authService.signOut();
      // Navigation will be handled by the auth context
    } catch (error) {
      console.error('Error signing out:', error);
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    }
  };

  const formatAda = (value: number) => {
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M ADA`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K ADA`;
    return `${value.toFixed(2)} ADA`;
  };

  const handleDeleteAccount = async () => {
    Alert.alert(
      'Data Deletion Policy',
      'Personal data is not retained. Chats auto-delete each window. Rewards and airdrop values are kept by wallet only.',
      [{ text: 'OK' }]
    );
  };

  const handleGenerateWallet = async () => {
    Alert.alert('Wallet', 'Wallet generation is not available. Connect an external wallet.');
  };

  const handleCopyAddress = () => {
    if (user?.walletAddress) {
      // In a real app, you would use Clipboard from @react-native-clipboard/clipboard
      Alert.alert('Copied', 'Wallet address copied to clipboard!');
    }
  };

  const handleShareAddress = () => {
    if (user?.walletAddress) {
      // In a real app, you would use Share from react-native
      Alert.alert('Share', 'Share functionality would be implemented here');
    }
  };

  const handleConnect = async () => {
    try {
      if ((require('react-native') as any).Platform.OS === 'web') {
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
      } else {
        // Native: guide user and accept pasted transaction hash via prompt-like modal
        Alert.alert(
          'Mobile Connect',
          'Send the small network fee from your mobile wallet, then paste the transaction hash into the Mining Connect dialog to activate the boost.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Profile connect error:', error);
      Alert.alert('Error', 'Something went wrong while activating Connect boost.');
    }
  };

  const handleAddBond = () => {
    // Enforce inbound cap message if list is full (1000)
    if (bonds.length >= 1000) {
      Alert.alert('Bonds list is full', 'You have reached the maximum of 1000 bonds.');
      return;
    }
    // For now, reuse existing modal/flow
    Alert.alert('Bond', 'Enter username to bond (follow).', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Add',
        onPress: () => {
          const newBond = {
            id: Date.now().toString(),
            name: `Player ${bonds.length + 1}`,
            avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
            isOnline: Math.random() > 0.5,
          };
          setBonds(prev => [newBond, ...prev]);
        }
      }
    ]);
  };

  const handleRemoveBond = (bondId: string) => {
    Alert.alert(
      'Remove Bond',
      'Are you sure you want to remove this bond?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setBonds(prev => prev.filter(bond => bond.id !== bondId));
            setCircleOfTrust(prev => prev.filter(id => id !== bondId));
          },
        },
      ]
    );
  };

  const handleToggleCircleOfTrust = (bondId: string) => {
    setCircleOfTrust(prev => {
      if (prev.includes(bondId)) {
        return prev.filter(id => id !== bondId);
    } else {
        return [...prev, bondId];
      }
    });
  };

  const handleBlockBond = (bondId: string) => {
    if (!blockedBonds.includes(bondId)) {
      setBlockedBonds(prev => [...prev, bondId]);
    }
    setBonds(prev => prev.filter(b => b.id !== bondId));
    setCircleOfTrust(prev => prev.filter(id => id !== bondId));
  };

  const handleViewBond = (bond: any) => {
    Alert.alert('Bond Profile', `View profile for ${bond.name}`);
  };

  const handleUpgradeSubscription = () => {
    setShowSubscriptionModal(true);
  };

  const handleRenewSubscription = () => {
    Alert.alert('Renew Subscription', 'Renewal functionality would be implemented here');
  };

  const handleViewSubscriptionDetails = () => {
    Alert.alert('Subscription Details', 'View subscription details');
  };

  const handleViewStats = () => {
    setShowProfileStatsModal(true);
  };

  const handleManageBonds = () => {
    setShowBondsModal(true);
  };

  const handleChangeNickname = () => {
    if (lastNicknameChangeAt) {
      const last = new Date(lastNicknameChangeAt).getTime();
      const now = Date.now();
      const msLeft = 24 * 60 * 60 * 1000 - (now - last);
      if (msLeft > 0) {
        const hours = Math.ceil(msLeft / (60 * 60 * 1000));
        Alert.alert('Cooldown active', `Display name can be changed again in ~${hours}h.`);
        return;
      }
    }
    // Enforce Player<number> naming
    try {
      const nicknameService = NicknameGenerationService.getInstance();
      let candidate = currentNickname;
      const enforced = nicknameService.enforcePlayerNumberFormat(candidate);
      if (!enforced) {
        const wallet = user?.walletAddress || '';
        const player = nicknameService.generatePlayerNumberFromWallet(wallet);
        setCurrentNickname(player);
        setLastNicknameChangeAt(new Date().toISOString());
        Alert.alert('Name Updated', `Your display name is now ${player}`);
        return;
      }
      setCurrentNickname(enforced);
      setLastNicknameChangeAt(new Date().toISOString());
      Alert.alert('Name Updated', `Your display name is now ${enforced}`);
    } catch (e) {
      console.error('Nickname enforcement failed', e);
      setShowNicknameModal(true);
    }
  };

  const handleSubmitNickname = (proposedNickname: string) => {
    try {
      // Enforce 24h cooldown
      if (lastNicknameChangeAt) {
        const last = new Date(lastNicknameChangeAt).getTime();
        const now = Date.now();
        const msLeft = 24 * 60 * 60 * 1000 - (now - last);
        if (msLeft > 0) {
          const hours = Math.ceil(msLeft / (60 * 60 * 1000));
          Alert.alert('Cooldown active', `Display name can be changed again in ~${hours}h.`);
          return;
        }
      }

      const nicknameService = NicknameGenerationService.getInstance();
      // Try to enforce Player<number>
      let enforced = nicknameService.enforcePlayerNumberFormat(proposedNickname);
      if (!enforced) {
        const wallet = user?.walletAddress || '';
        enforced = nicknameService.generatePlayerNumberFromWallet(wallet);
      }

      setCurrentNickname(enforced);
      setLastNicknameChangeAt(new Date().toISOString());
      Alert.alert('Name Updated', `Your display name is now ${enforced}`);
      // TODO: Persist to backend profile if/when API exists
    } catch (e) {
      console.error('Nickname submit failed', e);
      Alert.alert('Error', 'Could not update display name.');
    }
  };

  const handleChangeAvatar = () => {
    setShowAvatarPickerModal(true);
  };

  const handleAvatarSelect = (imageUrl: string, avatarType: 'picture' | 'nft', nftData?: any) => {
    setProfileImage(imageUrl);
    setAvatarType(avatarType);
    setNftData(nftData);
    // In a real app, you would save this to the backend
    console.log('Avatar selected:', { imageUrl, avatarType, nftData });
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    setNotificationsEnabled(enabled);
    try {
      const preferencesService = UserPreferencesService.getInstance();
      await preferencesService.setNotificationsEnabled(enabled);
    } catch (error) {
      console.error('Error saving notifications preference:', error);
    }
  };

  const handleToggleDarkMode = async (enabled: boolean) => {
    setDarkModeEnabled(enabled);
    try {
      const preferencesService = UserPreferencesService.getInstance();
      await preferencesService.setDarkModeEnabled(enabled);
    } catch (error) {
      console.error('Error saving dark mode preference:', error);
    }
  };

  const handleToggleMiningVerification = async (method: 'online' | 'onchain') => {
    setMiningVerificationMethod(method);
    try {
      const preferencesService = UserPreferencesService.getInstance();
      await preferencesService.setMiningVerificationMethod(method);
      console.log('Mining verification method changed to:', method);
    } catch (error) {
      console.error('Error saving mining verification preference:', error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Failed to load user data</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show welcome message for non-authenticated users
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.welcomePrompt}>
          <Text style={styles.welcomeTitle}>Your Copy (Play): Airdrop Coins Online Profile</Text>
          <Text style={styles.welcomeText}>
            Sign in to access your profile, manage your account settings, and view your mining statistics.
          </Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="person" size={20} color="#10B981" />
              <Text style={styles.featureText}>Customize your profile</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="settings" size={20} color="#10B981" />
              <Text style={styles.featureText}>Manage account settings</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="stats-chart" size={20} color="#10B981" />
              <Text style={styles.featureText}>View mining statistics</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="wallet" size={20} color="#10B981" />
              <Text style={styles.featureText}>Manage your wallet</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Mock user PY balance
  const userPYBalance = 1250.75;

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader userPYBalance={userPYBalance} title="Profile" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <ProfileHeader
          user={{
            nickname: currentNickname || user.username || 'User',
            email: user.email || '',
            profileImage: profileImage,
            avatarType: avatarType,
            nftData: nftData,
            walletAddress: user.walletAddress,
            adaHandle: adaHandle,
            subscription: subscription ? {
              type: subscription.type,
              isActive: subscription.status === 'active',
            } : undefined,
          }}
          onBondPress={handleAddBond}
          onEditProfile={() => {}}
          onChangeAvatar={handleChangeAvatar}
          showNftIndicator={true}
          onSubmitNickname={handleSubmitNickname}
        />

        <ProfileStats
          stats={{
            totalPy: 1250.75,
            totalSteps: 15420,
            totalClicks: 3420,
            totalAirdrops: 8,
            connectedPlays: 45,
            activePlays: 12,
            chainDays,
            chainPy,
            longestStreak: Math.max(chainDays, 7),
          }}
          onViewDetailedStats={handleViewStats}
        />

        <ProfileHighlights
          biggestWinAda={biggestWinAda}
          totalAdaReward={totalAdaReward}
          profileViews={profileViews}
          joinDateIso={joinDateIso}
          timeOnline={timeOnline}
        />

        {/* Wallet Value Toggle */}
        <View style={styles.walletToggleContainer}>
          <View style={styles.walletToggle}>
            <TouchableOpacity
              style={[
                styles.walletToggleButton,
                walletViewMode === 'holdings' && styles.walletToggleButtonActive,
                holdingsAda === 0 && styles.walletToggleButtonDisabled
              ]}
              onPress={() => setWalletViewMode('holdings')}
              disabled={holdingsAda === 0}
            >
              <Ionicons 
                name="wallet-outline" 
                size={16} 
                color={holdingsAda === 0 ? '#D1D5DB' : (walletViewMode === 'holdings' ? '#fff' : '#6B7280')} 
              />
              <Text style={[
                styles.walletToggleText,
                walletViewMode === 'holdings' && styles.walletToggleTextActive,
                holdingsAda === 0 && styles.walletToggleTextDisabled
              ]}>
                Holdings
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.walletToggleButton,
                walletViewMode === 'plays' && styles.walletToggleButtonActive,
                playsAda === 0 && styles.walletToggleButtonDisabled
              ]}
              onPress={() => setWalletViewMode('plays')}
              disabled={playsAda === 0}
            >
              <Ionicons 
                name="play-outline" 
                size={16} 
                color={playsAda === 0 ? '#D1D5DB' : (walletViewMode === 'plays' ? '#fff' : '#6B7280')} 
              />
              <Text style={[
                styles.walletToggleText,
                walletViewMode === 'plays' && styles.walletToggleTextActive,
                playsAda === 0 && styles.walletToggleTextDisabled
              ]}>
                Plays
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.walletToggleDescription}>
            {walletViewMode === 'holdings' 
              ? `Current wallet balance: ${formatAda(holdingsAda)}`
              : `Total earned from plays: ${formatAda(playsAda)}`
            }
          </Text>
        </View>

        {/* ADA Panels: Plays vs Holdings and Times Claimed */}
        <ADAPanels
          playsAda={playsAda}
          holdingsAda={holdingsAda}
          timesClaimed={timesClaimed}
        />

        <SubscriptionSection
          subscription={subscription}
          onUpgrade={handleUpgradeSubscription}
          onRenew={handleRenewSubscription}
          onViewDetails={handleViewSubscriptionDetails}
        />

        <DiscordSection
          discordUser={discordUser}
          discordGuilds={discordGuilds}
          onConnect={() => setShowDiscordModal(true)}
          onDisconnect={async () => {
            await DiscordService.disconnect();
            setDiscordUser(null);
            setDiscordGuilds([]);
          }}
        />

        {/* TapTools CTA */}
        <View style={styles.tapToolsCTA}>
          <View style={styles.tapToolsContent}>
            <Ionicons name="analytics" size={24} color="#3154A5" />
            <View style={styles.tapToolsText}>
              <Text style={styles.tapToolsTitle}>Advanced Analytics</Text>
              <Text style={styles.tapToolsDescription}>
                Get detailed market insights and portfolio tracking
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.tapToolsButton}
            onPress={() => {
              // Open TapTools website
              console.log('Opening TapTools website');
              // TODO: Open external URL
            }}
          >
            <Text style={styles.tapToolsButtonText}>Visit TapTools</Text>
            <Ionicons name="open-outline" size={16} color="#fff" />
          </TouchableOpacity>
        </View>

        <WalletSection
          walletAddress={user.walletAddress}
          onShowWalletAddress={() => setShowWalletAddress(true)}
          onGenerateWallet={handleGenerateWallet}
          onCopyAddress={handleCopyAddress}
          onShareAddress={handleShareAddress}
          onConnect={handleConnect}
        />

        <BondsSection
          bonds={bonds}
          circleOfTrust={circleOfTrust}
          onAddBond={handleAddBond}
          onRemoveBond={handleRemoveBond}
          onToggleCircleOfTrust={handleToggleCircleOfTrust}
          onViewBond={handleViewBond}
          onBlockBond={handleBlockBond}
        />

        <PrivacySettingsSection onOpenDataDeletion={handleDeleteAccount} />

        <SettingsSection
          onSignOut={handleSignOut}
          onDeleteAccount={handleDeleteAccount}
          onViewStats={handleViewStats}
          onManageBonds={handleManageBonds}
          onChangeNickname={handleChangeNickname}
          onChangeAvatar={handleChangeAvatar}
          notificationsEnabled={notificationsEnabled}
          onToggleNotifications={handleToggleNotifications}
          darkModeEnabled={darkModeEnabled}
          onToggleDarkMode={handleToggleDarkMode}
          miningVerificationMethod={miningVerificationMethod}
          onToggleMiningVerification={handleToggleMiningVerification}
        />
      </ScrollView>

      {/* Modals */}
      <WalletAddressModal
        visible={showWalletAddress}
        onClose={() => setShowWalletAddress(false)}
        walletAddress={user.walletAddress || ''}
      />

      {/* DeleteDataModal removed */}

      <ProfileStatsModal
        visible={showProfileStatsModal}
        onClose={() => setShowProfileStatsModal(false)}
        user={user ? {
          id: user.userId,
          name: user.username || 'User',
          username: user.username || 'user',
          email: user.email,
          avatar: profileImage,
          avatarType: avatarType,
          nftData: nftData,
          walletAddress: user.walletAddress,
          stats: {
            totalCoEarned: 1250.75,
            totalSteps: 15420,
            totalClicks: 3420,
            airdropsReceived: 8,
            currentStreak: 7,
            trustedBonds: 3,
          }
        } : null}
      />

      <AvatarPickerModal
        visible={showAvatarPickerModal}
        onClose={() => setShowAvatarPickerModal(false)}
        onSelect={handleAvatarSelect}
        walletAddress={user.walletAddress || ''}
        currentAvatar={profileImage || undefined}
        currentAvatarType={avatarType}
      />

      <SubscriptionPurchaseModal
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        onPurchaseComplete={(subscription) => {
          console.log('Purchase subscription:', subscription);
          setShowSubscriptionModal(false);
        }}
      />

      <DailyRewardsModal
        isVisible={showDailyRewardsModal}
        onClose={() => setShowDailyRewardsModal(false)}
        rewards={dailyRewards}
        totalPy={totalDailyPy}
        totalAda={totalDailyAda}
      />

      <DiscordConnectionModal
        isVisible={showDiscordModal}
        onClose={() => setShowDiscordModal(false)}
        onConnected={handleDiscordConnected}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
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
  walletToggleContainer: {
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  walletToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
    marginBottom: 8,
  },
  walletToggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    gap: 6,
  },
  walletToggleButtonActive: {
    backgroundColor: '#3154A5',
  },
  walletToggleButtonDisabled: {
    opacity: 0.5,
  },
  walletToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  walletToggleTextActive: {
    color: '#fff',
  },
  walletToggleTextDisabled: {
    color: '#D1D5DB',
  },
  walletToggleDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  tapToolsCTA: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tapToolsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  tapToolsText: {
    marginLeft: 12,
    flex: 1,
  },
  tapToolsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  tapToolsDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  tapToolsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 6,
  },
  tapToolsButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ProfileScreen;