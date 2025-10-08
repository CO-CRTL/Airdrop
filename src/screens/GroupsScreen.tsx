import React, { useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView,
  Alert,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Import existing components
import Card from '../components/Card';
import LanguageSelector from '../components/LanguageSelector';

// Import shared components
import UserProfileModal from '../components/shared/UserProfileModal';
import AddMemberModal from '../components/shared/AddMemberModal';

// Import groups-specific components
import CircleOfTrustCard from '../components/groups/CircleOfTrustCard';
import AnnouncementsList from '../components/groups/AnnouncementsList';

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
  connectedPlays?: number;
  activePlays?: number;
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

interface Announcement {
  id: string;
  title: string;
  content: string;
  author: string;
  timestamp: Date;
  priority: 'low' | 'medium' | 'high';
  isRead: boolean;
  category: string;
}

const GroupsScreen: React.FC = () => {
  const [circleSize, setCircleSize] = useState<number>(3);
  const [maxCircleSize, setMaxCircleSize] = useState<number>(7);
  const [trustScore, setTrustScore] = useState<number>(0);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  
  // Modal states
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<UserProfileData | null>(null);
  
  // Circle members data
  const [circleMembers, setCircleMembers] = useState<Array<{
    id: string;
    name: string;
    avatar: string;
    isActive: boolean;
  }>>([]);
  
  // Announcements data
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    initializeData();
  }, []);

  const initializeData = async () => {
    // Initialize circle data
    setCircleSize(3);
    setMaxCircleSize(7);
    calculateTrustScore(3, 7);
    
    // Load circle members
    setCircleMembers([
      {
        id: '1',
        name: 'Alice',
        avatar: 'https://i.pravatar.cc/150?img=1',
        isActive: true,
      },
      {
        id: '2',
        name: 'Bob',
        avatar: 'https://i.pravatar.cc/150?img=2',
        isActive: false,
      },
      {
        id: '3',
        name: 'Charlie',
        avatar: 'https://i.pravatar.cc/150?img=3',
        isActive: true,
      },
    ]);
    
    // Load announcements (Snek only - CO announcements removed)
    setAnnouncements([
      {
        id: '1',
        title: 'Snek Community Update',
        content: 'The Snek community continues to grow! New features and rewards are being added regularly.',
        author: 'Snek Team',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        priority: 'high',
        isRead: false,
        category: 'Community',
      },
      {
        id: '2',
        title: 'Snek Token Features',
        content: 'Learn about the new benefits available to Snek token holders, including increased rewards and special features.',
        author: 'Snek Community Manager',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        priority: 'medium',
        isRead: true,
        category: 'Features',
      },
      {
        id: '3',
        title: 'Snek Community Events',
        content: 'Join our weekly Snek community events and earn exclusive rewards. Check the Discord for updates.',
        author: 'Snek Events Team',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        priority: 'low',
        isRead: true,
        category: 'Events',
      },
    ]);
  };
  
  const calculateTrustScore = (size: number, max: number) => {
    const score = Math.round((size / max) * 100);
    setTrustScore(score);
  };
  
  const handleAddMember = (username: string) => {
    // Add new member to circle
    const newMember = {
      id: Date.now().toString(),
      name: username,
      avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
      isActive: Math.random() > 0.5,
    };
    
    setCircleMembers(prev => [...prev, newMember]);
    setCircleSize(prev => prev + 1);
    calculateTrustScore(circleSize + 1, maxCircleSize);
    
    Alert.alert('Success', `${username} has been added to your Circle of Trust!`);
    setShowAddMemberModal(false);
  };

  const handleMemberPress = (member: { id: string; name: string; avatar: string; isActive: boolean }) => {
    // Generate user profile data
    const userProfile: UserProfileData = {
      id: member.id,
      username: member.name,
      avatar: member.avatar,
      email: `addr1q${Math.random().toString(36).substr(2, 6)}...${Math.random().toString(36).substr(2, 6)}`,
      joined: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
      totalCo: Math.floor(Math.random() * 20000) + 5000,
      totalSteps: Math.floor(Math.random() * 2000000) + 1000000,
      totalClicks: Math.floor(Math.random() * 500000) + 100000,
      totalAirdrops: Math.floor(Math.random() * 500) + 50,
      connectedPlays: Math.floor(Math.random() * 300) + 50,
      activePlays: Math.floor(Math.random() * 60) + 5,
      longestStreak: Math.floor(Math.random() * 200) + 50,
      bio: "Circle of Trust member and Cardano enthusiast. Active in the community!",
      circleMembers: circleMembers.slice(0, 5).map(m => ({
        id: m.id,
        name: m.name,
        avatar: m.avatar,
        isActive: m.isActive,
      })),
      profileStats: {
        created: Math.floor(Math.random() * 100) + 10,
        holding: Math.floor(Math.random() * 50) + 5,
        bonds: Math.floor(Math.random() * 20) + 1,
      },
    };
    
    setSelectedUserProfile(userProfile);
    setShowProfileModal(true);
  };

  const handleAnnouncementPress = (announcement: Announcement) => {
    // Mark as read if not already read
    if (!announcement.isRead) {
      setAnnouncements(prev => 
        prev.map(a => 
          a.id === announcement.id ? { ...a, isRead: true } : a
        )
      );
    }
    
    // Show announcement details
    Alert.alert(
      announcement.title,
      announcement.content,
      [{ text: 'OK' }]
    );
  };

  const handleMarkAsRead = (announcementId: string) => {
    setAnnouncements(prev => 
      prev.map(a => 
        a.id === announcementId ? { ...a, isRead: true } : a
      )
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    // Simulate refresh
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const handleSendMessage = () => {
    Alert.alert('Send Message', 'Message functionality would be implemented here');
    setShowProfileModal(false);
  };

  const handleAddToCircle = () => {
    Alert.alert('Add to Circle', 'Add to circle functionality would be implemented here');
    setShowProfileModal(false);
  };

  const handleBlockUser = () => {
    Alert.alert('Block User', 'Block user functionality would be implemented here');
    setShowProfileModal(false);
  };

  const handleReportUser = () => {
    Alert.alert('Report User', 'Report user functionality would be implemented here');
    setShowProfileModal(false);
  };

  const handleViewAllMembers = () => {
    Alert.alert('All Members', 'View all members functionality would be implemented here');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Groups & Trust</Text>
            <Text style={styles.headerSubtitle}>
              Manage your Circle of Trust and stay updated with announcements
            </Text>
          </View>
          <LanguageSelector
            selectedLanguage={selectedLanguage}
            onLanguageChange={setSelectedLanguage}
          />
        </View>

        {/* Circle of Trust Card */}
        <CircleOfTrustCard
          circleSize={circleSize}
          maxCircleSize={maxCircleSize}
          trustScore={trustScore}
          members={circleMembers}
          onAddMember={() => setShowAddMemberModal(true)}
          onMemberPress={handleMemberPress}
          onViewAllMembers={handleViewAllMembers}
        />

        {/* Announcements List */}
        <AnnouncementsList
          announcements={announcements}
          onAnnouncementPress={handleAnnouncementPress}
          onMarkAsRead={handleMarkAsRead}
          onRefresh={handleRefresh}
          refreshing={refreshing}
        />

        {/* Additional Groups Info */}
        <Card title="Group Management">
          <View style={styles.groupInfo}>
            <View style={styles.infoItem}>
              <Ionicons name="people" size={24} color="#3154A5" />
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Circle Members</Text>
                <Text style={styles.infoDescription}>
                  Invite trusted friends to increase your mining rewards
                </Text>
              </View>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="megaphone" size={24} color="#10B981" />
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Announcements</Text>
                <Text style={styles.infoDescription}>
                  Stay updated with the latest news and updates
                </Text>
              </View>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="shield-checkmark" size={24} color="#8B5CF6" />
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Trust Score</Text>
                <Text style={styles.infoDescription}>
                  Higher trust scores unlock more benefits and rewards
                </Text>
              </View>
            </View>
          </View>
        </Card>
      </ScrollView>

      {/* Modals */}
      <AddMemberModal
        visible={showAddMemberModal}
        onClose={() => setShowAddMemberModal(false)}
        onSubmit={handleAddMember}
        title="Add Circle Member"
        description="Enter the username of the person you want to invite to your Circle of Trust."
        placeholder="Enter username"
        submitText="Add Member"
      />

      <UserProfileModal
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        user={selectedUserProfile}
        onSendMessage={handleSendMessage}
        onAddToCircle={handleAddToCircle}
        onBlockUser={handleBlockUser}
        onReportUser={handleReportUser}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 22,
  },
  groupInfo: {
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  infoDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
});

export default GroupsScreen;