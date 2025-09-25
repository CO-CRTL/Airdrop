import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  TextInput,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Button from '../components/Button';
import WalletAddressModal from '../components/WalletAddressModal';
import DeleteDataModal from '../components/DeleteDataModal';
import ProfileStatsModal from '../components/ProfileStatsModal';
// import NftAvatarPickerModal from '../components/NftAvatarPickerModal';
import AuthenticationService, { AuthUser } from '../services/AuthenticationService';
import AccountDeletionService from '../services/AccountDeletionService';
import WalletGenerationService from '../services/WalletGenerationService';
import NicknameGenerationService from '../services/NicknameGenerationService';
import SubscriptionService, { Subscription } from '../services/SubscriptionService';
import SubscriptionPurchaseModal from '../components/SubscriptionPurchaseModal';
import SubscriptionBadge from '../components/SubscriptionBadge';

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const authService = AuthenticationService.getInstance();
  const deletionService = AccountDeletionService.getInstance();
  const walletService = WalletGenerationService.getInstance();
  const nicknameService = NicknameGenerationService.getInstance();
  const subscriptionService = SubscriptionService.getInstance();
  
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWalletAddress, setShowWalletAddress] = useState(false);
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  const [showDeleteDataModal, setShowDeleteDataModal] = useState(false);
  const [showNftAvatarModal, setShowNftAvatarModal] = useState(false);
  const [showProfileStatsModal, setShowProfileStatsModal] = useState(false);
  const [showBondsModal, setShowBondsModal] = useState(false);
  const [currentNickname, setCurrentNickname] = useState('');
  const [newNickname, setNewNickname] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [circleOfTrust, setCircleOfTrust] = useState<string[]>([]);
  const [bonds, setBonds] = useState<Array<{id: string, name: string, avatar?: string}>>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  useEffect(() => {
    loadUserData();
  }, []);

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
        { id: '1', name: 'Alice', avatar: 'https://via.placeholder.com/50' },
        { id: '2', name: 'Bob', avatar: 'https://via.placeholder.com/50' },
        { id: '3', name: 'Charlie', avatar: 'https://via.placeholder.com/50' },
        { id: '4', name: 'Diana', avatar: 'https://via.placeholder.com/50' },
        { id: '5', name: 'Eve', avatar: 'https://via.placeholder.com/50' },
        { id: '6', name: 'Frank', avatar: 'https://via.placeholder.com/50' },
        { id: '7', name: 'Grace', avatar: 'https://via.placeholder.com/50' },
        { id: '8', name: 'Henry', avatar: 'https://via.placeholder.com/50' },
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
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            const result = await authService.signOut();
            if (result.success) {
              navigation.navigate('Auth' as never);
            } else {
              Alert.alert('Error', result.message);
            }
          }
        }
      ]
    );
  };

  const handleDisconnectWallet = async () => {
    Alert.alert(
      'Disconnect Wallet',
      'This will forfeit your current window rewards and clear your local encrypted wallet. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await deletionService.disconnectWalletForfeitCurrentWindow();
              if (result.success) {
                Alert.alert('Success', 'Wallet disconnected successfully');
                loadUserData(); // Refresh user data
              } else {
                Alert.alert('Error', result.error || 'Failed to disconnect wallet');
              }
            } catch (error) {
              console.error('Disconnect wallet error:', error);
              Alert.alert('Error', 'Failed to disconnect wallet');
            }
          }
        }
      ]
    );
  };

  const handleViewWalletAddress = () => {
    if (user?.walletAddress) {
      setShowWalletAddress(true);
    } else {
      Alert.alert('No Wallet', 'You don\'t have a wallet address yet.');
    }
  };

  const handleEditNickname = () => {
    setNewNickname(currentNickname);
    setShowNicknameModal(true);
  };

  const handleGenerateRandomNickname = () => {
    const randomNickname = nicknameService.generateRandomNickname();
    setNewNickname(randomNickname);
  };

  const handleSaveNickname = () => {
    const validation = nicknameService.validateNickname(newNickname);
    if (!validation.isValid) {
      Alert.alert('Invalid Nickname', validation.message || 'Please enter a valid nickname');
      return;
    }

    setCurrentNickname(newNickname);
    setShowNicknameModal(false);
    Alert.alert('Success', 'Nickname updated successfully!');
  };

  const handleCancelNickname = () => {
    setNewNickname('');
    setShowNicknameModal(false);
  };

  const handleDeleteData = () => {
    setShowDeleteDataModal(true);
  };

  const handleDataCleared = () => {
    Alert.alert('Success', 'Personal data cleared. You remain signed in with wallet-only access.');
    loadUserData();
  };

  const handleDataPurged = () => {
    Alert.alert('Account Purged', 'Your account has been deleted and you have been signed out.');
    navigation.navigate('Auth' as never);
  };

  const handleNftAvatarSelected = (imageUrl: string) => {
    setProfileImage(imageUrl);
    setShowNftAvatarModal(false);
    Alert.alert('Success', 'NFT set as profile picture!');
  };

  const renderProfileHeader = () => (
    <View style={styles.profileHeader}>
      <TouchableOpacity 
        style={styles.avatarContainer}
        onPress={() => setShowProfileStatsModal(true)}
      >
        {profileImage ? (
          <Image source={{ uri: profileImage }} style={styles.avatar} />
        ) : (
          <View style={styles.defaultAvatar}>
            <Ionicons name="person" size={40} color="#6B7280" />
          </View>
        )}
        <TouchableOpacity 
          style={styles.editAvatarButton}
          onPress={() => setShowNftAvatarModal(true)}
        >
          <Ionicons name="camera" size={16} color="#fff" />
        </TouchableOpacity>
      </TouchableOpacity>
      
      <View style={styles.usernameContainer}>
        <Text style={styles.username}>{currentNickname || user?.username || 'User'}</Text>
        {subscription && (
          <SubscriptionBadge 
            hasSubscription={true} 
            subscriptionType={subscription.type}
            size="small"
          />
        )}
      </View>
      <Text style={styles.walletUsername}>
        @{user?.walletAddress ? nicknameService.getUsernameFromWallet(user.walletAddress) : 'unknown'}
      </Text>
      <Text style={styles.email}>{user?.email}</Text>
      
      <View style={styles.authMethodBadge}>
        <Ionicons 
          name={user?.authMethod === 'oauth' ? 'logo-google' : 
                user?.authMethod === 'wallet' ? 'wallet' : 'mail'} 
          size={16} 
          color="#007AFF" 
        />
        <Text style={styles.authMethodText}>
          {user?.authMethod === 'oauth' ? 'Google Sign-In' :
           user?.authMethod === 'wallet' ? 'Wallet Sign-In' : 'Email Sign-In'}
        </Text>
      </View>
    </View>
  );

  const renderWalletSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Wallet</Text>
      
      <View style={styles.walletCard}>
        <View style={styles.walletHeader}>
          <Ionicons name="wallet" size={24} color="#007AFF" />
          <Text style={styles.walletTitle}>Cardano Wallet</Text>
          {user?.walletManaged && (
            <View style={styles.managedBadge}>
              <Text style={styles.managedText}>Managed</Text>
            </View>
          )}
        </View>
        
        <Text style={styles.walletDescription}>
          {user?.walletManaged 
            ? 'Your wallet is managed by the system. You can view your address but don\'t need to back up seed phrases.'
            : 'You manage your own wallet. Keep your seed phrase safe and secure.'
          }
        </Text>
        
        {user?.walletAddress && (
          <View style={styles.walletAddressContainer}>
            <Text style={styles.walletAddressLabel}>Address:</Text>
            <Text style={styles.walletAddressText}>
              {user.walletAddress.substring(0, 20)}...{user.walletAddress.substring(user.walletAddress.length - 20)}
            </Text>
          </View>
        )}
        
        <View style={styles.walletActions}>
          <Button
            title="View Address"
            onPress={handleViewWalletAddress}
            variant="outline"
            style={styles.walletButton}
            icon="eye"
          />
          <Button
            title="Edit Nickname"
            onPress={handleEditNickname}
            variant="outline"
            style={styles.walletButton}
            icon="create"
          />
        </View>
      </View>
    </View>
  );

  const renderCircleOfTrustSection = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Circle of Trust</Text>
        <TouchableOpacity 
          style={styles.circleButton}
          onPress={() => setShowBondsModal(true)}
        >
          <Ionicons name="settings" size={20} color="#3154A5" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.circleMembers}>
        {Array.from({ length: 7 }, (_, index) => {
          const bondId = circleOfTrust[index];
          const bond = bonds.find(b => b.id === bondId);
          
          return (
            <View key={index} style={styles.circleMember}>
              {bond ? (
                <>
                  <Image 
                    source={{ uri: bond.avatar || 'https://via.placeholder.com/50' }} 
                    style={styles.circleMemberAvatar} 
                  />
                  <Text style={styles.circleMemberName} numberOfLines={1}>
                    {bond.name}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.emptyCircleSlot}>
                    <Ionicons name="person-add" size={20} color="#9CA3AF" />
                  </View>
                  <Text style={styles.emptySlotText}>Empty</Text>
                </>
              )}
            </View>
          );
        })}
      </View>
      
      <View style={styles.circleProgress}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${(circleOfTrust.length / 7) * 100}%` }
            ]} 
          />
        </View>
        <Text style={styles.progressText}>
          {circleOfTrust.length}/7 Trusted Bonds
        </Text>
      </View>
    </View>
  );

  const renderSubscriptionSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Subscription</Text>
      
      {subscription ? (
        <View style={styles.subscriptionActive}>
          <View style={styles.subscriptionInfo}>
            <SubscriptionBadge 
              hasSubscription={true} 
              subscriptionType={subscription.type}
              size="medium"
            />
            <View style={styles.subscriptionDetails}>
              <Text style={styles.subscriptionType}>
                {subscription.type === 'sub' ? 'Sub' : 'Premium'} Subscription
              </Text>
              <Text style={styles.subscriptionExpiry}>
                Expires: {new Date(subscription.endDate).toLocaleDateString()}
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.manageSubscriptionButton}
            onPress={() => console.log('Manage subscription')}
          >
            <Text style={styles.manageSubscriptionText}>Manage</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.subscriptionInactive}>
          <View style={styles.subscriptionInfo}>
            <Text style={styles.subscriptionTitle}>Upgrade to Sub</Text>
            <Text style={styles.subscriptionDescription}>
              Skip ad verification and mine instantly
            </Text>
            <Text style={styles.subscriptionPrice}>£1/month</Text>
          </View>
          <TouchableOpacity 
            style={styles.subscribeButton}
            onPress={() => setShowSubscriptionModal(true)}
          >
            <Text style={styles.subscribeButtonText}>Subscribe</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderSettingsSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Settings</Text>
      
      <View style={styles.settingsList}>
        <TouchableOpacity style={styles.settingItem} onPress={() => console.log('Notifications')}>
          <View style={styles.settingLeft}>
            <Ionicons name="notifications" size={24} color="#666" />
            <Text style={styles.settingText}>Notifications</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={() => console.log('Security')}>
          <View style={styles.settingLeft}>
            <Ionicons name="shield-checkmark" size={24} color="#666" />
            <Text style={styles.settingText}>Security</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={() => console.log('Language')}>
          <View style={styles.settingLeft}>
            <Ionicons name="language" size={24} color="#666" />
            <Text style={styles.settingText}>Language</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={() => console.log('Help')}>
          <View style={styles.settingLeft}>
            <Ionicons name="help-circle" size={24} color="#666" />
            <Text style={styles.settingText}>Help & Support</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={() => console.log('About')}>
          <View style={styles.settingLeft}>
            <Ionicons name="information-circle" size={24} color="#666" />
            <Text style={styles.settingText}>About</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderAccountSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Account</Text>
      
      <View style={styles.accountList}>
        <TouchableOpacity style={styles.settingItem} onPress={() => console.log('Edit Profile')}>
          <View style={styles.settingLeft}>
            <Ionicons name="person" size={24} color="#666" />
            <Text style={styles.settingText}>Edit Profile</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={() => console.log('Change Password')}>
          <View style={styles.settingLeft}>
            <Ionicons name="key" size={24} color="#666" />
            <Text style={styles.settingText}>Change Password</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleDeleteData}>
          <View style={styles.settingLeft}>
            <Ionicons name="trash" size={24} color="#FF3B30" />
            <Text style={[styles.settingText, styles.dangerText]}>Delete Data</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        {user?.isNonCustodial && (
          <TouchableOpacity style={styles.settingItem} onPress={handleDisconnectWallet}>
            <View style={styles.settingLeft}>
              <Ionicons name="wallet-outline" size={24} color="#FF3B30" />
              <Text style={[styles.settingText, styles.dangerText]}>Disconnect Wallet</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
        )}
        
        <TouchableOpacity style={styles.settingItem} onPress={handleSignOut}>
          <View style={styles.settingLeft}>
            <Ionicons name="log-out" size={24} color="#FF3B30" />
            <Text style={[styles.settingText, styles.dangerText]}>Sign Out</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {renderProfileHeader()}
        {renderWalletSection()}
        {renderSubscriptionSection()}
        {renderCircleOfTrustSection()}
        {renderSettingsSection()}
        {renderAccountSection()}
      </ScrollView>

      <WalletAddressModal
        visible={showWalletAddress}
        walletAddress={user?.walletAddress || ''}
        onClose={() => setShowWalletAddress(false)}
      />

      <DeleteDataModal
        visible={showDeleteDataModal}
        onClose={() => setShowDeleteDataModal(false)}
        onCleared={handleDataCleared}
        onPurged={handleDataPurged}
      />

      {/* <NftAvatarPickerModal
        visible={showNftAvatarModal}
        onClose={() => setShowNftAvatarModal(false)}
        onSelect={handleNftAvatarSelected}
        walletAddress={user?.walletAddress || ''}
      /> */}

      {/* Profile Stats Modal */}
      <ProfileStatsModal
        visible={showProfileStatsModal}
        onClose={() => setShowProfileStatsModal(false)}
        user={user ? {
          id: user.userId,
          name: currentNickname || user.username || 'User',
          username: user.walletAddress ? nicknameService.getUsernameFromWallet(user.walletAddress) : 'unknown',
          email: user.email,
          avatar: profileImage || undefined,
          stats: {
            totalCoEarned: 1234.56,
            totalSteps: 45678,
            totalClicks: 12345,
            airdropsReceived: 23,
            currentStreak: 7,
            trustedBonds: circleOfTrust.length
          },
          circleOfTrust: circleOfTrust.map(id => {
            const bond = bonds.find(b => b.id === id);
            return bond ? { id: bond.id, name: bond.name, avatar: bond.avatar } : null;
          }).filter(Boolean) as Array<{id: string, name: string, avatar?: string}>
        } : null}
        onMessage={() => console.log('Message user')}
        onBond={() => console.log('Bond with user')}
        onViewCircle={() => setShowBondsModal(true)}
        onBlock={() => console.log('Block user')}
        onReport={() => console.log('Report user')}
      />

      {/* Bonds Management Modal */}
      <Modal
        visible={showBondsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowBondsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage Circle of Trust</Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={() => setShowBondsModal(false)}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>
              Select up to 7 bonds for your Circle of Trust. These trusted connections help validate your mining activity.
            </Text>
            
            <View style={styles.bondsList}>
              {bonds.map((bond) => {
                const isSelected = circleOfTrust.includes(bond.id);
                const canSelect = isSelected || circleOfTrust.length < 7;
                
                return (
                  <TouchableOpacity
                    key={bond.id}
                    style={[
                      styles.bondItem,
                      isSelected && styles.selectedBondItem,
                      !canSelect && styles.disabledBondItem
                    ]}
                    onPress={() => {
                      if (!canSelect) return;
                      
                      if (isSelected) {
                        setCircleOfTrust(prev => prev.filter(id => id !== bond.id));
                      } else {
                        setCircleOfTrust(prev => [...prev, bond.id]);
                      }
                    }}
                    disabled={!canSelect}
                  >
                    <Image 
                      source={{ uri: bond.avatar || 'https://via.placeholder.com/50' }} 
                      style={styles.bondAvatar} 
                    />
                    <Text style={styles.bondName}>{bond.name}</Text>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={() => setShowBondsModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.modalSubmitButton}
                onPress={() => setShowBondsModal(false)}
              >
                <Text style={styles.modalSubmitText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Nickname Edit Modal */}
      <Modal
        visible={showNicknameModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCancelNickname}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Nickname</Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={handleCancelNickname}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>
              Your nickname is displayed in chats and profiles. Your wallet address (@username) is your unique identifier.
            </Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Nickname</Text>
              <TextInput
                style={styles.textInput}
                value={newNickname}
                onChangeText={setNewNickname}
                placeholder="Enter nickname"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
              />
              <TouchableOpacity 
                style={styles.generateButton}
                onPress={handleGenerateRandomNickname}
              >
                <Ionicons name="refresh" size={16} color="#3154A5" />
                <Text style={styles.generateButtonText}>Generate Random</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={handleCancelNickname}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.modalSubmitButton}
                onPress={handleSaveNickname}
              >
                <Text style={styles.modalSubmitText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <SubscriptionPurchaseModal
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        onPurchaseComplete={(newSubscription) => {
          setSubscription(newSubscription);
          setShowSubscriptionModal(false);
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa'
  },
  scrollView: {
    flex: 1
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  profileHeader: {
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e9ecef'
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#007AFF',
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff'
  },
  username: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4
  },
  walletUsername: {
    fontSize: 16,
    color: '#3154A5',
    fontWeight: '500',
    marginBottom: 4
  },
  email: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12
  },
  authMethodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f8ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#007AFF'
  },
  authMethodText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 6,
    fontWeight: '500'
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 16
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16
  },
  walletCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
  },
  walletTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
    flex: 1
  },
  managedBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12
  },
  managedText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600'
  },
  walletDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 16
  },
  walletAddressContainer: {
    marginBottom: 16
  },
  walletAddressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4
  },
  walletAddressText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#666',
    backgroundColor: '#fff',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  walletButton: {
    marginTop: 0,
    flex: 1
  },
  walletActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 0
  },
  settingsList: {
    gap: 1
  },
  accountList: {
    gap: 1
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  settingText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12
  },
  dangerText: {
    color: '#FF3B30'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333'
  },
  modalCloseButton: {
    padding: 4
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    lineHeight: 20
  },
  inputContainer: {
    marginBottom: 24
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333333',
    backgroundColor: '#F9FAFB'
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center'
  },
  modalCancelText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600'
  },
  modalSubmitButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center'
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600'
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#EBF5FF',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3154A5'
  },
  generateButtonText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
    marginLeft: 4
  },
  defaultAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#D1D5DB'
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  circleButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#EBF5FF',
    borderWidth: 1,
    borderColor: '#3154A5'
  },
  circleMembers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16
  },
  circleMember: {
    width: '14%',
    alignItems: 'center',
    marginBottom: 12
  },
  circleMemberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginBottom: 4
  },
  circleMemberName: {
    fontSize: 10,
    color: '#333',
    textAlign: 'center',
    fontWeight: '500'
  },
  emptyCircleSlot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4
  },
  emptySlotText: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'center'
  },
  circleProgress: {
    marginTop: 8
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 4
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500'
  },
  bondsList: {
    maxHeight: 300
  },
  bondItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  selectedBondItem: {
    backgroundColor: '#EBF5FF',
    borderColor: '#3154A5'
  },
  disabledBondItem: {
    opacity: 0.5
  },
  bondAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12
  },
  bondName: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    fontWeight: '500'
  },
  // Subscription styles
  usernameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4
  },
  subscriptionActive: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#0ea5e9'
  },
  subscriptionInactive: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  subscriptionInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  subscriptionDetails: {
    flex: 1
  },
  subscriptionType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2
  },
  subscriptionExpiry: {
    fontSize: 14,
    color: '#6b7280'
  },
  subscriptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4
  },
  subscriptionDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4
  },
  subscriptionPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#059669'
  },
  manageSubscriptionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#0ea5e9',
    borderRadius: 8
  },
  manageSubscriptionText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14
  },
  subscribeButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#059669',
    borderRadius: 8
  },
  subscribeButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14
  }
});

export default ProfileScreen;
