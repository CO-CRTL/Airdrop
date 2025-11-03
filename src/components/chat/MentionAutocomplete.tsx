import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Modal,
  ScrollView,
  Clipboard,
  Alert,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MentionService, { MentionableUser, PlatformConnection } from '../../services/MentionService';
import FriendsService from '../../services/FriendsService';

interface MentionAutocompleteProps {
  visible: boolean;
  query: string;
  onSelect: (mention: MentionableUser) => void;
  onClose: () => void;
  currentUserId: string;
}

const MentionAutocomplete: React.FC<MentionAutocompleteProps> = ({
  visible,
  query,
  onSelect,
  onClose,
  currentUserId
}) => {
  const [results, setResults] = useState<MentionableUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [hoveredPlatforms, setHoveredPlatforms] = useState<Map<string, Set<string>>>(new Map());
  const mentionService = MentionService.getInstance();

  useEffect(() => {
    if (visible) {
      loadResults();
    }
  }, [visible, query]);

  const loadResults = async () => {
    setLoading(true);
    try {
      let result;
      if (query.trim()) {
        result = await mentionService.searchMentions(query.trim(), currentUserId, 20);
      } else {
        result = await mentionService.getPopularMentions(currentUserId, 20);
      }

      // Friends first, then creators
      setResults(result.all);
    } catch (error) {
      console.error('Error loading mentions:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (mention: MentionableUser) => {
    onSelect(mention);
    onClose();
  };

  const handleFollowAll = async (mention: MentionableUser) => {
    try {
      const result = await mentionService.followOnAllPlatforms(mention, currentUserId);
      if (result.success) {
        Alert.alert(
          'Followed!',
          `Now following @${mention.username} on ${result.followed} platform(s)`
        );
        loadResults(); // Refresh
      } else {
        Alert.alert('Error', result.error || 'Failed to follow');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to follow on all platforms');
    }
  };

  const handleTogglePlatform = async (
    mention: MentionableUser,
    platform: PlatformConnection
  ) => {
    try {
      const result = await mentionService.togglePlatformFollow(mention, platform, currentUserId);
      if (result.success) {
        loadResults(); // Refresh
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to toggle platform follow');
    }
  };

  const handleCopyWallet = (walletAddress: string) => {
    if (Platform.OS === 'web') {
      navigator.clipboard.writeText(walletAddress);
    } else {
      Clipboard.setString(walletAddress);
    }
    Alert.alert('Copied', 'Wallet address copied to clipboard');
  };

  const getPlatformIcon = (platform: string): string => {
    const iconMap: { [key: string]: string } = {
      twitter: 'logo-twitter',
      youtube: 'logo-youtube',
      instagram: 'logo-instagram',
      tiktok: 'musical-notes',
      twitch: 'logo-twitch',
      discord: 'logo-discord',
      facebook: 'logo-facebook',
      snapchat: 'logo-snapchat'
    };
    return iconMap[platform.toLowerCase()] || 'person';
  };

  const getPlatformColor = (platform: string): string => {
    const colorMap: { [key: string]: string } = {
      twitter: '#1DA1F2',
      youtube: '#FF0000',
      instagram: '#E4405F',
      tiktok: '#000000',
      twitch: '#9146FF',
      discord: '#5865F2',
      facebook: '#1877F2',
      snapchat: '#FFFC00'
    };
    return colorMap[platform.toLowerCase()] || '#6B7280';
  };

  const renderPlatformBadge = (
    platform: PlatformConnection,
    mention: MentionableUser,
    isHovered: boolean
  ) => {
    const icon = getPlatformIcon(platform.platform);
    const color = getPlatformColor(platform.platform);
    
    return (
      <TouchableOpacity
        key={`${platform.platform}-${platform.platformId}`}
        style={[
          styles.platformBadge,
          { borderColor: color },
          platform.isFollowing && styles.platformBadgeFollowing,
          isHovered && styles.platformBadgeHovered
        ]}
        onPress={() => handleTogglePlatform(mention, platform)}
        onPressIn={() => {
          const hovered = hoveredPlatforms.get(mention.id) || new Set();
          hovered.add(`${platform.platform}-${platform.platformId}`);
          setHoveredPlatforms(new Map(hoveredPlatforms.set(mention.id, hovered)));
        }}
        onPressOut={() => {
          const hovered = hoveredPlatforms.get(mention.id) || new Set();
          hovered.delete(`${platform.platform}-${platform.platformId}`);
          setHoveredPlatforms(new Map(hoveredPlatforms.set(mention.id, hovered)));
        }}
      >
        <Ionicons name={icon as any} size={14} color={color} />
        {platform.isFollowing && (
          <Ionicons name="checkmark" size={10} color={color} style={styles.checkmark} />
        )}
      </TouchableOpacity>
    );
  };

  const renderMentionItem = ({ item: mention }: { item: MentionableUser }) => {
    const isHovered = hoveredPlatforms.get(mention.id) || new Set();
    
    // Sort platforms by popularity (most followers first)
    const sortedPlatforms = [...(mention.platforms || [])].sort((a, b) => {
      const followersA = a.followers || 0;
      const followersB = b.followers || 0;
      return followersB - followersA;
    });

    return (
      <TouchableOpacity
        style={styles.mentionItem}
        onPress={() => handleSelect(mention)}
        activeOpacity={0.7}
      >
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          {mention.avatar ? (
            <Image source={{ uri: mention.avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={24} color="#6B7280" />
            </View>
          )}
          {mention.isFriend && (
            <View style={styles.friendBadge}>
              <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            </View>
          )}
        </View>

        {/* Main Content */}
        <View style={styles.mentionContent}>
          <View style={styles.mentionHeader}>
            <Text style={styles.displayName}>{mention.displayName}</Text>
            <Text style={styles.username}>@{mention.username}</Text>
          </View>

          {/* Indicators Row */}
          <View style={styles.indicatorsRow}>
            {/* Friend Badge */}
            {mention.isFriend && (
              <View style={styles.indicator}>
                <Ionicons name="people" size={12} color="#10B981" />
                <Text style={styles.indicatorText}>Friend</Text>
              </View>
            )}

            {/* OAuth Connected */}
            {mention.oauthConnected && (
              <View style={styles.indicator}>
                <Ionicons name="link" size={12} color="#6366F1" />
                <Text style={styles.indicatorText}>
                  {mention.platforms?.length || 0} platforms
                </Text>
              </View>
            )}

            {/* Gaming Status */}
            {mention.isGaming && mention.gameTitle && (
              <View style={styles.indicator}>
                <Ionicons name="game-controller" size={12} color="#F59E0B" />
                <Text style={styles.indicatorText}>Playing {mention.gameTitle}</Text>
              </View>
            )}

            {/* Total Followers */}
            {mention.totalFollowers !== undefined && mention.totalFollowers > 0 && (
              <View style={styles.indicator}>
                <Ionicons name="people-outline" size={12} color="#6B7280" />
                <Text style={styles.indicatorText}>
                  {formatNumber(mention.totalFollowers)} followers
                </Text>
              </View>
            )}

            {/* Wallet Address (Copy) */}
            {mention.walletAddress && (
              <TouchableOpacity
                style={styles.walletButton}
                onPress={() => handleCopyWallet(mention.walletAddress!)}
              >
                <Ionicons name="wallet" size={12} color="#6366F1" />
                <Text style={styles.walletText}>
                  {mention.walletAddress.substring(0, 6)}...
                  {mention.walletAddress.substring(mention.walletAddress.length - 4)}
                </Text>
                <Ionicons name="copy-outline" size={10} color="#6366F1" />
              </TouchableOpacity>
            )}
          </View>

          {/* Platforms Row */}
          {sortedPlatforms.length > 0 && (
            <View style={styles.platformsRow}>
              {sortedPlatforms.map(platform =>
                renderPlatformBadge(
                  platform,
                  mention,
                  isHovered.has(`${platform.platform}-${platform.platformId}`)
                )
              )}
              {!mention.isFriend && (
                <TouchableOpacity
                  style={styles.followAllButton}
                  onPress={() => handleFollowAll(mention)}
                >
                  <Ionicons name="add-circle" size={16} color="#6366F1" />
                  <Text style={styles.followAllText}>Follow All</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {query.trim() ? `Search: "${query}"` : 'Popular Mentions'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Results */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading...</Text>
            </View>
          ) : results.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={48} color="#9CA3AF" />
              <Text style={styles.emptyText}>No results found</Text>
            </View>
          ) : (
            <FlatList
              data={results}
              renderItem={renderMentionItem}
              keyExtractor={(item) => item.id}
              style={styles.list}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end'
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 20
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB'
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827'
  },
  closeButton: {
    padding: 4
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center'
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280'
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center'
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 12
  },
  list: {
    flex: 1
  },
  listContent: {
    paddingBottom: 20
  },
  mentionItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6'
  },
  avatarContainer: {
    marginRight: 12,
    position: 'relative'
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center'
  },
  friendBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#FFFFFF',
    borderRadius: 10
  },
  mentionContent: {
    flex: 1
  },
  mentionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4
  },
  displayName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 8
  },
  username: {
    fontSize: 14,
    color: '#6B7280'
  },
  indicatorsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8
  },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4
  },
  indicatorText: {
    fontSize: 11,
    color: '#6B7280'
  },
  walletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4
  },
  walletText: {
    fontSize: 11,
    color: '#6366F1',
    fontFamily: 'monospace'
  },
  platformsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6
  },
  platformBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
    gap: 4
  },
  platformBadgeFollowing: {
    backgroundColor: '#F0FDF4'
  },
  platformBadgeHovered: {
    opacity: 0.7
  },
  checkmark: {
    marginLeft: -4
  },
  followAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4
  },
  followAllText: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: '600'
  }
});

export default MentionAutocomplete;

