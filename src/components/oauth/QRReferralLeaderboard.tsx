/**
 * QR Referral Leaderboard Component
 * Shows users ranked by QR referrals with earnings
 * - No matter how many QRs you mint, shown once
 * - Shows "Referrals $:" on "24 Hours:" and "ALL Time:" flow
 * - Follows epoch reset
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import QRReferralService, { QRLeaderboardEntry } from '../../services/QRReferralService';

interface QRReferralLeaderboardProps {
  visible?: boolean;
}

const QRReferralLeaderboard: React.FC<QRReferralLeaderboardProps> = ({ visible = true }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<QRLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'signups24h' | 'signupsAllTime' | 'earnings24h' | 'earningsAllTime'>('signupsAllTime');
  const [userStats, setUserStats] = useState<QRLeaderboardEntry | null>(null);

  const qrService = QRReferralService.getInstance();

  useEffect(() => {
    if (visible) {
      loadLeaderboard();
      if (user?.userId) {
        loadUserStats();
      }
    }
  }, [visible, sortBy, user?.userId]);

  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      const entries = await qrService.getLeaderboard(sortBy);
      setLeaderboard(entries);
    } catch (error) {
      console.error('Error loading leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserStats = async () => {
    if (!user?.userId) return;
    try {
      const stats = await qrService.getUserReferralStats(user.userId);
      if (stats) {
        setUserStats({
          userId: stats.userId,
          username: stats.username,
          walletAddress: stats.walletAddress,
          signups24h: stats.signups24h,
          signupsAllTime: stats.signupsAllTime,
          earnings24h: stats.earnings24h,
          earningsAllTime: stats.earningsAllTime,
          rank: leaderboard.findIndex(e => e.userId === user.userId) + 1 || 0,
        });
      }
    } catch (error) {
      console.error('Error loading user stats:', error);
    }
  };

  if (!visible) return null;

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>QR Referral Leaderboard</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          No matter how many QRs you mint, shown once
        </Text>
      </View>

      {/* Sort Toggles */}
      <View style={[styles.sortContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'signups24h' && styles.sortButtonActive]}
          onPress={() => setSortBy('signups24h')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'signups24h' && styles.sortButtonTextActive]}>
            24h Signups
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'signupsAllTime' && styles.sortButtonActive]}
          onPress={() => setSortBy('signupsAllTime')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'signupsAllTime' && styles.sortButtonTextActive]}>
            All Time Signups
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'earnings24h' && styles.sortButtonActive]}
          onPress={() => setSortBy('earnings24h')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'earnings24h' && styles.sortButtonTextActive]}>
            24h Earnings
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'earningsAllTime' && styles.sortButtonActive]}
          onPress={() => setSortBy('earningsAllTime')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'earningsAllTime' && styles.sortButtonTextActive]}>
            All Time Earnings
          </Text>
        </TouchableOpacity>
      </View>

      {/* User Stats (if logged in) */}
      {userStats && (
        <View style={[styles.userStatsCard, { backgroundColor: theme.colors.primary }]}>
          <Text style={styles.userStatsTitle}>Your Stats</Text>
          <View style={styles.userStatsRow}>
            <View style={styles.userStatItem}>
              <Text style={styles.userStatLabel}>24 Hours:</Text>
              <Text style={styles.userStatValue}>{userStats.signups24h} signups</Text>
              <Text style={styles.userStatEarnings}>Referrals $: ${userStats.earnings24h.toFixed(2)}</Text>
            </View>
            <View style={styles.userStatItem}>
              <Text style={styles.userStatLabel}>ALL Time:</Text>
              <Text style={styles.userStatValue}>{userStats.signupsAllTime} signups</Text>
              <Text style={styles.userStatEarnings}>Referrals $: ${userStats.earningsAllTime.toFixed(2)}</Text>
            </View>
          </View>
          <Text style={styles.userStatsRank}>Rank: #{userStats.rank || 'N/A'}</Text>
        </View>
      )}

      {/* Leaderboard */}
      <ScrollView style={styles.scrollView}>
        {leaderboard.map((entry) => (
          <View
            key={entry.userId}
            style={[
              styles.leaderboardEntry,
              { backgroundColor: theme.colors.surface },
              entry.userId === user?.userId && styles.userEntry,
            ]}
          >
            <View style={styles.rankContainer}>
              <Text style={[styles.rank, { color: theme.colors.primary }]}>#{entry.rank}</Text>
            </View>
            <View style={styles.entryContent}>
              <Text style={[styles.username, { color: theme.colors.text }]}>
                {entry.username || entry.walletAddress?.slice(0, 8) || 'Anonymous'}
              </Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>24 Hours:</Text>
                  <Text style={[styles.statValue, { color: theme.colors.text }]}>{entry.signups24h} signups</Text>
                  <Text style={[styles.statEarnings, { color: theme.colors.success }]}>
                    Referrals $: ${entry.earnings24h.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>ALL Time:</Text>
                  <Text style={[styles.statValue, { color: theme.colors.text }]}>{entry.signupsAllTime} signups</Text>
                  <Text style={[styles.statEarnings, { color: theme.colors.success }]}>
                    Referrals $: ${entry.earningsAllTime.toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        ))}

        {leaderboard.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="trophy-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No referrals yet. Generate a QR code to get started!
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
  },
  sortContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    flexWrap: 'wrap',
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  sortButtonActive: {
    backgroundColor: '#3154A5',
  },
  sortButtonText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
  },
  sortButtonTextActive: {
    color: '#FFFFFF',
  },
  userStatsCard: {
    margin: 12,
    padding: 16,
    borderRadius: 12,
  },
  userStatsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  userStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  userStatItem: {
    alignItems: 'center',
  },
  userStatLabel: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.9,
    marginBottom: 4,
  },
  userStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  userStatEarnings: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  userStatsRank: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.9,
    textAlign: 'center',
    marginTop: 8,
  },
  scrollView: {
    flex: 1,
  },
  leaderboardEntry: {
    flexDirection: 'row',
    padding: 16,
    margin: 8,
    marginHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  userEntry: {
    borderColor: '#3154A5',
    borderWidth: 2,
  },
  rankContainer: {
    justifyContent: 'center',
    marginRight: 12,
  },
  rank: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  entryContent: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  statEarnings: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
  },
});

export default QRReferralLeaderboard;




