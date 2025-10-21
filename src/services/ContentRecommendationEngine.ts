/**
 * AI-Powered Content Recommendation Engine
 * TikTok-style algorithm with engagement tracking and personalization
 */

export interface UserEngagement {
  userId: string;
  postId: string;
  action: 'view' | 'like' | 'comment' | 'share' | 'skip' | 'watch_time';
  timestamp: Date;
  duration?: number; // For watch_time actions
  metadata?: {
    scrollPosition?: number;
    deviceType?: string;
    timeOfDay?: number;
    location?: string;
  };
}

export interface ContentMetrics {
  postId: string;
  totalViews: number;
  uniqueViews: number;
  likes: number;
  comments: number;
  shares: number;
  avgWatchTime: number;
  completionRate: number;
  engagementRate: number;
  trendingScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProfile {
  userId: string;
  interests: string[];
  behaviorPatterns: {
    preferredContentTypes: ('text' | 'image' | 'video')[];
    avgSessionDuration: number;
    peakActivityHours: number[];
    skipRate: number;
    likeRate: number;
    commentRate: number;
  };
  socialConnections: string[];
  contentHistory: string[];
  preferences: {
    topics: string[];
    creators: string[];
    languages: string[];
    contentLength: 'short' | 'medium' | 'long';
  };
  lastUpdated: Date;
}

export interface RecommendationScore {
  postId: string;
  score: number;
  reasons: string[];
  confidence: number;
}

class ContentRecommendationEngine {
  private static instance: ContentRecommendationEngine;
  private userProfiles: Map<string, UserProfile> = new Map();
  private contentMetrics: Map<string, ContentMetrics> = new Map();
  private engagementHistory: UserEngagement[] = [];
  private trendingPosts: string[] = [];
  private lastUpdate: Date = new Date();

  private constructor() {
    this.startRealTimeProcessing();
  }

  public static getInstance(): ContentRecommendationEngine {
    if (!ContentRecommendationEngine.instance) {
      ContentRecommendationEngine.instance = new ContentRecommendationEngine();
    }
    return ContentRecommendationEngine.instance;
  }

  /**
   * Track user engagement for algorithm learning
   */
  public async trackEngagement(engagement: UserEngagement): Promise<void> {
    try {
      // Store engagement
      this.engagementHistory.push(engagement);
      
      // Update user profile
      await this.updateUserProfile(engagement);
      
      // Update content metrics
      await this.updateContentMetrics(engagement);
      
      // Trigger real-time recommendation update
      this.updateRecommendations(engagement.userId);
      
      // Keep only last 10,000 engagements for performance
      if (this.engagementHistory.length > 10000) {
        this.engagementHistory = this.engagementHistory.slice(-10000);
      }
    } catch (error) {
      console.error('Error tracking engagement:', error);
    }
  }

  /**
   * Get personalized feed for user
   */
  public async getPersonalizedFeed(
    userId: string, 
    limit: number = 20,
    mode: 'for_you' | 'following' | 'trending' = 'for_you'
  ): Promise<RecommendationScore[]> {
    try {
      const userProfile = await this.getUserProfile(userId);
      
      switch (mode) {
        case 'for_you':
          return await this.getForYouFeed(userId, userProfile, limit);
        case 'following':
          return await this.getFollowingFeed(userId, userProfile, limit);
        case 'trending':
          return await this.getTrendingFeed(userId, userProfile, limit);
        default:
          return await this.getForYouFeed(userId, userProfile, limit);
      }
    } catch (error) {
      console.error('Error getting personalized feed:', error);
      return [];
    }
  }

  /**
   * TikTok-style "For You" algorithm
   */
  private async getForYouFeed(
    userId: string, 
    userProfile: UserProfile, 
    limit: number
  ): Promise<RecommendationScore[]> {
    const allPosts = await this.getAllPosts();
    const scores: RecommendationScore[] = [];

    for (const postId of allPosts) {
      const score = await this.calculateRecommendationScore(postId, userProfile);
      scores.push(score);
    }

    // Sort by score and apply diversity algorithm
    scores.sort((a, b) => b.score - a.score);
    
    // Apply diversity filter to avoid content bubbles
    const diversifiedFeed = this.applyDiversityFilter(scores, userProfile, limit);
    
    return diversifiedFeed;
  }

  /**
   * Calculate recommendation score using multiple factors
   */
  private async calculateRecommendationScore(
    postId: string, 
    userProfile: UserProfile
  ): Promise<RecommendationScore> {
    const contentMetrics = this.contentMetrics.get(postId);
    if (!contentMetrics) {
      return { postId, score: 0, reasons: ['No metrics available'], confidence: 0 };
    }

    let score = 0;
    const reasons: string[] = [];
    let confidence = 0.5;

    // 1. Engagement Rate (35% weight)
    const engagementScore = this.calculateEngagementScore(contentMetrics);
    score += engagementScore * 0.40;
    if (engagementScore > 0.7) reasons.push('High engagement');
    confidence += 0.25;

    // 2. User Interest Match (25% weight) - Based on viewing history
    const interestScore = this.calculateInterestScore(postId, userProfile);
    score += interestScore * 0.25;
    if (interestScore > 0.6) reasons.push('Matches your interests');
    confidence += 0.2;

    // 2.5. OAuth Platform Boost (15% weight) - Enhanced for connected platforms
    const oauthBoost = await this.calculateOAuthPlatformBoost(userProfile.userId, postId);
    score += oauthBoost * 0.15;
    if (oauthBoost > 0.7) reasons.push('From your connected platforms');
    confidence += 0.1;

    // 3. Trending Score (20% weight) - What's popular right now
    const trendingScore = contentMetrics.trendingScore;
    score += trendingScore * 0.20;
    if (trendingScore > 0.8) reasons.push('Trending now');
    confidence += 0.15;

    // 5. Recency Boost (5% weight)
    const recencyScore = this.calculateRecencyScore(contentMetrics.createdAt);
    score += recencyScore * 0.05;
    if (recencyScore > 0.8) reasons.push('Fresh content');
    confidence += 0.05;

    // 6. Social Signals (5% weight)
    const socialScore = this.calculateSocialScore(postId, userProfile);
    score += socialScore * 0.05;
    if (socialScore > 0.6) reasons.push('Popular with your network');

    // Normalize score to 0-1
    score = Math.min(Math.max(score, 0), 1);
    confidence = Math.min(Math.max(confidence, 0), 1);

    return {
      postId,
      score,
      reasons: reasons.length > 0 ? reasons : ['Recommended for you'],
      confidence
    };
  }

  /**
   * Calculate OAuth platform boost based on user's connected platforms
   * Higher boost for platforms the user has actively connected via OAuth
   */
  private async calculateOAuthPlatformBoost(userId: string, postId: string): Promise<number> {
    try {
      const OAuthContentPreferencesService = (await import('./OAuthContentPreferencesService')).default;
      const oauthService = OAuthContentPreferencesService.getInstance();
      const platformId = this.getPostPlatform(postId);
      
      if (!platformId) return 0;
      
      // Check if user has this platform connected via OAuth
      const connectedPlatforms = await oauthService.getAlgorithmAffectingPlatforms(userId);
      if (!connectedPlatforms.includes(platformId)) {
        return 0; // No boost if platform not connected
      }
      
      // Calculate boost based on platform preferences and activity
      const boost = await oauthService.calculateOAuthAlgorithmBoost(userId, platformId);
      
      // Additional boost for recently connected platforms (within last 7 days)
      const recentBoost = await this.calculateRecentConnectionBoost(userId, platformId);
      
      return Math.min(boost + recentBoost, 2.0); // Cap at 2x boost
    } catch (error) {
      console.error('Error calculating OAuth platform boost:', error);
      return 0;
    }
  }

  /**
   * Calculate additional boost for recently connected platforms
   */
  private async calculateRecentConnectionBoost(userId: string, platformId: string): Promise<number> {
    try {
      const { generateClient } = await import('aws-amplify/data');
      const client = generateClient();
      
      // Get OAuth connections for this platform within last 7 days
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const { data: recentConnections } = await client.models.OAuthConnection.list({
        filter: {
          userId: { eq: userId },
          provider: { eq: platformId },
          createdAt: { ge: sevenDaysAgo.toISOString() }
        }
      });

      if (recentConnections && recentConnections.length > 0) {
        // Recent connection gets 0.3x additional boost
        return 0.3;
      }
      
      return 0;
    } catch (error) {
      console.error('Error calculating recent connection boost:', error);
      return 0;
    }
  }

  /**
   * Get platform ID from post (mock implementation)
   */
  private getPostPlatform(postId: string): string | null {
    // This would determine the platform from the post ID
    // For now, return a mock platform
    const platformMap: { [key: string]: string } = {
      'youtube_': 'youtube',
      'twitter_': 'twitter',
      'instagram_': 'instagram',
      'tiktok_': 'tiktok',
      'discord_': 'discord',
    };
    
    for (const [prefix, platform] of Object.entries(platformMap)) {
      if (postId.startsWith(prefix)) {
        return platform;
      }
    }
    
    return null;
  }


  /**
   * Calculate engagement score based on various metrics
   */
  private calculateEngagementScore(metrics: ContentMetrics): number {
    const { likes, comments, shares, totalViews, avgWatchTime, completionRate } = metrics;
    
    if (totalViews === 0) return 0;

    // Weighted engagement calculation
    const likeRate = likes / totalViews;
    const commentRate = comments / totalViews;
    const shareRate = shares / totalViews;
    
    // TikTok-style engagement scoring
    const engagementScore = (
      likeRate * 0.3 +
      commentRate * 0.4 +
      shareRate * 0.3 +
      completionRate * 0.2 +
      (avgWatchTime / 30) * 0.1 // Normalize watch time
    );

    return Math.min(engagementScore, 1);
  }

  /**
   * Calculate interest match score
   */
  private calculateInterestScore(postId: string, userProfile: UserProfile): number {
    // This would analyze post content against user interests
    // For now, return a base score
    return 0.5;
  }

  /**
   * Calculate recency score
   */
  private calculateRecencyScore(createdAt: Date): number {
    const now = new Date();
    const hoursAgo = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
    
    // Boost recent content
    if (hoursAgo < 1) return 1.0;
    if (hoursAgo < 6) return 0.8;
    if (hoursAgo < 24) return 0.6;
    if (hoursAgo < 72) return 0.4;
    return 0.2;
  }

  /**
   * Calculate social score based on user's network
   */
  private calculateSocialScore(postId: string, userProfile: UserProfile): number {
    // Check if user's connections have engaged with this post
    const socialEngagements = this.engagementHistory.filter(
      e => e.postId === postId && userProfile.socialConnections.includes(e.userId)
    );
    
    return Math.min(socialEngagements.length / 10, 1);
  }

  /**
   * Apply diversity filter to prevent content bubbles
   */
  private applyDiversityFilter(
    scores: RecommendationScore[], 
    userProfile: UserProfile, 
    limit: number
  ): RecommendationScore[] {
    const diversified: RecommendationScore[] = [];
    const usedCreators = new Set<string>();
    const usedTopics = new Set<string>();
    
    for (const score of scores) {
      if (diversified.length >= limit) break;
      
      // Add diversity logic here
      // For now, just add top scores
      diversified.push(score);
    }
    
    return diversified;
  }

  /**
   * Get following feed
   */
  private async getFollowingFeed(
    userId: string, 
    userProfile: UserProfile, 
    limit: number
  ): Promise<RecommendationScore[]> {
    // Get posts from followed users
    const followingPosts = await this.getPostsFromUsers(userProfile.socialConnections);
    
    const scores: RecommendationScore[] = [];
    for (const postId of followingPosts) {
      const score = await this.calculateRecommendationScore(postId, userProfile);
      scores.push(score);
    }
    
    return scores.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  /**
   * Get trending feed
   */
  private async getTrendingFeed(
    userId: string, 
    userProfile: UserProfile, 
    limit: number
  ): Promise<RecommendationScore[]> {
    const scores: RecommendationScore[] = [];
    
    for (const postId of this.trendingPosts) {
      const score = await this.calculateRecommendationScore(postId, userProfile);
      scores.push(score);
    }
    
    return scores.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  /**
   * Update user profile based on engagement
   */
  private async updateUserProfile(engagement: UserEngagement): Promise<void> {
    let profile = this.userProfiles.get(engagement.userId);
    
    if (!profile) {
      profile = this.createDefaultProfile(engagement.userId);
    }
    
    // Update behavior patterns
    this.updateBehaviorPatterns(profile, engagement);
    
    // Update interests based on content
    this.updateInterests(profile, engagement);
    
    profile.lastUpdated = new Date();
    this.userProfiles.set(engagement.userId, profile);
  }

  /**
   * Update content metrics based on engagement
   */
  private async updateContentMetrics(engagement: UserEngagement): Promise<void> {
    let metrics = this.contentMetrics.get(engagement.postId);
    
    if (!metrics) {
      metrics = this.createDefaultMetrics(engagement.postId);
    }
    
    // Update metrics based on engagement type
    switch (engagement.action) {
      case 'view':
        metrics.totalViews++;
        if (engagement.duration) {
          metrics.avgWatchTime = (metrics.avgWatchTime + engagement.duration) / 2;
        }
        break;
      case 'like':
        metrics.likes++;
        break;
      case 'comment':
        metrics.comments++;
        break;
      case 'share':
        metrics.shares++;
        break;
      case 'skip':
        // Track skip rate for algorithm
        break;
    }
    
    // Recalculate engagement rate
    metrics.engagementRate = this.calculateEngagementRate(metrics);
    
    // Update trending score
    metrics.trendingScore = this.calculateTrendingScore(metrics);
    
    metrics.updatedAt = new Date();
    this.contentMetrics.set(engagement.postId, metrics);
  }

  /**
   * Start real-time processing
   */
  private startRealTimeProcessing(): void {
    // Process engagements every 30 seconds
    setInterval(() => {
      this.processEngagements();
    }, 30000);
    
    // Update trending posts every 5 minutes
    setInterval(() => {
      this.updateTrendingPosts();
    }, 300000);
  }

  /**
   * Process pending engagements
   */
  private processEngagements(): void {
    // Process recent engagements for algorithm updates
    const recentEngagements = this.engagementHistory.filter(
      e => new Date().getTime() - e.timestamp.getTime() < 300000 // Last 5 minutes
    );
    
    // Update algorithm weights based on recent performance
    this.updateAlgorithmWeights(recentEngagements);
  }

  /**
   * Update trending posts
   */
  private updateTrendingPosts(): void {
    const allMetrics = Array.from(this.contentMetrics.values());
    
    // Sort by trending score and recency
    const trending = allMetrics
      .filter(m => m.createdAt.getTime() > Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, 100)
      .map(m => m.postId);
    
    this.trendingPosts = trending;
  }

  // Helper methods
  private createDefaultProfile(userId: string): UserProfile {
    return {
      userId,
      interests: [],
      behaviorPatterns: {
        preferredContentTypes: ['text', 'image', 'video'],
        avgSessionDuration: 0,
        peakActivityHours: [],
        skipRate: 0,
        likeRate: 0,
        commentRate: 0
      },
      socialConnections: [],
      contentHistory: [],
      preferences: {
        topics: [],
        creators: [],
        languages: ['en'],
        contentLength: 'medium'
      },
      lastUpdated: new Date()
    };
  }

  private createDefaultMetrics(postId: string): ContentMetrics {
    return {
      postId,
      totalViews: 0,
      uniqueViews: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      avgWatchTime: 0,
      completionRate: 0,
      engagementRate: 0,
      trendingScore: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  private calculateEngagementRate(metrics: ContentMetrics): number {
    if (metrics.totalViews === 0) return 0;
    return (metrics.likes + metrics.comments + metrics.shares) / metrics.totalViews;
  }

  private calculateTrendingScore(metrics: ContentMetrics): number {
    const recency = this.calculateRecencyScore(metrics.createdAt);
    const engagement = this.calculateEngagementScore(metrics);
    
    return (recency * 0.3 + engagement * 0.7);
  }

  private updateBehaviorPatterns(profile: UserProfile, engagement: UserEngagement): void {
    // Update behavior patterns based on engagement
    // This would analyze patterns over time
  }

  private updateInterests(profile: UserProfile, engagement: UserEngagement): void {
    // Update interests based on content engagement
    // This would analyze content tags and user behavior
  }

  private updateAlgorithmWeights(engagements: UserEngagement[]): void {
    // Update algorithm weights based on recent performance
    // This would adjust the scoring algorithm based on user feedback
  }

  private async getUserProfile(userId: string): Promise<UserProfile> {
    return this.userProfiles.get(userId) || this.createDefaultProfile(userId);
  }

  private async getAllPosts(): Promise<string[]> {
    // This would fetch all post IDs from database
    return Array.from(this.contentMetrics.keys());
  }

  private async getPostsFromUsers(userIds: string[]): Promise<string[]> {
    // This would fetch posts from specific users
    return [];
  }
}

export default ContentRecommendationEngine;
