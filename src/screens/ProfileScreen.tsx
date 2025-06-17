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

interface CircleMember {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
}

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const [userProfile, setUserProfile] = useState<UserProfile>({
    username: 'CardanoFan',
    email: 'user@example.com',
    avatar: 'https://i.pravatar.cc/300?img=3',
    joined: new Date(2023, 0, 15), // January 15, 2023
    totalCo: 1167.18,
    totalSteps: 240865,
    totalClicks: 1247,
    totalAirdrops: 4,
    totalTimesOnline: 21,
    longestStreak: 4,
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
    terms: false,
  });

  // Static circle members - some filled, some empty
  const [circleMembers, setCircleMembers] = useState<(CircleMember | null)[]>([
    { id: '1', name: 'Alice', avatar: 'https://i.pravatar.cc/150?img=1', isActive: true },
    { id: '2', name: 'Bob', avatar: 'https://i.pravatar.cc/150?img=2', isActive: true },
    { id: '3', name: 'Charlie', avatar: 'https://i.pravatar.cc/150?img=3', isActive: true },
    { id: '4', name: 'Diana', avatar: 'https://i.pravatar.cc/150?img=4', isActive: true },
    { id: '5', name: 'Eve', avatar: 'https://i.pravatar.cc/150?img=5', isActive: true },
    null, // Empty slot
    null, // Empty slot
  ]);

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

  // Toggle dropdown sections
  const toggleSection = (section: 'socials' | 'faq' | 'terms') => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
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
            <TouchableOpacity style={styles.circleButton} onPress={navigateToBonds}>
              <Ionicons name="add" size={20} color="#3154A5" />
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
                    onPress={navigateToBonds}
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
                  <Text style={styles.statGridValue}>{userProfile.totalCo.toFixed(2)}</Text>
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
                    <View style={styles.socialItemTop}>
                      <Ionicons name="logo-twitter" size={20} color="#1DA1F2" />
                      <Text style={styles.socialName}>X</Text>
                    </View>
                    <View style={styles.socialItemTop}>
                      <Ionicons name="logo-discord" size={20} color="#5865F2" />
                      <Text style={styles.socialName}>Discord</Text>
                    </View>
                    <View style={styles.socialItemTop}>
                      <Ionicons name="trending-up" size={20} color="#8DC647" />
                      <Text style={styles.socialName}>CoinGecko</Text>
                    </View>
                    <View style={styles.socialItemTop}>
                      <Ionicons name="stats-chart" size={20} color="#17D4FE" />
                      <Text style={styles.socialName}>CoinMarketCap</Text>
                    </View>
                  </View>
                  <View style={styles.bottomRow}>
                    <View style={styles.socialItemBottom}>
                      <Ionicons name="paper-plane" size={20} color="#0088CC" />
                      <Text style={styles.socialName}>Telegram</Text>
                    </View>
                    <View style={styles.socialItemBottom}>
                      <Ionicons name="logo-reddit" size={20} color="#FF4500" />
                      <Text style={styles.socialName}>Reddit</Text>
                    </View>
                    <View style={styles.socialItemBottom}>
                      <Ionicons name="musical-notes" size={20} color="#000000" />
                      <Text style={styles.socialName}>TikTok</Text>
                    </View>
                  </View>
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
            
            <TouchableOpacity style={styles.supportItem} onPress={() => toggleSection('terms')}>
              <Ionicons name="document-text-outline" size={24} color="#333333" />
              <Text style={styles.supportLabel}>Terms & Privacy</Text>
              <View style={styles.arrowIcon}>
                <Ionicons 
                  name={expandedSections.terms ? "chevron-down" : "chevron-forward"} 
                  size={20} 
                  color="#6B7280" 
                />
              </View>
            </TouchableOpacity>
            
            {expandedSections.terms && (
              <View style={styles.dropdownContent}>
                <Text style={styles.dropdownText}>Terms & Privacy content will be added here.</Text>
              </View>
            )}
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
});

export default ProfileScreen; 