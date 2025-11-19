import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import OAuthService from '../../services/OAuthService';
import { Image } from 'react-native';

interface OAuthMusicVideoPlayerProps {
  providerId: string;
  userId: string;
  autoPlay?: boolean;
  onClose?: () => void;
}

const OAuthMusicVideoPlayer: React.FC<OAuthMusicVideoPlayerProps> = ({
  providerId,
  userId,
  autoPlay = false,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [youtubeVideos, setYoutubeVideos] = useState<Array<{
    id: string;
    title: string;
    thumbnail: string;
    videoId: string;
    type: 'music' | 'trailer' | 'video';
  }>>([]);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (providerId === 'youtube' || providerId === 'google') {
      loadYouTubeContent();
    }
  }, [providerId, userId]);

  const loadYouTubeContent = async () => {
    try {
      setLoading(true);
      const oauthService = OAuthService.getInstance();
      
      // Get YouTube content from OAuth connection
      // This would fetch user's YouTube playlists, liked videos, etc.
      const content = await (oauthService as any).getYouTubeContent?.(userId) || [];
      
      // Filter for music, trailers, and videos
      const videos = content
        .filter((item: any) => 
          item.type === 'music' || 
          item.type === 'trailer' || 
          item.snippet?.categoryId === '10' // Music category
        )
        .map((item: any) => ({
          id: item.id?.videoId || item.id,
          title: item.snippet?.title || item.title || 'Untitled',
          thumbnail: item.snippet?.thumbnails?.medium?.url || item.thumbnail,
          videoId: item.id?.videoId || item.id,
          type: item.type || (item.snippet?.categoryId === '10' ? 'music' : 'video'),
        }))
        .slice(0, 10); // Limit to 10 videos
      
      setYoutubeVideos(videos);
      
      // Auto-play first video if autoPlay is enabled
      if (autoPlay && videos.length > 0) {
        setSelectedVideo(videos[0].videoId);
      }
    } catch (error) {
      console.error('Error loading YouTube content:', error);
    } finally {
      setLoading(false);
    }
  };

  const getYouTubeEmbedUrl = (videoId: string) => {
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&rel=0&modestbranding=1`;
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Loading music/videos...
        </Text>
      </View>
    );
  }

  if (youtubeVideos.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          No music or videos available
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      {selectedVideo ? (
        <View style={styles.playerContainer}>
          <View style={styles.playerHeader}>
            <TouchableOpacity
              onPress={() => setSelectedVideo(null)}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
            </TouchableOpacity>
            <Text style={[styles.playerTitle, { color: theme.colors.text }]}>
              {youtubeVideos.find(v => v.videoId === selectedVideo)?.title || 'Video'}
            </Text>
            {onClose && (
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.videoWrapper}>
            <WebView
              source={{ uri: getYouTubeEmbedUrl(selectedVideo) }}
              style={styles.videoPlayer}
              allowsFullscreenVideo
              mediaPlaybackRequiresUserAction={false}
            />
          </View>
        </View>
      ) : (
        <ScrollView style={styles.videoList} showsVerticalScrollIndicator={false}>
          <View style={styles.listHeader}>
            <Text style={[styles.listTitle, { color: theme.colors.text }]}>
              Music & Videos
            </Text>
            {onClose && (
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            )}
          </View>
          {youtubeVideos.map((video) => (
            <TouchableOpacity
              key={video.id}
              style={[styles.videoCard, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
              onPress={() => setSelectedVideo(video.videoId)}
            >
              <View style={styles.videoThumbnail}>
                {video.thumbnail ? (
                  <Image source={{ uri: video.thumbnail }} style={styles.thumbnailImage} />
                ) : (
                  <Ionicons name="play-circle" size={48} color={theme.colors.primary} />
                )}
                <View style={styles.playOverlay}>
                  <Ionicons name="play" size={24} color="#FFFFFF" />
                </View>
              </View>
              <View style={styles.videoInfo}>
                <Text style={[styles.videoTitle, { color: theme.colors.text }]} numberOfLines={2}>
                  {video.title}
                </Text>
                <View style={styles.videoMeta}>
                  <View style={[styles.videoTypeBadge, { backgroundColor: theme.colors.primary + '20' }]}>
                    <Ionicons
                      name={video.type === 'music' ? 'musical-notes' : 'videocam'}
                      size={14}
                      color={theme.colors.primary}
                    />
                    <Text style={[styles.videoTypeText, { color: theme.colors.primary }]}>
                      {video.type}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  loadingText: {
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
  playerContainer: {
    flex: 1,
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  backButton: {
    padding: 4,
  },
  playerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  videoWrapper: {
    flex: 1,
    aspectRatio: 16 / 9,
  },
  videoPlayer: {
    flex: 1,
  },
  videoList: {
    flex: 1,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  videoCard: {
    flexDirection: 'row',
    padding: 12,
    margin: 8,
    marginBottom: 0,
    borderRadius: 12,
    borderWidth: 1,
  },
  videoThumbnail: {
    width: 120,
    height: 68,
    borderRadius: 8,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  videoInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  videoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  videoMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  videoTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  videoTypeText: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default OAuthMusicVideoPlayer;

