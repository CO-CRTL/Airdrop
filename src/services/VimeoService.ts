/**
 * Vimeo Service
 * Handles Vimeo API integration for video content
 */

export interface VimeoVideo {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  duration: number;
  publishedAt: string;
  channelId: string;
  channelTitle: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  tags: string[];
  categoryId: string;
  hasAds: boolean;
  adBreaks?: number[];
  monetizationStatus: 'monetized' | 'not_monetized' | 'unknown';
}

export interface VimeoSearchResult {
  videos: VimeoVideo[];
  totalResults: number;
  nextPageToken?: string;
}

export interface VimeoOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string[];
}

class VimeoService {
  private static instance: VimeoService;
  private accessToken: string | null = null;
  private config: VimeoOAuthConfig | null = null;

  private constructor() {
    this.initializeConfig();
  }

  public static getInstance(): VimeoService {
    if (!VimeoService.instance) {
      VimeoService.instance = new VimeoService();
    }
    return VimeoService.instance;
  }

  private initializeConfig(): void {
    // This would be loaded from environment variables or config
    this.config = {
      clientId: process.env.VIMEO_CLIENT_ID || '',
      clientSecret: process.env.VIMEO_CLIENT_SECRET || '',
      redirectUri: process.env.VIMEO_REDIRECT_URI || '',
      scopes: ['public', 'private', 'edit', 'upload', 'delete']
    };
  }

  /**
   * Set access token for authenticated requests
   */
  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  /**
   * Search videos on Vimeo
   */
  public async searchVideos(
    query: string,
    maxResults: number = 25,
    page: number = 1
  ): Promise<VimeoSearchResult> {
    try {
      if (!this.accessToken) {
        throw new Error('Vimeo access token not set');
      }

      const response = await fetch(
        `https://api.vimeo.com/videos?query=${encodeURIComponent(query)}&per_page=${Math.min(maxResults, 100)}&page=${page}`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Accept': 'application/vnd.vimeo.*+json;version=3.4'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Vimeo API error: ${response.statusText}`);
      }

      const data = await response.json();
      
      const videos: VimeoVideo[] = data.data.map((video: any) => ({
        id: video.uri.split('/').pop(),
        title: video.name,
        description: video.description || '',
        thumbnailUrl: video.pictures?.sizes?.[0]?.link || '',
        videoUrl: video.link,
        duration: video.duration,
        publishedAt: video.created_time,
        channelId: video.user?.uri?.split('/').pop() || '',
        channelTitle: video.user?.name || '',
        viewCount: video.stats?.plays || 0,
        likeCount: 0, // Vimeo doesn't provide like count in search results
        commentCount: 0, // Vimeo doesn't provide comment count in search results
        tags: video.tags?.map((tag: any) => tag.name) || [],
        categoryId: video.categories?.[0]?.name || '',
        hasAds: false, // Vimeo doesn't have ads in the same way as YouTube
        adBreaks: undefined,
        monetizationStatus: 'unknown'
      }));

      return {
        videos,
        totalResults: data.total || videos.length,
        nextPageToken: data.paging?.next ? String(data.paging.next) : undefined
      };

    } catch (error) {
      console.error('Vimeo search error:', error);
      throw new Error('Failed to search Vimeo videos');
    }
  }

  /**
   * Get trending videos from Vimeo
   */
  public async getTrendingVideos(
    region: string = 'US',
    maxResults: number = 25
  ): Promise<VimeoVideo[]> {
    try {
      if (!this.accessToken) {
        throw new Error('Vimeo access token not set');
      }

      const response = await fetch(
        `https://api.vimeo.com/videos?sort=plays&per_page=${Math.min(maxResults, 100)}`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Accept': 'application/vnd.vimeo.*+json;version=3.4'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Vimeo API error: ${response.statusText}`);
      }

      const data = await response.json();
      
      return data.data.map((video: any) => ({
        id: video.uri.split('/').pop(),
        title: video.name,
        description: video.description || '',
        thumbnailUrl: video.pictures?.sizes?.[0]?.link || '',
        videoUrl: video.link,
        duration: video.duration,
        publishedAt: video.created_time,
        channelId: video.user?.uri?.split('/').pop() || '',
        channelTitle: video.user?.name || '',
        viewCount: video.stats?.plays || 0,
        likeCount: 0,
        commentCount: 0,
        tags: video.tags?.map((tag: any) => tag.name) || [],
        categoryId: video.categories?.[0]?.name || '',
        hasAds: false,
        adBreaks: undefined,
        monetizationStatus: 'unknown'
      }));

    } catch (error) {
      console.error('Vimeo trending error:', error);
      throw new Error('Failed to get trending Vimeo videos');
    }
  }

  /**
   * Get video details by ID
   */
  public async getVideoDetails(videoId: string): Promise<VimeoVideo | null> {
    try {
      if (!this.accessToken) {
        throw new Error('Vimeo access token not set');
      }

      const response = await fetch(
        `https://api.vimeo.com/videos/${videoId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Accept': 'application/vnd.vimeo.*+json;version=3.4'
          }
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`Vimeo API error: ${response.statusText}`);
      }

      const video = await response.json();
      
      return {
        id: video.uri.split('/').pop(),
        title: video.name,
        description: video.description || '',
        thumbnailUrl: video.pictures?.sizes?.[0]?.link || '',
        videoUrl: video.link,
        duration: video.duration,
        publishedAt: video.created_time,
        channelId: video.user?.uri?.split('/').pop() || '',
        channelTitle: video.user?.name || '',
        viewCount: video.stats?.plays || 0,
        likeCount: 0,
        commentCount: 0,
        tags: video.tags?.map((tag: any) => tag.name) || [],
        categoryId: video.categories?.[0]?.name || '',
        hasAds: false,
        adBreaks: undefined,
        monetizationStatus: 'unknown'
      };

    } catch (error) {
      console.error('Vimeo video details error:', error);
      throw new Error('Failed to get Vimeo video details');
    }
  }

  /**
   * Format duration from seconds to HH:MM:SS
   */
  public formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
  }

  /**
   * Check if user is authenticated
   */
  public isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  /**
   * Get user's videos
   */
  public async getUserVideos(
    userId: string,
    maxResults: number = 25
  ): Promise<VimeoVideo[]> {
    try {
      if (!this.accessToken) {
        throw new Error('Vimeo access token not set');
      }

      const response = await fetch(
        `https://api.vimeo.com/users/${userId}/videos?per_page=${Math.min(maxResults, 100)}`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Accept': 'application/vnd.vimeo.*+json;version=3.4'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Vimeo API error: ${response.statusText}`);
      }

      const data = await response.json();
      
      return data.data.map((video: any) => ({
        id: video.uri.split('/').pop(),
        title: video.name,
        description: video.description || '',
        thumbnailUrl: video.pictures?.sizes?.[0]?.link || '',
        videoUrl: video.link,
        duration: video.duration,
        publishedAt: video.created_time,
        channelId: video.user?.uri?.split('/').pop() || '',
        channelTitle: video.user?.name || '',
        viewCount: video.stats?.plays || 0,
        likeCount: 0,
        commentCount: 0,
        tags: video.tags?.map((tag: any) => tag.name) || [],
        categoryId: video.categories?.[0]?.name || '',
        hasAds: false,
        adBreaks: undefined,
        monetizationStatus: 'unknown'
      }));

    } catch (error) {
      console.error('Vimeo user videos error:', error);
      throw new Error('Failed to get user Vimeo videos');
    }
  }
}

export default VimeoService;
