import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  Text,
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

// Import our new components
import AppHeader from '../components/AppHeader';
import ProfileHeader from '../components/profile/ProfileHeader';
import ProfileStats from '../components/profile/ProfileStats';
import SubscriptionSection from '../components/profile/SubscriptionSection';
import WalletSection from '../components/profile/WalletSection';
import SettingsSection from '../components/profile/SettingsSection';
import BondsSection from '../components/profile/BondsSection';
import PrivacySettingsSection from '../components/profile/PrivacySettingsSection';

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const { isAuthenticated } = useAuth();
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
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [avatarType, setAvatarType] = useState<'picture' | 'nft'>('picture');
  const [nftData, setNftData] = useState<any>(null);
  const [circleOfTrust, setCircleOfTrust] = useState<string[]>([]);
  const [bonds, setBonds] = useState<Array<{id: string, name: string, avatar?: string, isOnline?: boolean}>>([]);
  const [blockedBonds, setBlockedBonds] = useState<string[]>([]);
  const [favouriteBonds, setFavouriteBonds] = useState<string[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  
  // Settings states
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [miningVerificationMethod, setMiningVerificationMethod] = useState<'online' | 'onchain'>('online');

  useEffect(() => {
    loadUserData();
    loadUserPreferences();
  }, []);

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
      }

      // Load subscription data
      if (currentUser?.userId) {
        const userSubscription = await subscriptionService.getUserSubscription(currentUser.userId);
        setSubscription(userSubscription);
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
    setShowNicknameModal(true);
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
          <Text style={styles.welcomeTitle}>Your CO Profile</Text>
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

  // Mock user CO balance
  const userCOBalance = 1250.75;

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader userCOBalance={userCOBalance} title="Profile" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <ProfileHeader
          user={{
            nickname: currentNickname || user.username || 'User',
            email: user.email || '',
            profileImage: profileImage,
            avatarType: avatarType,
            nftData: nftData,
            walletAddress: user.walletAddress,
            subscription: subscription ? {
              type: subscription.type,
              isActive: subscription.status === 'active',
            } : undefined,
          }}
          onBondPress={handleAddBond}
          onEditProfile={() => {}}
          onChangeAvatar={handleChangeAvatar}
          showNftIndicator={true}
        />

        <ProfileStats
          stats={{
            totalCo: 1250.75,
            totalSteps: 15420,
            totalClicks: 3420,
            totalAirdrops: 8,
            connectedPlays: 45,
            activePlays: 12,
            longestStreak: 7,
          }}
          onViewDetailedStats={handleViewStats}
        />

        <SubscriptionSection
          subscription={subscription}
          onUpgrade={handleUpgradeSubscription}
          onRenew={handleRenewSubscription}
          onViewDetails={handleViewSubscriptionDetails}
        />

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
});

export default ProfileScreen;