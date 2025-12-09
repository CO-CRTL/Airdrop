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
import BadgeStrip from '../badges/BadgeStrip';
import BadgeManagerModal from '../badges/BadgeManagerModal';
import BadgeMintModal from '../badges/BadgeMintModal';
import BadgesService, { Badge } from '../../services/BadgesService';
import BadgeMintRedirectService from '../../services/BadgeMintRedirectService';
import ActionSheet from '../ui/ActionSheet';
import ProfileViewerModal from './ProfileViewerModal';
import { Platform } from 'react-native';
import TrophyService from '../../services/TrophyService';
import TrophyNFTService from '../../services/TrophyNFTService';
import { useAuth } from '../../context/AuthContext';
import FavoriteChatService from '../../services/FavoriteChatService';
import { useNavigation } from '@react-navigation/native';
import IGNService from '../../services/IGNService';
import IGNDisplayEditor from '../wallet/IGNDisplayEditor';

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
  const [showBadgeManager, setShowBadgeManager] = React.useState(false);
  const [metaBadge, setMetaBadge] = React.useState<Badge | null>(null);
  const [hovering, setHovering] = React.useState(false);
  const [cycleIndex, setCycleIndex] = React.useState(0);
  const [showActionSheet, setShowActionSheet] = React.useState(false);
  const [showProfileViewer, setShowProfileViewer] = React.useState(false);
  const [trophies, setTrophies] = React.useState<any[]>([]);
  const [trophiesReceived, setTrophiesReceived] = React.useState(0);
  const [favoriteChat, setFavoriteChat] = React.useState<{ chatId: string; chatName: string; chatImage?: string } | null>(null);
  const [displayName, setDisplayName] = React.useState<string>(user.nickname);
  const [showIGNDisplayEditor, setShowIGNDisplayEditor] = React.useState(false);
  const { user: authUser } = useAuth();
  const navigation = useNavigation();
  const favoriteChatService = FavoriteChatService.getInstance();
  const ignService = IGNService.getInstance();

  // Build rotating sources from equipped NFT badges
  const nftImageSources = React.useMemo(() => {
    const svc = BadgesService.getInstance();
    const ids = svc.getEquippedIds();
    const badges = ids.map(id => svc.getBadge(id)).filter(Boolean) as Badge[];
    const nfts = badges.filter(b => b.kind === 'nft');
    const imgs = nfts.map(b => b.meta?.imageUrl).filter(Boolean) as string[];
    return imgs;
  }, [user.walletAddress]);

  // Auto cycle every 10s; if hovering (web), cycle every 3s
  // Pause cycling when metadata modal is open
  React.useEffect(() => {
    if (metaBadge) return; // Pause when viewing metadata
    const intervalMs = hovering ? 3000 : 10000;
    if (!nftImageSources.length) return;
    const t = setInterval(() => {
      setCycleIndex(prev => (prev + 1) % nftImageSources.length);
    }, intervalMs);
    return () => clearInterval(t);
  }, [hovering, nftImageSources, metaBadge]);

  // Load trophies for display
  React.useEffect(() => {
    const loadTrophies = async () => {
      if (!authUser?.userId) return;
      try {
        const trophyService = TrophyService.getInstance();
        const trophyNFTService = TrophyNFTService.getInstance();
        
        const userTrophies = await trophyService.getUserTrophies(authUser.userId);
        const earnedTrophies = userTrophies.filter(t => t.isEarned);
        setTrophies(earnedTrophies.slice(0, 5)); // Show top 5 trophies

        // Get trophies allocated to this user
        const allocatedTrophies = trophyNFTService.getTrophiesAllocatedTo(authUser.userId);
        setTrophiesReceived(allocatedTrophies.length);
      } catch (error) {
        console.error('Error loading trophies:', error);
      }
    };
    loadTrophies();
  }, [authUser?.userId]);

  // Load favorite chat
  React.useEffect(() => {
    const loadFavoriteChat = async () => {
      if (!authUser?.userId) return;
      try {
        const favorite = await favoriteChatService.getFavoriteChat(authUser.userId);
        if (favorite) {
          setFavoriteChat({
            chatId: favorite.chatId,
            chatName: favorite.chatName,
            chatImage: favorite.chatImage,
          });
        }
      } catch (error) {
        console.error('Error loading favorite chat:', error);
      }
    };
    loadFavoriteChat();
  }, [authUser?.userId]);

  // Load IGN display name
  React.useEffect(() => {
    const loadDisplayName = async () => {
      if (!user.walletAddress) {
        setDisplayName(user.adaHandle ? `$${user.adaHandle}` : user.nickname);
        return;
      }
      try {
        const name = await ignService.getDisplayName(user.walletAddress);
        setDisplayName(name);
      } catch (error) {
        console.error('Error loading display name:', error);
        setDisplayName(user.adaHandle ? `$${user.adaHandle}` : user.nickname);
      }
    };
    loadDisplayName();
  }, [user.walletAddress, user.adaHandle, user.nickname]);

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
        <TouchableOpacity
          onPress={onChangeAvatar}
          style={styles.avatarButton}
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
          onLongPress={() => {
            if (Platform.OS !== 'web') {
              setShowActionSheet(true);
            }
          }}
        >
          {user.profileImage ? (
            <View style={styles.avatarWrapper}>
              <Image
                source={{ uri: (nftImageSources[cycleIndex] || user.profileImage) as string }}
                style={styles.avatar}
              />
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
            <TouchableOpacity
              onPress={() => {
                if (user.walletAddress) {
                  setShowIGNDisplayEditor(true);
                }
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.nickname}>{displayName}</Text>
            </TouchableOpacity>
          )}
          {/* Badges strip: 7 visible + overflow */}
          <BadgeStrip
            maxVisible={7}
            onOpenManager={() => setShowBadgeManager(true)}
            onBadgePress={(b) => setMetaBadge(b)}
            // Provide Ikigai image URI here if available
            overflowImageUri={undefined}
          />
          {/* Trophies display next to name/medal */}
          {trophies.length > 0 && (
            <View style={styles.trophyContainer}>
              <Ionicons name="trophy" size={16} color="#F59E0B" />
              <Text style={styles.trophyText}>{trophies.length}</Text>
              {trophiesReceived > 0 && (
                <Text style={styles.trophyReceivedText}>+{trophiesReceived}</Text>
              )}
            </View>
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
        {favoriteChat && (
          <TouchableOpacity
            style={styles.favoriteChatContainer}
            onPress={() => {
              // Navigate to chat screen with the favorite chat
              navigation.navigate('Chat' as never, { chatId: favoriteChat.chatId } as never);
            }}
          >
            <Ionicons name="chatbubble" size={16} color="#3154A5" />
            <Text style={styles.favoriteChatText}>{favoriteChat.chatName}</Text>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>

      {/* Badge Manager */}
      <BadgeManagerModal
        visible={showBadgeManager}
        onClose={() => setShowBadgeManager(false)}
        onShowMetadata={(b) => setMetaBadge(b)}
      />

      {/* Badge minting modal - replaces simple metadata modal */}
      <BadgeMintModal
        visible={!!metaBadge}
        onClose={() => setMetaBadge(null)}
        badge={metaBadge}
      />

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

      {/* Long press action sheet */}
      <ActionSheet
        visible={showActionSheet}
        onClose={() => setShowActionSheet(false)}
        actions={[
          {
            id: 'view_profile',
            title: 'View profile',
            icon: 'person-outline',
            onPress: () => setShowProfileViewer(true),
          },
          {
            id: 'stories',
            title: 'Stories',
            icon: 'albums-outline',
            onPress: () => {
              // TODO: Implement stories viewer
              console.log('Stories coming soon');
            },
          },
        ]}
      />

      {/* Profile viewer modal */}
      <ProfileViewerModal
        visible={showProfileViewer}
        onClose={() => setShowProfileViewer(false)}
        currentProfileImage={user.profileImage}
        walletAddress={user.walletAddress}
      />

      {/* IGN Display Editor */}
      {user.walletAddress && (
        <IGNDisplayEditor
          visible={showIGNDisplayEditor}
          walletAddress={user.walletAddress}
          onClose={() => {
            setShowIGNDisplayEditor(false);
            // Reload display name after closing
            if (user.walletAddress) {
              ignService.getDisplayName(user.walletAddress).then(setDisplayName);
            }
          }}
        />
      )}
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
  trophyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
  },
  trophyText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59E0B',
    marginLeft: 4,
  },
  trophyReceivedText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#10B981',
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
  favoriteChatContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  favoriteChatText: {
    flex: 1,
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
    marginLeft: 8,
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
