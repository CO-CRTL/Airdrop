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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import DiscordGamingService, { GamingProfile, GamingServer, GamingActivity } from '../services/DiscordGamingService';

const DiscordGamingScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [gamingProfile, setGamingProfile] = useState<GamingProfile | null>(null);
  const [gamingServers, setGamingServers] = useState<GamingServer[]>([]);
  const [recentActivities, setRecentActivities] = useState<GamingActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'servers' | 'activity'>('profile');

  const gamingService = DiscordGamingService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadGamingData();
    }
  }, [user?.userId]);

  const loadGamingData = async () => {
    try {
      setIsLoading(true);
      
      // Load gaming profile
      const profile = gamingService.getGamingProfile(user!.userId);
      setGamingProfile(profile);

      // Load gaming servers
      const servers = gamingService.getGamingServers();
      setGamingServers(servers);

      // Load recent activities
      const activities = gamingService.getGamingActivities(user!.userId, 20);
      setRecentActivities(activities);

    } catch (error) {
      console.error('Error loading gaming data:', error);
      Alert.alert('Error', 'Failed to load gaming data');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadGamingData();
    setRefreshing(false);
  };

  const connectPlatform = async (platform: 'xbox' | 'playstation' | 'steam') => {
    try {
      // In a real implementation, this would open OAuth flow
      Alert.alert(
        'Connect Platform',
        `Connect your ${platform.toUpperCase()} account to start earning rewards!`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Connect', onPress: () => {
            // Simulate platform connection
            const updatedProfile = gamingProfile ? {
              ...gamingProfile,
              connectedPlatforms: [...gamingProfile.connectedPlatforms, platform],
              lastActivity: new Date()
            } : null;
            setGamingProfile(updatedProfile);
          }}
        ]
      );
    } catch (error) {
      console.error('Error connecting platform:', error);
      Alert.alert('Error', 'Failed to connect platform');
    }
  };

  const renderProfileTab = () => (
    <ScrollView style={styles.tabContent}>
      {gamingProfile ? (
        <View>
          <View style={[styles.profileCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Gaming Profile</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {gamingProfile.gamingStats.totalPlayTime}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.text }]}>Minutes Played</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {gamingProfile.gamingStats.gamesPlayed}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.text }]}>Games Played</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {gamingProfile.gamingStats.achievementsEarned}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.text }]}>Achievements</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                  {gamingProfile.gamingStats.screenshotsShared}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.text }]}>Screenshots</Text>
              </View>
            </View>
          </View>

          <View style={[styles.platformsCard, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Discord Features</Text>
            <View style={styles.platformsList}>
              {[
                { id: 'voice', name: 'Voice Chat', icon: 'mic' },
                { id: 'messages', name: 'Messages', icon: 'chatbubbles' },
                { id: 'servers', name: 'Servers', icon: 'people' },
                { id: 'files', name: 'File Sharing', icon: 'document' }
              ].map(platform => (
                <TouchableOpacity
                  key={platform.id}
                  style={[
                    styles.platformItem,
                    { 
                      backgroundColor: gamingProfile.connectedPlatforms.includes(platform.id) 
                        ? theme.colors.primary 
                        : theme.colors.background 
                    }
                  ]}
                  onPress={() => connectPlatform(platform.id as any)}
                >
                  <Ionicons
                    name={platform.icon as any}
                    size={24}
                    color={gamingProfile.connectedPlatforms.includes(platform.id) ? '#fff' : theme.colors.text}
                  />
                  <Text style={[
                    styles.platformText,
                    { 
                      color: gamingProfile.connectedPlatforms.includes(platform.id) 
                        ? '#fff' 
                        : theme.colors.text 
                    }
                  ]}>
                    {platform.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      ) : (
        <View style={[styles.emptyState, { backgroundColor: theme.colors.surface }]}>
          <Ionicons name="game-controller" size={64} color={theme.colors.primary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
            No Gaming Profile
          </Text>
          <Text style={[styles.emptyDescription, { color: theme.colors.text }]}>
            Connect your gaming platforms to start earning rewards!
          </Text>
          <TouchableOpacity
            style={[styles.connectButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => connectPlatform('xbox')}
          >
            <Text style={styles.connectButtonText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );

  const renderServersTab = () => (
    <ScrollView style={styles.tabContent}>
      {gamingServers.map(server => (
        <TouchableOpacity
          key={server.id}
          style={[styles.serverCard, { backgroundColor: theme.colors.surface }]}
          onPress={() => Alert.alert('Join Server', `Join ${server.name}?`)}
        >
          <View style={styles.serverHeader}>
            <View style={[styles.serverIcon, { backgroundColor: theme.colors.primary }]}>
              <Ionicons name="logo-discord" size={24} color="#fff" />
            </View>
            <View style={styles.serverInfo}>
              <Text style={[styles.serverName, { color: theme.colors.text }]}>
                {server.name}
              </Text>
              <Text style={[styles.serverDescription, { color: theme.colors.text }]}>
                {server.description}
              </Text>
              <Text style={[styles.serverMembers, { color: theme.colors.text }]}>
                {server.memberCount.toLocaleString()} members
              </Text>
            </View>
          </View>
          <View style={styles.serverFeatures}>
            {server.features.map(feature => (
              <View key={feature} style={[styles.featureTag, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderActivityTab = () => (
    <ScrollView style={styles.tabContent}>
      {recentActivities.length > 0 ? (
        recentActivities.map(activity => (
          <View key={activity.id} style={[styles.activityCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.activityHeader}>
              <Ionicons
                name={activity.type === 'game_played' ? 'game-controller' :
                      activity.type === 'achievement_earned' ? 'trophy' :
                      activity.type === 'screenshot_shared' ? 'camera' :
                      activity.type === 'voice_chat' ? 'mic' : 'chatbubble'}
                size={20}
                color={theme.colors.primary}
              />
              <Text style={[styles.activityType, { color: theme.colors.text }]}>
                {activity.type.replace('_', ' ').toUpperCase()}
              </Text>
              <Text style={[styles.activityTime, { color: theme.colors.text }]}>
                {activity.timestamp.toLocaleTimeString()}
              </Text>
            </View>
            {activity.gameTitle && (
              <Text style={[styles.activityGame, { color: theme.colors.text }]}>
                {activity.gameTitle}
              </Text>
            )}
            {activity.achievementName && (
              <Text style={[styles.activityAchievement, { color: theme.colors.primary }]}>
                🏆 {activity.achievementName}
              </Text>
            )}
          </View>
        ))
      ) : (
        <View style={[styles.emptyState, { backgroundColor: theme.colors.surface }]}>
          <Ionicons name="time" size={64} color={theme.colors.primary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
            No Recent Activity
          </Text>
          <Text style={[styles.emptyDescription, { color: theme.colors.text }]}>
            Start gaming to see your activity here!
          </Text>
        </View>
      )}
    </ScrollView>
  );

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>
          Loading gaming data...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Discord Gaming</Text>
        <Text style={[styles.subtitle, { color: theme.colors.text }]}>
          Connect with Xbox & PlayStation players
        </Text>
      </View>

      <View style={[styles.tabBar, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'profile' && styles.activeTab]}
          onPress={() => setActiveTab('profile')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'profile' ? theme.colors.primary : theme.colors.text }
          ]}>
            Profile
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'servers' && styles.activeTab]}
          onPress={() => setActiveTab('servers')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'servers' ? theme.colors.primary : theme.colors.text }
          ]}>
            Servers
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'activity' && styles.activeTab]}
          onPress={() => setActiveTab('activity')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'activity' ? theme.colors.primary : theme.colors.text }
          ]}>
            Activity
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
        {activeTab === 'servers' && renderServersTab()}
        {activeTab === 'activity' && renderActivityTab()}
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
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 16,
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
  cardTitle: {
    fontSize: 20,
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
  platformsCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  platformsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  platformItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  platformText: {
    marginLeft: 8,
    fontWeight: '600',
  },
  serverCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  serverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  serverIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  serverInfo: {
    flex: 1,
  },
  serverName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  serverDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 4,
  },
  serverMembers: {
    fontSize: 12,
    opacity: 0.5,
  },
  serverFeatures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  featureTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  featureText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  activityCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  activityType: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  activityTime: {
    fontSize: 12,
    opacity: 0.5,
  },
  activityGame: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  activityAchievement: {
    fontSize: 14,
    fontWeight: '600',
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

export default DiscordGamingScreen;
