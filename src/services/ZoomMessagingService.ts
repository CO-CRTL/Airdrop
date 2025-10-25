import Constants from 'expo-constants';

export interface ZoomMessage {
  id: string;
  content: string;
  sender: {
    id: string;
    name: string;
    email: string;
  };
  timestamp: string;
  channelId: string;
  channelName: string;
  isDirectMessage: boolean;
  attachments?: Array<{
    id: string;
    name: string;
    size: number;
    type: string;
    url: string;
  }>;
  reactions?: Array<{
    emoji: string;
    count: number;
    users: string[];
  }>;
}

export interface ZoomChannel {
  id: string;
  name: string;
  type: 'public' | 'private' | 'direct';
  description?: string;
  memberCount: number;
  isMember: boolean;
  lastActivity?: string;
}

export interface ZoomUser {
  id: string;
  name: string;
  email: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  avatar?: string;
  title?: string;
  department?: string;
}

export default class ZoomMessagingService {
  private static instance: ZoomMessagingService;
  private accessToken: string | null = null;

  private constructor() {}

  public static getInstance(): ZoomMessagingService {
    if (!ZoomMessagingService.instance) {
      ZoomMessagingService.instance = new ZoomMessagingService();
    }
    return ZoomMessagingService.instance;
  }

  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get user's channels
   */
  async getChannels(): Promise<ZoomChannel[]> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch('https://api.zoom.us/v2/chat/users/me/channels', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Zoom channels: ${response.statusText}`);
      }

      const data = await response.json();
      return data.channels || [];
    } catch (error) {
      console.error('Error fetching Zoom channels:', error);
      throw error;
    }
  }

  /**
   * Get messages from a channel
   */
  async getChannelMessages(channelId: string, limit: number = 50, before?: string): Promise<ZoomMessage[]> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      let url = `https://api.zoom.us/v2/chat/channels/${channelId}/messages?page_size=${limit}`;
      if (before) {
        url += `&before=${before}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Zoom messages: ${response.statusText}`);
      }

      const data = await response.json();
      return data.messages || [];
    } catch (error) {
      console.error('Error fetching Zoom messages:', error);
      throw error;
    }
  }

  /**
   * Send a message to a channel
   */
  async sendMessage(channelId: string, content: string, replyTo?: string): Promise<ZoomMessage> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const messageData: any = {
        message: content,
        to_channel: channelId
      };

      if (replyTo) {
        messageData.reply_main_message_id = replyTo;
      }

      const response = await fetch('https://api.zoom.us/v2/chat/users/me/messages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(messageData)
      });

      if (!response.ok) {
        throw new Error(`Failed to send Zoom message: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error sending Zoom message:', error);
      throw error;
    }
  }

  /**
   * Send a direct message
   */
  async sendDirectMessage(userId: string, content: string): Promise<ZoomMessage> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch('https://api.zoom.us/v2/chat/users/me/messages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: content,
          to_contact: userId
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to send Zoom direct message: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error sending Zoom direct message:', error);
      throw error;
    }
  }

  /**
   * Get users in a channel
   */
  async getChannelMembers(channelId: string): Promise<ZoomUser[]> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch(`https://api.zoom.us/v2/chat/channels/${channelId}/members`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Zoom channel members: ${response.statusText}`);
      }

      const data = await response.json();
      return data.members || [];
    } catch (error) {
      console.error('Error fetching Zoom channel members:', error);
      throw error;
    }
  }

  /**
   * Search messages
   */
  async searchMessages(query: string, channelId?: string): Promise<ZoomMessage[]> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      let url = `https://api.zoom.us/v2/chat/users/me/messages/search?search_key=${encodeURIComponent(query)}`;
      if (channelId) {
        url += `&to_channel=${channelId}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to search Zoom messages: ${response.statusText}`);
      }

      const data = await response.json();
      return data.messages || [];
    } catch (error) {
      console.error('Error searching Zoom messages:', error);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<ZoomUser> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch('https://api.zoom.us/v2/users/me', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get Zoom user info: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Zoom user info:', error);
      throw error;
    }
  }

  /**
   * Create a new channel
   */
  async createChannel(name: string, type: 'public' | 'private', description?: string): Promise<ZoomChannel> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch('https://api.zoom.us/v2/chat/users/me/channels', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name,
          type,
          description
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to create Zoom channel: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating Zoom channel:', error);
      throw error;
    }
  }

  /**
   * Join a channel
   */
  async joinChannel(channelId: string): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch(`https://api.zoom.us/v2/chat/channels/${channelId}/members/me`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to join Zoom channel: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error joining Zoom channel:', error);
      throw error;
    }
  }
}
