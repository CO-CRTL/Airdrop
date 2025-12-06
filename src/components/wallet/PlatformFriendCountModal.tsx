import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import GGFriendsService, { PlatformProvider, PlatformStats } from '../../services/GGFriendsService';
import { OAUTH_PROVIDERS } from '../../config/OAuthProviderConfig';
import OAuthService from '../../services/OAuthService';

interface PlatformFriendCountModalProps {
  visible: boolean;
  onClose: () => void;
  targetWalletId: string;
  selectedPlatform?: PlatformProvider;
}

const PlatformFriendCountModal: React.FC<PlatformFriendCountModalProps> = ({
  visible,
  onClose,
  targetWalletId,
  selectedPlatform,
}) => {
  const { theme } = useTheme();
  const [platformCounts, setPlatformCounts] = useState<Map<PlatformProvider, number>>(new Map());
  const [platformStats, setPlatformStats] = useState<Map<PlatformProvider, PlatformStats>>(new Map());
  const [publicStats, setPublicStats] = useState<Map<PlatformProvider, {
    followers?: number;
    subscribers?: number;
    following?: number;
    connections?: number;
  }>>(new Map());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && targetWalletId) {
      loadPlatformCounts();
    }
  }, [visible, targetWalletId]);

  const loadPlatformCounts = async () => {
    setLoading(true);
    try {
      const counts = new Map<PlatformProvider, number>();
      const stats = new Map<PlatformProvider, PlatformStats>();
      const publicStatsMap = new Map<PlatformProvider, {
        followers?: number;
        subscribers?: number;
        following?: number;
        connections?: number;
      }>();
      
      // Get counts for all platforms or just selected one
      const platformsToCheck = selectedPlatform
        ? [selectedPlatform]
        : OAUTH_PROVIDERS.map(p => p.id as PlatformProvider);
      
      for (const platform of platformsToCheck) {
        // Get friend count for this platform
        const count = await GGFriendsService.getPlatformFriendCount(targetWalletId, platform);
        counts.set(platform, count);
        
        // Get platform stats (got/given/mutual)
        try {
          // Try to get stats from GGFriendsService
          // This would need the current user's ID - for now we'll get basic stats
          const platformStat: PlatformStats = {
            platform,
            got: 0,
            given: 0,
            mutual: 0,
          };
          stats.set(platform, platformStat);
        } catch (err) {
          console.warn(`Could not load stats for ${platform}:`, err);
        }
        
        // Try to get public stats (followers, subscribers, etc.) from OAuth
        try {
          const oauthService = OAuthService.getInstance();
          // In production, this would fetch actual public stats from OAuth APIs
          // For now, we'll leave it empty or use mock data structure
          publicStatsMap.set(platform, {});
        } catch (err) {
          console.warn(`Could not load public stats for ${platform}:`, err);
        }
      }
      
      setPlatformCounts(counts);
      setPlatformStats(stats);
      setPublicStats(publicStatsMap);
    } catch (error) {
      console.error('Error loading platform friend counts:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPlatformInfo = (platformId: string) => {
    return OAUTH_PROVIDERS.find(p => p.id === platformId);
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
        <View style={[styles.modal, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Friend Counts by Platform
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                Loading...
              </Text>
            </View>
          ) : (
            <ScrollView style={styles.content}>
              {Array.from(platformCounts.entries()).map(([platform, count]) => {
                const platformInfo = getPlatformInfo(platform);
                if (!platformInfo) return null;
                
                const stats = platformStats.get(platform);
                const publicStat = publicStats.get(platform);
                
                return (
                  <View
                    key={platform}
                    style={[styles.platformCard, { backgroundColor: theme.colors.surface }]}
                  >
                    {/* Platform Header */}
                    <View style={styles.platformHeader}>
                      <View style={styles.platformInfo}>
                        <Ionicons
                          name={platformInfo.icon as any}
                          size={24}
                          color={platformInfo.color}
                        />
                        <Text style={[styles.platformName, { color: theme.colors.text }]}>
                          {platformInfo.displayName}
                        </Text>
                      </View>
                    </View>
                    
                    {/* Friend Count - Primary Stat */}
                    <View style={styles.statRow}>
                      <View style={styles.statItem}>
                        <Ionicons name="people" size={18} color={theme.colors.primary} />
                        <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                          Friends on {platformInfo.displayName}
                        </Text>
                        <Text style={[styles.statValue, { color: theme.colors.text }]}>
                          {count}
                        </Text>
                      </View>
                    </View>
                    
                    {/* Connection Stats */}
                    {stats && (stats.got > 0 || stats.given > 0 || stats.mutual > 0) && (
                      <View style={styles.statsGrid}>
                        {stats.mutual > 0 && (
                          <View style={styles.miniStat}>
                            <Text style={[styles.miniStatLabel, { color: theme.colors.textSecondary }]}>
                              Mutual
                            </Text>
                            <Text style={[styles.miniStatValue, { color: theme.colors.primary }]}>
                              {stats.mutual}
                            </Text>
                          </View>
                        )}
                        {stats.got > 0 && (
                          <View style={styles.miniStat}>
                            <Text style={[styles.miniStatLabel, { color: theme.colors.textSecondary }]}>
                              Got
                            </Text>
                            <Text style={[styles.miniStatValue, { color: theme.colors.text }]}>
                              {stats.got}
                            </Text>
                          </View>
                        )}
                        {stats.given > 0 && (
                          <View style={styles.miniStat}>
                            <Text style={[styles.miniStatLabel, { color: theme.colors.textSecondary }]}>
                              Given
                            </Text>
                            <Text style={[styles.miniStatValue, { color: theme.colors.text }]}>
                              {stats.given}
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                    
                    {/* Public Stats (followers, subscribers, etc.) */}
                    {publicStat && (publicStat.followers || publicStat.subscribers || publicStat.following) && (
                      <View style={styles.publicStatsContainer}>
                        <Text style={[styles.publicStatsLabel, { color: theme.colors.textSecondary }]}>
                          Public Stats
                        </Text>
                        <View style={styles.publicStatsRow}>
                          {publicStat.followers !== undefined && (
                            <View style={styles.publicStatItem}>
                              <Ionicons name="people-outline" size={16} color={theme.colors.textSecondary} />
                              <Text style={[styles.publicStatText, { color: theme.colors.text }]}>
                                {publicStat.followers.toLocaleString()} followers
                              </Text>
                            </View>
                          )}
                          {publicStat.subscribers !== undefined && (
                            <View style={styles.publicStatItem}>
                              <Ionicons name="person-add-outline" size={16} color={theme.colors.textSecondary} />
                              <Text style={[styles.publicStatText, { color: theme.colors.text }]}>
                                {publicStat.subscribers.toLocaleString()} subscribers
                              </Text>
                            </View>
                          )}
                          {publicStat.following !== undefined && (
                            <View style={styles.publicStatItem}>
                              <Ionicons name="person-outline" size={16} color={theme.colors.textSecondary} />
                              <Text style={[styles.publicStatText, { color: theme.colors.text }]}>
                                {publicStat.following.toLocaleString()} following
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}
              
              {platformCounts.size === 0 && (
                <View style={styles.emptyContainer}>
                  <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                    No platform-specific friend data available
                  </Text>
                </View>
              )}
            </ScrollView>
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
    justifyContent: 'flex-end',
  },
  modal: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 20,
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
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  platformCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  platformHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  platformInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  platformName: {
    fontSize: 16,
    fontWeight: '600',
  },
  countContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  statRow: {
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statLabel: {
    fontSize: 14,
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    marginBottom: 12,
  },
  miniStat: {
    flex: 1,
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
  },
  miniStatLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  miniStatValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  publicStatsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  publicStatsLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  publicStatsRow: {
    gap: 8,
  },
  publicStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  publicStatText: {
    fontSize: 14,
  },
});

export default PlatformFriendCountModal;

