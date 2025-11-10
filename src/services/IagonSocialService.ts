/**
 * Iagon Social Platform Service
 * Direct messaging and feed integration with Iagon social platform
 */

export interface IagonMessage {
  id: string;
  fromUserId: string;
  toUserId: string;
  content: string;
  timestamp: Date;
  read: boolean;
}

export interface IagonFeedPost {
  id: string;
  userId: string;
  content: string;
  timestamp: Date;
  likes: number;
  comments: number;
  shares: number;
}

export default class IagonSocialService {
  private static instance: IagonSocialService;
  private apiKey: string | null = null;

  private constructor() {}

  public static getInstance(): IagonSocialService {
    if (!IagonSocialService.instance) {
      IagonSocialService.instance = new IagonSocialService();
    }
    return IagonSocialService.instance;
  }

  /**
   * Set Iagon API key for authenticated requests
   */
  setApiKey(apiKey: string): void {
    this.apiKey = apiKey;
  }

  /**
   * Get direct messages for user
   */
  async getMessages(userId: string): Promise<IagonMessage[]> {
    try {
      if (!this.apiKey) {
        throw new Error('Iagon API key not set');
      }

      const response = await fetch(`https://api.iagon.com/v1/social/messages/${userId}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch messages');
      }

      const data = await response.json();
      return data.messages.map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp),
      }));
    } catch (error) {
      console.error('Error fetching Iagon messages:', error);
      return [];
    }
  }

  /**
   * Send direct message
   */
  async sendMessage(
    fromUserId: string,
    toUserId: string,
    content: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      if (!this.apiKey) {
        return { success: false, error: 'Iagon API key not set' };
      }

      const response = await fetch('https://api.iagon.com/v1/social/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          fromUserId,
          toUserId,
          content,
        }),
      });

      if (!response.ok) {
        return { success: false, error: 'Failed to send message' };
      }

      const data = await response.json();
      return { success: true, messageId: data.messageId };
    } catch (error) {
      console.error('Error sending Iagon message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send message',
      };
    }
  }

  /**
   * Get feed posts
   */
  async getFeed(userId: string, limit: number = 20): Promise<IagonFeedPost[]> {
    try {
      if (!this.apiKey) {
        throw new Error('Iagon API key not set');
      }

      const response = await fetch(
        `https://api.iagon.com/v1/social/feed?userId=${userId}&limit=${limit}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch feed');
      }

      const data = await response.json();
      return data.posts.map((post: any) => ({
        ...post,
        timestamp: new Date(post.timestamp),
      }));
    } catch (error) {
      console.error('Error fetching Iagon feed:', error);
      return [];
    }
  }

  /**
   * Create feed post
   */
  async createPost(
    userId: string,
    content: string
  ): Promise<{ success: boolean; postId?: string; error?: string }> {
    try {
      if (!this.apiKey) {
        return { success: false, error: 'Iagon API key not set' };
      }

      const response = await fetch('https://api.iagon.com/v1/social/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          userId,
          content,
        }),
      });

      if (!response.ok) {
        return { success: false, error: 'Failed to create post' };
      }

      const data = await response.json();
      return { success: true, postId: data.postId };
    } catch (error) {
      console.error('Error creating Iagon post:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create post',
      };
    }
  }
}

