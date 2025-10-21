import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import TwitchGamingService, { 
  TwitchProfile, 
  TwitchAchievement, 
  TwitchMission, 
  TwitchStream 
} from '../services/TwitchGamingService';

const TwitchGamingScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [twitchProfile, setTwitchProfile] = useState<TwitchProfile | null>(null);
  const [achievements, setAchievements] = useState<TwitchAchievement[]>([]);
  const [missions, setMissions] = useState<TwitchMission[]>([]);
  const [popularStreams, setPopularStreams] = useState<TwitchStream[]>([]);
  const [gamingCategories, setGamingCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'streams' | 'missions' | 'achievements'>('profile');

  const twitchService = TwitchGamingService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadTwitchData();
    }
  }, [user?.userId]);

  const loadTwitchData = async () => {
    try {
      setIsLoading(true);
      
      // Load Twitch profile
      const profile = twitchService.getTwitchProfile(user!.userId);
      setTwitchProfile(profile);

      // Load achievements and missions
      const twitchAchievements = twitchService.getTwitchAchievements();
      setAchievements(twitchAchievements);

      const twitchMissions = twitchService.getTwitchMissions();
      setMissions(twitchMissions);

      // Load popular streams and categories
      const streams = twitchService.getPopularGamingStreams();
      setPopularStreams(streams);

      const categories = twitchService.getGamingCategories();
      setGamingCategories(categories);

    } catch (error) {
      console.error('Error loading Twitch data:', error);
      Alert.alert('Error', 'Failed to load Twitch data');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTwitchData();
    setRefreshing(false);
  };

  const connectTwitch = async () => {
    try {
      // In a real implementation, this would open Twitch OAuth
      Alert.alert(
        'Connect Twitch',
        'Connect your Twitch account to start earning rewards for watching and streaming!',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Connect', onPress: () => {
            // Simulate Twitch connection
            const mockProfile: TwitchProfile = {
              userId: user!.userId,
              twitchId: 'mock_twitch_id',
              username: 'gamer123',
              displayName: 'Gamer123',
              profileImageUrl: 'https://via.placeholder.com/150',
              isStreamer: false,
              isAffiliate: false,
              isPartner: false,
              streamingStats: {
                totalWatchTime: 0,
                totalStreamTime: 0,
                streamsStarted: 0,
                followersGained: 0,
                chatMessagesSent: 0,
                bitsDonated: 0,
                streamsWatched: 0,
                followsGiven: 0
              },
              connectedPlatforms: ['twitch'],
              lastActivity: new Date()
            };
            setTwitchProfile(mockProfile);
          }}
        ]
      );
    } catch (error) {
      console.error('Error connecting Twitch:', error);
      Alert.alert('Error', 'Failed to connect Twitch');
    }
  };

  const renderProfileTab = () => (
    <ScrollView style={styles.tabContent}>
      {twitchProfile ? (
        <View>
          <View style={[styles.profileCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.profileHeader}>
              <Image 
                source={{ uri: twitchProfile.profileImageUrl }} 
                style={styles.profileImage}
              />
              <View style={styles.profileInfo}>
                <Text style={[styles.profileName, { color: theme.colors.text }]}>
                  {twitchProfile.displayName}
                </Text>
                <Text style={[styles.profileUsername, { color: theme.colors.text }]}>
                  @{twitchProfile.username}
                </Text>
                <View style={styles.badges}>
                  {twitchProfile.isPartner && (
                    <View style={[styles.badge, { backgroundColor: '#9146FF' }]}>
                      <Text style={styles.badgeText}>Partner</Text>
                    </View>
                  )}
                  {twitchProfile.isAffiliate && (
                    <View style={[styles.badge, { backgroundColor: '#00D4AA' }]}>
                      <Text style={styles.badgeText}>Affiliate</Text>
                    </View>
                  )}
                  {twitchProfile.isStreamer && (
                    <View style={[styles.badge, { backgroundColor: '#FF6B6B' }]}>
                      <Text style={styles.badgeText}>Streamer</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Streaming Stats</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {Math.floor(twitchProfile.streamingStats.totalWatchTime / 60)}h
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.text }]}>Watched</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {Math.floor(twitchProfile.streamingStats.totalStreamTime / 60)}h
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.text }]}>Streamed</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {twitchProfile.streamingStats.followersGained}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.text }]}>Followers</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {twitchProfile.streamingStats.bitsDonated}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.text }]}>Bits Donated</Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={[styles.emptyState, { backgroundColor: theme.colors.surface }]}>
          <Ionicons name="logo-twitch" size={64} color="#9146FF" />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
            Connect Twitch
          </Text>
          <Text style={[styles.emptyDescription, { color: theme.colors.text }]}>
            Connect your Twitch account to earn rewards for watching and streaming gaming content!
          </Text>
          <TouchableOpacity
            style={[styles.connectButton, { backgroundColor: '#9146FF' }]}
            onPress={connectTwitch}
          >
            <Text style={styles.connectButtonText}>Connect Twitch</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );

  const renderStreamsTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={[styles.categoriesCard, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Gaming Categories</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {gamingCategories.map(category => (
            <TouchableOpacity
              key={category.id}
              style={[styles.categoryCard, { backgroundColor: theme.colors.background }]}
            >
              <Text style={styles.categoryIcon}>{category.icon}</Text>
              <Text style={[styles.categoryName, { color: theme.colors.text }]}>
                {category.name}
              </Text>
              <Text style={[styles.categoryViewers, { color: theme.colors.text }]}>
                {category.viewerCount.toLocaleString()} viewers
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={[styles.streamsCard, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Popular Gaming Streams</Text>
        {popularStreams.length > 0 ? (
          popularStreams.map(stream => (
            <TouchableOpacity
              key={stream.id}
              style={[styles.streamCard, { backgroundColor: theme.colors.background }]}
            >
              <Image source={{ uri: stream.thumbnailUrl }} style={styles.streamThumbnail} />
              <View style={styles.streamInfo}>
                <Text style={[styles.streamTitle, { color: theme.colors.text }]}>
                  {stream.title}
                </Text>
                <Text style={[styles.streamGame, { color: theme.colors.text }]}>
                  {stream.game}
                </Text>
                <Text style={[styles.streamViewers, { color: theme.colors.text }]}>
                  {stream.viewerCount.toLocaleString()} viewers
                </Text>
              </View>
              <View style={styles.liveIndicator}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyStreams}>
            <Text style={[styles.emptyText, { color: theme.colors.text }]}>
              No live streams available
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderMissionsTab = () => (
    <ScrollView style={styles.tabContent}>
      {missions.map(mission => (
        <TouchableOpacity
          key={mission.id}
          style={[styles.missionCard, { backgroundColor: theme.colors.surface }]}
        >
          <View style={styles.missionHeader}>
            <Text style={[styles.missionTitle, { color: theme.colors.text }]}>
              {mission.title}
            </Text>
            <View style={[styles.difficultyBadge, { 
              backgroundColor: mission.difficulty === 'easy' ? '#10B981' :
                              mission.difficulty === 'medium' ? '#F59E0B' :
                              mission.difficulty === 'hard' ? '#EF4444' : '#EC4899'
            }]}>
              <Text style={styles.difficultyText}>{mission.difficulty.toUpperCase()}</Text>
            </View>
          </View>
          <Text style={[styles.missionDescription, { color: theme.colors.text }]}>
            {mission.description}
          </Text>
          <View style={styles.missionReward}>
            <Ionicons name="trophy" size={16} color="#FFD700" />
            <Text style={[styles.rewardText, { color: theme.colors.text }]}>
              {mission.baseReward} Trophies
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View 
              style={[styles.progressFill, { 
                width: `${mission.progress}%`,
                backgroundColor: theme.colors.primary 
              }]} 
            />
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderAchievementsTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.achievementsGrid}>
        {achievements.map(achievement => (
          <TouchableOpacity
            key={achievement.id}
            style={[styles.achievementCard, { 
              backgroundColor: theme.colors.surface,
              opacity: achievement.isEarned ? 1 : 0.5
            }]}
          >
            <Text style={styles.achievementIcon}>{achievement.icon}</Text>
            <Text style={[styles.achievementName, { color: theme.colors.text }]}>
              {achievement.name}
            </Text>
            <Text style={[styles.achievementDescription, { color: theme.colors.text }]}>
              {achievement.description}
            </Text>
            <View style={[styles.rarityBadge, {
              backgroundColor: achievement.rarity === 'common' ? '#6B7280' :
                              achievement.rarity === 'rare' ? '#3B82F6' :
                              achievement.rarity === 'epic' ? '#8B5CF6' : '#F59E0B'
            }]}>
              <Text style={styles.rarityText}>{achievement.rarity.toUpperCase()}</Text>
            </View>
            {achievement.isEarned && (
              <View style={styles.earnedBadge}>
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color="#9146FF" />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>
          Loading Twitch data...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Twitch Gaming</Text>
        <Text style={[styles.subtitle, { color: theme.colors.text }]}>
          Watch, stream, and earn rewards
        </Text>
      </View>

      <View style={[styles.tabBar, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'profile' && styles.activeTab]}
          onPress={() => setActiveTab('profile')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'profile' ? '#9146FF' : theme.colors.text }
          ]}>
            Profile
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'streams' && styles.activeTab]}
          onPress={() => setActiveTab('streams')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'streams' ? '#9146FF' : theme.colors.text }
          ]}>
            Streams
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'missions' && styles.activeTab]}
          onPress={() => setActiveTab('missions')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'missions' ? '#9146FF' : theme.colors.text }
          ]}>
            Missions
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'achievements' && styles.activeTab]}
          onPress={() => setActiveTab('achievements')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'achievements' ? '#9146FF' : theme.colors.text }
          ]}>
            Achievements
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'profile' && renderProfileTab()}
        {activeTab === 'streams' && renderStreamsTab()}
        {activeTab === 'missions' && renderMissionsTab()}
        {activeTab === 'achievements' && renderAchievementsTab()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#9146FF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 20,
  },
  profileCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  profileUsername: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 8,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statsCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 16,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    opacity: 0.7,
  },
  categoriesCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  categoryCard: {
    width: 120,
    padding: 16,
    borderRadius: 8,
    marginRight: 12,
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  categoryViewers: {
    fontSize: 12,
    opacity: 0.7,
  },
  streamsCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  streamCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  streamThumbnail: {
    width: 80,
    height: 45,
    borderRadius: 4,
    marginRight: 12,
  },
  streamInfo: {
    flex: 1,
  },
  streamTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  streamGame: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 2,
  },
  streamViewers: {
    fontSize: 12,
    opacity: 0.7,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF0000',
    marginRight: 4,
  },
  liveText: {
    color: '#FF0000',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyStreams: {
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.7,
  },
  missionCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  missionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  missionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  missionDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  missionReward: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rewardText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  achievementCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
    position: 'relative',
  },
  achievementIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  achievementName: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  achievementDescription: {
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 8,
  },
  rarityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  rarityText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  earnedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    borderRadius: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 24,
  },
  connectButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});

export default TwitchGamingScreen;
