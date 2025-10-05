import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NftIndicator from '../NftIndicator';

interface ProfileHeaderProps {
  user: {
    nickname: string;
    email: string;
    profileImage?: string;
    avatarType?: 'picture' | 'nft';
    nftData?: any;
    walletAddress?: string;
    subscription?: {
      type: string;
      isActive: boolean;
    };
    donationsCount?: number;
  };
  onEditProfile: () => void;
  onChangeAvatar: () => void;
  onBondPress?: () => void;
  showNftIndicator?: boolean;
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  user,
  onEditProfile,
  onChangeAvatar,
  onBondPress,
  showNftIndicator = true,
}) => {
  const [showDonTooltip, setShowDonTooltip] = React.useState(false);
  return (
    <View style={styles.container}>
      <View style={styles.avatarContainer}>
        <TouchableOpacity onPress={onChangeAvatar} style={styles.avatarButton}>
          {user.profileImage ? (
            <View style={styles.avatarWrapper}>
              <Image source={{ uri: user.profileImage }} style={styles.avatar} />
              {user.avatarType === 'nft' && showNftIndicator && (
                <View style={styles.nftIndicatorContainer}>
                  <NftIndicator
                    nftData={user.nftData}
                    walletAddress={user.walletAddress}
                    size="small"
                  />
                </View>
              )}
            </View>
          ) : (
            <View style={styles.defaultAvatar}>
              <Ionicons name="person" size={40} color="#FFFFFF" />
            </View>
          )}
          <View style={styles.editIcon}>
            <Ionicons name="camera" size={16} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.userInfo}>
        <View style={styles.nameContainer}>
          <Text style={styles.nickname}>{user.nickname}</Text>
          {user.subscription?.isActive && (
            <View
              style={styles.subscriptionBadge}
              onMouseEnter={() => setShowDonTooltip(true)}
              onMouseLeave={() => setShowDonTooltip(false)}
            >
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={styles.subscriptionText}>DON</Text>
              {showDonTooltip && (
                <View style={styles.tooltip}>
                  <Text style={styles.tooltipText}>
                    Donations: {typeof user.donationsCount === 'number' ? user.donationsCount : 0}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
        <Text style={styles.email}>{user.email}</Text>
      </View>

      <View style={styles.actionsRow}>
        {!!onBondPress && (
          <TouchableOpacity style={[styles.actionButton, styles.bondButton]} onPress={onBondPress}>
            <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
            <Text style={styles.bondButtonText}>Bond</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={onEditProfile}>
          <Ionicons name="create-outline" size={18} color="#3154A5" />
          <Text style={styles.editButtonText}>Edit</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarButton: {
    position: 'relative',
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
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
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
    marginLeft: 16,
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  nickname: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  subscriptionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
    position: 'relative',
  },
  subscriptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59E0B',
    marginLeft: 4,
  },
  tooltip: {
    position: 'absolute',
    top: -30,
    left: 0,
    backgroundColor: '#111827',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  email: {
    fontSize: 14,
    color: '#6B7280',
  },
  editButton: {
    backgroundColor: '#F3F4F6',
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
    marginLeft: 4,
  },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  bondButton: { backgroundColor: '#3154A5' },
  bondButtonText: { color: '#FFFFFF', marginLeft: 6, fontWeight: '600' },
});

export default ProfileHeader;
