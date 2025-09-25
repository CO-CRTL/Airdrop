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
import AuthenticationService, { AuthUser } from '../services/AuthenticationService';
import NicknameGenerationService from '../services/NicknameGenerationService';

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const authService = AuthenticationService.getInstance();
  const nicknameService = NicknameGenerationService.getInstance();
  
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWalletAddress, setShowWalletAddress] = useState(false);
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  const [currentNickname, setCurrentNickname] = useState('');
  const [newNickname, setNewNickname] = useState('');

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

  const handleSettings = () => {
    // Navigate to settings screen
    console.log('Navigate to settings');
  };

  const renderProfileHeader = () => (
    <View style={styles.profileHeader}>
      <View style={styles.avatarContainer}>
        <Image
          source={{ uri: 'https://via.placeholder.com/100' }}
          style={styles.avatar}
        />
        <TouchableOpacity style={styles.editAvatarButton}>
          <Ionicons name="camera" size={16} color="#fff" />
        </TouchableOpacity>
      </View>
      
      <Text style={styles.username}>{currentNickname || user?.username || 'User'}</Text>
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

  const renderSettingsSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Settings</Text>
      
      <View style={styles.settingsList}>
        <TouchableOpacity style={styles.settingItem} onPress={handleSettings}>
          <View style={styles.settingLeft}>
            <Ionicons name="notifications" size={24} color="#666" />
            <Text style={styles.settingText}>Notifications</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleSettings}>
          <View style={styles.settingLeft}>
            <Ionicons name="shield-checkmark" size={24} color="#666" />
            <Text style={styles.settingText}>Security</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleSettings}>
          <View style={styles.settingLeft}>
            <Ionicons name="language" size={24} color="#666" />
            <Text style={styles.settingText}>Language</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleSettings}>
          <View style={styles.settingLeft}>
            <Ionicons name="help-circle" size={24} color="#666" />
            <Text style={styles.settingText}>Help & Support</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleSettings}>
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
        <TouchableOpacity style={styles.settingItem} onPress={handleSettings}>
          <View style={styles.settingLeft}>
            <Ionicons name="person" size={24} color="#666" />
            <Text style={styles.settingText}>Edit Profile</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleSettings}>
          <View style={styles.settingLeft}>
            <Ionicons name="key" size={24} color="#666" />
            <Text style={styles.settingText}>Change Password</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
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
        {renderSettingsSection()}
        {renderAccountSection()}
      </ScrollView>

      <WalletAddressModal
        visible={showWalletAddress}
        walletAddress={user?.walletAddress || ''}
        onClose={() => setShowWalletAddress(false)}
      />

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
  }
});

export default ProfileScreen;
      </Modal>



      {/* Add Bond Modal */}

      <Modal

        visible={showAddBondModal}

        transparent={true}

        animationType="fade"

        onRequestClose={handleAddBondCancel}

      >

        <View style={styles.modalOverlay}>

          <View style={styles.modalContent}>

            <View style={styles.modalHeader}>

              <Text style={styles.modalTitle}>Add New Bond</Text>

              <TouchableOpacity 

                style={styles.modalCloseButton}

                onPress={handleAddBondCancel}

              >

                <Ionicons name="close" size={24} color="#6B7280" />

              </TouchableOpacity>

            </View>

            

            <Text style={styles.modalDescription}>

              Enter the username of the person you want to bond with.

            </Text>

            

            <View style={styles.inputContainer}>

              <Text style={styles.inputLabel}>Username</Text>

              <TextInput

                style={styles.textInput}

                value={newBondUsername}

                onChangeText={setNewBondUsername}

                placeholder="Enter username"

                placeholderTextColor="#9CA3AF"

                autoCapitalize="none"

                autoCorrect={false}

              />

            </View>

            

            <View style={styles.modalButtons}>

              <TouchableOpacity 

                style={styles.modalCancelButton}

                onPress={handleAddBondCancel}

              >

                <Text style={styles.modalCancelText}>Cancel</Text>

              </TouchableOpacity>

              

              <TouchableOpacity 

                style={styles.modalSubmitButton}

                onPress={handleAddBondSubmit}

              >

                <Text style={styles.modalSubmitText}>Add Bond</Text>

              </TouchableOpacity>

            </View>

          </View>

        </View>

      </Modal>



      {/* Circle of Trust Management Modal */}

      <Modal

        visible={showCircleManageModal}

        transparent={true}

        animationType="fade"

        onRequestClose={handleCircleManageCancel}

      >

        <View style={styles.modalOverlay}>

          <View style={styles.modalContent}>

            <View style={styles.modalHeader}>

              <Text style={styles.modalTitle}>Manage Circle of Trust</Text>

              <TouchableOpacity 

                style={styles.modalCloseButton}

                onPress={handleCircleManageCancel}

              >

                <Ionicons name="close" size={24} color="#6B7280" />

              </TouchableOpacity>

            </View>

            

            <Text style={styles.modalDescription}>

              Add or remove members from your Circle of Trust by wallet address.

            </Text>

            

            <View style={styles.actionToggle}>

              <TouchableOpacity 

                style={[styles.toggleButton, circleManageAction === 'add' && styles.toggleButtonActive]}

                onPress={() => setCircleManageAction('add')}

              >

                <Text style={[styles.toggleButtonText, circleManageAction === 'add' && styles.toggleButtonTextActive]}>

                  Add Member

                </Text>

              </TouchableOpacity>

              <TouchableOpacity 

                style={[styles.toggleButton, circleManageAction === 'remove' && styles.toggleButtonActive]}

                onPress={() => setCircleManageAction('remove')}

              >

                <Text style={[styles.toggleButtonText, circleManageAction === 'remove' && styles.toggleButtonTextActive]}>

                  Remove Member

                </Text>

              </TouchableOpacity>

            </View>

            

            <View style={styles.inputContainer}>

              <Text style={styles.inputLabel}>Wallet Address</Text>

              <TextInput

                style={styles.textInput}

                value={circleManageWallet}

                onChangeText={setCircleManageWallet}

                placeholder="Enter wallet address"

                placeholderTextColor="#9CA3AF"

                autoCapitalize="none"

                autoCorrect={false}

              />

            </View>

            

            <View style={styles.modalButtons}>

              <TouchableOpacity 

                style={styles.modalCancelButton}

                onPress={handleCircleManageCancel}

              >

                <Text style={styles.modalCancelText}>Cancel</Text>

              </TouchableOpacity>

              

              <TouchableOpacity 

                style={styles.modalSubmitButton}

                onPress={handleCircleManageSubmit}

              >

                <Text style={styles.modalSubmitText}>

                  {circleManageAction === 'add' ? 'Add Member' : 'Remove Member'}

                </Text>

              </TouchableOpacity>

            </View>

          </View>

        </View>

      </Modal>



      {/* Profile Modal */}

      <Modal

        visible={showProfileModal}

        transparent={true}

        animationType="fade"

        onRequestClose={() => setShowProfileModal(false)}

      >

        <View style={styles.profileModalOverlay}>

          <View style={styles.profileModalContent}>

            <ScrollView showsVerticalScrollIndicator={false}>

              <View style={styles.profileModalHeader}>

                <Text style={styles.profileModalTitle}>Profile</Text>

                <TouchableOpacity 

                  style={styles.profileModalCloseButton}

                  onPress={() => setShowProfileModal(false)}

                >

                  <Ionicons name="close" size={24} color="#6B7280" />

                </TouchableOpacity>

              </View>

              

              {selectedUserProfile && (

                <>

                  {/* Profile Section */}

                  <View style={styles.profileModalSection}>

                    <View style={styles.profileModalAvatarContainer}>

                      {selectedUserProfile.avatar ? (

                        <Image source={{ uri: selectedUserProfile.avatar }} style={styles.profileModalAvatar} />

                      ) : (

                        <View style={styles.profileModalDefaultAvatar}>

                          <Text style={styles.profileModalAvatarText}>

                            {selectedUserProfile.username.charAt(0).toUpperCase()}

                          </Text>

                        </View>

                      )}

                    </View>

                    

                    <Text style={styles.profileModalUsername}>{selectedUserProfile.username}</Text>

                    <Text style={styles.profileModalEmail}>{selectedUserProfile.email}</Text>

                    <Text style={styles.profileModalJoinedDate}>

                      Joined {formatDate(selectedUserProfile.joined)}

                    </Text>

                    

                    {/* Stats Section */}

                    <View style={styles.profileModalStatsContainer}>

                      <View style={styles.profileModalStatItem}>

                        <Text style={styles.profileModalStatValue}>{selectedUserProfile.profileStats.created}</Text>

                        <Text style={styles.profileModalStatLabel}>Created</Text>

                      </View>

                      <View style={styles.profileModalStatDivider} />

                      <View style={styles.profileModalStatItem}>

                        <Text style={styles.profileModalStatValue}>{selectedUserProfile.profileStats.holding}</Text>

                        <Text style={styles.profileModalStatLabel}>Holding</Text>

                      </View>

                      <View style={styles.profileModalStatDivider} />

                      <View style={styles.profileModalStatItem}>

                        <Text style={styles.profileModalStatValue}>{selectedUserProfile.profileStats.bonds}</Text>

                        <Text style={styles.profileModalStatLabel}>Bonds</Text>

                      </View>

                    </View>

                    

                    {/* Bio Section */}

                    <View style={styles.profileModalBioContainer}>

                      <Text style={styles.profileModalBioText}>{selectedUserProfile.bio}</Text>

                    </View>

                  </View>

                  

                  {/* Circle of Trust */}

                  <View style={styles.profileModalCard}>

                    <Text style={styles.profileModalCardTitle}>Circle of Trust</Text>

                    <View style={styles.profileModalMembersContainer}>

                      {selectedUserProfile.circleMembers.map((member, index) => (

                        <View key={index} style={styles.profileModalMemberItem}>

                          {member ? (

                            <>

                              <View style={styles.profileModalMemberAvatar}>

                                <Image 

                                  source={{ uri: member.avatar }}

                                  style={styles.profileModalMemberAvatarImage}

                                />

                              </View>

                              <Text style={styles.profileModalMemberName} numberOfLines={1}>

                                {member.name}

                              </Text>

                              <Text style={styles.profileModalMemberStatus}>

                                {member.isActive ? 'Active' : 'Offline'}

                              </Text>

                            </>

                          ) : (

                            <>

                              <View style={[styles.profileModalMemberAvatar, styles.profileModalEmptySlot]}>

                                <Ionicons name="person" size={16} color="#9CA3AF" />

                              </View>

                              <Text style={[styles.profileModalMemberName, { color: '#9CA3AF' }]} numberOfLines={1}>

                                Empty

                              </Text>

                              <Text style={[styles.profileModalMemberStatus, { color: '#9CA3AF' }]}>

                                Slot

                              </Text>

                            </>

                          )}

                        </View>

                      ))}

                    </View>

                    <View style={styles.profileModalProgressContainer}>

                      <View style={styles.profileModalProgressBarContainer}>

                        <View 

                          style={[

                            styles.profileModalProgressBar, 

                            { 

                              width: `${(selectedUserProfile.circleMembers.filter(m => m !== null).length / 7) * 100}%`,

                            }

                          ]} 

                        >

                          <Text style={styles.profileModalProgressText}>

                            {selectedUserProfile.circleMembers.filter(m => m !== null).length}/7

                          </Text>

                        </View>

                      </View>

                    </View>

                  </View>

                  

                  {/* Account Stats */}

                  <View style={styles.profileModalCard}>

                    <Text style={styles.profileModalCardTitle}>Account Stats</Text>

                    <View style={styles.profileModalAccountStatsGrid}>

                      <View style={styles.profileModalAccountStatItem}>

                        <Ionicons name="wallet-outline" size={20} color="#3154A5" />

                        <View style={styles.profileModalAccountStatTextContainer}>

                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalCo.toFixed(3)}</Text>

                          <Text style={styles.profileModalAccountStatLabel}>Total CO Earned</Text>

                        </View>

                      </View>

                      

                      <View style={styles.profileModalAccountStatItem}>

                        <Ionicons name="footsteps-outline" size={20} color="#3154A5" />

                        <View style={styles.profileModalAccountStatTextContainer}>

                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalSteps.toLocaleString()}</Text>

                          <Text style={styles.profileModalAccountStatLabel}>Total Steps</Text>

                        </View>

                      </View>

                      

                      <View style={styles.profileModalAccountStatItem}>

                        <Ionicons name="finger-print-outline" size={20} color="#3154A5" />

                        <View style={styles.profileModalAccountStatTextContainer}>

                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalClicks.toLocaleString()}</Text>

                          <Text style={styles.profileModalAccountStatLabel}>Total Clicks</Text>

                        </View>

                      </View>

                      

                      <View style={styles.profileModalAccountStatItem}>

                        <Ionicons name="gift-outline" size={20} color="#3154A5" />

                        <View style={styles.profileModalAccountStatTextContainer}>

                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalAirdrops}</Text>

                          <Text style={styles.profileModalAccountStatLabel}>Total Airdrops</Text>

                        </View>

                      </View>

                      

                      <View style={styles.profileModalAccountStatItem}>

                        <Ionicons name="power-outline" size={20} color="#3154A5" />

                        <View style={styles.profileModalAccountStatTextContainer}>

                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalTimesOnline}</Text>

                          <Text style={styles.profileModalAccountStatLabel}>Times Online</Text>

                        </View>

                      </View>

                      

                      <View style={styles.profileModalAccountStatItem}>

                        <Ionicons name="flame-outline" size={20} color="#3154A5" />

                        <View style={styles.profileModalAccountStatTextContainer}>

                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.longestStreak}</Text>

                          <Text style={styles.profileModalAccountStatLabel}>Longest Streak</Text>

                        </View>

                      </View>

                    </View>

                  </View>

                </>

              )}

            </ScrollView>

          </View>

        </View>

      </Modal>



      {/* Legal Document Modals */}

      <LegalDocumentModal

        visible={showPrivacyPolicy}

        onClose={() => setShowPrivacyPolicy(false)}

        title={DOCUMENT_TITLES.PRIVACY_POLICY}

        content={PRIVACY_POLICY}

      />



      <LegalDocumentModal

        visible={showTermsOfService}

        onClose={() => setShowTermsOfService(false)}

        title={DOCUMENT_TITLES.TERMS_OF_SERVICE}

        content={TERMS_OF_SERVICE}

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

  },

  header: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    alignItems: 'center',

    paddingHorizontal: 16,

    paddingTop: Platform.OS === 'android' ? 40 : 16,

    marginBottom: 12,

  },

  headerRight: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 12,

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

  headerTitle: {

    fontSize: 28,

    fontWeight: 'bold',

    color: '#333333',

  },



  profileSection: {

    alignItems: 'center',

    padding: 20,

    marginBottom: 20,

  },

  avatarContainer: {

    position: 'relative',

    marginBottom: 16,

  },

  avatar: {

    width: 100,

    height: 100,

    borderRadius: 50,

  },

  defaultAvatar: {

    width: 100,

    height: 100,

    borderRadius: 50,

    backgroundColor: '#3154A5',

    alignItems: 'center',

    justifyContent: 'center',

  },

  avatarText: {

    fontSize: 36,

    fontWeight: 'bold',

    color: '#FFFFFF',

  },

  changeAvatarButton: {

    position: 'absolute',

    right: 0,

    bottom: 0,

    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: '#3154A5',

    alignItems: 'center',

    justifyContent: 'center',

    borderWidth: 2,

    borderColor: '#FFFFFF',

  },

  username: {

    fontSize: 24,

    fontWeight: 'bold',

    color: '#333333',

    marginBottom: 4,

  },

  email: {

    fontSize: 16,

    color: '#6B7280',

    marginBottom: 4,

  },

  addressRow: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    marginBottom: 4,

  },

  copyButton: {

    padding: 8,

    borderRadius: 6,

    backgroundColor: '#EBF5FF',

    marginLeft: 8,

  },

  joinedDate: {

    fontSize: 14,

    color: '#6B7280',

  },

  circleCard: {

    padding: 12,

    paddingTop: 0,

    marginHorizontal: 16,

    marginBottom: 16,

  },

  circleCardHeader: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    alignItems: 'center',

    paddingTop: 16,

    paddingBottom: 4,

  },

  circleCardTitle: {

    fontSize: 18,

    fontWeight: 'bold',

    color: '#333333',

  },

  circleButton: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: '#EBF5FF',

    alignItems: 'center',

    justifyContent: 'center',

    borderWidth: 1,

    borderColor: '#3154A5',

  },

  circleManageImage: {

    width: 51,

    height: 51,

    margin: 6,

  },

  membersContainer: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    gap: 8,

    marginTop: 12,

  },

  memberItem: {

    alignItems: 'center',

    padding: 6,

    paddingVertical: 4,

    backgroundColor: '#F9FAFB',

    borderRadius: 6,

    flex: 1,

    maxWidth: '13%',

  },

  memberAvatar: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#EBF5FF',

    alignItems: 'center',

    justifyContent: 'center',

    marginBottom: 2,

  },

  memberAvatarImage: {

    width: 48,

    height: 48,

    borderRadius: 24,

  },

  emptySlot: {

    borderWidth: 2,

    borderColor: '#3154A5',

    borderStyle: 'dashed',

  },

  memberName: {

    fontSize: 9,

    fontWeight: '500',

    color: '#333333',

    marginBottom: 1,

    textAlign: 'center',

  },

  memberStatus: {

    fontSize: 9,

    color: '#10B981',

    textAlign: 'center',

  },

  progressContainer: {

    marginTop: 8,

    paddingHorizontal: 2,

  },

  progressBarContainer: {

    height: 24,

    backgroundColor: '#E5E7EB',

    borderRadius: 12,

    overflow: 'hidden',

  },

  progressBar: {

    height: '100%',

    borderRadius: 12,

    justifyContent: 'center',

    alignItems: 'center',

    minWidth: 50,

  },

  progressText: {

    color: '#FFFFFF',

    fontSize: 12,

    fontWeight: '600',

  },

  statsContainer: {

    padding: 16,

  },

  statsGrid: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    justifyContent: 'space-between',

  },

  statGridItem: {

    width: '48%',

    flexDirection: 'row',

    alignItems: 'center',

    padding: 16,

    backgroundColor: '#F9FAFB',

    borderRadius: 8,

    marginBottom: 12,

  },

  statTextContainer: {

    marginLeft: 12,

    flex: 1,

  },

  statGridValue: {

    fontSize: 18,

    fontWeight: 'bold',

    color: '#333333',

    marginBottom: 2,

  },

  statGridLabel: {

    fontSize: 12,

    color: '#6B7280',

  },

  statItem: {

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 16,

  },

  statContent: {

    marginLeft: 16,

  },

  statValue: {

    fontSize: 18,

    fontWeight: 'bold',

    color: '#333333',

  },

  statLabel: {

    fontSize: 14,

    color: '#6B7280',

  },

  supportContainer: {

    padding: 16,

  },

  supportItem: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 12,

  },

  supportLabel: {

    fontSize: 16,

    color: '#333333',

    marginLeft: 16,

    flex: 1,

  },

  arrowIcon: {

    marginLeft: 'auto',

  },

  supportDivider: {

    height: 1,

    backgroundColor: '#E5E7EB',

  },

  logoutContainer: {

    padding: 20,

  },

  logoutButton: {

    marginVertical: 8,

  },

  deleteAccountLink: {

    alignItems: 'center',

    marginTop: 10,

    paddingVertical: 8,

  },

  deleteAccountText: {

    fontSize: 14,

    color: '#FF3B30',

    textDecorationLine: 'underline',

  },

  versionContainer: {

    alignItems: 'center',

    paddingBottom: 24,

  },

  versionText: {

    fontSize: 12,

    color: '#6B7280',

  },

  socialsContainer: {

    paddingHorizontal: 16,

    paddingVertical: 12,

  },

  socialsGrid: {

    gap: 12,

  },

  topRow: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    marginBottom: 12,

  },

  bottomRow: {

    flexDirection: 'row',

    justifyContent: 'space-evenly',

  },

  socialItemTop: {

    alignItems: 'center',

    padding: 8,

    backgroundColor: '#F9FAFB',

    borderRadius: 8,

    width: '23%',

    minWidth: 60,

  },

  socialItemBottom: {

    alignItems: 'center',

    padding: 8,

    backgroundColor: '#F9FAFB',

    borderRadius: 8,

    width: '30%',

    minWidth: 80,

  },

  socialName: {

    fontSize: 12,

    color: '#333333',

    marginTop: 4,

    textAlign: 'center',

  },

  dropdownContent: {

    paddingHorizontal: 16,

    paddingVertical: 12,

    backgroundColor: '#F9FAFB',

    marginHorizontal: 16,

    marginBottom: 8,

    borderRadius: 6,

  },

  dropdownText: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

  },

  faqScrollView: {

    maxHeight: 300,

  },

  faqItem: {

    marginBottom: 16,

    paddingBottom: 12,

    borderBottomWidth: 1,

    borderBottomColor: '#E5E7EB',

  },

  faqQuestion: {

    fontSize: 16,

    fontWeight: '600',

    color: '#333333',

    marginBottom: 8,

  },

  faqAnswer: {

    fontSize: 14,

    color: '#6B7280',

    lineHeight: 20,

  },

  referralButton: {

    backgroundColor: '#3154A5',

    paddingVertical: 12,

    paddingHorizontal: 24,

    borderRadius: 8,

    marginTop: 12,

    alignItems: 'center',

  },

  referralButtonDisabled: {

    backgroundColor: '#9CA3AF',

  },

  referralButtonText: {

    color: '#FFFFFF',

    fontSize: 16,

    fontWeight: '600',

  },

  referralButtonTextDisabled: {

    color: '#6B7280',

  },

  modalOverlay: {

    flex: 1,

    backgroundColor: 'rgba(0, 0, 0, 0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    paddingHorizontal: 20,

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

    elevation: 10,

  },

  modalHeader: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    alignItems: 'center',

    marginBottom: 16,

  },

  modalTitle: {

    fontSize: 20,

    fontWeight: 'bold',

    color: '#333333',

  },

  modalCloseButton: {

    padding: 4,

  },

  modalDescription: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 24,

    lineHeight: 20,

  },

  inputContainer: {

    marginBottom: 24,

  },

  inputLabel: {

    fontSize: 16,

    fontWeight: '600',

    color: '#333333',

    marginBottom: 8,

  },

  textInput: {

    borderWidth: 1,

    borderColor: '#D1D5DB',

    borderRadius: 8,

    paddingHorizontal: 16,

    paddingVertical: 12,

    fontSize: 16,

    color: '#333333',

    backgroundColor: '#F9FAFB',

  },

  modalButtons: {

    flexDirection: 'row',

    gap: 12,

  },

  modalCancelButton: {

    flex: 1,

    paddingVertical: 12,

    paddingHorizontal: 24,

    borderRadius: 8,

    borderWidth: 1,

    borderColor: '#D1D5DB',

    alignItems: 'center',

  },

  modalCancelText: {

    color: '#6B7280',

    fontSize: 16,

    fontWeight: '600',

  },

  modalSubmitButton: {

    flex: 1,

    backgroundColor: '#3154A5',

    paddingVertical: 12,

    paddingHorizontal: 24,

    borderRadius: 8,

    alignItems: 'center',

  },

  modalSubmitText: {

    color: '#FFFFFF',

    fontSize: 16,

    fontWeight: '600',

  },

  removeButton: {

    padding: 8,

    borderRadius: 6,

    backgroundColor: '#FEF2F2',

    marginLeft: 8,

  },

  profileStatsContainer: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    marginTop: 16,

    paddingHorizontal: 24,

  },

  profileStatItem: {

    alignItems: 'center',

    flex: 1,

  },

  profileStatValue: {

    fontSize: 20,

    fontWeight: 'bold',

    color: '#333333',

    marginBottom: 2,

  },

  profileStatLabel: {

    fontSize: 14,

    color: '#6B7280',

  },

  profileStatDivider: {

    width: 1,

    height: 24,

    backgroundColor: '#E5E7EB',

    marginHorizontal: 16,

  },

  bioContainer: {

    marginTop: 16,

    paddingHorizontal: 24,

    alignItems: 'center',

  },

  bioText: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 20,

    fontStyle: 'italic',

  },

  bioInput: {

    height: 80,

    textAlignVertical: 'top',

    paddingTop: 12,

  },



  cooldownContainer: {

    paddingHorizontal: 12,

    paddingVertical: 6,

    backgroundColor: '#FEF3C7',

    borderRadius: 12,

    borderWidth: 1,

    borderColor: '#F59E0B',

  },

  cooldownText: {

    fontSize: 12,

    color: '#92400E',

    fontWeight: '600',

  },

  themeSelector: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 8,

    backgroundColor: '#FFFFFF',

    paddingHorizontal: 12,

    paddingVertical: 8,

    borderRadius: 20,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 1 },

    shadowOpacity: 0.1,

    shadowRadius: 1,

    elevation: 1,

    position: 'relative',

  },

  themeDropdown: {

    position: 'absolute',

    top: 60,

    right: 20,

    backgroundColor: '#FFFFFF',

    borderRadius: 12,

    paddingVertical: 8,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 4 },

    shadowOpacity: 0.15,

    shadowRadius: 8,

    elevation: 8,

    zIndex: 1000,

    minWidth: 140,

  },

  themeOption: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 16,

    paddingVertical: 12,

    gap: 12,

  },

  selectedThemeOption: {

    backgroundColor: '#EBF5FF',

  },

  themeOptionText: {

    fontSize: 14,

    color: '#333333',

    fontWeight: '500',

  },

  selectedThemeText: {

    color: '#3154A5',

    fontWeight: '600',

  },

  themeOptionDivider: {

    height: 1,

    backgroundColor: '#E5E7EB',

    marginHorizontal: 16,

  },

  actionToggle: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    alignItems: 'center',

    marginBottom: 16,

  },

  toggleButton: {

    flex: 1,

    paddingVertical: 12,

    paddingHorizontal: 24,

    borderRadius: 8,

    borderWidth: 1,

    borderColor: '#D1D5DB',

    alignItems: 'center',

  },

  toggleButtonActive: {

    borderColor: '#3154A5',

  },

  toggleButtonText: {

    fontSize: 16,

    color: '#333333',

    fontWeight: '600',

  },

  toggleButtonTextActive: {

    color: '#3154A5',

    fontWeight: '600',

  },

  servicesContainer: {

    paddingHorizontal: 16,

    paddingVertical: 12,

  },

  servicesGrid: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    justifyContent: 'space-between',

    gap: 8,

  },

  serviceButton: {

    width: '31%',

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

    marginBottom: 8,

  },

  serviceText: {

    fontSize: 14,

    fontWeight: '500',

    color: '#3154A5',

  },

  // Profile Modal Styles

  profileModalOverlay: {

    flex: 1,

    backgroundColor: 'rgba(0, 0, 0, 0.5)',

    justifyContent: 'center',

    alignItems: 'center',

    paddingHorizontal: 20,

  },

  profileModalContent: {

    backgroundColor: '#FFFFFF',

    borderRadius: 16,

    width: '100%',

    maxWidth: 400,

    maxHeight: '90%',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 10 },

    shadowOpacity: 0.25,

    shadowRadius: 10,

    elevation: 10,

  },

  profileModalHeader: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    alignItems: 'center',

    padding: 20,

    borderBottomWidth: 1,

    borderBottomColor: '#E5E7EB',

  },

  profileModalTitle: {

    fontSize: 20,

    fontWeight: 'bold',

    color: '#333333',

  },

  profileModalCloseButton: {

    padding: 4,

  },

  profileModalSection: {

    alignItems: 'center',

    padding: 20,

  },

  profileModalAvatarContainer: {

    marginBottom: 12,

  },

  profileModalAvatar: {

    width: 80,

    height: 80,

    borderRadius: 40,

  },

  profileModalDefaultAvatar: {

    width: 80,

    height: 80,

    borderRadius: 40,

    backgroundColor: '#3154A5',

    alignItems: 'center',

    justifyContent: 'center',

  },

  profileModalAvatarText: {

    fontSize: 32,

    fontWeight: 'bold',

    color: '#FFFFFF',

  },

  profileModalUsername: {

    fontSize: 20,

    fontWeight: 'bold',

    color: '#333333',

    marginBottom: 4,

  },

  profileModalEmail: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 4,

  },

  profileModalJoinedDate: {

    fontSize: 12,

    color: '#6B7280',

    marginBottom: 16,

  },

  profileModalStatsContainer: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    paddingHorizontal: 20,

    marginBottom: 16,

  },

  profileModalStatItem: {

    alignItems: 'center',

    flex: 1,

  },

  profileModalStatValue: {

    fontSize: 18,

    fontWeight: 'bold',

    color: '#333333',

    marginBottom: 2,

  },

  profileModalStatLabel: {

    fontSize: 12,

    color: '#6B7280',

  },

  profileModalStatDivider: {

    width: 1,

    height: 20,

    backgroundColor: '#E5E7EB',

    marginHorizontal: 12,

  },

  profileModalBioContainer: {

    paddingHorizontal: 20,

    alignItems: 'center',

  },

  profileModalBioText: {

    fontSize: 14,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 18,

    fontStyle: 'italic',

  },

  profileModalCard: {

    marginHorizontal: 20,

    marginBottom: 16,

    padding: 16,

    backgroundColor: '#F9FAFB',

    borderRadius: 12,

    borderWidth: 1,

    borderColor: '#E5E7EB',

  },

  profileModalCardTitle: {

    fontSize: 16,

    fontWeight: 'bold',

    color: '#333333',

    marginBottom: 12,

  },

  profileModalMembersContainer: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    gap: 6,

    marginBottom: 12,

  },

  profileModalMemberItem: {

    alignItems: 'center',

    flex: 1,

    maxWidth: '13%',

  },

  profileModalMemberAvatar: {

    width: 32,

    height: 32,

    borderRadius: 16,

    backgroundColor: '#EBF5FF',

    alignItems: 'center',

    justifyContent: 'center',

    marginBottom: 2,

  },

  profileModalMemberAvatarImage: {

    width: 32,

    height: 32,

    borderRadius: 16,

  },

  profileModalEmptySlot: {

    borderWidth: 1,

    borderColor: '#D1D5DB',

    borderStyle: 'dashed',

    backgroundColor: '#F3F4F6',

  },

  profileModalMemberName: {

    fontSize: 8,

    fontWeight: '500',

    color: '#333333',

    marginBottom: 1,

    textAlign: 'center',

  },

  profileModalMemberStatus: {

    fontSize: 8,

    color: '#10B981',

    textAlign: 'center',

  },

  profileModalProgressContainer: {

    paddingHorizontal: 2,

  },

  profileModalProgressBarContainer: {

    height: 16,

    backgroundColor: '#E5E7EB',

    borderRadius: 8,

    overflow: 'hidden',

  },

  profileModalProgressBar: {

    height: '100%',

    borderRadius: 8,

    backgroundColor: '#8B5CF6',

    justifyContent: 'center',

    alignItems: 'center',

    minWidth: 30,

  },

  profileModalProgressText: {

    color: '#FFFFFF',

    fontSize: 10,

    fontWeight: '600',

  },

  profileModalAccountStatsGrid: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    justifyContent: 'space-between',

  },

  profileModalAccountStatItem: {

    width: '48%',

    flexDirection: 'row',

    alignItems: 'center',

    padding: 12,

    backgroundColor: '#FFFFFF',

    borderRadius: 8,

    marginBottom: 8,

  },

  profileModalAccountStatTextContainer: {

    marginLeft: 8,

    flex: 1,

  },

  profileModalAccountStatValue: {

    fontSize: 14,

    fontWeight: 'bold',

    color: '#333333',

    marginBottom: 2,

  },

  profileModalAccountStatLabel: {

    fontSize: 10,

    color: '#6B7280',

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

});



export default ProfileScreen; 