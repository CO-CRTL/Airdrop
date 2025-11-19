import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import GGFriendsService, { GGFriendStats, PlatformStats } from '../services/GGFriendsService';
import FriendsService, { PlatformProvider } from '../services/FriendsService';

interface GGFriendsTotalsWindowProps {
  visible: boolean;
  onClose: () => void;
  currentUserId: string;
}

const GGFriendsTotalsWindow: React.FC<GGFriendsTotalsWindowProps> = ({
  visible,
  onClose,
  currentUserId,
}) => {
  const { theme } = useTheme();
  const [stats, setStats] = useState<GGFriendStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedPlatform, setExpandedPlatform] = useState<PlatformProvider | null>(null);

  useEffect(() => {
    if (visible && currentUserId) {
      loadStats();
    }
  }, [visible, currentUserId]);

  const loadStats = async () => {
    setLoading(true);
    try {
      const ggStats = await GGFriendsService.getGGFriendStats(currentUserId);
      setStats(ggStats);
    } catch (error) {
      console.error('Error loading GG stats:', error);
      Alert.alert('Error', 'Failed to load friends statistics');
    } finally {
      setLoading(false);
    }
  };

  const handleFriend = async (targetId: string) => {
    try {
      const result = await GGFriendsService.friendUser(currentUserId, targetId);
      if (result.success) {
        await loadStats();
        Alert.alert('Success', 'Friend added!');
      } else {
        Alert.alert('Error', 'Failed to add friend');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add friend');
    }
  };

  const handleUnfriend = async (targetId: string) => {
    Alert.alert(
      'Unfriend',
      'Are you sure you want to unfriend this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unfriend',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await GGFriendsService.unfriendUser(currentUserId, targetId);
              if (result.success) {
                await loadStats();
                Alert.alert('Success', 'Unfriended');
              } else {
                Alert.alert('Error', 'Failed to unfriend');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to unfriend');
            }
          },
        },
      ]
    );
  };

  const handleTogglePlatformFollow = async (
    targetId: string,
    platform: PlatformProvider,
    currentlyFollowing: boolean
  ) => {
    try {
      const result = await GGFriendsService.togglePlatformFollow(
        currentUserId,
        targetId,
        platform,
        !currentlyFollowing
      );
      if (result.success) {
        await loadStats();
      } else {
        Alert.alert('Error', 'Failed to update follow status');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update follow status');
    }
  };

  const getPlatformIcon = (platform: PlatformProvider): string => {
    const icons: Record<string, string> = {
      discord: 'logo-discord',
      twitter: 'logo-twitter',
      youtube: 'logo-youtube',
      twitch: 'logo-twitch',
      instagram: 'logo-instagram',
      facebook: 'logo-facebook',
      snapchat: 'logo-snapchat',
      telegram: 'send',
      whatsapp: 'logo-whatsapp',
    };
    return icons[platform] || 'people';
  };

  const getPlatformLabel = (platform: PlatformProvider): string => {
    const labels: Record<string, string> = {
      youtube: 'Subscribers',
      twitch: 'Followers',
      twitter: 'Followers',
      instagram: 'Followers',
      discord: 'Friends',
      facebook: 'Friends',
      snapchat: 'Friends',
      telegram: 'Members',
      whatsapp: 'Contacts',
    };
    return labels[platform] || 'Connections';
  };

  const renderPlatformStats = (platformStat: PlatformStats) => {
    const isExpanded = expandedPlatform === platformStat.platform;
    const icon = getPlatformIcon(platformStat.platform);
    const label = getPlatformLabel(platformStat.platform);

    return (
      <View key={platformStat.platform} style={[styles.platformCard, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={styles.platformHeader}
          onPress={() => setExpandedPlatform(isExpanded ? null : platformStat.platform)}
        >
          <View style={styles.platformHeaderLeft}>
            <Ionicons name={icon as any} size={24} color={theme.colors.primary} />
            <View style={styles.platformInfo}>
              <Text style={[styles.platformName, { color: theme.colors.text }]}>
                {platformStat.platform.charAt(0).toUpperCase() + platformStat.platform.slice(1)}
              </Text>
              <Text style={[styles.platformSubtext, { color: theme.colors.textSecondary }]}>
                {label}: {platformStat.followers || platformStat.subscribers || platformStat.connections || 0}
              </Text>
            </View>
          </View>
          <View style={styles.platformStatsRow}>
            <View style={styles.statBadge}>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Got</Text>
              <Text style={[styles.statValue, { color: '#10B981' }]}>{platformStat.got}</Text>
            </View>
            <View style={styles.statBadge}>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Given</Text>
              <Text style={[styles.statValue, { color: '#3B82F6' }]}>{platformStat.given}</Text>
            </View>
            <View style={styles.statBadge}>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Friends</Text>
              <Text style={[styles.statValue, { color: '#8B5CF6' }]}>{platformStat.mutual}</Text>
            </View>
          </View>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={theme.colors.textSecondary}
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.platformDetails}>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                Subscribers/Followers
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                {platformStat.subscribers || platformStat.followers || platformStat.connections || 0}
              </Text>
            </View>
            {platformStat.following !== undefined && (
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                  Following
                </Text>
                <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                  {platformStat.following}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  const renderFriendItem = (friend: any, isFriend: boolean) => {
    // Check if friend has birthday (would need to be passed as prop or checked here)
    const hasBirthday = false; // TODO: Check from PersonalCalendarService
    
    return (
      <View key={friend.id} style={[styles.friendItem, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.friendInfo}>
          {friend.avatar && (
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>
                {friend.displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.friendDetails}>
            <View style={styles.friendNameRow}>
              <Text style={[styles.friendName, { color: theme.colors.text }]}>
                {friend.displayName}
              </Text>
              {hasBirthday && (
                <TouchableOpacity
                  style={styles.giftIcon}
                  onPress={() => {
                    // Navigate to wallet display
                    // navigation.navigate('Wallet', { tab: 'display', recipientWallet: friend.walletAddress });
                  }}
                >
                  <Ionicons name="gift" size={18} color="#FF6B9D" />
                </TouchableOpacity>
              )}
            </View>
            {friend.walletAddress && (
              <Text style={[styles.friendWallet, { color: theme.colors.textSecondary }]}>
                {friend.walletAddress.slice(0, 8)}...{friend.walletAddress.slice(-8)}
              </Text>
            )}
            {friend.platforms && friend.platforms.length > 0 && (
              <View style={styles.platformBadges}>
                {friend.platforms.slice(0, 3).map((p: any, idx: number) => (
                  <View key={idx} style={styles.platformBadge}>
                    <Ionicons
                      name={getPlatformIcon(p.platform) as any}
                      size={12}
                      color={theme.colors.primary}
                    />
                    <Text style={[styles.platformBadgeText, { color: theme.colors.textSecondary }]}>
                      {p.platform}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
        <View style={styles.friendActions}>
          {isFriend ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.unfriendButton]}
              onPress={() => handleUnfriend(friend.id)}
            >
              <Ionicons name="person-remove" size={16} color="#EF4444" />
              <Text style={styles.unfriendButtonText}>Unfriend</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionButton, styles.friendButton]}
              onPress={() => handleFriend(friend.id)}
            >
              <Ionicons name="person-add" size={16} color="#10B981" />
              <Text style={styles.friendButtonText}>Friend</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>GG Friends</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                  Loading...
                </Text>
              </View>
            ) : stats ? (
              <>
                {/* GG Totals */}
                <View style={[styles.totalsCard, { backgroundColor: theme.colors.surface }]}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>GG Totals</Text>
                  <View style={styles.totalsGrid}>
                    <View style={styles.totalItem}>
                      <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>
                        Friends
                      </Text>
                      <Text style={[styles.totalValue, { color: '#8B5CF6' }]}>
                        {stats.totalFriends}
                      </Text>
                      <Text style={[styles.totalSubtext, { color: theme.colors.textSecondary }]}>
                        Mutual
                      </Text>
                    </View>
                    <View style={styles.totalItem}>
                      <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>
                        Got
                      </Text>
                      <Text style={[styles.totalValue, { color: '#10B981' }]}>
                        {stats.totalGot}
                      </Text>
                      <Text style={[styles.totalSubtext, { color: theme.colors.textSecondary }]}>
                        Incoming
                      </Text>
                    </View>
                    <View style={styles.totalItem}>
                      <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>
                        Given
                      </Text>
                      <Text style={[styles.totalValue, { color: '#3B82F6' }]}>
                        {stats.totalGiven}
                      </Text>
                      <Text style={[styles.totalSubtext, { color: theme.colors.textSecondary }]}>
                        Outgoing
                      </Text>
                    </View>
                  </View>
                  <View style={styles.walletOnlyRow}>
                    <Text style={[styles.walletOnlyLabel, { color: theme.colors.textSecondary }]}>
                      Wallet-only: {stats.walletOnly.friends} friends ({stats.walletOnly.got} got,{' '}
                      {stats.walletOnly.given} given)
                    </Text>
                  </View>
                </View>

                {/* Platform Stats */}
                {stats.byPlatform.length > 0 && (
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                      Platform Stats
                    </Text>
                    {stats.byPlatform.map(renderPlatformStats)}
                  </View>
                )}

                {/* Friends List */}
                {stats.lists.friends.length > 0 && (
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                      Friends ({stats.lists.friends.length})
                    </Text>
                    {stats.lists.friends.map(friend => renderFriendItem(friend, true))}
                  </View>
                )}

                {/* Got List */}
                {stats.lists.got.length > 0 && (
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                      Got ({stats.lists.got.length})
                    </Text>
                    {stats.lists.got
                      .filter(f => !f.isFriend)
                      .map(friend => renderFriendItem(friend, false))}
                  </View>
                )}

                {/* Given List */}
                {stats.lists.given.length > 0 && (
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                      Given ({stats.lists.given.length})
                    </Text>
                    {stats.lists.given
                      .filter(f => !f.isFriend)
                      .map(friend => renderFriendItem(friend, false))}
                  </View>
                )}
              </>
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  No friends data available
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  totalsCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  totalsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  totalItem: {
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  totalValue: {
    fontSize: 32,
    fontWeight: '700',
  },
  totalSubtext: {
    fontSize: 11,
    marginTop: 2,
  },
  walletOnlyRow: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  walletOnlyLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  platformCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  platformHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  platformHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  platformInfo: {
    flex: 1,
  },
  platformName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  platformSubtext: {
    fontSize: 12,
  },
  platformStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginRight: 8,
  },
  statBadge: {
    alignItems: 'center',
    minWidth: 50,
  },
  statLabel: {
    fontSize: 10,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  platformDetails: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  friendItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  friendDetails: {
    flex: 1,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
  },
  giftIcon: {
    padding: 4,
  },
  friendWallet: {
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  platformBadges: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  platformBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
  },
  platformBadgeText: {
    fontSize: 10,
    textTransform: 'capitalize',
  },
  friendActions: {
    marginLeft: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  friendButton: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  friendButtonText: {
    color: '#059669',
    fontSize: 12,
    fontWeight: '600',
  },
  unfriendButton: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  unfriendButtonText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
  },
});

export default GGFriendsTotalsWindow;

