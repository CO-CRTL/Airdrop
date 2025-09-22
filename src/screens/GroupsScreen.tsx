import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity, 
  Image,
  ScrollView,
  Platform,
  Modal,
  TextInput,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Card from '../components/Card';

interface UserProfileData {
  id: string;
  username: string;
  avatar?: string;
  email: string;
  joined: Date;
  totalCo: number;
  totalSteps: number;
  totalClicks: number;
  totalAirdrops: number;
  totalTimesOnline: number;
  longestStreak: number;
  bio: string;
  circleMembers: Array<{
    id: string;
    name: string;
    avatar: string;
    isActive: boolean;
  } | null>;
  profileStats: {
    created: number;
    holding: number;
    bonds: number;
  };
}

const CircleOfTrustScreen: React.FC = () => {
  const [circleSize, setCircleSize] = useState<number>(3);
  const [maxCircleSize, setMaxCircleSize] = useState<number>(7);
  const [trustScore, setTrustScore] = useState<number>(0);
  
  // Add member modal state
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [newMemberUsername, setNewMemberUsername] = useState('');
  
  // Profile modal state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<UserProfileData | null>(null);
  
  useEffect(() => {
    // In a real app, this would fetch data from API
    // For demo, we'll use static values
    setCircleSize(3);
    setMaxCircleSize(7);
    calculateTrustScore(3, 7);
  }, []);
  
  const calculateTrustScore = (size: number, max: number) => {
    // Simple calculation for demo purposes
    const score = Math.round((size / max) * 100);
    setTrustScore(score);
  };
  
  const getCircleImage = () => {
    // Using vector icons instead of missing images
    return null; // Will use Ionicons based on circleSize/maxCircleSize
  };

  // Mock user profile data generator
  const generateUserProfile = (username: string, avatar?: string): UserProfileData => {
    const userId = Math.random().toString(36).substr(2, 9);
    return {
      id: userId,
      username,
      avatar: avatar || `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
      email: `addr1q${Math.random().toString(36).substr(2, 6)}...${Math.random().toString(36).substr(2, 6)}`,
      joined: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
      totalCo: Math.floor(Math.random() * 20000) + 5000,
      totalSteps: Math.floor(Math.random() * 2000000) + 1000000,
      totalClicks: Math.floor(Math.random() * 500000) + 100000,
      totalAirdrops: Math.floor(Math.random() * 500) + 50,
      totalTimesOnline: Math.floor(Math.random() * 300) + 50,
      longestStreak: Math.floor(Math.random() * 200) + 50,
      bio: "Circle of Trust member and Cardano enthusiast. Active in the community!",
      circleMembers: Array.from({ length: 7 }, (_, i) => 
        Math.random() > 0.3 ? {
          id: `member-${i}`,
          name: `Friend ${i + 1}`,
          avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
          isActive: Math.random() > 0.2
        } : null
      ),
      profileStats: {
        created: Math.floor(Math.random() * 10) + 1,
        holding: Math.floor(Math.random() * 25) + 5,
        bonds: Math.floor(Math.random() * 150) + 50
      }
    };
  };

  const handleUserProfilePress = (username: string, avatar?: string) => {
    const userProfile = generateUserProfile(username, avatar);
    setSelectedUserProfile(userProfile);
    setShowProfileModal(true);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Handle add member
  const handleAddMemberPress = () => {
    setShowAddMemberModal(true);
  };

  const handleAddMemberSubmit = () => {
    if (newMemberUsername.trim() === '') {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    // Add member logic here
    setNewMemberUsername('');
    setShowAddMemberModal(false);
    
    Alert.alert(
      'Invitation Sent!', 
      `Circle invitation sent to ${newMemberUsername.trim()}`,
      [{ text: 'OK' }]
    );
  };

  const handleAddMemberCancel = () => {
    setNewMemberUsername('');
    setShowAddMemberModal(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Circle of Trust</Text>
        </View>

        <Card title="Circle of Trust">
          <View style={styles.circleInfoContainer}>
            <View style={styles.circleImageContainer}>
              <Image 
                source={getCircleImage()} 
                style={styles.circleImage}
                resizeMode="contain"
              />
            </View>
            <View style={styles.circleStatsContainer}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Trust Score</Text>
                <Text style={styles.statValue}>{trustScore}/100</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Circle Size</Text>
                <Text style={styles.statValue}>{circleSize}/{maxCircleSize}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Mining Bonus</Text>
                <Text style={styles.statValue}>+{Math.round(trustScore / 10)}%</Text>
              </View>
            </View>
          </View>
          
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity style={styles.actionButton} onPress={handleAddMemberPress}>
              <Ionicons name="person-add-outline" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Add Member</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="share-social-outline" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Share Link</Text>
            </TouchableOpacity>
          </View>
        </Card>
        
        <Card title="Circle Members">
          <View style={styles.membersList}>
            {circleSize > 0 ? (
              [...Array(circleSize)].map((_, index) => (
                <View key={index} style={styles.memberItem}>
                  <TouchableOpacity 
                    style={styles.memberAvatar}
                    onPress={() => handleUserProfilePress(`Member ${index + 1}`, `https://i.pravatar.cc/150?img=${index + 10}`)}
                  >
                    <Ionicons name="person" size={24} color="#3154A5" />
                  </TouchableOpacity>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>Member {index + 1}</Text>
                    <Text style={styles.memberStatus}>Active</Text>
                  </View>
                  <View style={styles.memberAction}>
                    <Ionicons name="ellipsis-vertical" size={20} color="#6B7280" />
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No members in your circle yet</Text>
            )}
          </View>
        </Card>
        
        <Card title="Circle Benefits">
          <View style={styles.benefitsContainer}>
            <View style={styles.benefitItem}>
              <View style={styles.benefitIcon}>
                <Ionicons name="trending-up" size={24} color="#3154A5" />
              </View>
              <View style={styles.benefitInfo}>
                <Text style={styles.benefitTitle}>Increased Mining Rate</Text>
                <Text style={styles.benefitDescription}>Earn more CO tokens with each daily mining</Text>
              </View>
            </View>
            
            <View style={styles.benefitItem}>
              <View style={styles.benefitIcon}>
                <Ionicons name="gift" size={24} color="#3154A5" />
              </View>
              <View style={styles.benefitInfo}>
                <Text style={styles.benefitTitle}>Special Rewards</Text>
                <Text style={styles.benefitDescription}>Unlock exclusive rewards and bonuses</Text>
              </View>
            </View>
            
            <View style={styles.benefitItem}>
              <View style={styles.benefitIcon}>
                <Ionicons name="shield-checkmark" size={24} color="#3154A5" />
              </View>
              <View style={styles.benefitInfo}>
                <Text style={styles.benefitTitle}>Trust Verification</Text>
                <Text style={styles.benefitDescription}>Higher trust score for verified transactions</Text>
              </View>
            </View>
          </View>
        </Card>
      </ScrollView>

      {/* Add Member Modal */}
      <Modal
        visible={showAddMemberModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleAddMemberCancel}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Circle Member</Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={handleAddMemberCancel}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>
              Enter the username of the person you want to invite to your Circle of Trust.
            </Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Username</Text>
              <TextInput
                style={styles.textInput}
                value={newMemberUsername}
                onChangeText={setNewMemberUsername}
                placeholder="Enter username"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={handleAddMemberCancel}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.modalSubmitButton}
                onPress={handleAddMemberSubmit}
              >
                <Text style={styles.modalSubmitText}>Add Bond</Text>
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
  circleInfoContainer: {
    flexDirection: 'row',
    padding: 16,
  },
  circleImageContainer: {
    width: '60%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleImage: {
    width: '100%',
    height: 180,
  },
  circleStatsContainer: {
    width: '40%',
    justifyContent: 'center',
  },
  statRow: {
    marginBottom: 16,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginLeft: 8,
  },
  membersList: {
    padding: 8,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
  },
  memberStatus: {
    fontSize: 14,
    color: '#10B981',
  },
  memberAction: {
    padding: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    padding: 24,
  },
  benefitsContainer: {
    padding: 8,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  benefitIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  benefitInfo: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  benefitDescription: {
    fontSize: 14,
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
});

export default CircleOfTrustScreen; 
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

  circleInfoContainer: {

    flexDirection: 'row',

    padding: 16,

  },

  circleImageContainer: {

    width: '60%',

    alignItems: 'center',

    justifyContent: 'center',

  },

  circleImage: {

    width: '100%',

    height: 180,

  },

  circleStatsContainer: {

    width: '40%',

    justifyContent: 'center',

  },

  statRow: {

    marginBottom: 16,

  },

  statLabel: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 4,

  },

  statValue: {

    fontSize: 18,

    fontWeight: 'bold',

    color: '#3154A5',

  },

  actionButtonsContainer: {

    flexDirection: 'row',

    justifyContent: 'space-around',

    paddingHorizontal: 16,

    paddingBottom: 16,

  },

  actionButton: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: '#3154A5',

    paddingVertical: 12,

    paddingHorizontal: 16,

    borderRadius: 8,

    flex: 1,

    marginHorizontal: 8,

  },

  actionButtonText: {

    color: '#FFFFFF',

    fontWeight: '600',

    marginLeft: 8,

  },

  membersList: {

    padding: 8,

  },

  memberItem: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 12,

    borderBottomWidth: 1,

    borderBottomColor: '#E5E7EB',

  },

  memberAvatar: {

    width: 40,

    height: 40,

    borderRadius: 20,

    backgroundColor: '#EBF5FF',

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: 12,

  },

  memberInfo: {

    flex: 1,

  },

  memberName: {

    fontSize: 16,

    fontWeight: '500',

    color: '#333333',

  },

  memberStatus: {

    fontSize: 14,

    color: '#10B981',

  },

  memberAction: {

    padding: 8,

  },

  emptyText: {

    fontSize: 16,

    color: '#6B7280',

    textAlign: 'center',

    padding: 24,

  },

  benefitsContainer: {

    padding: 8,

  },

  benefitItem: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 16,

    borderBottomWidth: 1,

    borderBottomColor: '#E5E7EB',

  },

  benefitIcon: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#EBF5FF',

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: 16,

  },

  benefitInfo: {

    flex: 1,

  },

  benefitTitle: {

    fontSize: 16,

    fontWeight: '600',

    color: '#333333',

    marginBottom: 4,

  },

  benefitDescription: {

    fontSize: 14,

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

});



export default CircleOfTrustScreen; 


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

  circleInfoContainer: {

    flexDirection: 'row',

    padding: 16,

  },

  circleImageContainer: {

    width: '60%',

    alignItems: 'center',

    justifyContent: 'center',

  },

  circleImage: {

    width: '100%',

    height: 180,

  },

  circleStatsContainer: {

    width: '40%',

    justifyContent: 'center',

  },

  statRow: {

    marginBottom: 16,

  },

  statLabel: {

    fontSize: 14,

    color: '#6B7280',

    marginBottom: 4,

  },

  statValue: {

    fontSize: 18,

    fontWeight: 'bold',

    color: '#3154A5',

  },

  actionButtonsContainer: {

    flexDirection: 'row',

    justifyContent: 'space-around',

    paddingHorizontal: 16,

    paddingBottom: 16,

  },

  actionButton: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: '#3154A5',

    paddingVertical: 12,

    paddingHorizontal: 16,

    borderRadius: 8,

    flex: 1,

    marginHorizontal: 8,

  },

  actionButtonText: {

    color: '#FFFFFF',

    fontWeight: '600',

    marginLeft: 8,

  },

  membersList: {

    padding: 8,

  },

  memberItem: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 12,

    borderBottomWidth: 1,

    borderBottomColor: '#E5E7EB',

  },

  memberAvatar: {

    width: 40,

    height: 40,

    borderRadius: 20,

    backgroundColor: '#EBF5FF',

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: 12,

  },

  memberInfo: {

    flex: 1,

  },

  memberName: {

    fontSize: 16,

    fontWeight: '500',

    color: '#333333',

  },

  memberStatus: {

    fontSize: 14,

    color: '#10B981',

  },

  memberAction: {

    padding: 8,

  },

  emptyText: {

    fontSize: 16,

    color: '#6B7280',

    textAlign: 'center',

    padding: 24,

  },

  benefitsContainer: {

    padding: 8,

  },

  benefitItem: {

    flexDirection: 'row',

    alignItems: 'center',

    paddingVertical: 16,

    borderBottomWidth: 1,

    borderBottomColor: '#E5E7EB',

  },

  benefitIcon: {

    width: 48,

    height: 48,

    borderRadius: 24,

    backgroundColor: '#EBF5FF',

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: 16,

  },

  benefitInfo: {

    flex: 1,

  },

  benefitTitle: {

    fontSize: 16,

    fontWeight: '600',

    color: '#333333',

    marginBottom: 4,

  },

  benefitDescription: {

    fontSize: 14,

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

});



export default CircleOfTrustScreen; 