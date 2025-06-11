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
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/types';

import Card from '../components/Card';
import Button from '../components/Button';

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

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const [userProfile, setUserProfile] = useState<UserProfile>({
    username: 'CardanoFan',
    email: 'user@example.com',
    avatar: 'https://i.pravatar.cc/300?img=3',
    joined: new Date(2023, 0, 15), // January 15, 2023
    totalCo: 325.75,
    totalSteps: 24865,
    totalClicks: 1247,
    totalAirdrops: 15,
    totalTimesOnline: 89,
    longestStreak: 12,
    settings: {
      notifications: true,
      darkMode: false,
      trackSteps: true,
    }
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [circleSize, setCircleSize] = useState<number>(2);
  const [maxCircleSize] = useState<number>(7);

  // Dark mode toggle handler
  const toggleDarkMode = () => {
    setUserProfile(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        darkMode: !prev.settings.darkMode
      }
    }));
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Logout',
          onPress: () => {
            setIsLoading(true);
            
            // Simulate logout process
            setTimeout(() => {
              // Navigate to login screen using CommonActions
              navigation.dispatch(
                CommonActions.reset({
                  index: 0,
                  routes: [{ name: 'Auth' }]
                })
              );
              setIsLoading(false);
            }, 1000);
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.darkModeContainer}>
            <Ionicons 
              name={userProfile.settings.darkMode ? "moon" : "sunny"} 
              size={22} 
              color={userProfile.settings.darkMode ? "#9CA3AF" : "#F59E0B"} 
            />
            <Switch
              value={userProfile.settings.darkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ false: '#E5E7EB', true: '#3154A5' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
        
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            {userProfile.avatar ? (
              <Image source={{ uri: userProfile.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.defaultAvatar}>
                <Text style={styles.avatarText}>
                  {userProfile.username.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <TouchableOpacity style={styles.changeAvatarButton}>
              <Ionicons name="camera" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.username}>{userProfile.username}</Text>
          <Text style={styles.email}>{userProfile.email}</Text>
          <Text style={styles.joinedDate}>
            Joined {formatDate(userProfile.joined)}
          </Text>
        </View>
        
        <Card style={styles.circleCard}>
          <View style={styles.circleCardHeader}>
            <Text style={styles.circleCardTitle}>Circle of Trust</Text>
            <TouchableOpacity style={styles.circleButton}>
              <Ionicons name="add" size={20} color="#3154A5" />
            </TouchableOpacity>
          </View>
          <View style={styles.membersContainer}>
            {[...Array(7)].map((_, index) => (
              <View key={index} style={[
                styles.memberItem,
                { opacity: index < 2 ? 1 : 0.4 }
              ]}>
                <View style={[
                  styles.memberAvatar,
                  { backgroundColor: index < 2 ? '#EBF5FF' : '#F3F4F6' }
                ]}>
                  <Ionicons 
                    name="person" 
                    size={14} 
                    color={index < 2 ? '#3154A5' : '#9CA3AF'} 
                  />
                </View>
                <Text style={[
                  styles.memberName,
                  { color: index < 2 ? '#333333' : '#9CA3AF' }
                ]} numberOfLines={1}>Member{index + 1}</Text>
                <Text style={[
                  styles.memberStatus,
                  { color: index < 2 ? '#10B981' : '#9CA3AF' }
                ]}>{index < 2 ? 'Active' : 'Offline'}</Text>
              </View>
            ))}
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressBarContainer}>
              <View 
                style={[
                  styles.progressBar, 
                  { 
                    width: `${(circleSize / maxCircleSize) * 100}%`,
                    backgroundColor: getProgressColor(circleSize)
                  }
                ]} 
              >
                <Text style={styles.progressText}>{getProgressStatus(circleSize)}</Text>
              </View>
            </View>
          </View>
        </Card>
        
        <Card title="Account Stats">
          <View style={styles.statsContainer}>
            <View style={styles.statsGrid}>
              <View style={styles.statGridItem}>
                <Ionicons name="wallet-outline" size={24} color="#3154A5" />
                <Text style={styles.statGridValue}>{userProfile.totalCo.toFixed(2)}</Text>
                <Text style={styles.statGridLabel}>Total CO Earned</Text>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="footsteps-outline" size={24} color="#3154A5" />
                <Text style={styles.statGridValue}>{userProfile.totalSteps.toLocaleString()}</Text>
                <Text style={styles.statGridLabel}>Total Steps</Text>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="finger-print-outline" size={24} color="#3154A5" />
                <Text style={styles.statGridValue}>{userProfile.totalClicks.toLocaleString()}</Text>
                <Text style={styles.statGridLabel}>Total Clicks</Text>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="gift-outline" size={24} color="#3154A5" />
                <Text style={styles.statGridValue}>{userProfile.totalAirdrops}</Text>
                <Text style={styles.statGridLabel}>Total Airdrops</Text>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="power-outline" size={24} color="#3154A5" />
                <Text style={styles.statGridValue}>{userProfile.totalTimesOnline}</Text>
                <Text style={styles.statGridLabel}>Times Online</Text>
              </View>
              
              <View style={styles.statGridItem}>
                <Ionicons name="flame-outline" size={24} color="#3154A5" />
                <Text style={styles.statGridValue}>{userProfile.longestStreak}</Text>
                <Text style={styles.statGridLabel}>Longest Streak</Text>
              </View>
            </View>
          </View>
        </Card>
        
        <Card title="Help & Support">
          <View style={styles.supportContainer}>
            <TouchableOpacity style={styles.supportItem}>
              <Ionicons name="help-circle-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>FAQ</Text>
              <View style={styles.arrowIcon}>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
            
            <View style={styles.supportDivider} />
            
            <TouchableOpacity style={styles.supportItem}>
              <Ionicons name="mail-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>Contact Support</Text>
              <View style={styles.arrowIcon}>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
            
            <View style={styles.supportDivider} />
            
            <TouchableOpacity style={styles.supportItem}>
              <Ionicons name="document-text-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>Terms & Privacy</Text>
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
        </View>
        
        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>Version 1.0.0</Text>
        </View>
      </ScrollView>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333333',
  },
  darkModeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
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
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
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
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 12,
  },
  statGridValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginTop: 8,
    marginBottom: 4,
  },
  statGridLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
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
  versionContainer: {
    alignItems: 'center',
    paddingBottom: 24,
  },
  versionText: {
    fontSize: 12,
    color: '#6B7280',
  },
});

export default ProfileScreen; 