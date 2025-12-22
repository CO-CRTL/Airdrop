import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  TextInput,
  Modal,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';
import useAgeRestrictions from '../hooks/useAgeRestrictions';
import ContentModerationService from '../services/ContentModerationService';
import PerformanceOptimizationService from '../services/PerformanceOptimizationService';
import ContentRecommendationEngine from '../services/ContentRecommendationEngine';
import RealTimeService from '../services/RealTimeService';
import VideoStreamingService from '../services/VideoStreamingService';
import StoriesCircleRow, { StorySource } from '../components/common/StoriesCircleRow';
import { Svg, Circle, Path } from 'react-native-svg';
import TrophyNFTService from '../services/TrophyNFTService';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface FeedPost {
  id: string;
  userId: string;
  username: string;
  avatar?: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  duration?: number;
  likes: number;
  comments: number;
  shares: number;
  views: number;
  timestamp: Date;
  isLiked: boolean;
  type: 'text' | 'image' | 'video' | 'live' | 'short';
  tags?: string[];
  isLive?: boolean;
  streamUrl?: string;
  recommendationScore?: number;
  trendingScore?: number;
  isAIGenerated?: boolean;
}

interface Comment {
  id: string;
  userId: string;
  username: string;
  content: string;
  timestamp: Date;
}

// Add new interface for scroll mode
type ScrollMode = 'quick' | 'posts';

const FeedScreen: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { isUnder18, canAccessFeature, getContentFilters, getEducationalContent } = useAgeRestrictions();
  const [contentModerationService] = useState(() => ContentModerationService.getInstance());
  const [performanceService] = useState(() => PerformanceOptimizationService.getInstance());
  const [recommendationEngine] = useState(() => ContentRecommendationEngine.getInstance());
  const [realTimeService] = useState(() => RealTimeService.getInstance());
  const [videoStreamingService] = useState(() => VideoStreamingService.getInstance());
  
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCommentsModal, setShowCommentsModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostImage, setNewPostImage] = useState<string | null>(null);
  const [newPostVideo, setNewPostVideo] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [feedMode, setFeedMode] = useState<'for_you' | 'following' | 'trending' | 'shorts'>('for_you');
  const [isLiveStreaming, setIsLiveStreaming] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [shortsIndex, setShortsIndex] = useState(0);
  const [isShortsMode, setIsShortsMode] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const [scrollMode, setScrollMode] = useState<ScrollMode>('posts');
  const [stories, setStories] = useState<StorySource[]>([]);
  const [walletProfiles, setWalletProfiles] = useState<Map<string, { avatar?: string; hasStory?: boolean }>>(new Map());
  const [trophyCounts, setTrophyCounts] = useState<Map<string, number>>(new Map());
  const [isModeSwitchIdle, setIsModeSwitchIdle] = useState(false);
  const modeSwitchIdleRef = useRef<NodeJS.Timeout | null>(null);

  // Load posts with AI recommendation engine
  useEffect(() => {
    const loadPosts = async () => {
      if (!isAuthenticated || !user) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        
        // Get personalized feed from recommendation engine
        const recommendations = await recommendationEngine.getPersonalizedFeed(
          user?.userId || 'anonymous',
          20,
          feedMode
        );
        
        // Convert recommendations to posts
        const personalizedPosts = await Promise.all(
          recommendations.map(async (rec) => {
            // This would fetch actual post data from database
            // For now, return null to indicate loading
            return null;
          })
        );
        
        // Filter out null values (loading posts)
        const validPosts = personalizedPosts.filter(post => post !== null) as FeedPost[];
        
        if (validPosts.length === 0) {
          // No posts available, show sample posts with AI-generated content
          const samplePosts: FeedPost[] = [
            {
              id: '1',
              userId: 'ai-user-1',
              username: 'AI Artist',
              content: 'Just created this beautiful landscape using AI! The colors and composition turned out amazing.',
              imageUrl: 'https://picsum.photos/400/300?random=1',
              likes: 42,
              comments: 8,
              shares: 12,
              views: 156,
              timestamp: new Date(Date.now() - 1000 * 60 * 30),
              isLiked: false,
              type: 'image',
              isAIGenerated: true,
            },
            {
              id: '2',
              userId: 'ai-user-2',
              username: 'CreativeBot',
              content: 'AI-generated poetry: "In the digital realm where dreams take flight, algorithms dance in the moonlight."',
              likes: 28,
              comments: 15,
              shares: 6,
              views: 89,
              timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
              isLiked: true,
              type: 'text',
              isAIGenerated: true,
            },
            {
              id: '3',
              userId: 'user-3',
              username: 'RegularUser',
              content: 'Beautiful sunset from my vacation! 🌅',
              imageUrl: 'https://picsum.photos/400/300?random=2',
              likes: 67,
              comments: 12,
              shares: 8,
              views: 234,
              timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
              isLiked: false,
              type: 'image',
              isAIGenerated: false,
            },
            {
              id: '4',
              userId: 'ai-user-3',
              username: 'VideoGenAI',
              content: 'Check out this AI-generated animation! The movement and timing are perfect.',
              videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
              thumbnailUrl: 'https://picsum.photos/400/300?random=3',
              duration: 30,
              likes: 89,
              comments: 23,
              shares: 18,
              views: 445,
              timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6),
              isLiked: false,
              type: 'video',
              isAIGenerated: true,
            },
          ];
          setPosts(samplePosts);
        } else {
          setPosts(validPosts);
        }
        
      } catch (error) {
        console.error('Error loading personalized feed:', error);
        setPosts([]);
      } finally {
        setLoading(false);
      }
    };

    loadPosts();
  }, [isAuthenticated, user, feedMode]);

  // Mode switch idle timer (70% opacity active, 40% after 10s inactivity)
  const resetModeSwitchIdleTimer = useCallback(() => {
    setIsModeSwitchIdle(false);
    if (modeSwitchIdleRef.current) {
      clearTimeout(modeSwitchIdleRef.current);
    }
    modeSwitchIdleRef.current = setTimeout(() => {
      setIsModeSwitchIdle(true);
    }, 10000);
  }, []);

  useEffect(() => {
    resetModeSwitchIdleTimer();
    return () => {
      if (modeSwitchIdleRef.current) {
        clearTimeout(modeSwitchIdleRef.current);
      }
    };
  }, [resetModeSwitchIdleTimer]);

  // Load stories and wallet profiles
  useEffect(() => {
    const loadStoriesAndProfiles = async () => {
      // Load stories for Posts mode
      const storySources: StorySource[] = posts
        .filter(post => post.avatar || post.userId)
        .slice(0, 10)
        .map((post, index) => ({
          id: post.userId,
          name: post.username,
          icon: 'person',
          color: '#3154A5',
          avatar: post.avatar,
          hasNewStories: Math.random() > 0.5, // Mock - replace with actual check
          type: 'story' as const,
        }));
      setStories(storySources);

      // Load wallet profiles for Quick mode
      const profiles = new Map<string, { avatar?: string; hasStory?: boolean }>();
      posts.forEach(post => {
        if (post.userId && !profiles.has(post.userId)) {
          profiles.set(post.userId, {
            avatar: post.avatar,
            hasStory: Math.random() > 0.5, // Mock - replace with actual check
          });
        }
      });
      setWalletProfiles(profiles);
    };

    if (posts.length > 0) {
      loadStoriesAndProfiles();
    }
  }, [posts]);

  // Load trophy counts for posts
  useEffect(() => {
    const loadTrophyCounts = async () => {
      const counts = new Map<string, number>();
      const trophyService = TrophyNFTService.getInstance();
      
      for (const post of posts) {
        try {
          // Get trophies allocated to the user who posted this content
          // In the future, this could be enhanced to track trophies per post/content item
          const trophiesAllocated = trophyService.getTrophiesAllocatedTo(post.userId);
          counts.set(post.id, trophiesAllocated.length || 0);
        } catch (error) {
          console.error(`Error loading trophy count for post ${post.id}:`, error);
          counts.set(post.id, 0);
        }
      }
      
      setTrophyCounts(counts);
    };

    if (posts.length > 0) {
      loadTrophyCounts();
    }
  }, [posts]);

  // Filter posts based on scroll mode
  const filteredPosts = useMemo(() => {
    if (scrollMode === 'quick') {
      // Quick mode: videos, shorts, reels
      return posts.filter(post => 
        post.type === 'video' || 
        post.type === 'short' || 
        post.type === 'live'
      );
    } else {
      // Posts mode: images, text posts
      return posts.filter(post => 
        post.type === 'image' || 
        post.type === 'text'
      );
    }
  }, [posts, scrollMode]);

  // Get trophy count for a post
  const getTrophyCount = (postId: string): number => {
    return trophyCounts.get(postId) || 0;
  };

  // Real-time updates
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    // Subscribe to real-time events
    const handlePostCreated = (data: any) => {
      setPosts(prevPosts => [data, ...prevPosts]);
    };

    const handlePostLiked = (data: any) => {
      setPosts(prevPosts =>
        prevPosts.map(post =>
          post.id === data.postId
            ? { ...post, likes: post.likes + (data.liked ? 1 : -1), isLiked: data.liked }
            : post
        )
      );
    };

    const handleCommentAdded = (data: any) => {
      setPosts(prevPosts =>
        prevPosts.map(post =>
          post.id === data.postId
            ? { ...post, comments: post.comments + 1 }
            : post
        )
      );
    };

    const handleNotification = (data: any) => {
      setNotifications(prev => [data, ...prev]);
    };

    const handleUserOnline = (data: any) => {
      setOnlineUsers(prev => [...prev, data.userId]);
    };

    // Subscribe to events
    realTimeService.subscribe('post_created', handlePostCreated);
    realTimeService.subscribe('post_liked', handlePostLiked);
    realTimeService.subscribe('comment_added', handleCommentAdded);
    realTimeService.subscribe('notification', handleNotification);
    realTimeService.subscribe('user_online', handleUserOnline);

    // Cleanup subscriptions
    return () => {
      realTimeService.unsubscribe('post_created', handlePostCreated);
      realTimeService.unsubscribe('post_liked', handlePostLiked);
      realTimeService.unsubscribe('comment_added', handleCommentAdded);
      realTimeService.unsubscribe('notification', handleNotification);
      realTimeService.unsubscribe('user_online', handleUserOnline);
    };
  }, [isAuthenticated, user, realTimeService]);

  // Track user engagement for algorithm
  const trackEngagement = async (postId: string, action: 'view' | 'like' | 'comment' | 'share' | 'skip', duration?: number) => {
    if (!user) return;
    
    try {
      await recommendationEngine.trackEngagement({
        userId: user?.userId || 'anonymous',
        postId,
        action,
        timestamp: new Date(),
        duration,
        metadata: {
          scrollPosition: currentIndex,
          deviceType: 'mobile',
          timeOfDay: new Date().getHours()
        }
      });
      
      // Send real-time engagement tracking
      realTimeService.trackEngagement({
        userId: user?.userId || 'anonymous',
        postId,
        action,
        duration
      });
    } catch (error) {
      console.error('Error tracking engagement:', error);
    }
  };

  const handleLike = async (postId: string) => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please login to like posts.');
      return;
    }

    if (!canAccessFeature('canAccessFeed')) {
      Alert.alert('Access Restricted', 'Feed access is restricted for users under 18.');
      return;
    }

    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const newLikedState = !post.isLiked;
    
    // Update UI immediately for responsiveness
    setPosts(prevPosts =>
      prevPosts.map(p =>
        p.id === postId
          ? {
              ...p,
              isLiked: newLikedState,
              likes: newLikedState ? p.likes + 1 : p.likes - 1
            }
          : p
      )
    );

    // Track engagement
    await trackEngagement(postId, 'like');
    
    // Send real-time update
    realTimeService.sendEvent('post_liked', {
      postId,
      userId: user?.userId,
      liked: newLikedState
    });
  };

  const handleComment = async (post: FeedPost) => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please login to comment on posts.');
      return;
    }

    if (!canAccessFeature('canAccessFeed')) {
      Alert.alert('Access Restricted', 'Feed access is restricted for users under 18.');
      return;
    }

    // Track engagement
    await trackEngagement(post.id, 'comment');

    setSelectedPost(post);
    setShowCommentsModal(true);
    
    // Mock comments
    const mockComments: Comment[] = [
      {
        id: 'c1',
        userId: 'userA',
        username: 'CryptoFan123',
        content: 'Amazing achievement! Keep it up!',
        timestamp: new Date(Date.now() - 1000 * 60 * 15)
      },
      {
        id: 'c2',
        userId: 'userB',
        username: 'DeFiEnthusiast',
        content: 'This is exactly what I needed to see today. Thanks for sharing!',
        timestamp: new Date(Date.now() - 1000 * 60 * 30)
      }
    ];
    setComments(mockComments);
  };

  const handleShare = async (post: FeedPost) => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please login to share posts.');
      return;
    }

    if (!canAccessFeature('canAccessFeed')) {
      Alert.alert('Access Restricted', 'Feed access is restricted for users under 18.');
      return;
    }

    // Track engagement
    await trackEngagement(post.id, 'share');

    Alert.alert('Share Post', `Share "${post.content.substring(0, 50)}..."`, [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Share', 
        onPress: () => {
          // Send real-time share event
          realTimeService.sendEvent('post_shared', {
            postId: post.id,
            userId: user?.userId
          });
        }
      }
    ]);
  };

  const handleCreatePost = async () => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please login to create posts.');
      return;
    }

    if (!canAccessFeature('canAccessFeed')) {
      Alert.alert('Access Restricted', 'Feed access is restricted for users under 18.');
      return;
    }

    if (!newPostContent.trim()) {
      Alert.alert('Error', 'Please enter some content for your post.');
      return;
    }

    // Content moderation
    try {
      const moderationSettings = contentModerationService.getModerationSettings(isUnder18 ? 16 : 18);
      const moderationResult = await contentModerationService.moderateContent(
        {
          type: 'text',
          content: newPostContent,
          userId: user?.userId || 'currentUser',
          userAge: isUnder18 ? 16 : 18
        },
        moderationSettings
      );

      if (!moderationResult.isApproved) {
        Alert.alert(
          'Content Not Approved',
          `Your post was not approved for the following reasons:\n\n${moderationResult.reasons.join('\n')}\n\nSuggestions:\n${moderationResult.suggestions?.join('\n') || 'Please revise your content.'}`,
          [{ text: 'OK' }]
        );
        return;
      }

      if (moderationResult.requiresReview) {
        Alert.alert(
          'Content Under Review',
          'Your post is being reviewed and will be published once approved.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Content moderation error:', error);
      Alert.alert('Error', 'Failed to moderate content. Please try again.');
      return;
    }

    const newPost: FeedPost = {
      id: Date.now().toString(),
      userId: user?.userId || 'currentUser',
      username: user?.username || 'You',
      content: newPostContent,
      imageUrl: newPostImage || undefined,
      likes: 0,
      comments: 0,
      shares: 0,
      views: 0,
      timestamp: new Date(),
      isLiked: false,
      type: newPostImage ? 'image' : 'text'
    };

    setPosts(prevPosts => [newPost, ...prevPosts]);
    setNewPostContent('');
    setNewPostImage(null);
    setShowCreateModal(false);
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;

    const comment: Comment = {
      id: Date.now().toString(),
      userId: user?.userId || 'currentUser',
      username: user?.username || 'You',
      content: newComment,
      timestamp: new Date()
    };

    setComments(prevComments => [comment, ...prevComments]);
    setNewComment('');
  };

  const formatTimeAgo = useCallback((timestamp: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - timestamp.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d`;
  }, []);

  // Render mode switch button (pie chart style)
  const renderModeSwitch = () => {
    const isQuickMode = scrollMode === 'quick';
    
    return (
      <TouchableOpacity
        style={[styles.modeSwitchButton, { opacity: isModeSwitchIdle ? 0.4 : 0.7 }]}
        onPress={() => {
          setScrollMode(isQuickMode ? 'posts' : 'quick');
          resetModeSwitchIdleTimer();
        }}
        activeOpacity={0.7}
      >
        <View style={styles.modeSwitchContainer}>
          <Svg width={40} height={40} viewBox="0 0 40 40">
            {/* Background circle */}
            <Circle
              cx="20"
              cy="20"
              r="18"
              fill={isQuickMode ? "#000000" : "#FFFFFF"}
              opacity={0.5}
            />
            {/* Triangle slice (pie chart style) - switches left to right */}
            <Path
              d={isQuickMode 
                ? "M 20 20 L 20 2 A 18 18 0 0 1 38 20 Z" // Right half triangle (Quick mode - white triangle on black)
                : "M 20 20 L 2 20 A 18 18 0 0 1 20 2 Z" // Left half triangle (Posts mode - black triangle on white)
              }
              fill={isQuickMode ? "#FFFFFF" : "#000000"}
              opacity={0.5}
            />
          </Svg>
        </View>
      </TouchableOpacity>
    );
  };

  // Render Quick mode post (full screen video style)
  const renderQuickPost = useCallback(({ item, index }: { item: FeedPost; index: number }) => {
    const walletProfile = walletProfiles.get(item.userId);
    const trophyCount = getTrophyCount(item.id);

    return (
      <View style={styles.quickPostContainer}>
        {/* Video/Content */}
        <View style={styles.quickContentContainer}>
          {item.videoUrl ? (
            <TouchableOpacity
              style={styles.quickVideo}
              onPress={() => {
                setSelectedPost(item);
                setShowVideoModal(true);
                trackEngagement(item.id, 'view');
              }}
            >
              <Image 
                source={{ uri: item.thumbnailUrl || item.videoUrl }} 
                style={styles.quickVideoImage} 
              />
              <View style={styles.quickPlayButton}>
                <Ionicons name="play" size={40} color="#FFFFFF" />
              </View>
              {item.duration && (
                <View style={styles.quickDuration}>
                  <Text style={styles.quickDurationText}>
                    {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
                  </Text>
                </View>
              )}
              
              {/* Trophy indicator in corner */}
              {trophyCount > 0 && (
                <View style={styles.quickTrophyBadge}>
                  <Ionicons name="trophy" size={16} color="#F59E0B" />
                  <Text style={styles.quickTrophyText}>{trophyCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          ) : item.imageUrl ? (
            <View style={styles.quickImageContainer}>
              <Image source={{ uri: item.imageUrl }} style={styles.quickImage} />
              {trophyCount > 0 && (
                <View style={styles.quickTrophyBadge}>
                  <Ionicons name="trophy" size={16} color="#F59E0B" />
                  <Text style={styles.quickTrophyText}>{trophyCount}</Text>
                </View>
              )}
            </View>
          ) : null}
        </View>

        {/* Wallet Profile Picture (left side) */}
        <View style={styles.quickSidebar}>
          <TouchableOpacity
            style={styles.quickProfileContainer}
            onPress={() => {
              if (walletProfile?.hasStory) {
                // Open story viewer
                const story: StorySource = {
                  id: item.userId,
                  name: item.username,
                  icon: 'person',
                  color: '#3154A5',
                  avatar: walletProfile.avatar || item.avatar,
                  hasNewStories: true,
                  type: 'story',
                };
                handleStoryPress(story);
              }
            }}
          >
            <View style={[
              styles.quickProfileCircle,
              walletProfile?.hasStory && styles.quickProfileCircleWithStory
            ]}>
              {walletProfile?.avatar || item.avatar ? (
                <Image
                  source={{ uri: walletProfile?.avatar || item.avatar }}
                  style={styles.quickProfileImage}
                />
              ) : (
                <View style={styles.quickProfileDefault}>
                  <Text style={styles.quickProfileText}>
                    {item.username.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              {walletProfile?.hasStory && (
                <View style={styles.quickStoryIndicator}>
                  <Ionicons name="radio-button-on" size={8} color="#FFFFFF" />
                </View>
              )}
            </View>
          </TouchableOpacity>

          {/* Action buttons */}
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => handleLike(item.id)}
            >
              <Ionicons
                name={item.isLiked ? "heart" : "heart-outline"}
                size={28}
                color={item.isLiked ? "#EF4444" : "#FFFFFF"}
              />
              <Text style={styles.quickActionText}>{item.likes}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => handleComment(item)}
            >
              <Ionicons name="chatbubble-outline" size={28} color="#FFFFFF" />
              <Text style={styles.quickActionText}>{item.comments}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => handleShare(item)}
            >
              <Ionicons name="share-outline" size={28} color="#FFFFFF" />
              <Text style={styles.quickActionText}>{item.shares}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Content info (bottom) */}
        <View style={styles.quickContentInfo}>
          <Text style={styles.quickUsername}>{item.username}</Text>
          <Text style={styles.quickDescription}>{item.content}</Text>
          <Text style={styles.quickTimestamp}>{formatTimeAgo(item.timestamp)}</Text>
        </View>
      </View>
    );
  }, [walletProfiles, handleLike, handleComment, handleShare, formatTimeAgo, getTrophyCount]);

  // Handle story press
  const handleStoryPress = (story: StorySource) => {
    // Open story viewer modal
    console.log('Open story:', story);
    // TODO: Implement story viewer modal
  };

  const renderShortsPost = useCallback(({ item, index }: { item: FeedPost; index: number }) => (
    <View style={styles.shortsContainer}>
      <View style={styles.shortsVideoContainer}>
        {item.videoUrl && (
          <TouchableOpacity 
            style={styles.shortsVideo}
            onPress={() => {
              setSelectedPost(item);
              setShowVideoModal(true);
              trackEngagement(item.id, 'view');
            }}
          >
            <Image source={{ uri: item.thumbnailUrl || item.videoUrl }} style={styles.shortsVideo} />
            <View style={styles.shortsPlayButton}>
              <Ionicons name="play" size={40} color="#FFFFFF" />
            </View>
            {item.duration && (
              <View style={styles.shortsDuration}>
                <Text style={styles.shortsDurationText}>
                  {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.shortsSidebar}>
        <View style={styles.shortsUserInfo}>
          <View style={styles.shortsAvatar}>
            <Text style={styles.shortsAvatarText}>
              {item.username.charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>
        
        <View style={styles.shortsActions}>
          <TouchableOpacity 
            style={styles.shortsActionButton}
            onPress={() => handleLike(item.id)}
          >
            <Ionicons 
              name={item.isLiked ? "heart" : "heart-outline"} 
              size={28} 
              color={item.isLiked ? "#EF4444" : "#FFFFFF"} 
            />
            <Text style={styles.shortsActionText}>{item.likes}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.shortsActionButton}
            onPress={() => handleComment(item)}
          >
            <Ionicons name="chatbubble-outline" size={28} color="#FFFFFF" />
            <Text style={styles.shortsActionText}>{item.comments}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.shortsActionButton}
            onPress={() => handleShare(item)}
          >
            <Ionicons name="share-outline" size={28} color="#FFFFFF" />
            <Text style={styles.shortsActionText}>{item.shares}</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.shortsContent}>
        <Text style={styles.shortsUsername}>{item.username}</Text>
        <Text style={styles.shortsDescription}>{item.content}</Text>
        <Text style={styles.shortsTimestamp}>{formatTimeAgo(item.timestamp)}</Text>
      </View>
    </View>
  ), [handleLike, handleComment, handleShare, formatTimeAgo]);

  const renderPost = useCallback(({ item, index }: { item: FeedPost; index: number }) => {
    // Quick mode uses different renderer
    if (scrollMode === 'quick') {
      return renderQuickPost({ item, index });
    }

    if (feedMode === 'shorts' && item.type === 'short') {
      return renderShortsPost({ item, index });
    }

    const trophyCount = getTrophyCount(item.id);
    
    return (
    <View style={styles.postContainer}>
      {/* Post Header */}
      <View style={styles.postHeader}>
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {item.username.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.userDetails}>
            <View style={styles.userNameRow}>
              <Text style={styles.username}>{item.username}</Text>
              {item.isAIGenerated && (
                <View style={styles.aiTag}>
                  <Text style={styles.aiTagText}>∞</Text>
                </View>
              )}
            </View>
            <Text style={styles.timestamp}>{formatTimeAgo(item.timestamp)}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.moreButton}>
          <Ionicons name="ellipsis-horizontal" size={20} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* Post Content */}
      <Text style={styles.postContent}>{item.content}</Text>

      {/* Post Media with Trophy Badge */}
      {item.imageUrl && (
        <View style={styles.imageContainer}>
          <Image source={{ uri: item.imageUrl }} style={styles.postImage} />
          {item.isAIGenerated && (
            <View style={styles.aiImageTag}>
              <Text style={styles.aiImageTagText}>∞</Text>
            </View>
          )}
          {/* Trophy indicator in corner */}
          {trophyCount > 0 && (
            <View style={styles.postTrophyBadge}>
              <Ionicons name="trophy" size={16} color="#F59E0B" />
              <Text style={styles.postTrophyText}>{trophyCount}</Text>
            </View>
          )}
        </View>
      )}
      
      {item.videoUrl && (
        <View style={styles.videoContainer}>
          <TouchableOpacity 
            style={styles.videoThumbnail}
            onPress={() => {
              setSelectedPost(item);
              setShowVideoModal(true);
              trackEngagement(item.id, 'view');
            }}
          >
            <Image source={{ uri: item.thumbnailUrl }} style={styles.videoThumbnailImage} />
            <View style={styles.playButton}>
              <Ionicons name="play" size={40} color="#FFFFFF" />
            </View>
            {item.duration && (
              <View style={styles.durationBadge}>
                <Text style={styles.durationText}>
                  {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
                </Text>
              </View>
            )}
            {item.isAIGenerated && (
              <View style={styles.aiVideoTag}>
                <Text style={styles.aiVideoTagText}>∞</Text>
              </View>
            )}
            {/* Trophy indicator in corner */}
            {trophyCount > 0 && (
              <View style={styles.postTrophyBadge}>
                <Ionicons name="trophy" size={16} color="#F59E0B" />
                <Text style={styles.postTrophyText}>{trophyCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      )}
      
      {item.isLive && (
        <View style={styles.liveIndicator}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
      )}

      {/* Post Actions */}
      <View style={styles.postActions}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleLike(item.id)}
        >
          <Ionicons 
            name={item.isLiked ? "heart" : "heart-outline"} 
            size={24} 
            color={item.isLiked ? "#EF4444" : "#6B7280"} 
          />
          <Text style={[styles.actionText, item.isLiked && styles.actionTextActive]}>
            {item.likes}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleComment(item)}
        >
          <Ionicons name="chatbubble-outline" size={24} color="#6B7280" />
          <Text style={styles.actionText}>{item.comments}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleShare(item)}
        >
          <Ionicons name="share-outline" size={24} color="#6B7280" />
          <Text style={styles.actionText}>{item.shares}</Text>
        </TouchableOpacity>
      </View>
      </View>
    );
  }, [scrollMode, feedMode, renderShortsPost, renderQuickPost, handleLike, handleComment, handleShare, formatTimeAgo, getTrophyCount]);

  const renderCreateModal = () => (
    <Modal visible={showCreateModal} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.createModalContent}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowCreateModal(false)}>
              <Text style={styles.cancelButton}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Create Post</Text>
            <TouchableOpacity onPress={handleCreatePost}>
              <Text style={styles.postButton}>Post</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.createContent}>
            <View style={styles.createUserInfo}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </View>
              <Text style={styles.createUsername}>{user?.username || 'You'}</Text>
            </View>

            <TextInput
              style={styles.contentInput}
              placeholder="What's on your mind?"
              value={newPostContent}
              onChangeText={setNewPostContent}
              multiline
              textAlignVertical="top"
            />

            {newPostImage && (
              <View style={styles.imagePreview}>
                <Image source={{ uri: newPostImage }} style={styles.previewImage} />
                <TouchableOpacity 
                  style={styles.removeImageButton}
                  onPress={() => setNewPostImage(null)}
                >
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.createActions}>
              <TouchableOpacity style={styles.addImageButton}>
                <Ionicons name="image-outline" size={24} color="#3154A5" />
                <Text style={styles.addImageText}>Add Image</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderCommentsModal = () => (
    <Modal visible={showCommentsModal} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.commentsModalContent}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowCommentsModal(false)}>
              <Text style={styles.cancelButton}>Close</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Comments</Text>
            <View style={styles.headerSpacer} />
          </View>

          <ScrollView style={styles.commentsList}>
            {comments.map(comment => (
              <View key={comment.id} style={styles.commentItem}>
                <View style={styles.commentAvatar}>
                  <Text style={styles.commentAvatarText}>
                    {comment.username.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.commentContent}>
                  <Text style={styles.commentUsername}>{comment.username}</Text>
                  <Text style={styles.commentText}>{comment.content}</Text>
                  <Text style={styles.commentTime}>{formatTimeAgo(comment.timestamp)}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.commentInput}>
            <TextInput
              style={styles.commentTextInput}
              placeholder="Add a comment..."
              value={newComment}
              onChangeText={setNewComment}
            />
            <TouchableOpacity 
              style={styles.sendCommentButton}
              onPress={handleAddComment}
              disabled={!newComment.trim()}
            >
              <Ionicons name="send" size={20} color="#3154A5" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Feed" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>Loading feed...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Feed" />
      
      {/* Mode Switch Button - Top Left */}
      {renderModeSwitch()}

      {/* Feed Mode Selector - Only show in Posts mode */}
      {scrollMode === 'posts' && (
        <View style={styles.feedModeSelector}>
        <TouchableOpacity
          style={[styles.modeButton, feedMode === 'for_you' && styles.modeButtonActive]}
          onPress={() => setFeedMode('for_you')}
        >
          <Text style={[styles.modeButtonText, feedMode === 'for_you' && styles.modeButtonTextActive]}>
            For You
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeButton, feedMode === 'following' && styles.modeButtonActive]}
          onPress={() => setFeedMode('following')}
        >
          <Text style={[styles.modeButtonText, feedMode === 'following' && styles.modeButtonTextActive]}>
            Following
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeButton, feedMode === 'trending' && styles.modeButtonActive]}
          onPress={() => setFeedMode('trending')}
        >
          <Text style={[styles.modeButtonText, feedMode === 'trending' && styles.modeButtonTextActive]}>
            Trending
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeButton, feedMode === 'shorts' && styles.modeButtonActive]}
          onPress={() => {
            setFeedMode('shorts');
            setIsShortsMode(true);
          }}
        >
          <Text style={[styles.modeButtonText, feedMode === 'shorts' && styles.modeButtonTextActive]}>
            Shorts
          </Text>
        </TouchableOpacity>
      </View>
      )}

      {/* Stories Row - Only in Posts mode */}
      {scrollMode === 'posts' && stories.length > 0 && (
        <StoriesCircleRow
          stories={stories}
          onStoryPress={handleStoryPress}
          circleSize={70}
        />
      )}
      
      <FlatList
        ref={flatListRef}
        data={filteredPosts}
        renderItem={renderPost}
        keyExtractor={item => item.id}
        style={styles.feedList}
        pagingEnabled={scrollMode === 'quick'}
        snapToInterval={scrollMode === 'quick' ? screenHeight : undefined}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={({ viewableItems }) => {
          if (viewableItems.length > 0) {
            setCurrentIndex(viewableItems[0].index || 0);
            // Track view engagement
            const visiblePost = viewableItems[0].item;
            trackEngagement(visiblePost.id, 'view');
          }
        }}
        onScrollBeginDrag={resetModeSwitchIdleTimer}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 50
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="videocam-outline" size={64} color="#6B7280" />
            <Text style={styles.emptyStateTitle}>No posts yet</Text>
            <Text style={styles.emptyStateSubtitle}>
              {scrollMode === 'quick'
                ? 'No video content available'
                : feedMode === 'for_you' 
                ? 'Follow users to see personalized content'
                : feedMode === 'following'
                ? 'Follow users to see their posts'
                : 'No trending content available'
              }
            </Text>
          </View>
        }
      />

      {/* Floating Create Button */}
      <TouchableOpacity 
        style={styles.createButton}
        onPress={() => setShowCreateModal(true)}
      >
        <Ionicons name="add" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {renderCreateModal()}
      {renderCommentsModal()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  feedModeSelector: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  modeButtonActive: {
    backgroundColor: '#EBF4FF',
  },
  modeButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  modeButtonTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  feedList: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  videoContainer: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoThumbnail: {
    position: 'relative',
    width: '100%',
    height: 300,
  },
  videoThumbnailImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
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
  liveIndicator: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    marginRight: 4,
  },
  liveText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  postContainer: {
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  userDetails: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  moreButton: {
    padding: 4,
  },
  postContent: {
    fontSize: 16,
    color: '#111827',
    lineHeight: 24,
    marginBottom: 12,
  },
  imageContainer: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  postImage: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
  },
  postActions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  actionText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
  },
  actionTextActive: {
    color: '#EF4444',
  },
  createButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  createModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  commentsModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  cancelButton: {
    fontSize: 16,
    color: '#6B7280',
  },
  postButton: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
  },
  headerSpacer: {
    width: 40,
  },
  createContent: {
    padding: 20,
  },
  createUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  createUsername: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 12,
  },
  contentInput: {
    fontSize: 16,
    color: '#111827',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  imagePreview: {
    position: 'relative',
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
  },
  createActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  addImageText: {
    fontSize: 14,
    color: '#3154A5',
    marginLeft: 6,
  },
  commentsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  commentAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  commentContent: {
    flex: 1,
  },
  commentUsername: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  commentText: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
    marginBottom: 4,
  },
  commentTime: {
    fontSize: 12,
    color: '#6B7280',
  },
  commentInput: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  commentTextInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    marginRight: 12,
  },
  sendCommentButton: {
    padding: 8,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiTag: {
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  aiTagText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  aiImageTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.9)',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  aiImageTagText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  aiVideoTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.9)',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  aiVideoTagText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  // Mode Switch Button
  modeSwitchButton: {
    position: 'absolute',
    top: 60,
    left: 16,
    zIndex: 1000,
    width: 40,
    height: 40,
  },
  modeSwitchContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Quick Mode Styles
  quickPostContainer: {
    width: screenWidth,
    height: screenHeight,
    backgroundColor: '#000000',
  },
  quickContentContainer: {
    flex: 1,
    position: 'relative',
  },
  quickVideo: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  quickVideoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  quickImageContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  quickImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  quickPlayButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickDuration: {
    position: 'absolute',
    bottom: 100,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  quickDurationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  quickSidebar: {
    position: 'absolute',
    right: 16,
    bottom: 100,
    alignItems: 'center',
    gap: 20,
  },
  quickProfileContainer: {
    marginBottom: 20,
  },
  quickProfileCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    position: 'relative',
  },
  quickProfileCircleWithStory: {
    borderColor: '#3154A5',
    borderWidth: 3,
  },
  quickProfileImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  quickProfileDefault: {
    width: '100%',
    height: '100%',
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickProfileText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickStoryIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000000',
  },
  quickActions: {
    gap: 20,
  },
  quickActionButton: {
    alignItems: 'center',
    gap: 4,
  },
  quickActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  quickContentInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 80,
    padding: 16,
    backgroundColor: 'transparent',
  },
  quickUsername: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  quickDescription: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 4,
  },
  quickTimestamp: {
    color: '#FFFFFF',
    fontSize: 12,
    opacity: 0.7,
  },
  quickTrophyBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  quickTrophyText: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '600',
  },
  // Trophy Badge for Posts
  postTrophyBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  postTrophyText: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '600',
  },
  // Shorts styles
  shortsContainer: {
    width: screenWidth,
    height: screenHeight,
    backgroundColor: '#000000',
  },
  shortsVideoContainer: {
    flex: 1,
  },
  shortsVideo: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  shortsPlayButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shortsDuration: {
    position: 'absolute',
    bottom: 100,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  shortsDurationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  shortsSidebar: {
    position: 'absolute',
    right: 16,
    bottom: 100,
    alignItems: 'center',
    gap: 20,
  },
  shortsUserInfo: {
    marginBottom: 20,
  },
  shortsAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  shortsAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shortsActions: {
    gap: 20,
  },
  shortsActionButton: {
    alignItems: 'center',
    gap: 4,
  },
  shortsActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  shortsContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 80,
    padding: 16,
    backgroundColor: 'transparent',
  },
  shortsUsername: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  shortsDescription: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 4,
  },
  shortsTimestamp: {
    color: '#FFFFFF',
    fontSize: 12,
    opacity: 0.7,
  },
});

export default FeedScreen;
