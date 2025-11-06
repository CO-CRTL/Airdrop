/**
 * YouTube Integration Service
 * Handles YouTube video integration into Watch, Listen, Feed
 */

import Constants from 'expo-constants';

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  duration: string;
  publishedAt: string;
  channelTitle: string;
  channelId: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  categoryId: string;
  tags: string[];
  hasAds: boolean;
  adBreaks?: number[];
  monetizationStatus: 'monetized' | 'not_monetized' | 'unknown';
}

export interface YouTubeChannel {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
  customUrl: string;
  publishedAt: string;
  country: string;
  isVerified: boolean;
}

export interface YouTubePlaylist {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  itemCount: number;
  publishedAt: string;
  channelTitle: string;
  channelId: string;
  videos: YouTubeVideo[];
}

export interface YouTubeSearchResult {
  videos: YouTubeVideo[];
  channels: YouTubeChannel[];
  playlists: YouTubePlaylist[];
  nextPageToken?: string;
  totalResults: number;
}

export interface YouTubeOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string[];
}

class YouTubeService {
  private static instance: YouTubeService;
  private apiKey: string;
  private oauthConfig: YouTubeOAuthConfig;
  private baseUrl = 'https://www.googleapis.com/youtube/v3';

  private constructor() {
    this.apiKey = process.env.GOOGLE_API_KEY || 
                  process.env.EXPO_PUBLIC_GOOGLE_API_KEY ||
                  Constants.expoConfig?.extra?.GOOGLE_API_KEY ||
                  process.env.EXPO_PUBLIC_YOUTUBE_API_KEY || '';
    this.oauthConfig = {
      clientId: process.env.EXPO_PUBLIC_YOUTUBE_CLIENT_ID || '',
      clientSecret: process.env.EXPO_PUBLIC_YOUTUBE_CLIENT_SECRET || '',
      redirectUri: process.env.EXPO_PUBLIC_YOUTUBE_REDIRECT_URI || '',
      scopes: [
        'https://www.googleapis.com/auth/youtube.readonly',
        'https://www.googleapis.com/auth/youtube.force-ssl'
      ]
    };
  }

  public static getInstance(): YouTubeService {
    if (!YouTubeService.instance) {
      YouTubeService.instance = new YouTubeService();
    }
    return YouTubeService.instance;
  }

  /**
   * Search for YouTube videos
   */
  public async searchVideos(
    query: string,
    maxResults: number = 25,
    pageToken?: string
  ): Promise<YouTubeSearchResult> {
    try {
      const params = new URLSearchParams({
        part: 'snippet',
        q: query,
        type: 'video',
        maxResults: maxResults.toString(),
        key: this.apiKey,
        order: 'relevance',
        safeSearch: 'moderate'
      });

      if (pageToken) {
        params.append('pageToken', pageToken);
      }

      const response = await fetch(`${this.baseUrl}/search?${params}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'YouTube API error');
      }

      const videos = await this.enrichVideosWithDetails(data.items);
      
      return {
        videos,
        channels: [],
        playlists: [],
        nextPageToken: data.nextPageToken,
        totalResults: data.pageInfo?.totalResults || 0
      };

    } catch (error) {
      console.error('YouTube search error:', error);
      throw new Error('Failed to search YouTube videos');
    }
  }

  /**
   * Get video details with ad information
   */
  public async getVideoDetails(videoId: string): Promise<YouTubeVideo> {
    try {
      const params = new URLSearchParams({
        part: 'snippet,statistics,contentDetails',
        id: videoId,
        key: this.apiKey
      });

      const response = await fetch(`${this.baseUrl}/videos?${params}`);
      const data = await response.json();

      if (!response.ok || !data.items?.length) {
        throw new Error('Video not found');
      }

      const video = data.items[0];
      return this.transformVideoData(video);

    } catch (error) {
      console.error('YouTube video details error:', error);
      throw new Error('Failed to get video details');
    }
  }

  /**
   * Get user's YouTube videos (requires OAuth)
   */
  public async getUserVideos(
    accessToken: string,
    maxResults: number = 25
  ): Promise<YouTubeVideo[]> {
    try {
      const params = new URLSearchParams({
        part: 'snippet,statistics,contentDetails',
        mySubscriptions: 'true',
        maxResults: maxResults.toString()
      });

      const response = await fetch(`${this.baseUrl}/activities?${params}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'YouTube API error');
      }

      return await this.enrichVideosWithDetails(data.items);

    } catch (error) {
      console.error('YouTube user videos error:', error);
      throw new Error('Failed to get user videos');
    }
  }

  /**
   * Get trending videos
   */
  public async getTrendingVideos(
    regionCode: string = 'US',
    maxResults: number = 25
  ): Promise<YouTubeVideo[]> {
    try {
      const params = new URLSearchParams({
        part: 'snippet,statistics,contentDetails',
        chart: 'mostPopular',
        regionCode,
        maxResults: maxResults.toString(),
        key: this.apiKey
      });

      const response = await fetch(`${this.baseUrl}/videos?${params}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'YouTube API error');
      }

      return data.items.map((video: any) => this.transformVideoData(video));

    } catch (error) {
      console.error('YouTube trending error:', error);
      throw new Error('Failed to get trending videos');
    }
  }

  /**
   * Get channel information
   */
  public async getChannelInfo(channelId: string): Promise<YouTubeChannel> {
    try {
      const params = new URLSearchParams({
        part: 'snippet,statistics,brandingSettings',
        id: channelId,
        key: this.apiKey
      });

      const response = await fetch(`${this.baseUrl}/channels?${params}`);
      const data = await response.json();

      if (!response.ok || !data.items?.length) {
        throw new Error('Channel not found');
      }

      const channel = data.items[0];
      return this.transformChannelData(channel);

    } catch (error) {
      console.error('YouTube channel error:', error);
      throw new Error('Failed to get channel information');
    }
  }

  /**
   * Check if video has ads (simplified detection)
   */
  private detectAds(video: any): { hasAds: boolean; adBreaks?: number[] } {
    // This is a simplified detection - in reality, you'd need more sophisticated methods
    const hasAds = video.snippet?.tags?.includes('monetized') || 
                   video.snippet?.title?.toLowerCase().includes('sponsor') ||
                   video.snippet?.description?.toLowerCase().includes('ad') ||
                   false;

    // Mock ad breaks at 25%, 50%, 75% of video duration
    const adBreaks = hasAds ? [0.25, 0.5, 0.75] : undefined;

    return { hasAds, adBreaks };
  }

  /**
   * Transform YouTube API data to our format
   */
  private transformVideoData(video: any): YouTubeVideo {
    const adInfo = this.detectAds(video);
    
    return {
      id: video.id,
      title: video.snippet?.title || '',
      description: video.snippet?.description || '',
      thumbnailUrl: video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.default?.url || '',
      videoUrl: `https://www.youtube.com/watch?v=${video.id}`,
      duration: video.contentDetails?.duration || 'PT0S',
      publishedAt: video.snippet?.publishedAt || '',
      channelTitle: video.snippet?.channelTitle || '',
      channelId: video.snippet?.channelId || '',
      viewCount: parseInt(video.statistics?.viewCount || '0'),
      likeCount: parseInt(video.statistics?.likeCount || '0'),
      commentCount: parseInt(video.statistics?.commentCount || '0'),
      categoryId: video.snippet?.categoryId || '',
      tags: video.snippet?.tags || [],
      hasAds: adInfo.hasAds,
      adBreaks: adInfo.adBreaks,
      monetizationStatus: adInfo.hasAds ? 'monetized' : 'not_monetized'
    };
  }

  /**
   * Transform channel data
   */
  private transformChannelData(channel: any): YouTubeChannel {
    return {
      id: channel.id,
      title: channel.snippet?.title || '',
      description: channel.snippet?.description || '',
      thumbnailUrl: channel.snippet?.thumbnails?.high?.url || channel.snippet?.thumbnails?.default?.url || '',
      subscriberCount: parseInt(channel.statistics?.subscriberCount || '0'),
      videoCount: parseInt(channel.statistics?.videoCount || '0'),
      viewCount: parseInt(channel.statistics?.viewCount || '0'),
      customUrl: channel.snippet?.customUrl || '',
      publishedAt: channel.snippet?.publishedAt || '',
      country: channel.snippet?.country || '',
      isVerified: channel.brandingSettings?.channel?.isDefaultTab || false
    };
  }

  /**
   * Enrich videos with additional details
   */
  private async enrichVideosWithDetails(items: any[]): Promise<YouTubeVideo[]> {
    const videoIds = items
      .filter(item => item.id?.videoId)
      .map(item => item.id.videoId)
      .join(',');

    if (!videoIds) return [];

    try {
      const params = new URLSearchParams({
        part: 'snippet,statistics,contentDetails',
        id: videoIds,
        key: this.apiKey
      });

      const response = await fetch(`${this.baseUrl}/videos?${params}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'YouTube API error');
      }

      return data.items.map((video: any) => this.transformVideoData(video));

    } catch (error) {
      console.error('YouTube enrichment error:', error);
      return [];
    }
  }

  /**
   * Get OAuth authorization URL
   */
  public getOAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: this.oauthConfig.clientId,
      redirect_uri: this.oauthConfig.redirectUri,
      scope: this.oauthConfig.scopes.join(' '),
      response_type: 'code',
      access_type: 'offline',
      prompt: 'consent'
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  }

  /**
   * Exchange authorization code for access token
   */
  public async exchangeCodeForToken(code: string): Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }> {
    try {
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: this.oauthConfig.clientId,
          client_secret: this.oauthConfig.clientSecret,
          code,
          grant_type: 'authorization_code',
          redirect_uri: this.oauthConfig.redirectUri
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Token exchange failed');
      }

      return data;

    } catch (error) {
      console.error('YouTube token exchange error:', error);
      throw new Error('Failed to exchange authorization code');
    }
  }

  /**
   * Refresh access token
   */
  public async refreshAccessToken(refreshToken: string): Promise<{
    access_token: string;
    expires_in: number;
  }> {
    try {
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: this.oauthConfig.clientId,
          client_secret: this.oauthConfig.clientSecret,
          refresh_token: refreshToken,
          grant_type: 'refresh_token'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Token refresh failed');
      }

      return data;

    } catch (error) {
      console.error('YouTube token refresh error:', error);
      throw new Error('Failed to refresh access token');
    }
  }

  /**
   * Check if video is suitable for our platform
   */
  public isVideoSuitable(video: YouTubeVideo): boolean {
    // Check for inappropriate content, age restrictions, etc.
    const inappropriateKeywords = ['explicit', 'adult', 'violence', 'hate'];
    const title = video.title.toLowerCase();
    const description = video.description.toLowerCase();

    return !inappropriateKeywords.some(keyword => 
      title.includes(keyword) || description.includes(keyword)
    );
  }

  /**
   * Get video embed URL for iframe
   */
  public getEmbedUrl(videoId: string): string {
    return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`;
  }

  /**
   * Format duration from ISO 8601 to readable format
   */
  public formatDuration(duration: string): string {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return '0:00';

    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    const seconds = parseInt(match[3] || '0');

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
  }
}

export default YouTubeService;
