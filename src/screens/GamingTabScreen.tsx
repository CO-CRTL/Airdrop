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
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import DiscordGamingService from '../services/DiscordGamingService';
import TwitchGamingService from '../services/TwitchGamingService';
import YouTubeGamingService from '../services/YouTubeGamingService';
import SteamGamingService from '../services/SteamGamingService';

const { width } = Dimensions.get('window');

interface Game {
  id: string;
  title: string;
  platform: 'discord' | 'twitch' | 'youtube' | 'steam' | 'xbox' | 'playstation';
  platformName: string;
  platformIcon: string;
  platformColor: string;
  thumbnailUrl: string;
  playTime?: number; // minutes
  lastPlayed?: Date;
  isLive?: boolean;
  viewers?: number;
  category?: string;
  status: 'playing' | 'watching' | 'streaming' | 'available';
}

interface GamingStats {
  totalPlayTime: number;
  totalGames: number;
  activePlatforms: number;
  achievementsEarned: number;
  missionsCompleted: number;
  trophiesEarned: number;
}

const GamingTabScreen: React.FC = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { user } = useAuth();
  const [games, setGames] = useState<Game[]>([]);
  const [stats, setStats] = useState<GamingStats>({
    totalPlayTime: 0,
    totalGames: 0,
    activePlatforms: 0,
    achievementsEarned: 0,
    missionsCompleted: 0,
    trophiesEarned: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'discord' | 'twitch' | 'youtube' | 'steam'>('all');

  useEffect(() => {
    if (user?.userId) {
      loadGamingData();
    }
  }, [user?.userId]);

  const handleCursorConnect = async () => {
    try {
      const OAuthService = require('../services/OAuthService').default;
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithCursor();
      if (result.success) {
        Alert.alert('Success', 'Cursor connected! Build games with AI assistance.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect Cursor');
    }
  };

  const loadGamingData = async () => {
    try {
      setIsLoading(true);
      
      // Load games from all platforms
      const allGames: Game[] = [];
      
      // Discord Gaming
      const discordService = DiscordGamingService.getInstance();
      const discordProfile = discordService.getDiscordGamingProfile(user!.userId);
      if (discordProfile) {
        // Add Discord gaming activities as "games"
        allGames.push({
          id: 'discord_voice',
          title: 'Discord Voice Chat',
          platform: 'discord',
          platformName: 'Discord',
          platformIcon: 'logo-discord',
          platformColor: '#5865F2',
          thumbnailUrl: 'https://via.placeholder.com/150/5865F2/FFFFFF?text=Discord',
          status: 'available',
          category: 'Communication'
        });
      }

      // Twitch Gaming
      const twitchService = TwitchGamingService.getInstance();
      const twitchProfile = twitchService.getTwitchGamingProfile(user!.userId);
      if (twitchProfile) {
        // Add Twitch streaming as "games"
        allGames.push({
          id: 'twitch_streaming',
          title: 'Twitch Streaming',
          platform: 'twitch',
          platformName: 'Twitch',
          platformIcon: 'logo-twitch',
          platformColor: '#9146FF',
          thumbnailUrl: 'https://via.placeholder.com/150/9146FF/FFFFFF?text=Twitch',
          status: 'streaming',
          category: 'Streaming'
        });
      }

      // YouTube Gaming
      const youtubeService = YouTubeGamingService.getInstance();
      const youtubeProfile = youtubeService.getYouTubeGamingProfile(user!.userId);
      if (youtubeProfile) {
        // Add YouTube content creation as "games"
        allGames.push({
          id: 'youtube_creation',
          title: 'YouTube Content Creation',
          platform: 'youtube',
          platformName: 'YouTube',
          platformIcon: 'logo-youtube',
          platformColor: '#FF0000',
          thumbnailUrl: 'https://via.placeholder.com/150/FF0000/FFFFFF?text=YouTube',
          status: 'available',
          category: 'Content Creation'
        });
      }

      // Steam Gaming
      const steamService = SteamGamingService.getInstance();
      const steamProfile = steamService.getSteamGamingProfile(user!.userId);
      if (steamProfile) {
        // Add Steam games
        const steamGames = steamService.getPopularSteamGames();
        steamGames.slice(0, 5).forEach(game => {
          allGames.push({
            id: `steam_${game.appId}`,
            title: game.name,
            platform: 'steam',
            platformName: 'Steam',
            platformIcon: 'logo-steam',
            platformColor: '#171a21',
            thumbnailUrl: game.iconUrl,
            playTime: game.playTimeForever,
            lastPlayed: game.lastPlayed,
            status: 'playing',
            category: game.genres[0] || 'Game'
          });
        });
      }

      setGames(allGames);

      // Calculate stats
      const totalPlayTime = allGames.reduce((sum, game) => sum + (game.playTime || 0), 0);
      const activePlatforms = new Set(allGames.map(game => game.platform)).size;
      
      setStats({
        totalPlayTime,
        totalGames: allGames.length,
        activePlatforms,
        achievementsEarned: 0, // Would be calculated from services
        missionsCompleted: 0, // Would be calculated from services
        trophiesEarned: 0 // Would be calculated from services
      });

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

  const filteredGames = games.filter(game => 
    activeFilter === 'all' || game.platform === activeFilter
  );

  const renderGameCard = ({ item: game }: { item: Game }) => (
    <TouchableOpacity
      style={[styles.gameCard, { backgroundColor: theme.colors.surface }]}
      onPress={() => {
        Alert.alert(
          game.title,
          `Platform: ${game.platformName}\nCategory: ${game.category}\nStatus: ${game.status}`,
          [{ text: 'OK' }]
        );
      }}
    >
      <Image source={{ uri: game.thumbnailUrl }} style={styles.gameThumbnail} />
      <View style={styles.gameInfo}>
        <Text style={[styles.gameTitle, { color: theme.colors.text }]} numberOfLines={2}>
          {game.title}
        </Text>
        <View style={styles.gamePlatform}>
          <Ionicons 
            name={game.platformIcon as any} 
            size={16} 
            color={game.platformColor} 
          />
          <Text style={[styles.platformName, { color: theme.colors.text }]}>
            {game.platformName}
          </Text>
        </View>
        <Text style={[styles.gameCategory, { color: theme.colors.text }]}>
          {game.category}
        </Text>
        {game.playTime && (
          <Text style={[styles.playTime, { color: theme.colors.text }]}>
            {Math.floor(game.playTime / 60)}h played
          </Text>
        )}
        {game.isLive && (
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderStatsCard = () => (
    <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
        Gaming Statistics
      </Text>
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>
            {Math.floor(stats.totalPlayTime / 60)}h
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.text }]}>
            Total Play Time
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>
            {stats.totalGames}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.text }]}>
            Games & Activities
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>
            {stats.activePlatforms}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.text }]}>
            Connected Platforms
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>
            {stats.achievementsEarned}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.text }]}>
            Achievements
          </Text>
        </View>
      </View>
    </View>
  );

  const renderFilterBar = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.filterBar}
    >
      {[
        { id: 'all', name: 'All', icon: 'grid' },
        { id: 'discord', name: 'Discord', icon: 'logo-discord' },
        { id: 'twitch', name: 'Twitch', icon: 'logo-twitch' },
        { id: 'youtube', name: 'YouTube', icon: 'logo-youtube' },
        { id: 'steam', name: 'Steam', icon: 'logo-steam' }
      ].map(filter => (
        <TouchableOpacity
          key={filter.id}
          style={[
            styles.filterButton,
            activeFilter === filter.id && styles.activeFilterButton,
            { backgroundColor: activeFilter === filter.id ? theme.colors.primary : theme.colors.background }
          ]}
          onPress={() => setActiveFilter(filter.id as any)}
        >
          <Ionicons 
            name={filter.icon as any} 
            size={16} 
            color={activeFilter === filter.id ? '#fff' : theme.colors.text} 
          />
          <Text style={[
            styles.filterText,
            { color: activeFilter === filter.id ? '#fff' : theme.colors.text }
          ]}>
            {filter.name}
          </Text>
        </TouchableOpacity>
      ))}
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
        <Text style={[styles.title, { color: theme.colors.text }]}>Gaming Hub</Text>
        <Text style={[styles.subtitle, { color: theme.colors.text }]}>
          All your games and activities in one place
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {renderStatsCard()}
        
        <View style={[styles.gamesSection, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderLeft}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Games & Activities
              </Text>
              <Text style={[styles.sectionSubtitle, { color: theme.colors.text }]}>
                {filteredGames.length} items
              </Text>
            </View>
            <TouchableOpacity
              style={styles.viewAppsButton}
              onPress={() => {
                navigation.navigate('Apps' as never, { initialCategory: 'gaming' } as never);
              }}
            >
              <Ionicons name="apps" size={18} color="#FFFFFF" />
              <Text style={styles.viewAppsButtonText}>Apps</Text>
            </TouchableOpacity>
          </View>
          
          {renderFilterBar()}
          
          {filteredGames.length > 0 ? (
            <FlatList
              data={filteredGames}
              renderItem={renderGameCard}
              keyExtractor={(item) => item.id}
              numColumns={2}
              columnWrapperStyle={styles.gameRow}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="game-controller-outline" size={64} color={theme.colors.text} />
              <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
                No Games Found
              </Text>
              <Text style={[styles.emptyDescription, { color: theme.colors.text }]}>
                Connect your gaming platforms to see your games and activities here.
              </Text>
            </View>
          )}
        </View>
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
  content: {
    flex: 1,
  },
  statsCard: {
    margin: 20,
    borderRadius: 12,
    padding: 20,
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
    textAlign: 'center',
  },
  gamesSection: {
    margin: 20,
    borderRadius: 12,
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeaderLeft: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  sectionSubtitle: {
    fontSize: 14,
    opacity: 0.7,
  },
  viewAppsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  viewAppsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  filterBar: {
    marginBottom: 16,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  activeFilterButton: {
    // Active styling handled by backgroundColor
  },
  filterText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
  },
  gameRow: {
    justifyContent: 'space-between',
  },
  gameCard: {
    width: (width - 60) / 2,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  gameThumbnail: {
    width: '100%',
    height: 100,
    borderRadius: 8,
    marginBottom: 8,
  },
  gameInfo: {
    flex: 1,
  },
  gameTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  gamePlatform: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  platformName: {
    marginLeft: 4,
    fontSize: 12,
    opacity: 0.7,
  },
  gameCategory: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 4,
  },
  playTime: {
    fontSize: 12,
    opacity: 0.7,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF0000',
    marginRight: 4,
  },
  liveText: {
    color: '#FF0000',
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});

export default GamingTabScreen;
