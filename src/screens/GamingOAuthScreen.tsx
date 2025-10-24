import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { useTheme } from '../context/ThemeContext';
import AppHeader from '../components/AppHeader';

interface GamingProvider {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  features: string[];
  connected: boolean;
  accountInfo?: {
    username: string;
    avatar?: string;
    level?: number;
    achievements?: number;
  };
  capabilities: {
    profile: boolean;
    friends: boolean;
    achievements: boolean;
    games: boolean;
    stats: boolean;
    streaming: boolean;
  };
  status: 'available' | 'coming_soon' | 'unavailable';
  launchDate?: string;
}

interface GamingOAuthScreenProps {}

const GamingOAuthScreen: React.FC<GamingOAuthScreenProps> = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [providers, setProviders] = useState<GamingProvider[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    initializeProviders();
  }, []);

  const initializeProviders = () => {
    const providerConfigs: GamingProvider[] = [
      // Currently Available
      {
        id: 'xbox',
        name: 'Xbox Live',
        icon: 'logo-xbox',
        color: '#107C10',
        description: 'Connect your Xbox Live account for achievements, friends, and game stats',
        features: ['Achievements', 'Friends List', 'Game Stats', 'Gamerscore', 'Game Pass'],
        connected: false,
        capabilities: {
          profile: true,
          friends: true,
          achievements: true,
          games: true,
          stats: true,
          streaming: false
        },
        status: 'available'
      },
      {
        id: 'steam',
        name: 'Steam',
        icon: 'logo-steam',
        color: '#171a21',
        description: 'Link your Steam account to showcase your game library and achievements',
        features: ['Game Library', 'Achievements', 'Playtime Stats', 'Wishlist', 'Reviews'],
        connected: false,
        capabilities: {
          profile: true,
          friends: true,
          achievements: true,
          games: true,
          stats: true,
          streaming: false
        },
        status: 'available'
      },
      {
        id: 'discord',
        name: 'Discord',
        icon: 'logo-discord',
        color: '#5865F2',
        description: 'Connect Discord for gaming communities, voice chat, and server integration',
        features: ['Gaming Communities', 'Voice Chat', 'Server Integration', 'Rich Presence'],
        connected: false,
        capabilities: {
          profile: true,
          friends: true,
          achievements: false,
          games: true,
          stats: false,
          streaming: true
        },
        status: 'available'
      },
      {
        id: 'twitch',
        name: 'Twitch',
        icon: 'logo-twitch',
        color: '#9146FF',
        description: 'Link Twitch for streaming integration and gaming content',
        features: ['Streaming', 'Followers', 'Subscriptions', 'Chat Integration', 'Clips'],
        connected: false,
        capabilities: {
          profile: true,
          friends: false,
          achievements: false,
          games: true,
          stats: true,
          streaming: true
        },
        status: 'available'
      },
      {
        id: 'unity',
        name: 'Unity',
        icon: 'cube',
        color: '#000000',
        description: 'Connect Unity ID for game development tools and asset store',
        features: ['Unity ID', 'Asset Store', 'Cloud Build', 'Analytics', 'Collaborate'],
        connected: false,
        capabilities: {
          profile: true,
          friends: false,
          achievements: false,
          games: false,
          stats: true,
          streaming: false
        },
        status: 'available'
      },
      {
        id: 'epic',
        name: 'Epic Games',
        icon: 'game-controller',
        color: '#0078F2',
        description: 'Connect Epic Games account for Fortnite, Rocket League, and other Epic titles',
        features: ['Epic Games Library', 'Fortnite Stats', 'Rocket League Stats', 'Free Games'],
        connected: false,
        capabilities: {
          profile: true,
          friends: true,
          achievements: true,
          games: true,
          stats: true,
          streaming: false
        },
        status: 'available'
      },
      {
        id: 'itch',
        name: 'Itch.io',
        icon: 'game-controller',
        color: '#FA5C5C',
        description: 'Connect Itch.io for indie games and game development community',
        features: ['Indie Games', 'Game Jams', 'Developer Tools', 'Community'],
        connected: false,
        capabilities: {
          profile: true,
          friends: true,
          achievements: false,
          games: true,
          stats: false,
          streaming: false
        },
        status: 'available'
      },
      {
        id: 'gog',
        name: 'GOG',
        icon: 'game-controller',
        color: '#FF6B35',
        description: 'Connect GOG for DRM-free games and classic titles',
        features: ['DRM-Free Games', 'Classic Games', 'GOG Galaxy', 'Cloud Saves'],
        connected: false,
        capabilities: {
          profile: true,
          friends: true,
          achievements: false,
          games: true,
          stats: false,
          streaming: false
        },
        status: 'available'
      },

      // Not Available
      {
        id: 'nintendo',
        name: 'Nintendo Switch',
        icon: 'game-controller',
        color: '#E60012',
        description: 'Nintendo Switch Online integration - API not available for third-party apps',
        features: ['Switch Games', 'Achievements', 'Friend Codes', 'Nintendo Online'],
        connected: false,
        capabilities: {
          profile: false,
          friends: false,
          achievements: false,
          games: false,
          stats: false,
          streaming: false
        },
        status: 'unavailable'
      },
      {
        id: 'playstation',
        name: 'PlayStation Network',
        icon: 'logo-playstation',
        color: '#003791',
        description: 'PSN integration - API not available for third-party apps',
        features: ['PS5/PS4 Games', 'Trophies', 'Friends', 'Game Stats', 'PS Plus'],
        connected: false,
        capabilities: {
          profile: false,
          friends: false,
          achievements: false,
          games: false,
          stats: false,
          streaming: false
        },
        status: 'unavailable'
      },
      {
        id: 'ubisoft',
        name: 'Ubisoft Connect',
        icon: 'shield',
        color: '#00D2FF',
        description: 'Ubisoft Connect - OAuth API not available for third-party apps',
        features: ['Ubisoft Games', 'Achievements', 'Clubs', 'Challenges', 'Rewards'],
        connected: false,
        capabilities: {
          profile: false,
          friends: false,
          achievements: false,
          games: false,
          stats: false,
          streaming: false
        },
        status: 'unavailable'
      },
      {
        id: 'ea',
        name: 'EA Play',
        icon: 'diamond',
        color: '#FF6B35',
        description: 'EA Play - OAuth API not available for third-party apps',
        features: ['EA Games', 'Achievements', 'Clubs', 'Squad Building', 'Ultimate Team'],
        connected: false,
        capabilities: {
          profile: false,
          friends: false,
          achievements: false,
          games: false,
          stats: false,
          streaming: false
        },
        status: 'unavailable'
      },
      {
        id: 'battlenet',
        name: 'Battle.net',
        icon: 'logo-battle-net',
        color: '#148EFF',
        description: 'Battle.net - OAuth API not available for third-party apps',
        features: ['Blizzard Games', 'WoW Characters', 'Overwatch Stats', 'Diablo Progress'],
        connected: false,
        capabilities: {
          profile: false,
          friends: false,
          achievements: false,
          games: false,
          stats: false,
          streaming: false
        },
        status: 'unavailable'
      }
    ];

    setProviders(providerConfigs);
  };

  const handleConnectProvider = async (providerId: string) => {
    const provider = providers.find(p => p.id === providerId);
    if (!provider) return;

    if (provider.status === 'unavailable') {
      Alert.alert('Unavailable', 'This gaming platform is currently unavailable');
      return;
    }

    if (provider.status === 'coming_soon') {
      Alert.alert(
        'Coming Soon',
        `${provider.name} integration will be available ${provider.launchDate}`
      );
      return;
    }

    try {
      setIsLoading(true);
      
      // This would initiate OAuth flow for the gaming provider
      Alert.alert(
        'Connect Gaming Account',
        `Connecting to ${provider.name}...\n\nThis will allow us to access your gaming profile, achievements, and game statistics.`
      );
      
      // Mock connection success
      setTimeout(() => {
        setProviders(prev => prev.map(p => 
          p.id === providerId ? { 
            ...p, 
            connected: true,
            accountInfo: {
              username: `Gamer${Math.floor(Math.random() * 1000)}`,
              avatar: 'https://via.placeholder.com/64x64/0078D4/FFFFFF?text=G',
              level: Math.floor(Math.random() * 100) + 1,
              achievements: Math.floor(Math.random() * 500) + 50
            }
          } : p
        ));
        setIsLoading(false);
        Alert.alert('Success', `Successfully connected to ${provider.name}!`);
      }, 2000);
    } catch (error) {
      console.error('Error connecting gaming provider:', error);
      setIsLoading(false);
      Alert.alert('Error', 'Failed to connect to gaming platform');
    }
  };

  const handleDisconnectProvider = (providerId: string) => {
    const provider = providers.find(p => p.id === providerId);
    if (!provider) return;

    Alert.alert(
      'Disconnect Account',
      `Are you sure you want to disconnect from ${provider.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: () => {
            setProviders(prev => prev.map(p => 
              p.id === providerId ? { ...p, connected: false, accountInfo: undefined } : p
            ));
          }
        }
      ]
    );
  };

  const renderProvider = ({ item }: { item: GamingProvider }) => (
    <TouchableOpacity
      style={[
        styles.providerCard,
        { backgroundColor: theme.colors.surface },
        item.connected && { borderColor: item.color, borderWidth: 2 },
        item.status === 'unavailable' && { opacity: 0.5 }
      ]}
      onPress={() => {
        if (item.connected) {
          handleDisconnectProvider(item.id);
        } else {
          handleConnectProvider(item.id);
        }
      }}
      disabled={item.status === 'unavailable' || isLoading}
    >
      <View style={styles.providerHeader}>
        <View style={[styles.providerIcon, { backgroundColor: item.color }]}>
          <Ionicons name={item.icon as any} size={24} color="#FFFFFF" />
        </View>
        <View style={styles.providerInfo}>
          <Text style={[styles.providerName, { color: theme.colors.text }]}>
            {item.name}
          </Text>
          <Text style={[styles.providerDescription, { color: theme.colors.textSecondary }]}>
            {item.description}
          </Text>
        </View>
        <View style={styles.providerStatus}>
          {item.status === 'coming_soon' && (
            <View style={styles.comingSoonBadge}>
              <Text style={styles.comingSoonText}>Soon</Text>
            </View>
          )}
          {item.status === 'unavailable' && (
            <Ionicons name="close-circle" size={24} color={theme.colors.error} />
          )}
          {item.status === 'available' && (
            item.connected ? (
              <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            ) : (
              <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
            )
          )}
        </View>
      </View>
      
      {item.connected && item.accountInfo && (
        <View style={styles.accountInfo}>
          <Text style={[styles.accountUsername, { color: theme.colors.text }]}>
            {item.accountInfo.username}
          </Text>
          <View style={styles.accountStats}>
            <Text style={[styles.accountStat, { color: theme.colors.textSecondary }]}>
              Level {item.accountInfo.level}
            </Text>
            <Text style={[styles.accountStat, { color: theme.colors.textSecondary }]}>
              {item.accountInfo.achievements} achievements
            </Text>
          </View>
        </View>
      )}
      
      <View style={styles.providerFeatures}>
        {item.features.slice(0, 3).map((feature, index) => (
          <View key={index} style={styles.featureTag}>
            <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
              {feature}
            </Text>
          </View>
        ))}
        {item.features.length > 3 && (
          <View style={styles.featureTag}>
            <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
              +{item.features.length - 3} more
            </Text>
          </View>
        )}
      </View>
      
      <View style={styles.providerActions}>
        {item.status === 'coming_soon' && (
          <Text style={[styles.comingSoonDate, { color: theme.colors.textSecondary }]}>
            Available {item.launchDate}
          </Text>
        )}
        {item.status === 'available' && (
          <TouchableOpacity
            style={[
              styles.providerButton,
              { backgroundColor: item.connected ? theme.colors.error : item.color }
            ]}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.providerButtonText}>
                {item.connected ? 'Disconnect' : 'Connect'}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  const getStatusCounts = () => {
    const available = providers.filter(p => p.status === 'available').length;
    const connected = providers.filter(p => p.connected).length;
    const unavailable = providers.filter(p => p.status === 'unavailable').length;
    
    return { available, connected, unavailable };
  };

  const { available, connected, unavailable } = getStatusCounts();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Gaming Integration" />
      
      {/* Stats Overview */}
      <View style={[styles.statsContainer, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: theme.colors.primary }]}>{connected}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Connected</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: theme.colors.text }]}>{available}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Available</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: theme.colors.error }]}>{unavailable}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Not Available</Text>
        </View>
      </View>

      {/* Gaming Providers */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Gaming Platforms
        </Text>
        <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
          Connect your gaming accounts to showcase achievements, stats, and game libraries
        </Text>
        
        <FlatList
          data={providers}
          keyExtractor={(item) => item.id}
          renderItem={renderProvider}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.providersList}
        />
      </View>

      {/* Integration Benefits */}
      <View style={[styles.benefitsContainer, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.benefitsTitle, { color: theme.colors.text }]}>
          Why Connect Gaming Accounts?
        </Text>
        <View style={styles.benefitsList}>
          <View style={styles.benefitItem}>
            <Ionicons name="trophy" size={20} color={theme.colors.primary} />
            <Text style={[styles.benefitText, { color: theme.colors.text }]}>
              Showcase your gaming achievements and progress
            </Text>
          </View>
          <View style={styles.benefitItem}>
            <Ionicons name="people" size={20} color={theme.colors.primary} />
            <Text style={[styles.benefitText, { color: theme.colors.text }]}>
              Connect with friends across different gaming platforms
            </Text>
          </View>
          <View style={styles.benefitItem}>
            <Ionicons name="analytics" size={20} color={theme.colors.primary} />
            <Text style={[styles.benefitText, { color: theme.colors.text }]}>
              Track your gaming statistics and playtime
            </Text>
          </View>
          <View style={styles.benefitItem}>
            <Ionicons name="game-controller" size={20} color={theme.colors.primary} />
            <Text style={[styles.benefitText, { color: theme.colors.text }]}>
              Discover new games and gaming communities
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 20,
    marginBottom: 16,
    gap: 24,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  sectionContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  providersList: {
    paddingBottom: 20,
  },
  providerCard: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  providerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  providerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  providerDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  providerStatus: {
    marginLeft: 8,
  },
  comingSoonBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  comingSoonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  accountInfo: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  accountUsername: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  accountStats: {
    flexDirection: 'row',
    gap: 16,
  },
  accountStat: {
    fontSize: 14,
  },
  providerFeatures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 6,
  },
  featureTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  featureText: {
    fontSize: 12,
    fontWeight: '500',
  },
  providerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  comingSoonDate: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  providerButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 100,
    alignItems: 'center',
  },
  providerButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  benefitsContainer: {
    padding: 16,
    margin: 16,
    borderRadius: 12,
  },
  benefitsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  benefitsList: {
    gap: 12,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  benefitText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});

export default GamingOAuthScreen;
