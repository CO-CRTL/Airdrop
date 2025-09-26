import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NftIndicator from './NftIndicator';

interface UserProfile {
  id: string;
  name: string;
  username: string;
  email?: string;
  avatar?: string;
  avatarType?: 'picture' | 'nft';
  nftData?: any;
  walletAddress?: string;
  stats: {
    totalCoEarned: number;
    totalSteps: number;
    totalClicks: number;
    airdropsReceived: number;
    currentStreak: number;
    trustedBonds: number;
  };
  circleOfTrust?: Array<{
    id: string;
    name: string;
    avatar?: string;
  }>;
}

interface ProfileStatsModalProps {
  visible: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onMessage?: () => void;
  onBond?: () => void;
  onViewCircle?: () => void;
  onBlock?: () => void;
  onReport?: () => void;
}

const ProfileStatsModal: React.FC<ProfileStatsModalProps> = ({
  visible,
  onClose,
  user,
  onMessage,
  onBond,
  onViewCircle,
  onBlock,
  onReport
}) => {
  if (!user) return null;

  const renderActionButton = (
    icon: string,
    label: string,
    onPress: () => void,
    color: string = '#3154A5'
  ) => (
    <TouchableOpacity style={styles.actionButton} onPress={onPress}>
      <Ionicons name={icon as any} size={20} color={color} />
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Profile</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <View style={styles.avatarContainer}>
              {user.avatar ? (
                <View style={styles.avatarWrapper}>
                  <Image source={{ uri: user.avatar }} style={styles.avatar} />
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
              ) : (
                <View style={styles.defaultAvatar}>
                  <Ionicons name="person" size={32} color="#6B7280" />
                </View>
              )}
            </View>
            <Text style={styles.userName}>{user.name}</Text>
            <Text style={styles.userUsername}>@{user.username}</Text>
            {user.email && <Text style={styles.userEmail}>{user.email}</Text>}
          </View>

          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Ionicons name="wallet-outline" size={24} color="#3154A5" />
              <Text style={styles.statValue}>{user.stats.totalCoEarned.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Total CO Earned</Text>
            </View>
            
            <View style={styles.statItem}>
              <Ionicons name="footsteps-outline" size={24} color="#3154A5" />
              <Text style={styles.statValue}>{user.stats.totalSteps.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Total Steps</Text>
            </View>
            
            <View style={styles.statItem}>
              <Ionicons name="finger-print-outline" size={24} color="#3154A5" />
              <Text style={styles.statValue}>{user.stats.totalClicks.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Total Clicks</Text>
            </View>
            
            <View style={styles.statItem}>
              <Ionicons name="gift-outline" size={24} color="#3154A5" />
              <Text style={styles.statValue}>{user.stats.airdropsReceived}</Text>
              <Text style={styles.statLabel}>Airdrops Received</Text>
            </View>
            
            <View style={styles.statItem}>
              <Ionicons name="flame-outline" size={24} color="#3154A5" />
              <Text style={styles.statValue}>{user.stats.currentStreak}</Text>
              <Text style={styles.statLabel}>Current Streak</Text>
            </View>
            
            <View style={styles.statItem}>
              <Ionicons name="people-outline" size={24} color="#3154A5" />
              <Text style={styles.statValue}>{user.stats.trustedBonds}</Text>
              <Text style={styles.statLabel}>Trusted Bonds</Text>
            </View>
          </View>

          {/* Circle of Trust Preview */}
          {user.circleOfTrust && user.circleOfTrust.length > 0 && (
            <View style={styles.circleSection}>
              <Text style={styles.circleTitle}>Circle of Trust</Text>
              <View style={styles.circleMembers}>
                {user.circleOfTrust.slice(0, 7).map((member, index) => (
                  <View key={index} style={styles.circleMember}>
                    {member.avatar ? (
                      <Image source={{ uri: member.avatar }} style={styles.circleMemberAvatar} />
                    ) : (
                      <View style={styles.circleMemberDefault}>
                        <Ionicons name="person" size={16} color="#6B7280" />
                      </View>
                    )}
                    <Text style={styles.circleMemberName} numberOfLines={1}>
                      {member.name}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            {onMessage && renderActionButton('chatbubble-outline', 'Message', onMessage)}
            {onBond && renderActionButton('link-outline', 'Bond', onBond)}
            {onViewCircle && renderActionButton('people-outline', 'View Circle', onViewCircle)}
            {onBlock && renderActionButton('ban-outline', 'Block', onBlock, '#EF4444')}
            {onReport && renderActionButton('flag-outline', 'Report', onReport, '#F59E0B')}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827'
  },
  closeButton: {
    padding: 4
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 20
  },
  avatarContainer: {
    marginBottom: 12,
    position: 'relative',
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40
  },
  nftIndicatorContainer: {
    position: 'absolute',
    top: -4,
    right: -4,
  },
  defaultAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#D1D5DB'
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4
  },
  userUsername: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
    marginBottom: 2
  },
  userEmail: {
    fontSize: 12,
    color: '#6B7280'
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  statItem: {
    width: '48%',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 6,
    marginBottom: 2
  },
  statLabel: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center'
  },
  circleSection: {
    marginBottom: 20
  },
  circleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center'
  },
  circleMembers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center'
  },
  circleMember: {
    alignItems: 'center',
    margin: 4,
    width: 50
  },
  circleMemberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: 4
  },
  circleMemberDefault: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4
  },
  circleMemberName: {
    fontSize: 8,
    color: '#6B7280',
    textAlign: 'center'
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8
  },
  actionButton: {
    flex: 1,
    minWidth: '30%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6
  },
  actionText: {
    fontSize: 12,
    fontWeight: '500'
  }
});

export default ProfileStatsModal;
