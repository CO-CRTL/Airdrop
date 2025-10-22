import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import UnifiedGamingService from '../services/UnifiedGamingService';

interface PlatformConfig {
  id: string;
  name: string;
  icon: string;
  color: string;
  enabled: boolean;
  service: any;
}

const UnifiedGamingScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [platforms, setPlatforms] = useState<PlatformConfig[]>([
    {
      id: 'unified',
      name: 'Unified Gaming',
      icon: 'game-controller',
      color: '#00D4AA',
      enabled: true,
      service: UnifiedGamingService.getInstance(),
    },
    {
      id: 'twitch',
      name: 'Twitch',
      icon: 'logo-twitch',
      color: '#9146FF',
      enabled: true,
      service: UnifiedGamingService.getInstance(),
    },
    {
      id: 'discord',
      name: 'Discord',
      icon: 'logo-discord',
      color: '#5865F2',
      enabled: true,
      service: UnifiedGamingService.getInstance(),
    },
  ]);
  const [activePlatform, setActivePlatform] = useState('unified');
  const [showPlatformSelector, setShowPlatformSelector] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user?.userId) {
      loadGamingData();
    }
  }, [user?.userId]);

  const loadGamingData = async () => {
    try {
      setIsLoading(true);
      // Load data for all enabled platforms
      for (const platform of platforms) {
        if (platform.enabled) {
          // Load platform-specific data
          console.log(`Loading data for ${platform.name}`);
        }
      }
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

  const togglePlatform = (platformId: string) => {
    setPlatforms(prev => prev.map(p => 
      p.id === platformId ? { ...p, enabled: !p.enabled } : p
    ));
  };

  const getActivePlatform = () => platforms.find(p => p.id === activePlatform);

  const renderPlatformSelector = () => (
    <Modal
      visible={showPlatformSelector}
      animationType="slide"
      transparent={true}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Gaming Platforms
            </Text>
            <TouchableOpacity
              onPress={() => setShowPlatformSelector(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.platformList}>
            {platforms.map(platform => (
              <View key={platform.id} style={styles.platformItem}>
                <View style={styles.platformInfo}>
                  <Ionicons 
                    name={platform.icon as any} 
                    size={24} 
                    color={platform.color} 
                  />
                  <Text style={[styles.platformName, { color: theme.colors.text }]}>
                    {platform.name}
                  </Text>
                </View>
                <Switch
                  value={platform.enabled}
                  onValueChange={() => togglePlatform(platform.id)}
                  trackColor={{ false: '#767577', true: platform.color }}
                  thumbColor={platform.enabled ? '#fff' : '#f4f3f4'}
                />
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const renderGamingContent = () => {
    const activePlatformData = getActivePlatform();
    if (!activePlatformData) return null;

    return (
      <ScrollView style={styles.content}>
        <View style={[styles.welcomeCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.welcomeTitle, { color: theme.colors.text }]}>
            Welcome to the Gaming Nexus! 🎮
          </Text>
          <Text style={[styles.welcomeDescription, { color: theme.colors.text }]}>
            Connect your gaming platforms and embark on epic adventures across Discord, Twitch, and more!
          </Text>
        </View>

        <View style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
            Gaming Statistics
          </Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>0</Text>
              <Text style={[styles.statLabel, { color: theme.colors.text }]}>Missions Completed</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>0</Text>
              <Text style={[styles.statLabel, { color: theme.colors.text }]}>Achievements Unlocked</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>0</Text>
              <Text style={[styles.statLabel, { color: theme.colors.text }]}>Trophies Earned</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>0</Text>
              <Text style={[styles.statLabel, { color: theme.colors.text }]}>Platforms Connected</Text>
            </View>
          </View>
        </View>

        <View style={[styles.missionsCard, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.missionsHeader}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
              Active Missions
            </Text>
            <TouchableOpacity style={styles.resetButton}>
              <Ionicons name="refresh" size={16} color={theme.colors.primary} />
              <Text style={[styles.resetText, { color: theme.colors.primary }]}>
                Reset (0 available)
              </Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.missionList}>
            <View style={[styles.missionItem, { backgroundColor: theme.colors.background }]}>
              <Text style={[styles.missionTitle, { color: theme.colors.text }]}>
                Discord Debut
              </Text>
              <Text style={[styles.missionDescription, { color: theme.colors.text }]}>
                Join a Discord gaming server
              </Text>
              <View style={styles.missionProgress}>
                <View style={[styles.progressBar, { backgroundColor: '#e0e0e0' }]}>
                  <View style={[styles.progressFill, { width: '0%', backgroundColor: theme.colors.primary }]} />
                </View>
                <Text style={[styles.progressText, { color: theme.colors.text }]}>0/1</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.achievementsCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
            Recent Achievements
          </Text>
          <View style={styles.achievementsGrid}>
            <View style={[styles.achievementItem, { backgroundColor: theme.colors.background }]}>
              <Text style={styles.achievementIcon}>🏆</Text>
              <Text style={[styles.achievementName, { color: theme.colors.text }]}>
                First Steps
              </Text>
            </View>
            <View style={[styles.achievementItem, { backgroundColor: theme.colors.background }]}>
              <Text style={styles.achievementIcon}>🎮</Text>
              <Text style={[styles.achievementName, { color: theme.colors.text }]}>
                Gaming Newbie
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    );
  };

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
        <Text style={[styles.title, { color: theme.colors.text }]}>Gaming Nexus</Text>
        <Text style={[styles.subtitle, { color: theme.colors.text }]}>
          Your unified gaming command center
        </Text>
      </View>

      <View style={[styles.platformBar, { backgroundColor: theme.colors.surface }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {platforms.filter(p => p.enabled).map(platform => (
            <TouchableOpacity
              key={platform.id}
              style={[
                styles.platformTab,
                activePlatform === platform.id && styles.activePlatformTab,
                { backgroundColor: activePlatform === platform.id ? platform.color : 'transparent' }
              ]}
              onPress={() => setActivePlatform(platform.id)}
            >
              <Ionicons 
                name={platform.icon as any} 
                size={20} 
                color={activePlatform === platform.id ? '#fff' : platform.color} 
              />
              <Text style={[
                styles.platformTabText,
                { color: activePlatform === platform.id ? '#fff' : platform.color }
              ]}>
                {platform.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => setShowPlatformSelector(true)}
        >
          <Ionicons name="settings" size={20} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {renderGamingContent()}
      </ScrollView>

      {renderPlatformSelector()}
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
  platformBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  platformTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  activePlatformTab: {
    // Active styling handled by backgroundColor
  },
  platformTabText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
  },
  settingsButton: {
    padding: 8,
    marginLeft: 8,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  welcomeCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  welcomeDescription: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.8,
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
    textAlign: 'center',
  },
  missionsCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  missionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resetText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
  },
  missionList: {
    // Mission list styling
  },
  missionItem: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  missionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  missionDescription: {
    fontSize: 14,
    opacity: 0.8,
    marginBottom: 12,
  },
  missionProgress: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginRight: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
  },
  achievementsCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  achievementItem: {
    width: '48%',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  achievementIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  achievementName: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  platformList: {
    // Platform list styling
  },
  platformItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  platformInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  platformName: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});

export default UnifiedGamingScreen;
