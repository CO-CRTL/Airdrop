import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';

export interface SlackUser {
  id: string;
  name: string;
  email: string;
  team_id: string;
  team_name: string;
  profile_picture?: string;
  is_admin: boolean;
  is_owner: boolean;
}

export interface SlackChannel {
  id: string;
  name: string;
  is_private: boolean;
  is_member: boolean;
  is_archived: boolean;
  topic?: string;
  purpose?: string;
  members: string[];
  created: number;
}

export interface SlackMessage {
  id: string;
  channel: string;
  text: string;
  user: string;
  timestamp: string;
  thread_ts?: string;
  attachments?: any[];
  blocks?: any[];
}

export interface SlackWorkspace {
  id: string;
  name: string;
  domain: string;
  icon?: string;
  is_enterprise: boolean;
  plan: string;
}

class SlackService {
  private static instance: SlackService;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private user: SlackUser | null = null;
  private workspace: SlackWorkspace | null = null;
  private channels: SlackChannel[] = [];

  // Slack OAuth configuration
  private readonly CLIENT_ID = 'YOUR_SLACK_CLIENT_ID';
  private readonly CLIENT_SECRET = 'YOUR_SLACK_CLIENT_SECRET';
  private readonly REDIRECT_URI = 'YOUR_REDIRECT_URI';
  private readonly SCOPE = 'channels:read,chat:write,users:read,team:read,groups:read,im:read,mpim:read';

  private constructor() {}

  public static getInstance(): SlackService {
    if (!SlackService.instance) {
      SlackService.instance = new SlackService();
    }
    return SlackService.instance;
  }

  /**
   * Get Slack OAuth URL for authentication
   */
  public getOAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: this.CLIENT_ID,
      redirect_uri: this.REDIRECT_URI,
      scope: this.SCOPE,
      state: this.generateState(),
    });

    return `https://slack.com/oauth/v2/authorize?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  public async exchangeCodeForToken(code: string, state: string): Promise<boolean> {
    try {
      // Verify state parameter (CSRF protection)
      if (!this.verifyState(state)) {
        throw new Error('Invalid state parameter');
      }

      const response = await fetch('https://slack.com/api/oauth.v2.access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
          code: code,
          redirect_uri: this.REDIRECT_URI,
        }),
      });

      if (!response.ok) {
        throw new Error(`Token exchange failed: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Token exchange failed');
      }

      this.accessToken = data.access_token;
      this.refreshToken = data.refresh_token;

      // Load user and workspace data
      await this.loadUserData();
      await this.loadWorkspaceData();
      await this.loadChannels();

      return true;
    } catch (error) {
      console.error('Error exchanging code for token:', error);
      return false;
    }
  }

  /**
   * Load Slack user data
   */
  private async loadUserData(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://slack.com/api/users.identity', {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load user data: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to load user data');
      }

      this.user = {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        team_id: data.team.id,
        team_name: data.team.name,
        profile_picture: data.user.image_512,
        is_admin: data.user.is_admin || false,
        is_owner: data.user.is_owner || false,
      };
    } catch (error) {
      console.error('Error loading Slack user data:', error);
    }
  }

  /**
   * Load workspace data
   */
  private async loadWorkspaceData(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://slack.com/api/team.info', {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load workspace data: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to load workspace data');
      }

      this.workspace = {
        id: data.team.id,
        name: data.team.name,
        domain: data.team.domain,
        icon: data.team.icon?.image_132,
        is_enterprise: data.team.is_enterprise || false,
        plan: data.team.plan || 'free',
      };
    } catch (error) {
      console.error('Error loading workspace data:', error);
    }
  }

  /**
   * Load user's Slack channels
   */
  private async loadChannels(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://slack.com/api/conversations.list', {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load channels: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to load channels');
      }

      this.channels = data.channels?.map((channel: any) => ({
        id: channel.id,
        name: channel.name,
        is_private: channel.is_private || false,
        is_member: channel.is_member || false,
        is_archived: channel.is_archived || false,
        topic: channel.topic?.value,
        purpose: channel.purpose?.value,
        members: channel.members || [],
        created: channel.created,
      })) || [];
    } catch (error) {
      console.error('Error loading Slack channels:', error);
      this.channels = [];
    }
  }

  /**
   * Send a message to a Slack channel
   */
  public async sendMessage(channelId: string, text: string, blocks?: any[]): Promise<boolean> {
    if (!this.accessToken) return false;

    try {
      const response = await fetch('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channel: channelId,
          text: text,
          blocks: blocks,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error sending Slack message:', error);
      return false;
    }
  }

  /**
   * Send a rich message with blocks
   */
  public async sendRichMessage(channelId: string, blocks: any[]): Promise<boolean> {
    if (!this.accessToken) return false;

    try {
      const response = await fetch('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channel: channelId,
          blocks: blocks,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to send rich message: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error sending rich Slack message:', error);
      return false;
    }
  }

  /**
   * Create a channel
   */
  public async createChannel(name: string, isPrivate: boolean = false): Promise<SlackChannel | null> {
    if (!this.accessToken) return null;

    try {
      const response = await fetch('https://slack.com/api/conversations.create', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name,
          is_private: isPrivate,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create channel: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to create channel');
      }

      const channel: SlackChannel = {
        id: data.channel.id,
        name: data.channel.name,
        is_private: data.channel.is_private,
        is_member: data.channel.is_member,
        is_archived: data.channel.is_archived,
        topic: data.channel.topic?.value,
        purpose: data.channel.purpose?.value,
        members: data.channel.members || [],
        created: data.channel.created,
      };

      this.channels.push(channel);
      return channel;
    } catch (error) {
      console.error('Error creating Slack channel:', error);
      return null;
    }
  }

  /**
   * Join a channel
   */
  public async joinChannel(channelId: string): Promise<boolean> {
    if (!this.accessToken) return false;

    try {
      const response = await fetch('https://slack.com/api/conversations.join', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channel: channelId,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to join channel: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error joining Slack channel:', error);
      return false;
    }
  }

  /**
   * Get channel information
   */
  public async getChannelInfo(channelId: string): Promise<SlackChannel | null> {
    if (!this.accessToken) return null;

    try {
      const response = await fetch(`https://slack.com/api/conversations.info?channel=${channelId}`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get channel info: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to get channel info');
      }

      return {
        id: data.channel.id,
        name: data.channel.name,
        is_private: data.channel.is_private,
        is_member: data.channel.is_member,
        is_archived: data.channel.is_archived,
        topic: data.channel.topic?.value,
        purpose: data.channel.purpose?.value,
        members: data.channel.members || [],
        created: data.channel.created,
      };
    } catch (error) {
      console.error('Error getting Slack channel info:', error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  public isAuthenticated(): boolean {
    return this.accessToken !== null && this.user !== null;
  }

  /**
   * Get current Slack user
   */
  public getCurrentUser(): SlackUser | null {
    return this.user;
  }

  /**
   * Get current workspace
   */
  public getCurrentWorkspace(): SlackWorkspace | null {
    return this.workspace;
  }

  /**
   * Get user's Slack channels
   */
  public getUserChannels(): SlackChannel[] {
    return this.channels;
  }

  /**
   * Get channel by ID
   */
  public getChannelById(channelId: string): SlackChannel | null {
    return this.channels.find(channel => channel.id === channelId) || null;
  }

  /**
   * Disconnect Slack account
   */
  public async disconnect(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
    this.user = null;
    this.workspace = null;
    this.channels = [];

    // TODO: Revoke token on Slack's side
  }

  /**
   * Generate random state for CSRF protection
   */
  private generateState(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Verify state parameter (simplified - in production, store in secure storage)
   */
  private verifyState(state: string): boolean {
    // In production, you would store the state in secure storage
    // and verify it matches what was sent
    return state.length > 0;
  }

  /**
   * Create a share message block for your app
   */
  public createAppShareBlock(appName: string, description: string, downloadUrl: string): any[] {
    return [
      {
        "type": "header",
        "text": {
          "type": "plain_text",
          "text": `🚀 ${appName}`
        }
      },
      {
        "type": "section",
        "text": {
          "type": "mrkdwn",
          "text": description
        }
      },
      {
        "type": "actions",
        "elements": [
          {
            "type": "button",
            "text": {
              "type": "plain_text",
              "text": "Download Now"
            },
            "url": downloadUrl,
            "style": "primary"
          },
          {
            "type": "button",
            "text": {
              "type": "plain_text",
              "text": "Learn More"
            },
            "url": "https://yourapp.com"
          }
        ]
      }
    ];
  }

  /**
   * Share app to a Slack channel
   */
  public async shareAppToChannel(channelId: string, appName: string, description: string, downloadUrl: string): Promise<boolean> {
    const blocks = this.createAppShareBlock(appName, description, downloadUrl);
    return await this.sendRichMessage(channelId, blocks);
  }

  /**
   * Get verification status for multiple channels
   */
  public async getVerificationStatus(channelIds: string[]): Promise<{ [key: string]: boolean }> {
    const status: { [key: string]: boolean } = {};
    
    for (const channelId of channelIds) {
      const channel = await this.getChannelInfo(channelId);
      status[channelId] = channel?.is_member || false;
    }
    
    return status;
  }
}

export default SlackService.getInstance();
