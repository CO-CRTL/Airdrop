import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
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
    adaHandle?: string | null;
  };
  onEditProfile: () => void;
  onChangeAvatar: () => void;
  onFriendPress?: () => void;
  onShareProfile?: () => void;
  showNftIndicator?: boolean;
  onSubmitNickname?: (nickname: string) => void;
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  user,
  onEditProfile,
  onChangeAvatar,
  onFriendPress,
  onShareProfile,
  showNftIndicator = true,
  onSubmitNickname,
}) => {
  const [showDonTooltip, setShowDonTooltip] = React.useState(false);
  const [isEditingName, setIsEditingName] = React.useState(false);
  const [draftName, setDraftName] = React.useState(user.nickname || '');

  const startEdit = () => {
    setDraftName(user.nickname || '');
    setIsEditingName(true);
  };

  const cancelEdit = () => {
    setIsEditingName(false);
    setDraftName(user.nickname || '');
  };

  const saveEdit = () => {
    if (typeof onSubmitNickname === 'function') {
      onSubmitNickname(draftName.trim());
    }
    setIsEditingName(false);
  };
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
          {isEditingName ? (
            <View style={styles.editNameRow}>
              <TextInput
                value={draftName}
                onChangeText={setDraftName}
                style={styles.nicknameInput}
                placeholder="Player123"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
              />
              <TouchableOpacity style={[styles.smallBtn, styles.saveBtn]} onPress={saveEdit}>
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.smallBtn, styles.cancelBtn]} onPress={cancelEdit}>
                <Ionicons name="close" size={16} color="#111827" />
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.nickname}>{user.adaHandle ? `$${user.adaHandle}` : user.nickname}</Text>
          )}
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
        {user.adaHandle && (
          <Text style={styles.email}>Display: {user.nickname} • Rewards: {user.walletAddress && user.walletAddress.substring(0,8)}…{user.walletAddress && user.walletAddress.substring(user.walletAddress.length-8)}</Text>
        )}
      </View>

      <View style={styles.actionsRow}>
        {!!onFriendPress && (
          <TouchableOpacity style={[styles.actionButton, styles.friendButton]} onPress={onFriendPress}>
            <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
            <Text style={styles.friendButtonText}>Add Friend</Text>
          </TouchableOpacity>
        )}
        {!!onShareProfile && (
          <TouchableOpacity style={[styles.actionButton, styles.shareButton]} onPress={onShareProfile}>
            <Ionicons name="share-outline" size={18} color="#10B981" />
            <Text style={styles.shareButtonText}>Share</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={isEditingName ? saveEdit : startEdit}>
          <Ionicons name="create-outline" size={18} color="#3154A5" />
        <Text style={styles.editButtonText}>{isEditingName ? 'Save' : 'Edit'}</Text>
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
  editNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nicknameInput: {
    minWidth: 160,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  smallBtn: { marginLeft: 8, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 6 },
  saveBtn: { backgroundColor: '#10B981' },
  cancelBtn: { backgroundColor: '#F3F4F6' },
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
  friendButton: { backgroundColor: '#3154A5' },
  friendButtonText: { color: '#FFFFFF', marginLeft: 6, fontWeight: '600' },
  shareButton: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#10B981' },
  shareButtonText: { color: '#10B981', marginLeft: 6, fontWeight: '600' },
});

export default ProfileHeader;
