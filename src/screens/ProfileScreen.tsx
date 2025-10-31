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
// Clipboard functionality - will be implemented with native modules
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
import ProfileTopStats from '../components/profile/ProfileTopStats';
import PartyDisplay from '../components/profile/PartyDisplay';
import ADAPanels from '../components/profile/ADAPanels';
import ProfileHighlights from '../components/profile/ProfileHighlights';
import PortfolioService from '../services/PortfolioService';
import CertificateService, { CertificateRecord } from '../services/CertificateService';
import { client } from '../aws-config';
import MiningSystemService from '../services/MiningSystemService';
import AirdropService from '../services/AirdropService';
import DiscordService, { DiscordUser, DiscordGuild } from '../services/DiscordService';
import DiscordSection from '../components/profile/DiscordSection';
import ProfileDataService, { ProfileData } from '../services/ProfileDataService';
import DailyBreakdownModal from '../components/wallet/DailyBreakdownModal';
import DexHunterSwapModal from '../components/wallet/DexHunterSwapModal';
import StakingModal from '../components/wallet/StakingModal';
import SubscriptionSection from '../components/profile/SubscriptionSection';
import WalletSection from '../components/profile/WalletSection';
import SettingsSection from '../components/profile/SettingsSection';
import BondsSection from '../components/profile/BondsSection';
import PrivacySettingsSection from '../components/profile/PrivacySettingsSection';
import ParentalGuidanceModal from '../components/ParentalGuidanceModal';
import ContentPreferencesModal from '../components/ContentPreferencesModal';
import BackgroundPlaybackSettingsModal from '../components/BackgroundPlaybackSettingsModal';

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
  const [friends, setFriends] = useState<Array<{id: string, name: string, avatar?: string, isOnline?: boolean}>>([]);
  const [blockedFriends, setBlockedFriends] = useState<string[]>([]);
  const [favouriteFriends, setFavouriteFriends] = useState<string[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [profileViews, setProfileViews] = useState<number>(0);
  const [timesClaimed, setTimesClaimed] = useState<number>(0);
  const [showcasedCertificates, setShowcasedCertificates] = useState<CertificateRecord[]>([]);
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
  
  // Daily breakdown modal states
  const [showDailyBreakdownModal, setShowDailyBreakdownModal] = useState(false);
  
  // DexHunter swap modal states
  const [showSwapModal, setShowSwapModal] = useState(false);
  
  // Staking modal states
  const [showStakingModal, setShowStakingModal] = useState(false);
  
  // Discord states
  const [showDiscordModal, setShowDiscordModal] = useState(false);
  const [discordUser, setDiscordUser] = useState<DiscordUser | null>(null);
  const [discordGuilds, setDiscordGuilds] = useState<DiscordGuild[]>([]);
  
  // Settings states
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [miningVerificationMethod, setMiningVerificationMethod] = useState<'online' | 'onchain'>('online');
  
  // Parental guidance modal state
  const [showParentalGuidance, setShowParentalGuidance] = useState(false);
  
  // Content preferences and background playback modal states
  const [showContentPreferences, setShowContentPreferences] = useState(false);
  const [showBackgroundPlaybackSettings, setShowBackgroundPlaybackSettings] = useState(false);

  useEffect(() => {
    loadProfileData();
  }, []);

  const [chainDays, setChainDays] = useState<number>(0);
  const [chainPy, setChainPy] = useState<number>(0);

  /**
   * OPTIMIZED: Load ALL profile data in ONE batch call
   * This replaces 8+ individual API calls with 1 coordinated load
   */
  const loadProfileData = async () => {
    try {
      setLoading(true);
      
      // Get current user first
      const currentUser = await authService.getCurrentAuthUser();
      if (!currentUser?.userId) {
        setLoading(false);
        return;
      }

      // Load ALL data in one optimized batch
      const profileData = await ProfileDataService.loadProfileData(currentUser.userId);
      
      // Set all state from the batch-loaded data
      setUser(profileData.user);
      setAdaHandle(profileData.adaHandle);
      setProfileViews(profileData.profileViews);
      setTimesClaimed(profileData.timesClaimed);
      setTotalAdaReward(profileData.totalAdaReward);
      setBiggestWinAda(profileData.biggestWinAda);
      setTimeOnline(profileData.timeOnline);
      setPlaysAda(profileData.playsAda);
      setHoldingsAda(profileData.holdingsAda);
      setJoinDateIso(profileData.joinDateIso);
      setChainDays(profileData.chainDays);
      setChainPy(profileData.chainPy);
      setNotificationsEnabled(profileData.notificationsEnabled);
      setDarkModeEnabled(profileData.darkModeEnabled);
      setMiningVerificationMethod(profileData.miningVerificationMethod);
      setDiscordUser(profileData.discordUser);
      setDiscordGuilds(profileData.discordGuilds);
      setSubscription(profileData.subscription);
      setDailyRewards(profileData.dailyRewards);
      setTotalDailyPy(profileData.totalDailyPy);
      setTotalDailyAda(profileData.totalDailyAda);

      // Check for daily rewards popup (daily rewards already loaded by ProfileDataService)
      await checkDailyRewards();
      
    } catch (error) {
      console.error('Error loading profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkDailyRewards = async () => {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const lastVisitKey = `lastWalletVisit_${user?.userId || 'anonymous'}`;
      const lastVisit = await UserPreferencesService.getInstance().getString(lastVisitKey);
      
      // Show daily rewards if first visit today (daily rewards already loaded by ProfileDataService)
      if (lastVisit !== today) {
        setShowDailyRewardsModal(true);
        // Mark today as visited
        await UserPreferencesService.getInstance().setString(lastVisitKey, today);
      }
    } catch (error) {
      console.error('Error checking daily rewards:', error);
    }
  };

  // Removed individual loading functions - now handled by ProfileDataService

  const handleDiscordConnected = (user: DiscordUser, guilds: DiscordGuild[]) => {
    setDiscordUser(user);
    setDiscordGuilds(guilds);
    setShowDiscordModal(false);
    Alert.alert('Success', 'Discord account connected successfully!');
  };

  const handleCopyWalletAddress = async () => {
    if (!user?.walletAddress) {
      Alert.alert('Error', 'No wallet address available');
      return;
    }

    try {
      // TODO: Implement clipboard functionality with native modules
      // For now, show the address in an alert
      Alert.alert(
        'Wallet Address', 
        user.walletAddress,
        [
          { text: 'OK', style: 'default' }
        ]
      );
    } catch (error) {
      console.error('Error copying wallet address:', error);
      Alert.alert('Error', 'Failed to copy wallet address');
    }
  };

  // Removed loadUserPreferences - now handled by ProfileDataService

  // Removed loadUserData - now handled by ProfileDataService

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

  const handleShareProfile = () => {
    const profileUrl = `https://coins-online.app/profile/${user?.userId}`;
    const shareText = `Check out my display on COPY (Play): Airdrop! @${currentNickname || user?.username} ${profileUrl}`;
    
    // In a real app, you would use Share from react-native
    Alert.alert('Share Display', `Share text: ${shareText}`);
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

  const handleAddFriend = () => {
    // Enforce inbound cap message if list is full (1000)
    if (friends.length >= 1000) {
      Alert.alert('Friends list is full', 'You have reached the maximum of 1000 friends.');
      return;
    }
    // For now, reuse existing modal/flow
    Alert.alert('Add Friend', 'Enter username to add as friend.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Add',
        onPress: () => {
          const newFriend = {
            id: Date.now().toString(),
            name: `Player ${friends.length + 1}`,
            avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
            isOnline: Math.random() > 0.5,
          };
          setFriends(prev => [newFriend, ...prev]);
        }
      }
    ]);
  };

  const handleRemoveFriend = (friendId: string) => {
    Alert.alert(
      'Remove Friend',
      'Are you sure you want to remove this friend?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setFriends(prev => prev.filter(friend => friend.id !== friendId));
            setCircleOfTrust(prev => prev.filter(id => id !== friendId));
          },
        },
      ]
    );
  };

  const handleToggleCircleOfTrust = (friendId: string) => {
    setCircleOfTrust(prev => {
      if (prev.includes(friendId)) {
        return prev.filter(id => id !== friendId);
    } else {
        return [...prev, friendId];
      }
    });
  };

  const handleBlockFriend = (friendId: string) => {
    if (!blockedFriends.includes(friendId)) {
      setBlockedFriends(prev => [...prev, friendId]);
    }
    setFriends(prev => prev.filter(f => f.id !== friendId));
    setCircleOfTrust(prev => prev.filter(id => id !== friendId));
  };

  const handleViewFriend = (friend: any) => {
    Alert.alert('Wallet Display', `View display for ${friend.name}`);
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

  const handleContentPreferences = () => {
    setShowContentPreferences(true);
  };

  const handleBackgroundPlayback = () => {
    setShowBackgroundPlaybackSettings(true);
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
          <Text style={styles.welcomeTitle}>Your Copy (Play): Airdrop Coins Online Display</Text>
          <Text style={styles.welcomeText}>
            Sign in to access your display, manage your account settings, and view your mining statistics.
          </Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="person" size={20} color="#10B981" />
              <Text style={styles.featureText}>Customize your display</Text>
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

  // Mock user PY balance - default to 0 for starter stats
  const userPYBalance = 0;

  useEffect(() => {
    const loadCertificates = async () => {
      try {
        if (!user) return;
        const certs = await CertificateService.getInstance().getCertificates(user.userId || user.id || '');
        setShowcasedCertificates(certs.filter(c => c.isShowcased));
      } catch (e) {
        console.error('Failed to load certificates for profile:', e);
      }
    };
    loadCertificates();
  }, [user]);

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader userPYBalance={userPYBalance} title="Display" showFriendsChip={true} />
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
          onFriendPress={handleAddFriend}
          onShareProfile={handleShareProfile}
          onEditProfile={() => {}}
          onChangeAvatar={handleChangeAvatar}
          showNftIndicator={true}
          onSubmitNickname={handleSubmitNickname}
        />

        <ProfileTopStats
          stats={{
            totalPy: 0,
            totalCoins: 0,
            friends: 0,
            totalAirdrops: 0,
            adaValue: 0,
            isStaked: false,
          }}
        />

        <PartyDisplay
          partyMembers={[]}
          onAddMember={() => {
            Alert.alert('Add Party Member', 'Feature coming soon!');
          }}
          onMemberPress={(member) => {
            Alert.alert('Party Member', `View profile for ${member.name}`);
          }}
        />

        <ProfileStats
          stats={{
            totalAirdrops: 0,
            connectedPlays: 0,
            activePlays: 0,
            chainDays,
            chainPy,
            longestStreak: Math.max(chainDays, 0),
            totalCoins: 0,
            friends: 0,
            adaValue: 0,
            guilds: 0,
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

        {user && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Certificates</Text>
            <View style={styles.certificateList}>
              {showcasedCertificates.length === 0 ? (
                <Text style={styles.sectionSubtitle}>No showcased certificates yet. Enable showcase in Learn → Certificates.</Text>
              ) : (
                showcasedCertificates.map((c) => (
                  <View key={c.id} style={styles.certificateItem}>
                    <View style={styles.certificateHeader}>
                      <Text style={styles.certificateTitle}>{c.title}</Text>
                      <Text style={styles.certificateProvider}>{c.provider.toUpperCase()}</Text>
                    </View>
                    {c.credentialUrl ? (
                      <Text style={styles.certificateLink} numberOfLines={1}>{c.credentialUrl}</Text>
                    ) : null}
                  </View>
                ))
              )}
            </View>
          </View>
        )}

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

        {/* Copy Wallet Address */}
        {user?.walletAddress && (
          <View style={styles.copyWalletCTA}>
            <TouchableOpacity 
              style={styles.copyWalletButton}
              onPress={handleCopyWalletAddress}
            >
              <View style={styles.copyWalletContent}>
                <Ionicons name="copy-outline" size={24} color="#6B7280" />
                <View style={styles.copyWalletText}>
                  <Text style={styles.copyWalletTitle}>Copy Wallet Address</Text>
                  <Text style={styles.copyWalletDescription}>
                    {user.walletAddress.slice(0, 8)}...{user.walletAddress.slice(-8)}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>
        )}

        {/* Daily Breakdown Button */}
        <View style={styles.dailyBreakdownCTA}>
          <TouchableOpacity 
            style={styles.dailyBreakdownButton}
            onPress={() => setShowDailyBreakdownModal(true)}
          >
            <View style={styles.dailyBreakdownContent}>
              <Ionicons name="calendar-outline" size={24} color="#10B981" />
              <View style={styles.dailyBreakdownText}>
                <Text style={styles.dailyBreakdownTitle}>Daily Breakdown</Text>
                <Text style={styles.dailyBreakdownDescription}>
                  View detailed daily rewards and transactions
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#10B981" />
          </TouchableOpacity>
        </View>

        {/* Swap Button */}
        <View style={styles.swapCTA}>
          <TouchableOpacity 
            style={styles.swapButton}
            onPress={() => setShowSwapModal(true)}
          >
            <View style={styles.swapContent}>
              <Ionicons name="swap-horizontal" size={24} color="#8B5CF6" />
              <View style={styles.swapText}>
                <Text style={styles.swapTitle}>DexHunter Swap</Text>
                <Text style={styles.swapDescription}>
                  Swap ADA for SNEK and other tokens
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#8B5CF6" />
          </TouchableOpacity>
        </View>

        {/* Staking Button */}
        <View style={styles.stakingCTA}>
          <TouchableOpacity 
            style={styles.stakingButton}
            onPress={() => setShowStakingModal(true)}
          >
            <View style={styles.stakingContent}>
              <Ionicons name="trending-up" size={24} color="#10B981" />
              <View style={styles.stakingText}>
                <Text style={styles.stakingTitle}>ADA Staking</Text>
                <Text style={styles.stakingDescription}>
                  Earn rewards by staking your ADA
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#10B981" />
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
          onContentPreferences={handleContentPreferences}
          onBackgroundPlayback={handleBackgroundPlayback}
          notificationsEnabled={notificationsEnabled}
          onToggleNotifications={handleToggleNotifications}
          darkModeEnabled={darkModeEnabled}
          onToggleDarkMode={handleToggleDarkMode}
          miningVerificationMethod={miningVerificationMethod}
          onToggleMiningVerification={handleToggleMiningVerification}
          onOpenParentalGuidance={() => setShowParentalGuidance(true)}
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
            totalCoEarned: 0,
            airdropsReceived: 0,
            currentStreak: 0,
            trustedFriends: 0,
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
        currentNftData={nftData}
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

      <DailyBreakdownModal
        isVisible={showDailyBreakdownModal}
        onClose={() => setShowDailyBreakdownModal(false)}
        userId={user?.userId || ''}
      />

      <DexHunterSwapModal
        isVisible={showSwapModal}
        onClose={() => setShowSwapModal(false)}
        onSwapComplete={(transaction) => {
          console.log('Swap completed:', transaction);
          // TODO: Refresh wallet data or show success message
        }}
      />

      <StakingModal
        isVisible={showStakingModal}
        onClose={() => setShowStakingModal(false)}
        walletAddress={user?.walletAddress}
        onStakeComplete={(stakeData) => {
          console.log('Staking completed:', stakeData);
          // TODO: Refresh wallet data or show success message
        }}
      />

      <ContentPreferencesModal
        visible={showContentPreferences}
        onClose={() => setShowContentPreferences(false)}
      />

      <BackgroundPlaybackSettingsModal
        visible={showBackgroundPlaybackSettings}
        onClose={() => setShowBackgroundPlaybackSettings(false)}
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
  dailyBreakdownCTA: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  dailyBreakdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  dailyBreakdownContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dailyBreakdownText: {
    marginLeft: 12,
    flex: 1,
  },
  dailyBreakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  dailyBreakdownDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  swapCTA: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  swapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  swapContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  swapText: {
    marginLeft: 12,
    flex: 1,
  },
  swapTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  swapDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  stakingCTA: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  stakingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  stakingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  stakingText: {
    marginLeft: 12,
    flex: 1,
  },
  stakingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  stakingDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  copyWalletCTA: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  copyWalletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  copyWalletContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  copyWalletText: {
    marginLeft: 12,
    flex: 1,
  },
  copyWalletTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  copyWalletDescription: {
    fontSize: 12,
    color: '#6B7280',
    fontFamily: 'monospace',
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
  sectionContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  certificateList: {
    gap: 12,
  },
  certificateItem: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  certificateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  certificateTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  certificateProvider: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
  },
  certificateLink: {
    fontSize: 12,
    color: '#3154A5',
  },
});

export default ProfileScreen;