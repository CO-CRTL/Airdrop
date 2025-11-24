import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import FriendsService, { Friend, PlatformConnection } from '../../services/FriendsService';
import PersonalCalendarService from '../../services/PersonalCalendarService';
import ColorPaletteService from '../../services/ColorPaletteService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface FriendPlatformCardProps {
  friend: Friend;
  onFollowAll?: (friendId: string) => void;
  onPlatformClick?: (platform: PlatformConnection) => void;
}

const FriendPlatformCard: React.FC<FriendPlatformCardProps> = ({
  friend,
  onFollowAll,
  onPlatformClick,
}) => {
  const [hovered, setHovered] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [hasBirthday, setHasBirthday] = useState(false);
  const [giftColor, setGiftColor] = useState('#FF6B9D');
  const navigation = useNavigation();
  const { user } = useAuth();

  const friendsService = FriendsService.getInstance();
  const personalCalendarService = PersonalCalendarService.getInstance();
  const colorPaletteService = ColorPaletteService.getInstance();

  useEffect(() => {
    checkBirthday();
    loadGiftColor();
  }, [friend, user?.userId]);

  const loadGiftColor = async () => {
    if (!hasBirthday) return;
    
    try {
      const palette = await colorPaletteService.getActivePalette();
      if (palette.mode === 'rainbow' || palette.mode === 'interactive') {
        // Use rainbow/interactive mode - cycle through colors
        const colors = palette.colors.length > 0 ? palette.colors : colorPaletteService.getRainbowColors();
        const index = Math.floor(Math.random() * colors.length);
        setGiftColor(colors[index]);
      } else {
        // Use static color from palette
        const color = await colorPaletteService.getComponentColor('gift', 'gift', undefined, 0);
        setGiftColor(color);
      }
    } catch (error) {
      console.error('Error loading gift color:', error);
    }
  };

  const checkBirthday = async () => {
    if (!user?.userId) return;
    
    try {
      const events = await personalCalendarService.getEvents(user.userId);
      // Check if there's a birthday event for this friend
      const birthdayEvent = events.find(
        e => e.eventType === 'birthday' && 
        (e.personName === friend.displayName || e.personName === friend.username || e.personId === friend.id)
      );
      setHasBirthday(!!birthdayEvent);
    } catch (error) {
      console.error('Error checking birthday:', error);
    }
  };

  const handleGiftPress = () => {
    // Navigate to wallet display with friend's wallet address
    // In a real implementation, you'd need to get the friend's wallet address
    // For now, we'll navigate to Wallet screen and could pass params
    navigation.navigate('Wallet' as never, { 
      tab: 'display',
      recipientWallet: friend.id // This would be the friend's wallet address
    } as never);
  };

  const getPlatformIcon = (platform: string): string => {
    const iconMap: { [key: string]: string } = {
      discord: 'logo-discord',
      snapchat: 'logo-snapchat',
      instagram: 'logo-instagram',
      twitter: 'logo-twitter',
      facebook: 'logo-facebook',
      twitch: 'logo-twitch',
      youtube: 'logo-youtube',
      telegram: 'send',
      whatsapp: 'logo-whatsapp',
    };
    return iconMap[platform.toLowerCase()] || 'globe-outline';
  };

  const getPlatformColor = (platform: string): string => {
    const colorMap: { [key: string]: string } = {
      discord: '#5865F2',
      snapchat: '#FFFC00',
      instagram: '#E4405F',
      twitter: '#1DA1F2',
      facebook: '#1877F2',
      twitch: '#9146FF',
      youtube: '#FF0000',
      telegram: '#0088CC',
      whatsapp: '#25D366',
    };
    return colorMap[platform.toLowerCase()] || '#6B7280';
  };

  const handleFollowAll = async () => {
    if (!friend.platforms || friend.platforms.length === 0) {
      Alert.alert('No Platforms', 'This friend has no connected platforms to follow.');
      return;
    }

    try {
      const result = await friendsService.followOnAllPlatforms(friend.id, friend.platforms);
      
      if (result.success) {
        setIsFollowing(true);
        Alert.alert(
          'Followed!',
          `Now following ${friend.displayName} on ${result.followed} platform(s)`
        );
        if (onFollowAll) {
          onFollowAll(friend.id);
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to follow on all platforms');
      }
    } catch (error) {
      console.error('Error following on all platforms:', error);
      Alert.alert('Error', 'Failed to follow on all platforms');
    }
  };

  const handlePlatformClick = (platform: PlatformConnection) => {
    if (onPlatformClick) {
      onPlatformClick(platform);
    } else if (platform.profileUrl) {
      // Open platform profile URL if available
      // In a real implementation, this would use Linking.openURL
      Alert.alert('Platform', `Opening ${platform.platform} profile for ${platform.username}`);
    }
  };

  const platforms = friend.platforms || [];
  const followingCount = platforms.filter(p => p.isFollowing).length;

  return (
    <View
      style={styles.card}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <View style={styles.friendHeader}>
        <View style={styles.avatarContainer}>
          {friend.avatar ? (
            <Image source={{ uri: friend.avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.defaultAvatar}>
              <Text style={styles.avatarText}>
                {friend.displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          {friend.isOnline && <View style={styles.onlineIndicator} />}
        </View>
        
        <View style={styles.friendInfo}>
          <View style={styles.friendNameRow}>
            <Text style={styles.friendName}>{friend.displayName}</Text>
            {hasBirthday && (
              <TouchableOpacity
                style={styles.giftIcon}
                onPress={handleGiftPress}
              >
                <Ionicons name="gift" size={20} color={giftColor} />
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.friendUsername}>@{friend.username}</Text>
          <View style={styles.platformCount}>
            <Ionicons name="globe-outline" size={14} color="#6B7280" />
            <Text style={styles.platformCountText}>
              {platforms.length} platform{platforms.length !== 1 ? 's' : ''}
              {followingCount > 0 && ` • ${followingCount} following`}
            </Text>
          </View>
        </View>
      </View>

      {/* Platforms list - shown on hover */}
      {hovered && platforms.length > 0 && (
        <View style={styles.platformsContainer}>
          <Text style={styles.platformsTitle}>Platforms</Text>
          <View style={styles.platformsList}>
            {platforms.map((platform, idx) => (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.platformItem,
                  platform.isFollowing && styles.platformItemFollowing,
                ]}
                onPress={() => handlePlatformClick(platform)}
              >
                <Ionicons
                  name={getPlatformIcon(platform.platform) as any}
                  size={20}
                  color={getPlatformColor(platform.platform)}
                />
                <View style={styles.platformInfo}>
                  <Text style={styles.platformName}>
                    {platform.platform.charAt(0).toUpperCase() + platform.platform.slice(1)}
                  </Text>
                  <Text style={styles.platformUsername}>@{platform.username}</Text>
                </View>
                {platform.isFollowing && (
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Follow All button */}
      <TouchableOpacity
        style={[
          styles.followButton,
          (isFollowing || followingCount === platforms.length) && styles.followButtonActive,
        ]}
        onPress={handleFollowAll}
        disabled={platforms.length === 0}
      >
        <Ionicons
          name={followingCount === platforms.length ? "checkmark-circle" : "person-add"}
          size={18}
          color="#FFFFFF"
        />
        <Text style={styles.followButtonText}>
          {followingCount === platforms.length
            ? `Following All (${followingCount})`
            : `Follow All (${platforms.length})`
          }
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  friendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  defaultAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  friendInfo: {
    flex: 1,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  friendName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 2,
  },
  giftIcon: {
    padding: 4,
  },
  friendUsername: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  platformCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  platformCountText: {
    fontSize: 12,
    color: '#6B7280',
  },
  platformsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  platformsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  platformsList: {
    gap: 8,
  },
  platformItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    gap: 12,
  },
  platformItemFollowing: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  platformInfo: {
    flex: 1,
  },
  platformName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  platformUsername: {
    fontSize: 12,
    color: '#6B7280',
  },
  followButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 12,
  },
  followButtonActive: {
    backgroundColor: '#10B981',
  },
  followButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default FriendPlatformCard;

