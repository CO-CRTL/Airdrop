/**
 * YouTube Gaming Integration Service
 * Handles YouTube Gaming content creation, viewing, and community features
 */

export interface YouTubeGamingProfile {
  userId: string;
  youtubeId: string;
  channelName: string;
  channelId: string;
  profileImageUrl: string;
  subscriberCount: number;
  isCreator: boolean;
  isMonetized: boolean;
  gamingStats: {
    totalWatchTime: number; // minutes
    videosWatched: number;
    videosCreated: number;
    subscribersGained: number;
    commentsPosted: number;
    likesGiven: number;
    playlistsCreated: number;
    liveStreamsWatched: number;
  };
  connectedPlatforms: string[];
  lastActivity: Date;
}

export interface YouTubeGamingVideo {
  id: string;
  title: string;
  description: string;
  channelName: string;
  channelId: string;
  thumbnailUrl: string;
  duration: number; // seconds
  viewCount: number;
  likeCount: number;
  commentCount: number;
  publishedAt: Date;
  category: 'gaming' | 'live' | 'tutorial' | 'review' | 'esports';
  tags: string[];
  isLive: boolean;
}

export interface YouTubeGamingAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  category: 'viewer' | 'creator' | 'community' | 'live';
  requirements: {
    type: string;
    value: number;
    description: string;
  };
  isEarned: boolean;
  earnedAt?: Date;
  reward: {
    trophies: number;
    specialTitle?: string;
    exclusiveAccess?: string[];
  };
}

export interface YouTubeGamingMission {
  id: string;
  title: string;
  description: string;
  category: 'viewing' | 'creating' | 'community' | 'live';
  difficulty: 'easy' | 'medium' | 'hard' | 'mythic';
  baseReward: number;
  requirements: Array<{
    type: string;
    value: number;
    description: string;
  }>;
  isCompleted: boolean;
  progress: number;
  completedAt?: Date;
  cooldownHours: number;
}

class YouTubeGamingService {
  private static instance: YouTubeGamingService;
  private youtubeProfiles: Map<string, YouTubeGamingProfile> = new Map();
  private youtubeVideos: Map<string, YouTubeGamingVideo[]> = new Map();
  private youtubeAchievements: Map<string, YouTubeGamingAchievement[]> = new Map();
  private youtubeMissions: Map<string, YouTubeGamingMission[]> = new Map();
  private youtubeActivities: Map<string, any[]> = new Map();

  private constructor() {
    this.initializeYouTubeAchievements();
    this.initializeYouTubeMissions();
  }

  public static getInstance(): YouTubeGamingService {
    if (!YouTubeGamingService.instance) {
      YouTubeGamingService.instance = new YouTubeGamingService();
    }
    return YouTubeGamingService.instance;
  }

  /**
   * Initialize YouTube Gaming achievements
   */
  private initializeYouTubeAchievements(): void {
    const achievements: YouTubeGamingAchievement[] = [
      // VIEWER ACHIEVEMENTS
      {
        id: 'youtube_gaming_newbie',
        name: 'Gaming Viewer',
        description: 'Watch your first gaming video on YouTube',
        icon: '📺',
        rarity: 'common',
        category: 'viewer',
        requirements: {
          type: 'youtube_watch_time',
          value: 30,
          description: 'Watch 30 minutes of gaming content'
        },
        isEarned: false,
        reward: { trophies: 1 }
      },
      {
        id: 'youtube_gaming_enthusiast',
        name: 'Gaming Enthusiast',
        description: 'Watch 10 hours of gaming content',
        icon: '🎮',
        rarity: 'rare',
        category: 'viewer',
        requirements: {
          type: 'youtube_watch_time',
          value: 600,
          description: 'Watch 10 hours of gaming content'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Gaming Enthusiast' }
      },
      {
        id: 'youtube_gaming_legend',
        name: 'Gaming Legend',
        description: 'Watch 100 hours of gaming content',
        icon: '👑',
        rarity: 'epic',
        category: 'viewer',
        requirements: {
          type: 'youtube_watch_time',
          value: 6000,
          description: 'Watch 100 hours of gaming content'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Gaming Legend', exclusiveAccess: ['premium_content'] }
      },

      // CREATOR ACHIEVEMENTS
      {
        id: 'youtube_creator_debut',
        name: 'Content Creator',
        description: 'Upload your first gaming video',
        icon: '🎬',
        rarity: 'common',
        category: 'creator',
        requirements: {
          type: 'youtube_videos_created',
          value: 1,
          description: 'Upload 1 gaming video'
        },
        isEarned: false,
        reward: { trophies: 2 }
      },
      {
        id: 'youtube_creator_rising',
        name: 'Rising Creator',
        description: 'Upload 10 gaming videos',
        icon: '📈',
        rarity: 'rare',
        category: 'creator',
        requirements: {
          type: 'youtube_videos_created',
          value: 10,
          description: 'Upload 10 gaming videos'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Rising Creator' }
      },
      {
        id: 'youtube_creator_established',
        name: 'Established Creator',
        description: 'Upload 100 gaming videos',
        icon: '🏆',
        rarity: 'epic',
        category: 'creator',
        requirements: {
          type: 'youtube_videos_created',
          value: 100,
          description: 'Upload 100 gaming videos'
        },
        isEarned: false,
        reward: { trophies: 15, specialTitle: 'Established Creator', exclusiveAccess: ['creator_tools'] }
      },

      // COMMUNITY ACHIEVEMENTS
      {
        id: 'youtube_community_builder',
        name: 'Community Builder',
        description: 'Gain 1000 subscribers',
        icon: '👥',
        rarity: 'rare',
        category: 'community',
        requirements: {
          type: 'youtube_subscribers_gained',
          value: 1000,
          description: 'Gain 1000 subscribers'
        },
        isEarned: false,
        reward: { trophies: 8, specialTitle: 'Community Builder' }
      },
      {
        id: 'youtube_comment_champion',
        name: 'Comment Champion',
        description: 'Post 100 comments on gaming videos',
        icon: '💬',
        rarity: 'rare',
        category: 'community',
        requirements: {
          type: 'youtube_comments_posted',
          value: 100,
          description: 'Post 100 comments'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Comment Champion' }
      },

      // LIVE STREAMING ACHIEVEMENTS
      {
        id: 'youtube_live_viewer',
        name: 'Live Stream Viewer',
        description: 'Watch your first gaming live stream',
        icon: '🔴',
        rarity: 'common',
        category: 'live',
        requirements: {
          type: 'youtube_live_streams_watched',
          value: 1,
          description: 'Watch 1 live stream'
        },
        isEarned: false,
        reward: { trophies: 2 }
      },
      {
        id: 'youtube_live_enthusiast',
        name: 'Live Stream Enthusiast',
        description: 'Watch 50 gaming live streams',
        icon: '📡',
        rarity: 'epic',
        category: 'live',
        requirements: {
          type: 'youtube_live_streams_watched',
          value: 50,
          description: 'Watch 50 live streams'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Live Stream Enthusiast' }
      }
    ];

    this.youtubeAchievements.set('default', achievements);
  }

  /**
   * Initialize YouTube Gaming missions
   */
  private initializeYouTubeMissions(): void {
    const missions: YouTubeGamingMission[] = [
      // VIEWING MISSIONS
      {
        id: 'youtube_watch_intro',
        title: 'Gaming Discovery',
        description: 'Watch 30 minutes of gaming videos',
        category: 'viewing',
        difficulty: 'easy',
        baseReward: 1,
        requirements: [{ type: 'youtube_watch_time', value: 30, description: 'Watch 30 minutes' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'youtube_watch_marathon',
        title: 'Gaming Marathon',
        description: 'Watch 5 hours of gaming content in one day',
        category: 'viewing',
        difficulty: 'medium',
        baseReward: 5,
        requirements: [{ type: 'youtube_daily_watch_time', value: 300, description: 'Watch 5 hours today' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },

      // CREATING MISSIONS
      {
        id: 'youtube_create_first',
        title: 'First Upload',
        description: 'Upload your first gaming video',
        category: 'creating',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'youtube_videos_created', value: 1, description: 'Upload 1 video' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 0
      },
      {
        id: 'youtube_create_series',
        title: 'Series Creator',
        description: 'Upload 5 videos in a gaming series',
        category: 'creating',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'youtube_series_videos', value: 5, description: 'Upload 5 series videos' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      },

      // COMMUNITY MISSIONS
      {
        id: 'youtube_comment_active',
        title: 'Active Commenter',
        description: 'Post 25 comments on gaming videos',
        category: 'community',
        difficulty: 'easy',
        baseReward: 2,
        requirements: [{ type: 'youtube_comments_posted', value: 25, description: 'Post 25 comments' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'youtube_playlist_creator',
        title: 'Playlist Master',
        description: 'Create 5 gaming playlists',
        category: 'community',
        difficulty: 'medium',
        baseReward: 5,
        requirements: [{ type: 'youtube_playlists_created', value: 5, description: 'Create 5 playlists' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },

      // LIVE STREAMING MISSIONS
      {
        id: 'youtube_live_watcher',
        title: 'Live Stream Watcher',
        description: 'Watch 10 gaming live streams',
        category: 'live',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'youtube_live_streams_watched', value: 10, description: 'Watch 10 live streams' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'youtube_live_creator',
        title: 'Live Stream Creator',
        description: 'Start your first gaming live stream',
        category: 'live',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'youtube_live_streams_started', value: 1, description: 'Start 1 live stream' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 0
      }
    ];

    this.youtubeMissions.set('default', missions);
  }

  /**
   * Create or update YouTube Gaming profile
   */
  public async createYouTubeGamingProfile(
    userId: string,
    youtubeData: {
      youtubeId: string;
      channelName: string;
      channelId: string;
      profileImageUrl: string;
      subscriberCount: number;
      isCreator: boolean;
      isMonetized: boolean;
    }
  ): Promise<{ success: boolean; profile?: YouTubeGamingProfile; error?: string }> {
    try {
      const profile: YouTubeGamingProfile = {
        userId,
        youtubeId: youtubeData.youtubeId,
        channelName: youtubeData.channelName,
        channelId: youtubeData.channelId,
        profileImageUrl: youtubeData.profileImageUrl,
        subscriberCount: youtubeData.subscriberCount,
        isCreator: youtubeData.isCreator,
        isMonetized: youtubeData.isMonetized,
        gamingStats: {
          totalWatchTime: 0,
          videosWatched: 0,
          videosCreated: 0,
          subscribersGained: 0,
          commentsPosted: 0,
          likesGiven: 0,
          playlistsCreated: 0,
          liveStreamsWatched: 0
        },
        connectedPlatforms: ['youtube'],
        lastActivity: new Date()
      };

      this.youtubeProfiles.set(userId, profile);
      this.youtubeActivities.set(userId, []);

      return { success: true, profile };
    } catch (error) {
      console.error('Error creating YouTube Gaming profile:', error);
      return { success: false, error: 'Failed to create YouTube Gaming profile' };
    }
  }

  /**
   * Get YouTube Gaming profile
   */
  public getYouTubeGamingProfile(userId: string): YouTubeGamingProfile | null {
    return this.youtubeProfiles.get(userId) || null;
  }

  /**
   * Record YouTube Gaming activity
   */
  public async recordYouTubeGamingActivity(
    userId: string,
    activity: {
      type: 'watch' | 'create' | 'comment' | 'like' | 'subscribe' | 'playlist' | 'live';
      value: number;
      metadata?: any;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const profile = this.youtubeProfiles.get(userId);
      if (!profile) {
        return { success: false, error: 'YouTube Gaming profile not found' };
      }

      // Update stats based on activity type
      switch (activity.type) {
        case 'watch':
          profile.gamingStats.totalWatchTime += activity.value;
          profile.gamingStats.videosWatched += 1;
          break;
        case 'create':
          profile.gamingStats.videosCreated += activity.value;
          break;
        case 'comment':
          profile.gamingStats.commentsPosted += activity.value;
          break;
        case 'like':
          profile.gamingStats.likesGiven += activity.value;
          break;
        case 'subscribe':
          profile.gamingStats.subscribersGained += activity.value;
          break;
        case 'playlist':
          profile.gamingStats.playlistsCreated += activity.value;
          break;
        case 'live':
          profile.gamingStats.liveStreamsWatched += activity.value;
          break;
      }

      profile.lastActivity = new Date();
      this.youtubeProfiles.set(userId, profile);

      // Check for achievements
      await this.checkYouTubeGamingAchievements(userId);

      return { success: true };
    } catch (error) {
      console.error('Error recording YouTube Gaming activity:', error);
      return { success: false, error: 'Failed to record activity' };
    }
  }

  /**
   * Check and award YouTube Gaming achievements
   */
  private async checkYouTubeGamingAchievements(userId: string): Promise<void> {
    const profile = this.youtubeProfiles.get(userId);
    if (!profile) return;

    const achievements = this.youtubeAchievements.get('default') || [];
    
    for (const achievement of achievements) {
      if (achievement.isEarned) continue;

      const requirement = achievement.requirements;
      let progress = 0;

      switch (requirement.type) {
        case 'youtube_watch_time':
          progress = profile.gamingStats.totalWatchTime;
          break;
        case 'youtube_videos_created':
          progress = profile.gamingStats.videosCreated;
          break;
        case 'youtube_subscribers_gained':
          progress = profile.gamingStats.subscribersGained;
          break;
        case 'youtube_comments_posted':
          progress = profile.gamingStats.commentsPosted;
          break;
        case 'youtube_live_streams_watched':
          progress = profile.gamingStats.liveStreamsWatched;
          break;
      }

      if (progress >= requirement.value) {
        achievement.isEarned = true;
        achievement.earnedAt = new Date();
        console.log(`Achievement unlocked: ${achievement.name}`);
      }
    }
  }

  /**
   * Get YouTube Gaming achievements
   */
  public getYouTubeGamingAchievements(): YouTubeGamingAchievement[] {
    return this.youtubeAchievements.get('default') || [];
  }

  /**
   * Get YouTube Gaming missions
   */
  public getYouTubeGamingMissions(): YouTubeGamingMission[] {
    return this.youtubeMissions.get('default') || [];
  }

  /**
   * Get YouTube Gaming leaderboard
   */
  public getYouTubeGamingLeaderboard(metric: keyof YouTubeGamingProfile['gamingStats']): YouTubeGamingProfile[] {
    const profiles = Array.from(this.youtubeProfiles.values());
    return profiles
      .sort((a, b) => b.gamingStats[metric] - a.gamingStats[metric])
      .slice(0, 10);
  }

  /**
   * Get popular gaming videos
   */
  public getPopularGamingVideos(): YouTubeGamingVideo[] {
    return Array.from(this.youtubeVideos.values())
      .flat()
      .sort((a, b) => b.viewCount - a.viewCount)
      .slice(0, 20);
  }

  /**
   * Get YouTube Gaming categories
   */
  public getGamingCategories(): Array<{
    id: string;
    name: string;
    icon: string;
    videoCount: number;
    viewCount: number;
  }> {
    return [
      {
        id: 'gaming',
        name: 'Gaming',
        icon: '🎮',
        videoCount: 5000000,
        viewCount: 50000000000
      },
      {
        id: 'live',
        name: 'Live Gaming',
        icon: '🔴',
        videoCount: 1000000,
        viewCount: 10000000000
      },
      {
        id: 'tutorial',
        name: 'Gaming Tutorials',
        icon: '📚',
        videoCount: 2000000,
        viewCount: 20000000000
      },
      {
        id: 'review',
        name: 'Game Reviews',
        icon: '⭐',
        videoCount: 1500000,
        viewCount: 15000000000
      },
      {
        id: 'esports',
        name: 'Esports',
        icon: '🏆',
        videoCount: 800000,
        viewCount: 8000000000
      }
    ];
  }
}

export default YouTubeGamingService;
