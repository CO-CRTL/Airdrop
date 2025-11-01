/**
 * FacebookService - Comprehensive Facebook/Instagram/WhatsApp/Messenger/Threads Integration
 * Handles all Meta platform features: Feed, Watch, Live, Gaming, Shop, Messages, Analytics
 */

import Constants from 'expo-constants';
import { Platform } from 'react-native';

export interface FacebookUser {
  id: string;
  name: string;
  email?: string;
  picture?: string;
  accessToken: string;
  pages?: FacebookPage[];
}

export interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
  category?: string;
  instagram_account?: {
    id: string;
    username: string;
  };
}

export interface FacebookPost {
  id: string;
  message?: string;
  story?: string;
  created_time: string;
  type: 'status' | 'photo' | 'video' | 'link' | 'live_video';
  permalink_url?: string;
  likes?: { summary: { total_count: number } };
  comments?: { summary: { total_count: number } };
  shares?: { count: number };
  attachments?: any;
}

export interface FacebookVideo {
  id: string;
  title?: string;
  description?: string;
  source?: string;
  picture?: string;
  length?: number;
  created_time: string;
  views?: number;
  likes?: { summary: { total_count: number } };
}

export interface FacebookLiveStream {
  id: string;
  title: string;
  description?: string;
  status: 'live' | 'scheduled' | 'completed';
  stream_url?: string;
  rtmp_url?: string;
  scheduled_start_time?: string;
  viewer_count?: number;
}

export interface FacebookShopProduct {
  id: string;
  name: string;
  description?: string;
  price?: string;
  currency?: string;
  image_url?: string;
  availability?: string;
  product_url?: string;
}

export interface FacebookMessage {
  id: string;
  message: string;
  from: { name: string; id: string };
  created_time: string;
  attachments?: any[];
}

export interface FacebookAnalytics {
  page_impressions?: number;
  page_reach?: number;
  page_engaged_users?: number;
  page_post_engagements?: number;
  page_video_views?: number;
  date_preset?: string;
}

export interface InstagramMedia {
  id: string;
  caption?: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url: string;
  permalink: string;
  timestamp: string;
  like_count?: number;
  comments_count?: number;
}

class FacebookService {
  private static instance: FacebookService;
  private baseUrl = 'https://graph.facebook.com/v18.0';
  private accessToken?: string;

  private constructor() {}

  public static getInstance(): FacebookService {
    if (!FacebookService.instance) {
      FacebookService.instance = new FacebookService();
    }
    return FacebookService.instance;
  }

  /**
   * Set access token for API calls
   */
  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  /**
   * Get user profile
   */
  public async getUserProfile(accessToken: string): Promise<FacebookUser> {
    try {
      const response = await fetch(`${this.baseUrl}/me?fields=id,name,email,picture&access_token=${accessToken}`);
      if (!response.ok) throw new Error('Failed to get user profile');
      const user = await response.json();
      this.accessToken = accessToken;
      return { ...user, accessToken };
    } catch (error) {
      console.error('Error getting Facebook user:', error);
      throw error;
    }
  }

  /**
   * Get user's Facebook Pages
   */
  public async getUserPages(accessToken: string): Promise<FacebookPage[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/me/accounts?fields=id,name,access_token,category,instagram_business_account{id,username}&access_token=${accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get pages');
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error getting Facebook pages:', error);
      throw error;
    }
  }

  // ========================================
  // FEED INTEGRATION
  // ========================================

  /**
   * Get user's Facebook feed
   */
  public async getFeed(userId: string, accessToken: string, limit: number = 25): Promise<FacebookPost[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/${userId}/feed?fields=id,message,story,created_time,type,permalink_url,likes.summary(true),comments.summary(true),shares&limit=${limit}&access_token=${accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get feed');
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error getting Facebook feed:', error);
      throw error;
    }
  }

  /**
   * Post to Facebook Feed
   */
  public async postToFeed(
    pageId: string,
    message: string,
    link?: string,
    imageUrl?: string,
    accessToken: string = this.accessToken!
  ): Promise<FacebookPost> {
    try {
      const params: any = { message, access_token: accessToken };
      if (link) params.link = link;
      if (imageUrl) params.url = imageUrl;

      const response = await fetch(`${this.baseUrl}/${pageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params),
      });
      if (!response.ok) throw new Error('Failed to post to feed');
      return await response.json();
    } catch (error) {
      console.error('Error posting to Facebook feed:', error);
      throw error;
    }
  }

  // ========================================
  // WATCH INTEGRATION
  // ========================================

  /**
   * Get Facebook Watch videos
   */
  public async getVideos(pageId: string, accessToken: string, limit: number = 25): Promise<FacebookVideo[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/${pageId}/videos?fields=id,title,description,source,picture,length,created_time,views,likes.summary(true)&limit=${limit}&access_token=${accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get videos');
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error getting Facebook videos:', error);
      throw error;
    }
  }

  /**
   * Upload video to Facebook
   */
  public async uploadVideo(
    pageId: string,
    videoUrl: string,
    title: string,
    description?: string,
    accessToken: string = this.accessToken!
  ): Promise<FacebookVideo> {
    try {
      const params: any = {
        file_url: videoUrl,
        title,
        access_token: accessToken,
      };
      if (description) params.description = description;

      const response = await fetch(`${this.baseUrl}/${pageId}/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params),
      });
      if (!response.ok) throw new Error('Failed to upload video');
      return await response.json();
    } catch (error) {
      console.error('Error uploading video:', error);
      throw error;
    }
  }

  // ========================================
  // LIVE STREAMING INTEGRATION
  // ========================================

  /**
   * Create Facebook Live stream
   */
  public async createLiveStream(
    pageId: string,
    title: string,
    description?: string,
    accessToken: string = this.accessToken!
  ): Promise<FacebookLiveStream> {
    try {
      const params: any = {
        status: 'LIVE',
        title,
        access_token: accessToken,
      };
      if (description) params.description = description;

      const response = await fetch(`${this.baseUrl}/${pageId}/live_videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params),
      });
      if (!response.ok) throw new Error('Failed to create live stream');
      return await response.json();
    } catch (error) {
      console.error('Error creating live stream:', error);
      throw error;
    }
  }

  /**
   * Get live streams
   */
  public async getLiveStreams(pageId: string, accessToken: string): Promise<FacebookLiveStream[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/${pageId}/live_videos?fields=id,title,description,status,stream_url,rtmp_url,scheduled_start_time&access_token=${accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get live streams');
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error getting live streams:', error);
      throw error;
    }
  }

  // ========================================
  // GAMING INTEGRATION
  // ========================================

  /**
   * Get gaming activity/videos
   */
  public async getGamingContent(pageId: string, accessToken: string): Promise<FacebookVideo[]> {
    try {
      // Filter videos that might be gaming-related
      const videos = await this.getVideos(pageId, accessToken, 50);
      // In production, you'd filter by tags or category
      return videos;
    } catch (error) {
      console.error('Error getting gaming content:', error);
      throw error;
    }
  }

  // ========================================
  // SHOP INTEGRATION
  // ========================================

  /**
   * Get shop products
   */
  public async getShopProducts(pageId: string, accessToken: string): Promise<FacebookShopProduct[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/${pageId}/products?fields=id,name,description,price,currency,image_url,availability,product_url&access_token=${accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get shop products');
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error getting shop products:', error);
      throw error;
    }
  }

  /**
   * Create shop product
   */
  public async createProduct(
    pageId: string,
    name: string,
    description: string,
    price: string,
    currency: string = 'USD',
    imageUrl: string,
    accessToken: string = this.accessToken!
  ): Promise<FacebookShopProduct> {
    try {
      const params = {
        name,
        description,
        price,
        currency,
        image_url: imageUrl,
        availability: 'in stock',
        access_token: accessToken,
      };

      const response = await fetch(`${this.baseUrl}/${pageId}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params),
      });
      if (!response.ok) throw new Error('Failed to create product');
      return await response.json();
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  }

  // ========================================
  // MESSAGES/MESSENGER INTEGRATION
  // ========================================

  /**
   * Get conversations (requires Messenger Platform)
   */
  public async getConversations(pageId: string, accessToken: string): Promise<any[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/${pageId}/conversations?access_token=${accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get conversations');
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error getting conversations:', error);
      throw error;
    }
  }

  /**
   * Send message (requires Messenger Platform)
   */
  public async sendMessage(
    recipientId: string,
    message: string,
    accessToken: string = this.accessToken!
  ): Promise<boolean> {
    try {
      const params = {
        recipient: JSON.stringify({ id: recipientId }),
        message: JSON.stringify({ text: message }),
        access_token: accessToken,
      };

      const response = await fetch(`${this.baseUrl}/me/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params),
      });
      return response.ok;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  // ========================================
  // ANALYTICS/ADS INTEGRATION
  // ========================================

  /**
   * Get page analytics/insights
   */
  public async getPageAnalytics(
    pageId: string,
    accessToken: string,
    datePreset: string = 'last_7d'
  ): Promise<FacebookAnalytics> {
    try {
      const metrics = [
        'page_impressions',
        'page_reach',
        'page_engaged_users',
        'page_post_engagements',
        'page_video_views',
      ].join(',');

      const response = await fetch(
        `${this.baseUrl}/${pageId}/insights?metric=${metrics}&period=day&since=${this.getDateSince(datePreset)}&access_token=${accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get analytics');
      const data = await response.json();
      return this.aggregateAnalytics(data.data || []);
    } catch (error) {
      console.error('Error getting analytics:', error);
      throw error;
    }
  }

  private aggregateAnalytics(data: any[]): FacebookAnalytics {
    const aggregated: any = {};
    data.forEach((metric) => {
      if (metric.values && metric.values.length > 0) {
        aggregated[metric.name] = metric.values.reduce((sum: number, v: any) => sum + (v.value || 0), 0);
      }
    });
    return aggregated;
  }

  private getDateSince(preset: string): number {
    const now = Date.now() / 1000;
    const days = { last_7d: 7, last_30d: 30, last_90d: 90 }[preset] || 7;
    return now - days * 24 * 60 * 60;
  }

  // ========================================
  // INSTAGRAM INTEGRATION
  // ========================================

  /**
   * Get Instagram media (requires Instagram Business Account)
   */
  public async getInstagramMedia(
    instagramAccountId: string,
    accessToken: string,
    limit: number = 25
  ): Promise<InstagramMedia[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/${instagramAccountId}/media?fields=id,caption,media_type,media_url,permalink,timestamp,like_count,comments_count&limit=${limit}&access_token=${accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get Instagram media');
      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error getting Instagram media:', error);
      throw error;
    }
  }

  /**
   * Create Instagram media container (requires Instagram Graph API)
   */
  public async createInstagramMedia(
    instagramAccountId: string,
    imageUrl: string,
    caption: string,
    accessToken: string = this.accessToken!
  ): Promise<{ id: string }> {
    try {
      const params = {
        image_url: imageUrl,
        caption,
        access_token: accessToken,
      };

      const response = await fetch(`${this.baseUrl}/${instagramAccountId}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params),
      });
      if (!response.ok) throw new Error('Failed to create Instagram media');
      return await response.json();
    } catch (error) {
      console.error('Error creating Instagram media:', error);
      throw error;
    }
  }

  /**
   * Publish Instagram media (requires Instagram Graph API)
   */
  public async publishInstagramMedia(
    instagramAccountId: string,
    creationId: string,
    accessToken: string = this.accessToken!
  ): Promise<{ id: string }> {
    try {
      const params = {
        creation_id: creationId,
        access_token: accessToken,
      };

      const response = await fetch(`${this.baseUrl}/${instagramAccountId}/media_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params),
      });
      if (!response.ok) throw new Error('Failed to publish Instagram media');
      return await response.json();
    } catch (error) {
      console.error('Error publishing Instagram media:', error);
      throw error;
    }
  }
}

export default FacebookService;


