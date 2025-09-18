import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView, 
  TouchableOpacity, 
  Image,
  Switch,
  Alert,
  Modal,
  TextInput,
  Linking,
  Clipboard,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LanguageSelector from '../components/LanguageSelector';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/types';
import { getCurrentUser } from 'aws-amplify/auth';
import { useAuth } from '../context/AWSAuthContext';

import Card from '../components/Card';
import Button from '../components/Button';
import LegalDocumentModal from '../components/LegalDocumentModal';
import { PRIVACY_POLICY, TERMS_OF_SERVICE, DOCUMENT_TITLES } from '../constants/legalDocuments';

// Import the local avatar image
const avatarImage = require('../../assets/Profile/pfp.png');
const circleNotFullImage = require('../../assets/Profile/Group 2354.png');
const circleFullImage = require('../../assets/Profile/Group 2356.png');

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList>;

interface UserProfile {
  username: string;
  email: string;
  avatar?: string;
  joined: Date;
  totalCo: number;
  totalSteps: number;
  totalClicks: number;
  totalAirdrops: number;
  totalTimesOnline: number;
  longestStreak: number;
  settings: {
    notifications: boolean;
    darkMode: boolean;
    trackSteps: boolean;
  }
}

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

interface CircleMember {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
}

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const { signOut } = useAuth();
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  const [userProfile, setUserProfile] = useState<UserProfile>({
    username: '',
    email: '',
    avatar: avatarImage,
    joined: new Date(),
    totalCo: 0,
    totalSteps: 0,
    totalClicks: 0,
    totalAirdrops: 0,
    totalTimesOnline: 0,
    longestStreak: 0,
    settings: {
      notifications: true,
      darkMode: false,
      trackSteps: true,
    }
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [circleSize, setCircleSize] = useState<number>(7);
  const [maxCircleSize] = useState<number>(7);
  const [expandedSections, setExpandedSections] = useState({
    socials: false,
    faq: false,
    services: false,
  });

  // Legal document modal states
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [showTermsOfService, setShowTermsOfService] = useState(false);

  // Static circle members - all 7 slots filled
  const [circleMembers, setCircleMembers] = useState<(CircleMember | null)[]>([
    { id: '1', name: 'Alice', avatar: 'https://i.pravatar.cc/150?img=1', isActive: true },
    { id: '2', name: 'Bob', avatar: 'https://i.pravatar.cc/150?img=2', isActive: true },
    { id: '3', name: 'Charlie', avatar: 'https://i.pravatar.cc/150?img=3', isActive: true },
    { id: '4', name: 'Diana', avatar: 'https://i.pravatar.cc/150?img=4', isActive: true },
    { id: '5', name: 'Eve', avatar: 'https://i.pravatar.cc/150?img=5', isActive: true },
    { id: '6', name: 'Frank', avatar: 'https://i.pravatar.cc/150?img=6', isActive: true },
    { id: '7', name: 'Grace', avatar: 'https://i.pravatar.cc/150?img=7', isActive: true },
  ]);

  // Referral state
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [referralUsername, setReferralUsername] = useState('');
  const [referralCompleted, setReferralCompleted] = useState(false);
  const [referredUser, setReferredUser] = useState<string | null>(null);

  // Edit profile state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editBio, setEditBio] = useState('Insert your cool and creative bio here!');
  const [tempBio, setTempBio] = useState(editBio);
  const [tempUsername, setTempUsername] = useState(userProfile.username);

  // Theme selection state
  const [selectedTheme, setSelectedTheme] = useState<'bright' | 'dark' | 'snake'>('bright');
  const [showThemeDropdown, setShowThemeDropdown] = useState(false);

  // Add bond modal state
  const [showAddBondModal, setShowAddBondModal] = useState(false);
  const [newBondUsername, setNewBondUsername] = useState('');

  // Bonds modal state
  const [showBondsModal, setShowBondsModal] = useState(false);
  const [bondsList] = useState([
    { id: '1', name: 'Alice Johnson', strength: 'Strong', duration: '6 months', avatar: 'https://i.pravatar.cc/150?img=1' },
    { id: '2', name: 'Bob Smith', strength: 'Medium', duration: '3 months', avatar: 'https://i.pravatar.cc/150?img=2' },
    { id: '3', name: 'Charlie Brown', strength: 'Strong', duration: '8 months', avatar: 'https://i.pravatar.cc/150?img=3' },
    { id: '4', name: 'Diana Ross', strength: 'Weak', duration: '1 month', avatar: 'https://i.pravatar.cc/150?img=4' },
    { id: '5', name: 'Eve Wilson', strength: 'Strong', duration: '12 months', avatar: 'https://i.pravatar.cc/150?img=5' },
  ]);

  // Circle of Trust management modal state
  const [showCircleManageModal, setShowCircleManageModal] = useState(false);
  const [circleManageWallet, setCircleManageWallet] = useState('');
  const [circleManageAction, setCircleManageAction] = useState<'add' | 'remove'>('add');

  // Profile modal state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<UserProfileData | null>(null);

  // Fetch real user data on component mount
  useEffect(() => {
    fetchUserProfileData();
  }, []);

  // Update temp values when modal opens or user profile changes
  useEffect(() => {
    setTempUsername(userProfile.username);
  }, [userProfile.username]);

  // Theme selection handlers
  const getThemeIcon = (theme: 'bright' | 'dark' | 'snake') => {
    switch (theme) {
      case 'bright': return 'sunny';
      case 'dark': return 'moon';
      case 'snake': return 'color-palette';
      default: return 'sunny';
    }
  };

  const fetchUserProfileData = async () => {
    try {
      setIsLoading(true);
      
      // Import services
      const ActivityDataService = (await import('../services/ActivityDataService')).default;
      const OnlineTrackingService = (await import('../services/OnlineTrackingService')).default;
      const AirdropService = (await import('../services/AirdropService')).default;
      
      const user = await getCurrentUser();
      if (!user) return;

      // Get user activity stats
      const activityService = ActivityDataService.getInstance();
      const activityStats = await activityService.getUserActivityStats();
      
      // Get online stats
      const onlineService = OnlineTrackingService.getInstance();
      const onlineStats = await onlineService.getUserOnlineStats();
      
      // Get airdrop claims
      const airdropService = AirdropService.getInstance();
      const airdropClaims = await airdropService.getUserAirdropClaims(user.userId);
      
      // Calculate total airdrops claimed
      const totalAirdrops = airdropClaims.filter(claim => claim.status === 'completed').length;
      
      // Calculate longest streak (for now, estimate based on total time online)
      const longestStreak = Math.floor(onlineStats.totalTimeOnline / (24 * 3600)); // Days online
      
      setUserProfile({
        username: user.username || 'User',
        email: user.email || '',
        avatar: avatarImage,
        joined: new Date(), // This would come from user creation date
        totalCo: activityStats.totalCOEarned,
        totalSteps: activityStats.totalSteps,
        totalClicks: activityStats.totalClicks,
        totalAirdrops: totalAirdrops,
        totalTimesOnline: onlineStats.totalSessions,
        longestStreak: longestStreak,
        settings: {
          notifications: true,
          darkMode: false,
          trackSteps: true,
        }
      });
      
    } catch (error) {
      console.error('Error fetching user profile data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
  };

  const getThemeColor = (theme: 'bright' | 'dark' | 'snake') => {
    switch (theme) {
      case 'bright': return '#F59E0B';
      case 'dark': return '#9CA3AF';
      case 'snake': return '#8B5CF6';
      default: return '#F59E0B';
    }
  };

  const handleThemeSelect = (theme: 'bright' | 'dark' | 'snake') => {
    setSelectedTheme(theme);
    setShowThemeDropdown(false);
    // Update dark mode setting based on selection
    setUserProfile(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        darkMode: theme === 'dark'
      }
    }));
  };

  // Toggle dropdown sections
  const toggleSection = (section: 'socials' | 'faq' | 'services') => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Legal document handlers
  const handleTermsPress = () => {
    setShowTermsOfService(true);
  };

  const handlePrivacyPress = () => {
    setShowPrivacyPolicy(true);
  };

  // Remove member from circle
  const removeMember = (index: number) => {
    Alert.alert(
      'Remove Member',
      'Are you sure you want to remove this member from your Circle of Trust?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          onPress: () => {
            setCircleMembers(prev => {
              const newMembers = [...prev];
              newMembers[index] = null;
              return newMembers;
            });
          },
          style: 'destructive'
        }
      ]
    );
  };

  // Navigate to bonds/groups section
  const navigateToBonds = () => {
    navigation.navigate('Groups');
  };

  // Circle of Trust management handlers
  const handleCircleManage = () => {
    setShowCircleManageModal(true);
  };

  const handleCircleManageSubmit = () => {
    if (circleManageWallet.trim() === '') {
      Alert.alert('Error', 'Please enter a wallet address');
      return;
    }

    if (circleManageAction === 'add') {
      // Add member logic
      const emptySlotIndex = circleMembers.findIndex(member => member === null);
      if (emptySlotIndex !== -1) {
        const newMember: CircleMember = {
          id: Date.now().toString(),
          name: `User ${circleManageWallet.slice(-4)}`,
          avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
          isActive: true
        };
        
        setCircleMembers(prev => {
          const newMembers = [...prev];
          newMembers[emptySlotIndex] = newMember;
          return newMembers;
        });
        
        Alert.alert('Success', `Added member with wallet ${circleManageWallet.slice(0, 6)}...${circleManageWallet.slice(-4)}`);
      } else {
        Alert.alert('Error', 'Circle of Trust is full');
      }
    } else {
      // Remove member logic
      Alert.alert('Remove Member', `Remove member with wallet ${circleManageWallet.slice(0, 6)}...${circleManageWallet.slice(-4)}?`, [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          onPress: () => {
            // Find and remove member (simplified logic)
            setCircleMembers(prev => {
              const newMembers = [...prev];
              const removeIndex = newMembers.findIndex(member => member !== null);
              if (removeIndex !== -1) {
                newMembers[removeIndex] = null;
              }
              return newMembers;
            });
            Alert.alert('Success', 'Member removed from Circle of Trust');
          },
          style: 'destructive'
        }
      ]);
    }

    setCircleManageWallet('');
    setShowCircleManageModal(false);
  };

  const handleCircleManageCancel = () => {
    setCircleManageWallet('');
    setShowCircleManageModal(false);
  };

  const isCircleFull = () => {
    return circleMembers.every(member => member !== null);
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout? You will not be able to log in again for 48 hours.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Logout',
          onPress: async () => {
            setIsLoading(true);
            
            try {
              // Sign out using the auth context
              await signOut();
              
              // Navigate to login screen using CommonActions
              navigation.dispatch(
                CommonActions.reset({
                  index: 0,
                  routes: [{ name: 'Auth' }]
                })
              );
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert('Error', 'Failed to logout. Please try again.');
            } finally {
              setIsLoading(false);
            }
          },
          style: 'destructive'
        }
      ]
    );
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getProgressColor = (count: number) => {
    if (count >= 5) return '#8B5CF6'; // Purple for Strong
    if (count >= 4) return '#10B981'; // Green for Good
    return '#F59E0B'; // Yellow for Weak
  };

  const getProgressStatus = (count: number) => {
    if (count >= 5) return 'Strong';
    if (count >= 4) return 'Good';
    return 'Weak';
  };

  // Handle referral submission
  const handleReferralSubmit = () => {
    if (referralUsername.trim() === '') {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    // Simulate referral process
    setReferredUser(referralUsername.trim());
    setReferralCompleted(true);
    setShowReferralModal(false);
    setReferralUsername('');
    
    Alert.alert(
      'Referral Sent!', 
      `Referral invitation sent to ${referralUsername.trim()}`,
      [{ text: 'OK' }]
    );
  };

  // Handle referral button press (disabled when cooldown active)
  const handleReferralPress = () => {
    if (!referralCompleted) {
      setShowReferralModal(true);
    }
  };

  // Handle edit profile save
  const handleEditSave = () => {
    setEditBio(tempBio);
    setUserProfile(prev => ({
      ...prev,
      username: tempUsername
    }));
    setShowEditModal(false);
    Alert.alert('Success', 'Profile updated successfully!');
  };

  // Handle edit profile cancel
  const handleEditCancel = () => {
    setTempBio(editBio); // Reset to original value
    setTempUsername(userProfile.username); // Reset to original username
    setShowEditModal(false);
  };

  // Get bond strength color
  const getBondStrengthColor = (strength: string) => {
    switch (strength) {
      case 'Strong': return '#10B981';
      case 'Medium': return '#F59E0B';
      case 'Weak': return '#EF4444';
      default: return '#6B7280';
    }
  };

  // Handle add bond
  const handleAddBondPress = () => {
    setShowAddBondModal(true);
  };

  const handleAddBondSubmit = () => {
    if (newBondUsername.trim() === '') {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    setNewBondUsername('');
    setShowAddBondModal(false);
    
    Alert.alert(
      'Bond Request Sent!', 
      `Bond request sent to ${newBondUsername.trim()}`,
      [{ text: 'OK' }]
    );
  };

  const handleAddBondCancel = () => {
    setNewBondUsername('');
    setShowAddBondModal(false);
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
      bio: "Circle of Trust member and active in the Cardano community!",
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

  const copyWalletAddress = () => {
    Clipboard.setString(userProfile.email);
    Alert.alert('Copied!', 'Wallet address copied to clipboard');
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <View style={styles.onlineIndicator}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>12,435 Online</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.themeSelector}
              onPress={() => setShowThemeDropdown(!showThemeDropdown)}
            >
              <Ionicons 
                name={getThemeIcon(selectedTheme)} 
                size={22} 
                color={getThemeColor(selectedTheme)} 
              />
              <Ionicons name="chevron-down" size={16} color="#6B7280" />
            </TouchableOpacity>
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={handleLanguageChange}
            />
          </View>
          {showThemeDropdown && (
            <View style={styles.themeDropdown}>
              <TouchableOpacity 
                style={[styles.themeOption, selectedTheme === 'bright' && styles.selectedThemeOption]}
                onPress={() => handleThemeSelect('bright')}
              >
                <Ionicons name="sunny" size={20} color="#F59E0B" />
                <Text style={[styles.themeOptionText, selectedTheme === 'bright' && styles.selectedThemeText]}>
                  Bright
                </Text>
              </TouchableOpacity>
              <View style={styles.themeOptionDivider} />
              <TouchableOpacity 
                style={[styles.themeOption, selectedTheme === 'dark' && styles.selectedThemeOption]}
                onPress={() => handleThemeSelect('dark')}
              >
                <Ionicons name="moon" size={20} color="#9CA3AF" />
                <Text style={[styles.themeOptionText, selectedTheme === 'dark' && styles.selectedThemeText]}>
                  Dark
                </Text>
              </TouchableOpacity>
              <View style={styles.themeOptionDivider} />
              <TouchableOpacity 
                style={[styles.themeOption, selectedTheme === 'snake' && styles.selectedThemeOption]}
                onPress={() => handleThemeSelect('snake')}
              >
                <Ionicons name="color-palette" size={20} color="#8B5CF6" />
                <Text style={[styles.themeOptionText, selectedTheme === 'snake' && styles.selectedThemeText]}>
                  Snake
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            {userProfile.avatar ? (
              <Image source={userProfile.avatar} style={styles.avatar} />
            ) : (
              <View style={styles.defaultAvatar}>
                <Text style={styles.avatarText}>
                  {userProfile.username.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <TouchableOpacity style={styles.changeAvatarButton} onPress={() => setShowEditModal(true)}>
              <Ionicons name="pencil" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.username}>{userProfile.username}</Text>
          <View style={styles.addressRow}>
            <Text style={styles.email}>
              addr1q9nxf2...qg56dwv
            </Text>
            <TouchableOpacity 
              style={styles.copyButton}
              onPress={copyWalletAddress}
            >
              <Ionicons name="copy-outline" size={16} color="#3154A5" />
            </TouchableOpacity>
          </View>
          <Text style={styles.joinedDate}>
            Joined {formatDate(userProfile.joined)}
          </Text>
          
          {/* Stats Section */}
          <View style={styles.profileStatsContainer}>
            <View style={styles.profileStatItem}>
              <Text style={styles.profileStatValue}>4</Text>
              <Text style={styles.profileStatLabel}>Created</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStatItem}>
              <Text style={styles.profileStatValue}>15</Text>
              <Text style={styles.profileStatLabel}>Holding</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <TouchableOpacity style={styles.profileStatItem} onPress={() => setShowBondsModal(true)}>
              <Text style={styles.profileStatValue}>101</Text>
              <Text style={styles.profileStatLabel}>Bonds</Text>
            </TouchableOpacity>
          </View>
          
          {/* Bio Section */}
          <View style={styles.bioContainer}>
            <Text style={styles.bioText}>{editBio}</Text>
          </View>
        </View>
        
        <Card style={styles.circleCard}>
          <View style={styles.circleCardHeader}>
            <Text style={styles.circleCardTitle}>Circle of Trust</Text>
            <TouchableOpacity style={styles.circleButton} onPress={handleCircleManage}>
              <Image 
                source={isCircleFull() ? circleFullImage : circleNotFullImage}
                style={styles.circleManageImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
          <View style={styles.membersContainer}>
            {circleMembers.map((member, index) => {
              if (member) {
                // Existing member
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.memberItem}
                    onPress={() => handleUserProfilePress(member.name, member.avatar)}
                    onLongPress={() => removeMember(index)}
                  >
                    <View style={[styles.memberAvatar, { backgroundColor: '#EBF5FF' }]}>
                      <Image 
                        source={{ uri: member.avatar }}
                        style={styles.memberAvatarImage}
                      />
                    </View>
                    <Text style={[styles.memberName, { color: '#333333' }]} numberOfLines={1}>
                      {member.name}
                    </Text>
                    <Text style={[styles.memberStatus, { color: '#10B981' }]}>
                      {member.isActive ? 'Active' : 'Offline'}
                    </Text>
                  </TouchableOpacity>
                );
              } else {
                // Empty slot with + icon
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.memberItem}
                    onPress={handleCircleManage}
                  >
                    <View style={[styles.memberAvatar, styles.emptySlot]}>
                      <Ionicons name="add" size={24} color="#3154A5" />
                    </View>
                    <Text style={[styles.memberName, { color: '#6B7280' }]} numberOfLines={1}>
                      Add Friend
                    </Text>
                    <Text style={[styles.memberStatus, { color: '#6B7280' }]}>
                      Empty
                    </Text>
                  </TouchableOpacity>
                );
              }
            })}
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressBarContainer}>
              <View 
                style={[
                  styles.progressBar, 
                  { 
                    width: `${(circleMembers.filter(m => m !== null).length / 7) * 100}%`,
                    backgroundColor: '#8B5CF6'
                  }
                ]} 
              >
                <Text style={styles.progressText}>
                  {circleMembers.filter(m => m !== null).length}/7
                </Text>
              </View>
            </View>
          </View>
        </Card>
        
        <Card title="Account Stats">
          <View style={styles.statsContainer}>
            <View style={styles.statsGrid}>
              <View style={styles.statGridItem}>
                <Ionicons name="wallet-outline" size={24} color="#3154A5" />
                <View style={styles.statTextContainer}>
                  <Text style={styles.statGridValue}>{userProfile.totalCo.toFixed(3)}</Text>
                  <Text style={styles.statGridLabel}>Total CO Earned</Text>
                </View>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="footsteps-outline" size={24} color="#3154A5" />
                <View style={styles.statTextContainer}>
                  <Text style={styles.statGridValue}>{userProfile.totalSteps.toLocaleString()}</Text>
                  <Text style={styles.statGridLabel}>Total Steps</Text>
                </View>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="finger-print-outline" size={24} color="#3154A5" />
                <View style={styles.statTextContainer}>
                  <Text style={styles.statGridValue}>{userProfile.totalClicks.toLocaleString()}</Text>
                  <Text style={styles.statGridLabel}>Total Clicks</Text>
                </View>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="gift-outline" size={24} color="#3154A5" />
                <View style={styles.statTextContainer}>
                  <Text style={styles.statGridValue}>{userProfile.totalAirdrops}</Text>
                  <Text style={styles.statGridLabel}>Total Airdrops</Text>
                </View>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="power-outline" size={24} color="#3154A5" />
                <View style={styles.statTextContainer}>
                  <Text style={styles.statGridValue}>{userProfile.totalTimesOnline}</Text>
                  <Text style={styles.statGridLabel}>Times Online</Text>
                </View>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="flame-outline" size={24} color="#3154A5" />
                <View style={styles.statTextContainer}>
                  <Text style={styles.statGridValue}>{userProfile.longestStreak}</Text>
                  <Text style={styles.statGridLabel}>Longest Streak</Text>
                </View>
              </View>
            </View>
          </View>
        </Card>
        
        <Card title="Information">
          <View style={styles.supportContainer}>
            <TouchableOpacity 
              style={styles.supportItem} 
              onPress={handleReferralPress}
              disabled={referralCompleted}
            >
              <Ionicons name="person-add-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>
                {referralCompleted ? `Referred: ${referredUser}` : 'Refer a Friend'}
              </Text>
              {referralCompleted ? (
                <View style={styles.cooldownContainer}>
                  <Text style={styles.cooldownText}>7 windows</Text>
                </View>
              ) : (
                <View style={styles.arrowIcon}>
                  <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                </View>
              )}
            </TouchableOpacity>
            
            <View style={styles.supportDivider} />
            
            <TouchableOpacity style={styles.supportItem} onPress={() => toggleSection('socials')}>
              <Ionicons name="share-social-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>Snek Socials</Text>
              <View style={styles.arrowIcon}>
                <Ionicons 
                  name={expandedSections.socials ? "chevron-down" : "chevron-forward"} 
                  size={20} 
                  color="#6B7280" 
                />
              </View>
            </TouchableOpacity>
            
            {expandedSections.socials && (
              <View style={styles.socialsContainer}>
                <View style={styles.socialsGrid}>
                  <View style={styles.topRow}>
                    <TouchableOpacity 
                      style={styles.socialItemTop}
                      onPress={() => openURL('https://x.com/snek')}
                    >
                      <Ionicons name="logo-twitter" size={20} color="#1DA1F2" />
                      <Text style={styles.socialName}>X</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.socialItemTop}
                      onPress={() => openURL('https://discord.com/invite/KB4GdmCNjh')}
                    >
                      <Ionicons name="logo-discord" size={20} color="#5865F2" />
                      <Text style={styles.socialName}>Discord</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.socialItemTop}
                      onPress={() => openURL('https://www.coingecko.com/en/coins/snek')}
                    >
                      <Ionicons name="trending-up" size={20} color="#8DC647" />
                      <Text style={styles.socialName}>CoinGecko</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.socialItemTop}
                      onPress={() => openURL('https://coinmarketcap.com/currencies/snek/')}
                    >
                      <Ionicons name="stats-chart" size={20} color="#17D4FE" />
                      <Text style={styles.socialName}>CoinMarketCap</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.bottomRow}>
                    <TouchableOpacity 
                      style={styles.socialItemBottom}
                      onPress={() => openURL('https://t.me/snekcoinada')}
                    >
                      <Ionicons name="paper-plane" size={20} color="#0088CC" />
                      <Text style={styles.socialName}>Telegram</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.socialItemBottom}
                      onPress={() => openURL('https://www.reddit.com/r/snekcoinada/')}
                    >
                      <Ionicons name="logo-reddit" size={20} color="#FF4500" />
                      <Text style={styles.socialName}>Reddit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.socialItemBottom}
                      onPress={() => openURL('https://www.tiktok.com/@snek')}
                    >
                      <Ionicons name="musical-notes" size={20} color="#000000" />
                      <Text style={styles.socialName}>TikTok</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
            
            <View style={styles.supportDivider} />
            
            <TouchableOpacity style={styles.supportItem} onPress={() => toggleSection('services')}>
              <Ionicons name="apps-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>Snek Services</Text>
              <View style={styles.arrowIcon}>
                <Ionicons 
                  name={expandedSections.services ? "chevron-down" : "chevron-forward"} 
                  size={20} 
                  color="#6B7280" 
                />
              </View>
            </TouchableOpacity>
            
            {expandedSections.services && (
              <View style={styles.servicesContainer}>
                <View style={styles.servicesGrid}>
                  <TouchableOpacity 
                    style={styles.serviceButton}
                    onPress={() => openURL('https://www.snek.com/')}
                  >
                    <Text style={styles.serviceText}>Snek.com</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.serviceButton}
                    onPress={() => openURL('https://snekkies.com/')}
                  >
                    <Text style={styles.serviceText}>Snekkies</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.serviceButton}
                    onPress={() => openURL('http://snek.energy/')}
                  >
                    <Text style={styles.serviceText}>Snek Energy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.serviceButton}
                    onPress={() => openURL('https://snekbot.io/')}
                  >
                    <Text style={styles.serviceText}>Snekbot</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.serviceButton}
                    onPress={() => openURL('https://www.snek.fun/')}
                  >
                    <Text style={styles.serviceText}>Snek.fun</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.serviceButton}
                    onPress={() => openURL('https://snekx.io/')}
                  >
                    <Text style={styles.serviceText}>Snekx</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            
            <View style={styles.supportDivider} />
            
            <TouchableOpacity style={styles.supportItem} onPress={() => toggleSection('faq')}>
              <Ionicons name="help-circle-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>FAQ</Text>
              <View style={styles.arrowIcon}>
                <Ionicons 
                  name={expandedSections.faq ? "chevron-down" : "chevron-forward"} 
                  size={20} 
                  color="#6B7280" 
                />
              </View>
            </TouchableOpacity>
            
            {expandedSections.faq && (
              <View style={styles.dropdownContent}>
                <ScrollView style={styles.faqScrollView} showsVerticalScrollIndicator={false}>
                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>What is Cardano Online?</Text>
                    <Text style={styles.faqAnswer}>Cardano Online is mining and airdrop service acting as a accessible onramp to Cardano and Crypto for non-technical users through mobile and desktop.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>What is CO's Mission?</Text>
                    <Text style={styles.faqAnswer}>CO strives for longevity with sound economic principles at its base to dispense rewards with Cardano-only capabilities thanks a continued contribution of collective verified people participating in equal rewards, enhancing decentralisation.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>Is CO real?</Text>
                    <Text style={styles.faqAnswer}>CO is backed by the ability to dispense lots of tokens to the masses with a distributed social network back bone and sound mission, striving for success of the Cardano block-chain.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>How does it work?</Text>
                    <Text style={styles.faqAnswer}>Sharing culture. Thanks to incentives, partnerships and collaborations enabling organic growth with real users for the platform and communities dispensing tokens. We do this with 24 hour windows to retain users and fairly distribute rewards on a mass scale thanks to advertisement verification.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>How do I claim my rewards?</Text>
                    <Text style={styles.faqAnswer}>Please refer to the dispenser section to claim your airdrop(s)!</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>Will mining rate stay the same?</Text>
                    <Text style={styles.faqAnswer}>Mining rate is a set calculation consisting of a base rate multiplied by boosters and bonuses. These multipliers stay consistent window to window when sharing incentives are maxed, making the max rewards possible consistent for users utilising the service regularly. Mining rate will increase in the future thanks to usage bonuses.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>How are my CNT rewards calculated?</Text>
                    <Text style={styles.faqAnswer}>Your total CO represents your distribution of CNTs each window.{'\n'}Your CO/TotalCO</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>What is the utility of CO?</Text>
                    <Text style={styles.faqAnswer}>CO dictates your share of Cardano native asset (CNA) rewards dispensed each window. 50% of CO is burnt when claiming.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>Who created CO?</Text>
                    <Text style={styles.faqAnswer}>A young creative mind called Cnftharvey.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>How is the service free?</Text>
                    <Text style={styles.faqAnswer}>Allowing users to earn Crypto for free is a conscious choice for the service to onboard users. We want to onboard people no matter their financial background to open the world of Crypto up for all. Users cover on-chain fees and a small service fee when claiming.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>Are you using my device for energy?</Text>
                    <Text style={styles.faqAnswer}>Cardano Online does NOT use any more energy than any other ordinary apps. The app doesn't need to remain open and does not affect your phones battery or performance.</Text>
                  </View>

                  <View style={styles.faqItem}>
                    <Text style={styles.faqQuestion}>How do we know Tokens are going to trusted users? Does this cause problems with the block-chain?</Text>
                    <Text style={styles.faqAnswer}>The platforms verification appears when mining and interacting. This system, infused with sharing incentives, allows users to claim rewards unlike any other block-chain thanks to Cardano.</Text>
                  </View>
                </ScrollView>
              </View>
            )}
            
            <View style={styles.supportDivider} />
            
            <TouchableOpacity style={styles.supportItem} onPress={handleTermsPress}>
              <Ionicons name="document-text-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>Terms of Service</Text>
              <View style={styles.arrowIcon}>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
            
            <View style={styles.supportDivider} />
            
            <TouchableOpacity style={styles.supportItem} onPress={handlePrivacyPress}>
              <Ionicons name="shield-checkmark-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>Privacy Policy</Text>
              <View style={styles.arrowIcon}>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
          </View>
        </Card>
        
        <View style={styles.logoutContainer}>
          <Button
            title="Logout"
            onPress={handleLogout}
            variant="outline"
            loading={isLoading}
            style={styles.logoutButton}
          />
          
          <TouchableOpacity 
            onPress={() => navigation.navigate('AccountDeletion' as never)}
            style={styles.deleteAccountLink}
          >
            <Text style={styles.deleteAccountText}>Click here to delete your account</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>Version 1.0.0</Text>
        </View>
      </ScrollView>

      {/* Referral Modal */}
      <Modal
        visible={showReferralModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowReferralModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Refer a Friend</Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={() => setShowReferralModal(false)}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>
              Enter your friend's username to dedicte your share. Unlocked at a full circle of trust.
            </Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Username</Text>
              <TextInput
                style={styles.textInput}
                value={referralUsername}
                onChangeText={setReferralUsername}
                placeholder="Enter username"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={() => setShowReferralModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.modalSubmitButton}
                onPress={handleReferralSubmit}
              >
                <Text style={styles.modalSubmitText}>Send Referral</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleEditCancel}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={handleEditCancel}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>
              Update your username, bio and avatar information.
            </Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Username</Text>
              <TextInput
                style={styles.textInput}
                value={tempUsername}
                onChangeText={setTempUsername}
                placeholder="Enter your username"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Bio</Text>
              <TextInput
                style={[styles.textInput, styles.bioInput]}
                value={tempBio}
                onChangeText={setTempBio}
                placeholder="Enter your bio"
                placeholderTextColor="#9CA3AF"
                multiline={true}
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={handleEditCancel}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.modalSubmitButton}
                onPress={handleEditSave}
              >
                <Text style={styles.modalSubmitText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
});

export default ProfileScreen; 