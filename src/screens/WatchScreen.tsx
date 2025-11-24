import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Dimensions,
  FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';
import StoriesCircleRow, { StorySource } from '../components/common/StoriesCircleRow';
import VideoPreviewPlayer from '../components/watch/VideoPreviewPlayer';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface VideoContent {
  id: string;
  title: string;
  thumbnail: string;
  videoUrl?: string;
  duration?: string;
  channel: string;
  views: number;
  source: string;
}

const WatchScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [stories, setStories] = useState<StorySource[]>([]);
  const [videos, setVideos] = useState<VideoContent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedStorySource, setSelectedStorySource] = useState<string | null>(null);
  const [currentVideo, setCurrentVideo] = useState<VideoContent | null>(null);
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  // Stories sources - Snapchat, Instagram, WhatsApp, Messenger, Facebook, Pinterest
  const storySources: StorySource[] = [
    {
      id: 'snapchat',
      name: 'Snapchat',
      icon: 'logo-snapchat',
      color: '#FFFC00',
      hasNewStories: true,
      type: 'story'
    },
    {
      id: 'instagram',
      name: 'Instagram',
      icon: 'logo-instagram',
      color: '#E4405F',
      hasNewStories: true,
      type: 'story'
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      icon: 'logo-whatsapp',
      color: '#25D366',
      hasNewStories: true,
      type: 'story'
    },
    {
      id: 'messenger',
      name: 'Messenger',
      icon: 'chatbubble-ellipses',
      color: '#0084FF',
      hasNewStories: true,
      type: 'story'
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: 'logo-facebook',
      color: '#1877F2',
      hasNewStories: true,
      type: 'story'
    },
    {
      id: 'pinterest',
      name: 'Pinterest',
      icon: 'pin',
      color: '#BD081C',
      hasNewStories: false,
      type: 'story'
    }
  ];

  useEffect(() => {
    loadStories();
    loadVideos();
  }, []);

  const loadStories = async () => {
    // This would load stories from all connected platforms
    // For now, use the configured sources
    setStories(storySources);
  };

  const loadVideos = async () => {
    setIsLoading(true);
    try {
      // This would load video content from various sources
      // For demo, create sample videos with auto-play capability
      const sampleVideos: VideoContent[] = [
        {
          id: '1',
          title: 'Sample Video 1',
          thumbnail: 'https://via.placeholder.com/400x225',
          videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          duration: '10:30',
          channel: 'Demo Channel',
          views: 12345,
          source: 'youtube',
        },
        {
          id: '2',
          title: 'Sample Video 2',
          thumbnail: 'https://via.placeholder.com/400x225',
          videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
          duration: '5:15',
          channel: 'Demo Channel 2',
          views: 6789,
          source: 'vimeo',
        },
      ];
      setVideos(sampleVideos);
      
      // Auto-play first video if enabled
      if (autoPlayEnabled && sampleVideos.length > 0 && sampleVideos[0].videoUrl) {
        setCurrentVideo(sampleVideos[0]);
      }
    } catch (error) {
      console.error('Error loading videos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStoryPress = (story: StorySource) => {
    setSelectedStorySource(story.id);
    // Load stories from the selected platform
    loadStoriesFromPlatform(story.id);
  };

  const loadStoriesFromPlatform = async (platformId: string) => {
    // Placeholder - would fetch actual stories from the platform
    console.log('Loading stories from:', platformId);
  };

  const handleVideoPress = (video: VideoContent) => {
    if (video.videoUrl) {
      setCurrentVideo(video);
    }
  };

  const renderVideoCard = (video: VideoContent) => (
    <TouchableOpacity
      key={video.id}
      style={[
        styles.videoCard,
        { backgroundColor: theme.colors.surface },
        currentVideo?.id === video.id && styles.videoCardActive
      ]}
      activeOpacity={0.7}
      onPress={() => handleVideoPress(video)}
    >
      <Image
        source={{ uri: video.thumbnail }}
        style={styles.videoThumbnail}
        resizeMode="cover"
      />
      <View style={styles.videoOverlay}>
        <Ionicons name="play-circle" size={48} color="#FFFFFF" />
        {video.duration && (
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>{video.duration}</Text>
          </View>
        )}
        {currentVideo?.id === video.id && (
          <View style={styles.playingIndicator}>
            <Ionicons name="radio-button-on" size={16} color="#10B981" />
            <Text style={styles.playingText}>Playing</Text>
          </View>
        )}
      </View>
      <View style={styles.videoInfo}>
        <Text style={[styles.videoTitle, { color: theme.colors.text }]} numberOfLines={2}>
          {video.title}
        </Text>
        <Text style={[styles.videoChannel, { color: theme.colors.textSecondary }]}>
          {video.channel}
        </Text>
        <View style={styles.videoMeta}>
          <Text style={[styles.videoViews, { color: theme.colors.textSecondary }]}>
            {video.views.toLocaleString()} views
          </Text>
          <View style={styles.sourceBadge}>
            <Ionicons
              name={getSourceIcon(video.source)}
              size={12}
              color={theme.colors.textSecondary}
            />
            <Text style={[styles.sourceText, { color: theme.colors.textSecondary }]}>
              {video.source}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const getSourceIcon = (source: string): string => {
    const iconMap: { [key: string]: string } = {
      youtube: 'logo-youtube',
      vimeo: 'play-circle',
      facebook: 'logo-facebook',
      instagram: 'logo-instagram',
      twitch: 'logo-twitch'
    };
    return iconMap[source.toLowerCase()] || 'play-circle';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Watch" />
      
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Stories Circle Row */}
        <View style={[styles.storiesContainer, { backgroundColor: theme.colors.surface }]}>
          <StoriesCircleRow
            stories={stories}
            onStoryPress={handleStoryPress}
            circleSize={70}
          />
        </View>

        {/* Video Content Section */}
        <View style={styles.videosSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Videos
            </Text>
            <TouchableOpacity>
              <Text style={[styles.seeAllText, { color: theme.colors.primary }]}>
                See All
              </Text>
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                Loading videos...
              </Text>
            </View>
          ) : videos.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="videocam-outline" size={64} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                No videos available
              </Text>
              <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
                Connect your accounts to see videos from YouTube, Vimeo, and more
              </Text>
            </View>
          ) : (
            <View style={styles.videosGrid}>
              {videos.map(renderVideoCard)}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Video Preview Player in Corner */}
      {currentVideo && currentVideo.videoUrl && (
        <VideoPreviewPlayer
          videoUrl={currentVideo.videoUrl}
          thumbnailUrl={currentVideo.thumbnail}
          title={currentVideo.title}
          autoPlay={autoPlayEnabled}
          position="bottom-right"
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  storiesContainer: {
    paddingVertical: 12,
    marginBottom: 16,
  },
  videosSection: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  videosGrid: {
    gap: 16,
  },
  videoCard: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  videoCardActive: {
    borderWidth: 2,
    borderColor: '#10B981',
  },
  playingIndicator: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  playingText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '600',
  },
  videoThumbnail: {
    width: '100%',
    height: 200,
    backgroundColor: '#E5E7EB',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  durationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  videoInfo: {
    padding: 12,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 22,
  },
  videoChannel: {
    fontSize: 14,
    marginBottom: 8,
  },
  videoMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  videoViews: {
    fontSize: 12,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sourceText: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
});

export default WatchScreen;



