import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import NftIndicator from '../NftIndicator';

interface UserProfileData {
  id: string;
  username: string;
  avatar?: string;
  avatarType?: 'picture' | 'nft';
  nftData?: any;
  walletAddress?: string;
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

interface UserProfileModalProps {
  visible: boolean;
  onClose: () => void;
  user: UserProfileData | null;
  onSendMessage?: () => void;
  onAddToCircle?: () => void;
  onBlockUser?: () => void;
  onReportUser?: () => void;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({
  visible,
  onClose,
  user,
  onSendMessage,
  onAddToCircle,
  onBlockUser,
  onReportUser,
}) => {
  if (!user) return null;

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title="User Profile"
      animationType="slide"
    >
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <Image
              source={{ uri: user.avatar || 'https://via.placeholder.com/100' }}
              style={styles.avatar}
            />
            {user.avatarType === 'nft' && (
              <View style={styles.nftIndicatorContainer}>
                <NftIndicator
                  nftData={user.nftData}
                  walletAddress={user.walletAddress}
                  size="medium"
                />
              </View>
            )}
          </View>
          <Text style={styles.username}>{user.username}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <Text style={styles.joinedDate}>Joined {formatDate(user.joined)}</Text>
        </View>

        {/* Bio */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.bio}>{user.bio}</Text>
        </View>

        {/* Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statistics</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatNumber(user.totalCo)}</Text>
              <Text style={styles.statLabel}>Total CO</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatNumber(user.totalSteps)}</Text>
              <Text style={styles.statLabel}>Steps</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatNumber(user.totalClicks)}</Text>
              <Text style={styles.statLabel}>Clicks</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{user.totalAirdrops}</Text>
              <Text style={styles.statLabel}>Airdrops</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{user.connectedPlays ?? 0}</Text>
              <Text style={styles.statLabel}>Online Times</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{user.longestStreak}</Text>
              <Text style={styles.statLabel}>Longest Streak</Text>
            </View>
          </View>
        </View>

        {/* Circle Members */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Circle of Trust</Text>
          <View style={styles.circleMembers}>
            {user.circleMembers.slice(0, 5).map((member, index) => (
              member ? (
                <View key={member.id} style={styles.circleMember}>
                  <Image
                    source={{ uri: member.avatar }}
                    style={styles.circleMemberAvatar}
                  />
                  <Text style={styles.circleMemberName}>{member.name}</Text>
                </View>
              ) : (
                <View key={index} style={styles.circleMemberPlaceholder}>
                  <Ionicons name="person-outline" size={20} color="#6B7280" />
                </View>
              )
            ))}
            {user.circleMembers.length > 5 && (
              <View style={styles.circleMemberPlaceholder}>
                <Text style={styles.moreText}>+{user.circleMembers.length - 5}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Profile Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile Stats</Text>
          <View style={styles.profileStats}>
            <View style={styles.profileStatItem}>
              <Ionicons name="create-outline" size={20} color="#3154A5" />
              <Text style={styles.profileStatLabel}>Created</Text>
              <Text style={styles.profileStatValue}>{user.profileStats.created}</Text>
            </View>
            <View style={styles.profileStatItem}>
              <Ionicons name="wallet-outline" size={20} color="#10B981" />
              <Text style={styles.profileStatLabel}>Holding</Text>
              <Text style={styles.profileStatValue}>{user.profileStats.holding}</Text>
            </View>
            <View style={styles.profileStatItem}>
              <Ionicons name="people-outline" size={20} color="#8B5CF6" />
              <Text style={styles.profileStatLabel}>Bonds</Text>
              <Text style={styles.profileStatValue}>{user.profileStats.bonds}</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          {onSendMessage && (
            <Button
              title="Send Message"
              onPress={onSendMessage}
              style={styles.actionButton}
            />
          )}
          {onAddToCircle && (
            <Button
              title="Add to Circle"
              onPress={onAddToCircle}
              variant="secondary"
              style={styles.actionButton}
            />
          )}
        </View>

        {/* Danger Actions */}
        <View style={styles.dangerActions}>
          {onBlockUser && (
            <TouchableOpacity style={styles.dangerButton} onPress={onBlockUser}>
              <Ionicons name="ban-outline" size={20} color="#EF4444" />
              <Text style={styles.dangerButtonText}>Block User</Text>
            </TouchableOpacity>
          )}
          {onReportUser && (
            <TouchableOpacity style={styles.dangerButton} onPress={onReportUser}>
              <Ionicons name="flag-outline" size={20} color="#EF4444" />
              <Text style={styles.dangerButtonText}>Report User</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    maxHeight: '80%',
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  nftIndicatorContainer: {
    position: 'absolute',
    top: -4,
    right: -4,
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
    color: '#9CA3AF',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  bio: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statItem: {
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#3154A5',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  circleMembers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  circleMember: {
    alignItems: 'center',
  },
  circleMemberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginBottom: 4,
  },
  circleMemberName: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  circleMemberPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  moreText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  profileStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  profileStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  profileStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 2,
  },
  profileStatValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
  },
  dangerActions: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 16,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  dangerButtonText: {
    fontSize: 16,
    color: '#EF4444',
    marginLeft: 8,
  },
});

export default UserProfileModal;
