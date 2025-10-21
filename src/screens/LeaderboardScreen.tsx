import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/UnifiedAuthContext';
import TrophyService from '../services/TrophyService';
import LeaderboardService from '../services/LeaderboardService';

interface LeaderboardEntry {
  id: string;
  username: string;
  rank: number;
  totalPy: number;
  trophies: number;
  connectDays: number;
  activeDays: number;
  isCurrentUser: boolean;
  avatar?: string;
  platform?: string;
}

interface Trophy {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  points: number;
  earnedAt?: Date;
}

const LeaderboardScreen: React.FC = () => {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'global' | 'friends' | 'platform' | 'seasons'>('global');
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'all'>('weekly');

  useEffect(() => {
    loadLeaderboard();
    loadTrophies();
  }, [selectedTab, timeframe]);

  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      const data = await LeaderboardService.getLeaderboard({
        type: selectedTab,
        timeframe,
        limit: 100,
      });
      setLeaderboard(data);
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      Alert.alert('Error', 'Failed to load leaderboard data');
    } finally {
      setLoading(false);
    }
  };

  const loadTrophies = async () => {
    try {
      const data = await TrophyService.getUserTrophies(user?.userId || '');
      setTrophies(data);
    } catch (error) {
      console.error('Error loading trophies:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadLeaderboard(), loadTrophies()]);
    setRefreshing(false);
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return 'trophy';
    if (rank === 2) return 'medal';
    if (rank === 3) return 'ribbon';
    return 'person';
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return '#FFD700';
    if (rank === 2) return '#C0C0C0';
    if (rank === 3) return '#CD7F32';
    return '#6B7280';
  };

  const getTrophyRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return '#6B7280';
      case 'rare': return '#3B82F6';
      case 'epic': return '#8B5CF6';
      case 'legendary': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const renderLeaderboardEntry = (entry: LeaderboardEntry, index: number) => (
    <View
      key={entry.id}
      style={[
        styles.leaderboardEntry,
        entry.isCurrentUser && styles.currentUserEntry,
        { backgroundColor: theme.colors.surface },
      ]}
    >
      <View style={styles.rankContainer}>
        <Ionicons
          name={getRankIcon(entry.rank) as any}
          size={24}
          color={getRankColor(entry.rank)}
        />
        <Text style={[styles.rankText, { color: theme.colors.text }]}>
          #{entry.rank}
        </Text>
      </View>

      <View style={styles.userInfo}>
        <Text style={[styles.username, { color: theme.colors.text }]}>
          {entry.username}
        </Text>
        {entry.platform && (
          <Text style={[styles.platform, { color: theme.colors.textSecondary }]}>
            {entry.platform}
          </Text>
        )}
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {entry.totalPy.toLocaleString()}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            Py
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {entry.trophies}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            Trophies
          </Text>
        </View>
      </View>
    </View>
  );

  const renderTrophy = (trophy: Trophy) => (
    <View
      key={trophy.id}
      style={[
        styles.trophyItem,
        { backgroundColor: theme.colors.surface },
        trophy.earnedAt && styles.earnedTrophy,
      ]}
    >
      <View style={styles.trophyIcon}>
        <Ionicons
          name={trophy.icon as any}
          size={32}
          color={trophy.earnedAt ? getTrophyRarityColor(trophy.rarity) : '#6B7280'}
        />
      </View>
      <View style={styles.trophyInfo}>
        <Text style={[styles.trophyName, { color: theme.colors.text }]}>
          {trophy.name}
        </Text>
        <Text style={[styles.trophyDescription, { color: theme.colors.textSecondary }]}>
          {trophy.description}
        </Text>
        <View style={styles.trophyMeta}>
          <Text style={[styles.trophyRarity, { color: getTrophyRarityColor(trophy.rarity) }]}>
            {trophy.rarity.toUpperCase()}
          </Text>
          <Text style={[styles.trophyPoints, { color: theme.colors.textSecondary }]}>
            +{trophy.points} pts
          </Text>
        </View>
      </View>
      {trophy.earnedAt && (
        <View style={styles.earnedBadge}>
          <Ionicons name="checkmark-circle" size={20} color="#10B981" />
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Leaderboard
        </Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          Compete and earn trophies
        </Text>
      </View>

      {/* Tabs */}
      <View style={[styles.tabContainer, { backgroundColor: theme.colors.surface }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[
              styles.tab,
              selectedTab === 'global' && styles.activeTab,
              { backgroundColor: theme.colors.surface },
            ]}
            onPress={() => setSelectedTab('global')}
          >
            <Text
              style={[
                styles.tabText,
                { color: theme.colors.text },
                selectedTab === 'global' && styles.activeTabText,
              ]}
            >
              Global
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              selectedTab === 'friends' && styles.activeTab,
              { backgroundColor: theme.colors.surface },
            ]}
            onPress={() => setSelectedTab('friends')}
          >
            <Text
              style={[
                styles.tabText,
                { color: theme.colors.text },
                selectedTab === 'friends' && styles.activeTabText,
              ]}
            >
              Friends
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              selectedTab === 'platform' && styles.activeTab,
              { backgroundColor: theme.colors.surface },
            ]}
            onPress={() => setSelectedTab('platform')}
          >
            <Text
              style={[
                styles.tabText,
                { color: theme.colors.text },
                selectedTab === 'platform' && styles.activeTabText,
              ]}
            >
              Platform
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              selectedTab === 'seasons' && styles.activeTab,
              { backgroundColor: theme.colors.surface },
            ]}
            onPress={() => setSelectedTab('seasons')}
          >
            <Text
              style={[
                styles.tabText,
                { color: theme.colors.text },
                selectedTab === 'seasons' && styles.activeTabText,
              ]}
            >
              Seasons
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Timeframe Selector */}
      <View style={[styles.timeframeContainer, { backgroundColor: theme.colors.surface }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(['daily', 'weekly', 'monthly', 'all'] as const).map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.timeframeTab,
                timeframe === period && styles.activeTimeframeTab,
                { backgroundColor: theme.colors.surface },
              ]}
              onPress={() => setTimeframe(period)}
            >
              <Text
                style={[
                  styles.timeframeText,
                  { color: theme.colors.text },
                  timeframe === period && styles.activeTimeframeText,
                ]}
              >
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Leaderboard */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Rankings
          </Text>
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                Loading leaderboard...
              </Text>
            </View>
          ) : (
            leaderboard.map((entry, index) => renderLeaderboardEntry(entry, index))
          )}
        </View>

        {/* Trophies */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Your Trophies
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {trophies.map(renderTrophy)}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
  },
  tabContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
  },
  activeTab: {
    backgroundColor: '#3B82F6',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  timeframeContainer: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  timeframeTab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginHorizontal: 4,
    borderRadius: 16,
  },
  activeTimeframeTab: {
    backgroundColor: '#10B981',
  },
  timeframeText: {
    fontSize: 14,
    fontWeight: '500',
  },
  activeTimeframeText: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  leaderboardEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  currentUserEntry: {
    borderColor: '#3B82F6',
    borderWidth: 2,
  },
  rankContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  rankText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  platform: {
    fontSize: 14,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    marginLeft: 16,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  trophyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginRight: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 200,
  },
  earnedTrophy: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  trophyIcon: {
    marginRight: 12,
  },
  trophyInfo: {
    flex: 1,
  },
  trophyName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  trophyDescription: {
    fontSize: 14,
    marginBottom: 8,
  },
  trophyMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  trophyRarity: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  trophyPoints: {
    fontSize: 12,
  },
  earnedBadge: {
    marginLeft: 8,
  },
});

export default LeaderboardScreen;