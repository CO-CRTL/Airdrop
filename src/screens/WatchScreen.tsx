import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Watch - Video content and streams

const { width } = Dimensions.get('window');

interface VideoItem {
  id: string;
  title: string;
  creator: string;
  views: number;
  duration: string;
  isLive?: boolean;
  category: string;
  thumbnailColor: string;
}

const WatchScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState('all');
  const [videos, setVideos] = useState<VideoItem[]>([]);

  useEffect(() => {
    loadVideos();
  }, [activeCategory]);

  const loadVideos = async () => {
    // Mock data
    setVideos([
      {
        id: '1',
        title: 'How to Earn REAL Tokens',
        creator: 'CoinRealm Official',
        views: 12500,
        duration: '12:34',
        category: 'tutorial',
        thumbnailColor: '#8B5CF6',
      },
      {
        id: '2',
        title: 'Live Quest Hunting',
        creator: 'CryptoExplorer',
        views: 3200,
        duration: 'LIVE',
        isLive: true,
        category: 'gaming',
        thumbnailColor: '#EF4444',
      },
      {
        id: '3',
        title: 'Building Your First Realm',
        creator: 'RealmBuilder',
        views: 8900,
        duration: '25:18',
        category: 'tutorial',
        thumbnailColor: '#10B981',
      },
      {
        id: '4',
        title: 'Weekly Crypto Update',
        creator: 'News Channel',
        views: 45000,
        duration: '15:42',
        category: 'news',
        thumbnailColor: '#3B82F6',
      },
    ]);
  };

  const categories = [
    { key: 'all', label: 'All' },
    { key: 'live', label: 'Live' },
    { key: 'tutorial', label: 'Tutorials' },
    { key: 'gaming', label: 'Gaming' },
    { key: 'news', label: 'News' },
  ];

  const formatViews = (views: number): string => {
    if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
    if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
    return views.toString();
  };

  const renderCategoryTabs = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.categoryContainer}
    >
      {categories.map(cat => (
        <TouchableOpacity
          key={cat.key}
          style={[
            styles.categoryTab,
            { backgroundColor: activeCategory === cat.key ? theme.colors.primary : theme.colors.surface },
          ]}
          onPress={() => setActiveCategory(cat.key)}
        >
          <Text
            style={[
              styles.categoryText,
              { color: activeCategory === cat.key ? '#fff' : theme.colors.text },
            ]}
          >
            {cat.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderVideoCard = (video: VideoItem, isLarge: boolean = false) => (
    <TouchableOpacity
      key={video.id}
      style={[
        isLarge ? styles.largeVideoCard : styles.videoCard,
        { backgroundColor: theme.colors.surface },
      ]}
    >
      <View style={[
        isLarge ? styles.largeThumbnail : styles.thumbnail,
        { backgroundColor: video.thumbnailColor },
      ]}>
        <Ionicons name="play-circle" size={isLarge ? 48 : 32} color="#fff" />
        <View style={[styles.durationBadge, video.isLive && styles.liveBadge]}>
          <Text style={styles.durationText}>{video.duration}</Text>
        </View>
      </View>
      <View style={styles.videoInfo}>
        <Text 
          style={[styles.videoTitle, { color: theme.colors.text }]} 
          numberOfLines={2}
        >
          {video.title}
        </Text>
        <Text style={[styles.videoCreator, { color: theme.colors.textSecondary }]}>
          {video.creator}
        </Text>
        <View style={styles.videoStats}>
          <Ionicons name="eye" size={12} color={theme.colors.textSecondary} />
          <Text style={[styles.viewCount, { color: theme.colors.textSecondary }]}>
            {formatViews(video.views)} views
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const filteredVideos = activeCategory === 'all'
    ? videos
    : activeCategory === 'live'
    ? videos.filter(v => v.isLive)
    : videos.filter(v => v.category === activeCategory);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Watch" userPYBalance={0} />

      {/* Categories */}
      {renderCategoryTabs()}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Featured Video */}
        {filteredVideos.length > 0 && (
          <View style={styles.featuredSection}>
            {renderVideoCard(filteredVideos[0], true)}
          </View>
        )}

        {/* Video Grid */}
        <View style={styles.videoGrid}>
          {filteredVideos.slice(1).map(video => renderVideoCard(video))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  categoryContainer: {
    paddingHorizontal: 16,
    marginVertical: 12,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  featuredSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  largeVideoCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  largeThumbnail: {
    width: '100%',
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoGrid: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  videoCard: {
    width: (width - 44) / 2,
    borderRadius: 12,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  liveBadge: {
    backgroundColor: '#EF4444',
  },
  durationText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  videoInfo: {
    padding: 12,
  },
  videoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  videoCreator: {
    fontSize: 12,
    marginBottom: 4,
  },
  videoStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewCount: {
    fontSize: 11,
  },
});

export default WatchScreen;
