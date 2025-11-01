import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import CrossScreenLivestreamService, { LiveStream } from '../../services/CrossScreenLivestreamService';
import StoriesCircleRow, { StorySource } from '../common/StoriesCircleRow';

interface LivePageProps {
  userId: string;
  onStartStream: (streamData: {
    title: string;
    description: string;
    category: string;
    tags: string[];
    screens: ('feed' | 'watch' | 'listen')[];
  }) => void;
  onJoinStream: (streamId: string) => void;
}

const LivePage: React.FC<LivePageProps> = ({
  userId,
  onStartStream,
  onJoinStream
}) => {
  const { theme } = useTheme();
  const [activeStreams, setActiveStreams] = useState<LiveStream[]>([]);
  const [selectedScreens, setSelectedScreens] = useState<('feed' | 'watch' | 'listen')[]>(['feed']);
  const [selectedCategory, setSelectedCategory] = useState<string>('music');
  const [streamTitle, setStreamTitle] = useState('');
  const [streamDescription, setStreamDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['twitch', 'youtube']);
  const [liveContent, setLiveContent] = useState<any[]>([]);

  const crossScreenService = CrossScreenLivestreamService.getInstance();

  // Live content sources for circle row
  const liveSources: StorySource[] = [
    {
      id: 'facebook-live',
      name: 'Facebook',
      icon: 'logo-facebook',
      color: '#1877F2',
      hasNewStories: true,
      type: 'live'
    },
    {
      id: 'instagram-live',
      name: 'Instagram',
      icon: 'logo-instagram',
      color: '#E4405F',
      hasNewStories: true,
      type: 'live'
    }
  ];

  const categories = [
    { id: 'music', name: 'Music', icon: '🎵', color: '#FF6B6B' },
    { id: 'talk', name: 'Talk Show', icon: '💬', color: '#4ECDC4' },
    { id: 'gaming', name: 'Gaming', icon: '🎮', color: '#45B7D1' },
    { id: 'education', name: 'Education', icon: '📚', color: '#96CEB4' },
    { id: 'entertainment', name: 'Entertainment', icon: '🎭', color: '#FFEAA7' },
    { id: 'news', name: 'News', icon: '📰', color: '#DDA0DD' },
    { id: 'sports', name: 'Sports', icon: '⚽', color: '#98D8C8' }
  ];

  const screenOptions = [
    { id: 'feed', name: 'Feed', icon: '📱', description: 'Show in main feed' },
    { id: 'watch', name: 'Watch', icon: '👀', description: 'Video streaming screen' },
    { id: 'listen', name: 'Listen', icon: '🎧', description: 'Audio-focused screen' }
  ];

  const streamingPlatforms = [
    { id: 'twitch', name: 'Twitch', icon: '🎮', color: '#9146FF', description: 'Gaming and creative streaming' },
    { id: 'youtube', name: 'YouTube', icon: '📺', color: '#FF0000', description: 'Video content and live streaming' },
    { id: 'facebook', name: 'Facebook Live', icon: '👥', color: '#1877F2', description: 'Social streaming and messaging' },
    { id: 'vimeo', name: 'Vimeo Live', icon: '🎬', color: '#1AB7EA', description: 'Professional video streaming' },
    { id: 'discord', name: 'Discord', icon: '💬', color: '#5865F2', description: 'Voice and video chat streaming' }
  ];

  useEffect(() => {
    loadActiveStreams();
    loadLiveContent();
  }, []);

  const loadLiveContent = async () => {
    // This would load Facebook Live and Instagram Live content
    // Placeholder for now
    setLiveContent([]);
  };

  const handleLiveSourcePress = (source: StorySource) => {
    // Load live content from the selected source
    loadLiveContentFromSource(source.id);
  };

  const loadLiveContentFromSource = async (sourceId: string) => {
    // Placeholder - would fetch actual live content from Facebook/Instagram
    console.log('Loading live content from:', sourceId);
  };

  const loadActiveStreams = async () => {
    try {
      setIsLoading(true);
      const streams = await crossScreenService.getLiveStreamsForScreen('feed', userId);
      setActiveStreams(streams);
    } catch (error) {
      console.error('Error loading active streams:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartStream = () => {
    if (!streamTitle.trim()) {
      Alert.alert('Error', 'Please enter a stream title');
      return;
    }

    if (selectedScreens.length === 0) {
      Alert.alert('Error', 'Please select at least one screen');
      return;
    }

    const streamData = {
      title: streamTitle,
      description: streamDescription,
      category: selectedCategory,
      tags: [], // Could add tag input later
      screens: selectedScreens,
      platforms: selectedPlatforms
    };

    onStartStream(streamData);
    
    // Reset form
    setStreamTitle('');
    setStreamDescription('');
    setSelectedScreens(['feed']);
  };

  const toggleScreen = (screenId: 'feed' | 'watch' | 'listen') => {
    setSelectedScreens(prev => {
      if (prev.includes(screenId)) {
        return prev.filter(s => s !== screenId);
      } else {
        return [...prev, screenId];
      }
    });
  };

  const togglePlatform = (platformId: string) => {
    setSelectedPlatforms(prev => {
      if (prev.includes(platformId)) {
        return prev.filter(p => p !== platformId);
      } else {
        return [...prev, platformId];
      }
    });
  };

  const handleJoinStream = (streamId: string) => {
    onJoinStream(streamId);
  };

  const getCategoryInfo = (categoryId: string) => {
    return categories.find(cat => cat.id === categoryId) || categories[0];
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Live Content Circle Row */}
      <View style={[styles.liveCircleRowContainer, { backgroundColor: theme.colors.surface }]}>
        <StoriesCircleRow
          stories={liveSources}
          onStoryPress={handleLiveSourcePress}
          circleSize={70}
        />
      </View>

      {/* Live Video Content */}
      {liveContent.length > 0 && (
        <View style={[styles.liveContentSection, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Live Now
          </Text>
          {/* Video content would be rendered here */}
        </View>
      )}

      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          🔴 Go Live
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Start streaming across multiple screens
        </Text>
      </View>

      {/* Stream Setup */}
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Stream Setup
        </Text>

        {/* Title Input */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
            Stream Title *
          </Text>
          <TouchableOpacity
            style={[styles.input, { 
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              color: theme.colors.text
            }]}
            onPress={() => {
              // This would open a text input modal
              Alert.alert('Stream Title', 'Enter your stream title', [
                { text: 'Cancel' },
                { text: 'OK', onPress: () => setStreamTitle('My Awesome Stream') }
              ]);
            }}
          >
            <Text style={[styles.inputText, { color: streamTitle ? theme.colors.text : theme.colors.textSecondary }]}>
              {streamTitle || 'Enter stream title...'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Description Input */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
            Description
          </Text>
          <TouchableOpacity
            style={[styles.input, { 
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              color: theme.colors.text
            }]}
            onPress={() => {
              Alert.alert('Stream Description', 'Enter your stream description', [
                { text: 'Cancel' },
                { text: 'OK', onPress: () => setStreamDescription('Join me for an amazing stream!') }
              ]);
            }}
          >
            <Text style={[styles.inputText, { color: streamDescription ? theme.colors.text : theme.colors.textSecondary }]}>
              {streamDescription || 'Enter description...'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Category Selection */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
            Category
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  {
                    backgroundColor: selectedCategory === category.id 
                      ? category.color 
                      : theme.colors.background,
                    borderColor: selectedCategory === category.id 
                      ? category.color 
                      : theme.colors.border
                  }
                ]}
                onPress={() => setSelectedCategory(category.id)}
              >
                <Text style={styles.categoryIcon}>{category.icon}</Text>
                <Text style={[
                  styles.categoryName,
                  {
                    color: selectedCategory === category.id 
                      ? theme.colors.background 
                      : theme.colors.text
                  }
                ]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Screen Selection */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
            Stream On Screens
          </Text>
          <Text style={[styles.inputDescription, { color: theme.colors.textSecondary }]}>
            Choose which screens your stream will appear on
          </Text>
          
          {screenOptions.map((screen) => (
            <View key={screen.id} style={styles.screenOption}>
              <View style={styles.screenInfo}>
                <Text style={styles.screenIcon}>{screen.icon}</Text>
                <View>
                  <Text style={[styles.screenName, { color: theme.colors.text }]}>
                    {screen.name}
                  </Text>
                  <Text style={[styles.screenDescription, { color: theme.colors.textSecondary }]}>
                    {screen.description}
                  </Text>
                </View>
              </View>
              <Switch
                value={selectedScreens.includes(screen.id as any)}
                onValueChange={() => toggleScreen(screen.id as any)}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={selectedScreens.includes(screen.id as any) ? theme.colors.background : theme.colors.textSecondary}
              />
            </View>
          ))}
        </View>

        {/* Streaming Platforms Selection */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
            Streaming Platforms
          </Text>
          <Text style={[styles.inputDescription, { color: theme.colors.textSecondary }]}>
            Choose which platforms to stream to simultaneously
          </Text>
          
          {streamingPlatforms.map((platform) => (
            <View key={platform.id} style={styles.screenOption}>
              <View style={styles.screenInfo}>
                <Text style={styles.screenIcon}>{platform.icon}</Text>
                <View>
                  <Text style={[styles.screenName, { color: theme.colors.text }]}>
                    {platform.name}
                  </Text>
                  <Text style={[styles.screenDescription, { color: theme.colors.textSecondary }]}>
                    {platform.description}
                  </Text>
                </View>
              </View>
              <Switch
                value={selectedPlatforms.includes(platform.id)}
                onValueChange={() => togglePlatform(platform.id)}
                trackColor={{ false: theme.colors.border, true: platform.color }}
                thumbColor={selectedPlatforms.includes(platform.id) ? theme.colors.background : theme.colors.textSecondary}
              />
            </View>
          ))}
        </View>

        {/* Start Stream Button */}
        <TouchableOpacity
          style={[styles.startButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleStartStream}
          disabled={isLoading}
        >
          <Text style={[styles.startButtonText, { color: theme.colors.background }]}>
            {isLoading ? 'Starting...' : '🔴 Start Live Stream'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Active Streams */}
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Active Streams
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Join other live streams
        </Text>

        {activeStreams.map((stream) => {
          const categoryInfo = getCategoryInfo(stream.category);
          return (
            <TouchableOpacity
              key={stream.id}
              style={[styles.streamCard, { backgroundColor: theme.colors.background }]}
              onPress={() => handleJoinStream(stream.id)}
            >
              <View style={styles.streamHeader}>
                <View style={styles.streamTitleRow}>
                  <Text style={styles.liveIndicator}>🔴</Text>
                  <Text style={[styles.streamTitle, { color: theme.colors.text }]}>
                    {stream.title}
                  </Text>
                </View>
                <Text style={[styles.streamUsername, { color: theme.colors.textSecondary }]}>
                  by {stream.username}
                </Text>
              </View>

              <Text style={[styles.streamDescription, { color: theme.colors.textSecondary }]}>
                {stream.description}
              </Text>

              <View style={styles.streamFooter}>
                <View style={styles.streamInfo}>
                  <Text style={styles.categoryIcon}>{categoryInfo.icon}</Text>
                  <Text style={[styles.streamCategory, { color: theme.colors.textSecondary }]}>
                    {categoryInfo.name}
                  </Text>
                </View>

                <View style={styles.screenTags}>
                  {stream.screenType && (
                    <View style={[styles.screenTag, { backgroundColor: theme.colors.primary }]}>
                      <Text style={[styles.screenTagText, { color: theme.colors.background }]}>
                        {screenOptions.find(s => s.id === stream.screenType)?.icon} {screenOptions.find(s => s.id === stream.screenType)?.name}
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={[styles.viewerCount, { color: theme.colors.primary }]}>
                  {stream.viewerCount} watching
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Cross-Screen Info */}
      <View style={[styles.infoSection, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
          💡 Cross-Screen Streaming
        </Text>
        <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
          Your stream will appear on all selected screens simultaneously. Viewers can join from any screen and the experience will be synchronized across all platforms.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
  },
  section: {
    padding: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  inputText: {
    fontSize: 16,
  },
  categoryButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 12,
    alignItems: 'center',
    minWidth: 80,
  },
  categoryIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '500',
  },
  screenOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  screenInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  screenIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  screenName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  screenDescription: {
    fontSize: 14,
  },
  startButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  streamCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  streamHeader: {
    marginBottom: 8,
  },
  streamTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  liveIndicator: {
    fontSize: 12,
    marginRight: 8,
  },
  streamTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  streamUsername: {
    fontSize: 14,
  },
  streamDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  streamFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  streamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  streamCategory: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  screenTags: {
    flexDirection: 'row',
    flex: 1,
    justifyContent: 'center',
  },
  screenTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  screenTagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  viewerCount: {
    fontSize: 12,
    fontWeight: '600',
  },
  infoSection: {
    padding: 20,
    margin: 16,
    borderRadius: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
  liveCircleRowContainer: {
    paddingVertical: 8,
    marginBottom: 16,
  },
  liveContentSection: {
    padding: 16,
    marginBottom: 16,
  },
});

export default LivePage;

