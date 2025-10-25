/**
 * Universal Content Platform
 * Aggregates content from all platforms into one unified system
 */

import YouTubeService, { YouTubeVideo } from './YouTubeService';
import VimeoService, { VimeoVideo } from './VimeoService';
import CALLERSCreditService from './CALLERSCreditService';

export interface UniversalContent {
  id: string;
  platform: 'youtube' | 'rumble' | 'vimeo' | 'twitch' | 'native';
  type: 'video' | 'audio' | 'image' | 'text' | 'live' | 'course';
  title: string;
  description: string;
  thumbnailUrl: string;
  contentUrl: string;
  duration?: string;
  publishedAt: string;
  author: {
    id: string;
    name: string;
    avatar: string;
    platform: string;
    verified: boolean;
    followers?: number;
  };
  stats: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
  };
  metadata: {
    tags: string[];
    category: string;
    language: string;
    hasAds: boolean;
    adBreaks?: number[];
    monetizationStatus: 'monetized' | 'not_monetized' | 'unknown';
    quality: 'low' | 'medium' | 'high' | 'ultra';
    size?: number;
  };
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number; // 0-100
  isNative: boolean;
  isCrossPlatform: boolean;
  crossPlatformUrls?: { [platform: string]: string };
}

export interface PlatformToggle {
  platform: string;
  enabled: boolean;
  rank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
  lastUpdated: Date;
}

export interface ContentFilter {
  platforms?: string[];
  types?: string[];
  categories?: string[];
  languages?: string[];
  hasAds?: boolean;
  minTrustScore?: number;
  minViews?: number;
  dateRange?: {
    start: Date;
    end: Date;
  };
  searchQuery?: string;
}

export interface ContentAggregationResult {
  content: UniversalContent[];
  totalResults: number;
  nextPageToken?: string;
  platformBreakdown: { [platform: string]: number };
  trustScoreDistribution: { [rank: string]: number };
}

class UniversalContentPlatform {
  private static instance: UniversalContentPlatform;
  private youtubeService: YouTubeService;
  private vimeoService: VimeoService;
  private creditService: CALLERSCreditService;
  private platformToggles: Map<string, PlatformToggle> = new Map();
  private platformRanks: Map<string, 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond'> = new Map();
  private trustScores: Map<string, number> = new Map();

  private constructor() {
    this.youtubeService = YouTubeService.getInstance();
    this.vimeoService = VimeoService.getInstance();
    this.creditService = CALLERSCreditService.getInstance();
    this.initializePlatforms();
  }

  public static getInstance(): UniversalContentPlatform {
    if (!UniversalContentPlatform.instance) {
      UniversalContentPlatform.instance = new UniversalContentPlatform();
    }
    return UniversalContentPlatform.instance;
  }

  /**
   * Initialize platform toggles and ranks
   */
  private initializePlatforms(): void {
    const platforms = [
      { name: 'youtube', rank: 'diamond', trustScore: 95 },
      { name: 'rumble', rank: 'gold', trustScore: 80 },
      { name: 'vimeo', rank: 'silver', trustScore: 70 },
      { name: 'twitch', rank: 'platinum', trustScore: 85 },
      { name: 'native', rank: 'diamond', trustScore: 100 }
    ];

    platforms.forEach(platform => {
      this.platformToggles.set(platform.name, {
        platform: platform.name,
        enabled: true,
        rank: platform.rank as any,
        trustScore: platform.trustScore,
        lastUpdated: new Date()
      });
      this.platformRanks.set(platform.name, platform.rank as any);
      this.trustScores.set(platform.name, platform.trustScore);
    });
  }

  /**
   * Search content across all platforms
   */
  public async searchContent(
    query: string,
    filter: ContentFilter = {},
    userId: string,
    maxResults: number = 25
  ): Promise<ContentAggregationResult> {
    try {
      // Check if user has credits for search
      const creditResult = await this.creditService.useCredits(userId, 'api', 1);
      if (!creditResult.success) {
        throw new Error('Insufficient credits for search');
      }

      const enabledPlatforms = Array.from(this.platformToggles.values())
        .filter(toggle => toggle.enabled)
        .map(toggle => toggle.platform);

      const searchPromises = enabledPlatforms.map(platform => 
        this.searchPlatformContent(platform, query, filter, maxResults)
      );

      const results = await Promise.allSettled(searchPromises);
      const allContent: UniversalContent[] = [];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          allContent.push(...result.value);
        } else {
          console.error(`Search failed for platform ${enabledPlatforms[index]}:`, result);
        }
      });

      // Sort by trust score and relevance
      const sortedContent = this.sortContentByRelevance(allContent, query);

      // Calculate platform breakdown
      const platformBreakdown = this.calculatePlatformBreakdown(sortedContent);
      const trustScoreDistribution = this.calculateTrustScoreDistribution(sortedContent);

      return {
        content: sortedContent.slice(0, maxResults),
        totalResults: sortedContent.length,
        platformBreakdown,
        trustScoreDistribution
      };

    } catch (error) {
      console.error('Universal content search error:', error);
      throw new Error('Failed to search content');
    }
  }

  /**
   * Search content on specific platform
   */
  private async searchPlatformContent(
    platform: string,
    query: string,
    filter: ContentFilter,
    maxResults: number
  ): Promise<UniversalContent[]> {
    switch (platform) {
      case 'youtube':
        return this.searchYouTubeContent(query, filter, maxResults);
      case 'rumble':
        return this.searchRumbleContent(query, filter, maxResults);
      case 'vimeo':
        return this.searchVimeoContent(query, filter, maxResults);
      case 'twitch':
        return this.searchTwitchContent(query, filter, maxResults);
      case 'native':
        return this.searchNativeContent(query, filter, maxResults);
      default:
        return [];
    }
  }

  /**
   * Search YouTube content
   */
  private async searchYouTubeContent(
    query: string,
    filter: ContentFilter,
    maxResults: number
  ): Promise<UniversalContent[]> {
    try {
      const searchResult = await this.youtubeService.searchVideos(query, maxResults);
      
      return searchResult.videos.map(video => this.transformYouTubeToUniversal(video));

    } catch (error) {
      console.error('YouTube search error:', error);
      return [];
    }
  }

  /**
   * Search Rumble content (mock implementation)
   */
  private async searchRumbleContent(
    query: string,
    filter: ContentFilter,
    maxResults: number
  ): Promise<UniversalContent[]> {
    // Mock Rumble search - in reality, you'd integrate with Rumble API
    return this.generateMockContent('rumble', query, maxResults);
  }

  /**
   * Search Vimeo content
   */
  private async searchVimeoContent(
    query: string,
    filter: ContentFilter,
    maxResults: number
  ): Promise<UniversalContent[]> {
    try {
      if (!this.vimeoService.isAuthenticated()) {
        console.log('Vimeo not authenticated, using mock content');
        return this.generateMockContent('vimeo', query, maxResults);
      }

      const searchResult = await this.vimeoService.searchVideos(query, maxResults);
      
      return searchResult.videos.map(video => this.transformVimeoToUniversal(video));

    } catch (error) {
      console.error('Vimeo search error:', error);
      return this.generateMockContent('vimeo', query, maxResults);
    }
  }

  /**
   * Search Twitch content (mock implementation)
   */
  private async searchTwitchContent(
    query: string,
    filter: ContentFilter,
    maxResults: number
  ): Promise<UniversalContent[]> {
    // Mock Twitch search - in reality, you'd integrate with Twitch API
    return this.generateMockContent('twitch', query, maxResults);
  }


  /**
   * Search native content
   */
  private async searchNativeContent(
    query: string,
    filter: ContentFilter,
    maxResults: number
  ): Promise<UniversalContent[]> {
    // This would search your native content database
    return this.generateMockContent('native', query, maxResults);
  }

  /**
   * Transform YouTube video to universal content
   */
  private transformYouTubeToUniversal(video: YouTubeVideo): UniversalContent {
    const platformToggle = this.platformToggles.get('youtube');
    
    return {
      id: `youtube_${video.id}`,
      platform: 'youtube',
      type: 'video',
      title: video.title,
      description: video.description,
      thumbnailUrl: video.thumbnailUrl,
      contentUrl: video.videoUrl,
      duration: this.youtubeService.formatDuration(video.duration),
      publishedAt: video.publishedAt,
      author: {
        id: video.channelId,
        name: video.channelTitle,
        avatar: '', // Would need separate API call
        platform: 'youtube',
        verified: false, // Would need separate API call
        followers: 0 // Would need separate API call
      },
      stats: {
        views: video.viewCount,
        likes: video.likeCount,
        comments: video.commentCount,
        shares: 0
      },
      metadata: {
        tags: video.tags,
        category: video.categoryId,
        language: 'en', // Would need to detect
        hasAds: video.hasAds,
        adBreaks: video.adBreaks,
        monetizationStatus: video.monetizationStatus,
        quality: 'high',
        size: 0 // Would need to calculate
      },
      platformRank: platformToggle?.rank || 'bronze',
      trustScore: platformToggle?.trustScore || 0,
      isNative: false,
      isCrossPlatform: false,
      crossPlatformUrls: {}
    };
  }

  /**
   * Transform Vimeo video to universal content
   */
  private transformVimeoToUniversal(video: VimeoVideo): UniversalContent {
    const platformToggle = this.platformToggles.get('vimeo');
    
    return {
      id: `vimeo_${video.id}`,
      platform: 'vimeo',
      type: 'video',
      title: video.title,
      description: video.description,
      thumbnailUrl: video.thumbnailUrl,
      contentUrl: video.videoUrl,
      duration: this.vimeoService.formatDuration(video.duration),
      publishedAt: video.publishedAt,
      author: {
        id: video.channelId,
        name: video.channelTitle,
        avatar: '', // Would need separate API call
        platform: 'vimeo',
        verified: false, // Would need separate API call
        followers: 0 // Would need separate API call
      },
      stats: {
        views: video.viewCount,
        likes: video.likeCount,
        comments: video.commentCount,
        shares: 0
      },
      metadata: {
        tags: video.tags,
        category: video.categoryId,
        language: 'en', // Would need to detect
        hasAds: video.hasAds,
        adBreaks: video.adBreaks,
        monetizationStatus: video.monetizationStatus,
        quality: 'high',
        size: 0 // Would need to calculate
      },
      platformRank: platformToggle?.rank || 'bronze',
      trustScore: platformToggle?.trustScore || 0,
      isNative: false,
      isCrossPlatform: false,
      crossPlatformUrls: {}
    };
  }

  /**
   * Generate mock content for platforms without API integration
   */
  private generateMockContent(
    platform: string,
    query: string,
    maxResults: number
  ): UniversalContent[] {
    const platformToggle = this.platformToggles.get(platform);
    const content: UniversalContent[] = [];

    for (let i = 0; i < Math.min(maxResults, 5); i++) {
      content.push({
        id: `${platform}_${Date.now()}_${i}`,
        platform: platform as any,
        type: 'video',
        title: `${query} - ${platform} video ${i + 1}`,
        description: `Mock ${platform} content for query: ${query}`,
        thumbnailUrl: `https://via.placeholder.com/320x180?text=${platform}+${i + 1}`,
        contentUrl: `https://${platform}.com/watch?v=mock_${i}`,
        duration: `${Math.floor(Math.random() * 10) + 1}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}`,
        publishedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        author: {
          id: `author_${i}`,
          name: `${platform} Creator ${i + 1}`,
          avatar: `https://via.placeholder.com/40x40?text=${platform.charAt(0).toUpperCase()}`,
          platform,
          verified: Math.random() > 0.5,
          followers: Math.floor(Math.random() * 1000000)
        },
        stats: {
          views: Math.floor(Math.random() * 1000000),
          likes: Math.floor(Math.random() * 10000),
          comments: Math.floor(Math.random() * 1000),
          shares: Math.floor(Math.random() * 100)
        },
        metadata: {
          tags: [query, platform, 'mock'],
          category: 'entertainment',
          language: 'en',
          hasAds: Math.random() > 0.5,
          adBreaks: Math.random() > 0.5 ? [0.25, 0.5, 0.75] : undefined,
          monetizationStatus: Math.random() > 0.5 ? 'monetized' : 'not_monetized',
          quality: ['low', 'medium', 'high', 'ultra'][Math.floor(Math.random() * 4)] as any,
          size: Math.floor(Math.random() * 100000000)
        },
        platformRank: platformToggle?.rank || 'bronze',
        trustScore: platformToggle?.trustScore || 0,
        isNative: platform === 'native',
        isCrossPlatform: false,
        crossPlatformUrls: {}
      });
    }

    return content;
  }

  /**
   * Sort content by relevance and trust score
   */
  private sortContentByRelevance(content: UniversalContent[], query: string): UniversalContent[] {
    return content.sort((a, b) => {
      // Native content first
      if (a.isNative && !b.isNative) return -1;
      if (!a.isNative && b.isNative) return 1;

      // Then by trust score
      if (a.trustScore !== b.trustScore) {
        return b.trustScore - a.trustScore;
      }

      // Then by view count
      return b.stats.views - a.stats.views;
    });
  }

  /**
   * Calculate platform breakdown
   */
  private calculatePlatformBreakdown(content: UniversalContent[]): { [platform: string]: number } {
    const breakdown: { [platform: string]: number } = {};
    
    content.forEach(item => {
      breakdown[item.platform] = (breakdown[item.platform] || 0) + 1;
    });

    return breakdown;
  }

  /**
   * Calculate trust score distribution
   */
  private calculateTrustScoreDistribution(content: UniversalContent[]): { [rank: string]: number } {
    const distribution: { [rank: string]: number } = {
      bronze: 0,
      silver: 0,
      gold: 0,
      platinum: 0,
      diamond: 0
    };

    content.forEach(item => {
      distribution[item.platformRank]++;
    });

    return distribution;
  }

  /**
   * Toggle platform on/off
   */
  public togglePlatform(platform: string, enabled: boolean): void {
    const toggle = this.platformToggles.get(platform);
    if (toggle) {
      toggle.enabled = enabled;
      toggle.lastUpdated = new Date();
      this.platformToggles.set(platform, toggle);
    }
  }

  /**
   * Get platform toggles
   */
  public getPlatformToggles(): PlatformToggle[] {
    return Array.from(this.platformToggles.values());
  }

  /**
   * Update platform rank
   */
  public updatePlatformRank(platform: string, rank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond'): void {
    this.platformRanks.set(platform, rank);
    const toggle = this.platformToggles.get(platform);
    if (toggle) {
      toggle.rank = rank;
      toggle.lastUpdated = new Date();
      this.platformToggles.set(platform, toggle);
    }
  }

  /**
   * Update platform trust score
   */
  public updateTrustScore(platform: string, score: number): void {
    this.trustScores.set(platform, Math.max(0, Math.min(100, score)));
    const toggle = this.platformToggles.get(platform);
    if (toggle) {
      toggle.trustScore = score;
      toggle.lastUpdated = new Date();
      this.platformToggles.set(platform, toggle);
    }
  }

  /**
   * Get trending content across all platforms
   */
  public async getTrendingContent(
    userId: string,
    maxResults: number = 25
  ): Promise<ContentAggregationResult> {
    try {
      const creditResult = await this.creditService.useCredits(userId, 'api', 1);
      if (!creditResult.success) {
        throw new Error('Insufficient credits for trending content');
      }

      const enabledPlatforms = Array.from(this.platformToggles.values())
        .filter(toggle => toggle.enabled)
        .map(toggle => toggle.platform);

      const trendingPromises = enabledPlatforms.map(platform => 
        this.getPlatformTrending(platform, maxResults)
      );

      const results = await Promise.allSettled(trendingPromises);
      const allContent: UniversalContent[] = [];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          allContent.push(...result.value);
        }
      });

      const sortedContent = this.sortContentByRelevance(allContent, 'trending');
      const platformBreakdown = this.calculatePlatformBreakdown(sortedContent);
      const trustScoreDistribution = this.calculateTrustScoreDistribution(sortedContent);

      return {
        content: sortedContent.slice(0, maxResults),
        totalResults: sortedContent.length,
        platformBreakdown,
        trustScoreDistribution
      };

    } catch (error) {
      console.error('Trending content error:', error);
      throw new Error('Failed to get trending content');
    }
  }

  /**
   * Get trending content for specific platform
   */
  private async getPlatformTrending(platform: string, maxResults: number): Promise<UniversalContent[]> {
    switch (platform) {
      case 'youtube':
        const trendingVideos = await this.youtubeService.getTrendingVideos('US', maxResults);
        return trendingVideos.map(video => this.transformYouTubeToUniversal(video));
      case 'vimeo':
        try {
          if (this.vimeoService.isAuthenticated()) {
            const trendingVideos = await this.vimeoService.getTrendingVideos('US', maxResults);
            return trendingVideos.map(video => this.transformVimeoToUniversal(video));
          } else {
            return this.generateMockContent(platform, 'trending', maxResults);
          }
        } catch (error) {
          console.error('Vimeo trending error:', error);
          return this.generateMockContent(platform, 'trending', maxResults);
        }
      default:
        return this.generateMockContent(platform, 'trending', maxResults);
    }
  }
}

export default UniversalContentPlatform;
