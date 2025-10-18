import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AWSAuthContext';
import LeaderboardService, { LeaderboardData, LeaderboardCategory } from '../services/LeaderboardService';

const LeaderboardScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>('playrate');
  const [selectedPeriod, setSelectedPeriod] = useState<'24H' | '7D' | '1M' | 'ALL'>('7D');
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const leaderboardService = LeaderboardService.getInstance();
  const categories = leaderboardService.getCategories();

  useEffect(() => {
    loadLeaderboardData();
  }, [selectedCategory, selectedPeriod]);

  const loadLeaderboardData = async () => {
    try {
      setIsLoading(true);
      const data = await leaderboardService.getLeaderboard(
        selectedCategory,
        selectedPeriod,
        user?.userId
      );
      setLeaderboardData(data);
    } catch (error) {
      console.error('Error loading leaderboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadLeaderboardData();
    setIsRefreshing(false);
  };

  const renderPeriodTabs = () => (
    <View style={[styles.periodTabs, { backgroundColor: theme.colors.surface }]}>
      {(['24H', '7D', '1M', 'ALL'] as const).map((period) => (
        <TouchableOpacity
          key={period}
          style={[
            styles.periodTab,
            {
              backgroundColor: selectedPeriod === period ? theme.colors.primary : 'transparent',
            }
          ]}
          onPress={() => setSelectedPeriod(period)}
        >
          <Text
            style={[
              styles.periodTabText,
              {
                color: selectedPeriod === period ? theme.colors.background : theme.colors.text,
              }
            ]}
          >
            {period}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderCategoryTabs = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.categoryTabs}
      contentContainerStyle={styles.categoryTabsContent}
    >
      {categories.map((category) => (
        <TouchableOpacity
          key={category.id}
          style={[
            styles.categoryTab,
            {
              backgroundColor: selectedCategory === category.id ? category.color : theme.colors.surface,
              borderColor: category.color,
            }
          ]}
          onPress={() => setSelectedCategory(category.id)}
        >
          <Ionicons
            name={category.icon as any}
            size={20}
            color={selectedCategory === category.id ? theme.colors.background : category.color}
          />
          <Text
            style={[
              styles.categoryTabText,
              {
                color: selectedCategory === category.id ? theme.colors.background : category.color,
              }
            ]}
          >
            {category.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderLeaderboardEntry = (entry: any, index: number) => {
    const isCurrentUser = entry.userId === user?.userId;
    const rankChange = entry.change > 0 ? 'up' : entry.change < 0 ? 'down' : 'same';
    
    return (
      <View
        key={entry.userId}
        style={[
          styles.leaderboardEntry,
          {
            backgroundColor: isCurrentUser ? theme.colors.primary + '20' : theme.colors.surface,
            borderColor: isCurrentUser ? theme.colors.primary : theme.colors.border,
          }
        ]}
      >
        <View style={styles.entryLeft}>
          <View style={styles.rankContainer}>
            <Text
              style={[
                styles.rankText,
                {
                  color: index < 3 ? '#FFD700' : theme.colors.text,
                }
              ]}
            >
              {entry.rank}
            </Text>
            {index < 3 && (
              <Ionicons
                name={index === 0 ? 'trophy' : index === 1 ? 'medal' : 'ribbon'}
                size={16}
                color="#FFD700"
                style={styles.rankIcon}
              />
            )}
          </View>
          
          <View style={styles.userInfo}>
            <Text
              style={[
                styles.userName,
                {
                  color: isCurrentUser ? theme.colors.primary : theme.colors.text,
                  fontWeight: isCurrentUser ? 'bold' : 'normal',
                }
              ]}
            >
              {entry.userName}
              {isCurrentUser && ' (You)'}
            </Text>
            <Text style={[styles.userValue, { color: theme.colors.textSecondary }]}>
              {entry.value.toLocaleString()} {getValueUnit()}
            </Text>
          </View>
        </View>

        <View style={styles.entryRight}>
          {rankChange !== 'same' && (
            <View style={styles.rankChange}>
              <Ionicons
                name={rankChange === 'up' ? 'trending-up' : 'trending-down'}
                size={14}
                color={rankChange === 'up' ? '#10B981' : '#EF4444'}
              />
              <Text
                style={[
                  styles.rankChangeText,
                  {
                    color: rankChange === 'up' ? '#10B981' : '#EF4444',
                  }
                ]}
              >
                {Math.abs(entry.change)}
              </Text>
            </View>
          )}
          
          <Text style={[styles.entryCount, { color: theme.colors.textSecondary }]}>
            {entry.count} {getCountUnit()}
          </Text>
        </View>
      </View>
    );
  };

  const getValueUnit = () => {
    const category = categories.find(c => c.id === selectedCategory);
    switch (category?.id) {
      case 'playrate':
        return 'Py';
      case 'wallet':
      case 'marketplace':
        return 'ADA';
      case 'message':
      case 'feed':
      case 'watch':
      case 'listen':
      case 'learn':
        return 'pts';
      default:
        return '';
    }
  };

  const getCountUnit = () => {
    const category = categories.find(c => c.id === selectedCategory);
    switch (category?.id) {
      case 'playrate':
        return 'plays';
      case 'message':
        return 'actions';
      case 'feed':
        return 'posts';
      case 'marketplace':
        return 'sales';
      case 'dispenser':
        return 'tokens';
      case 'wallet':
        return 'assets';
      case 'watch':
        return 'views';
      case 'listen':
        return 'listens';
      case 'learn':
        return 'achievements';
      default:
        return 'items';
    }
  };

  const renderStats = () => {
    if (!leaderboardData) return null;

    return (
      <View style={[styles.statsContainer, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>
            {leaderboardData.totalParticipants}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            Participants
          </Text>
        </View>
        
        {leaderboardData.yourRank && (
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              #{leaderboardData.yourRank}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Your Rank
            </Text>
          </View>
        )}
        
        {leaderboardData.yourValue && (
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {leaderboardData.yourValue.toLocaleString()}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Your {getValueUnit()}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>
            Loading leaderboard...
          </Text>
        </View>
      );
    }

    if (!leaderboardData || leaderboardData.entries.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="trophy-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No data available for this period
          </Text>
        </View>
      );
    }

    return (
      <ScrollView
        style={styles.leaderboardList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        {leaderboardData.entries.map((entry, index) => renderLeaderboardEntry(entry, index))}
      </ScrollView>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Leaderboards
        </Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          See who's leading the way
        </Text>
      </View>

      {renderPeriodTabs()}
      {renderCategoryTabs()}
      {renderStats()}
      {renderContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
  },
  periodTabs: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 15,
    borderRadius: 8,
    padding: 4,
  },
  periodTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  periodTabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryTabs: {
    marginBottom: 20,
  },
  categoryTabsContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  statsContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 15,
    textAlign: 'center',
  },
  leaderboardList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  leaderboardEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    marginBottom: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  entryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rankContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
  },
  rankText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 5,
  },
  rankIcon: {
    marginLeft: 2,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    marginBottom: 2,
  },
  userValue: {
    fontSize: 14,
  },
  entryRight: {
    alignItems: 'flex-end',
  },
  rankChange: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  rankChangeText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 2,
  },
  entryCount: {
    fontSize: 12,
  },
});

export default LeaderboardScreen;
