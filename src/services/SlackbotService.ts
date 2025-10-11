import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';

export interface SlackUser {
  id: string;
  name: string;
  real_name: string;
  email?: string;
  image_24?: string;
  image_32?: string;
  image_48?: string;
  image_72?: string;
  image_192?: string;
  image_512?: string;
  team_id: string;
  is_admin: boolean;
  is_owner: boolean;
  is_primary_owner: boolean;
  is_restricted: boolean;
  is_ultra_restricted: boolean;
  is_bot: boolean;
  updated: number;
  has_2fa: boolean;
  locale: string;
}

export interface SlackTeam {
  id: string;
  name: string;
  domain: string;
  email_domain: string;
  icon: {
    image_34?: string;
    image_44?: string;
    image_68?: string;
    image_88?: string;
    image_102?: string;
    image_132?: string;
    image_230?: string;
    image_default: boolean;
  };
  enterprise_id?: string;
  enterprise_name?: string;
  is_verified: boolean;
  url: string;
}

export interface SlackChannel {
  id: string;
  name: string;
  is_channel: boolean;
  is_group: boolean;
  is_im: boolean;
  is_mpim: boolean;
  is_private: boolean;
  is_archived: boolean;
  is_general: boolean;
  is_member: boolean;
  is_muted: boolean;
  is_pending_ext_shared: boolean;
  pending_shared: string[];
  is_read_only: boolean;
  is_thread_only: boolean;
  is_non_threadable: boolean;
  conversation_host_id: string;
  created: number;
  creator: string;
  is_shared: boolean;
  is_org_shared: boolean;
  shared_team_ids: string[];
  pending_connected_team_ids: string[];
  is_pending_ext_shared: boolean;
  is_ext_shared: boolean;
  is_global_shared: boolean;
  is_org_default: boolean;
  is_org_mandatory: boolean;
  is_org_shared: boolean;
  is_frozen: boolean;
  internal_team_ids: string[];
  previous_names: string[];
  priority: number;
  topic: {
    value: string;
    creator: string;
    last_set: number;
  };
  purpose: {
    value: string;
    creator: string;
    last_set: number;
  };
  num_members: number;
}

export interface SlackMessage {
  type: string;
  subtype?: string;
  text: string;
  user: string;
  ts: string;
  thread_ts?: string;
  reply_count?: number;
  reply_users?: string[];
  reply_users_count?: number;
  latest_reply?: string;
  subscribed?: boolean;
  last_read?: string;
  parent_user_id?: string;
  bot_id?: string;
  attachments?: any[];
  blocks?: any[];
  files?: any[];
  reactions?: any[];
  edited?: {
    user: string;
    ts: string;
  };
}

export interface SlackBotConfig {
  botToken: string;
  appToken?: string;
  signingSecret: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string[];
}

class SlackbotService {
  private static instance: SlackbotService;
  private accessToken: string | null = null;
  private botToken: string | null = null;
  private user: SlackUser | null = null;
  private team: SlackTeam | null = null;
  private channels: SlackChannel[] = [];
  private isConnected: boolean = false;

  // Slack OAuth configuration
  private readonly CLIENT_ID = Constants.expoConfig?.extra?.SLACK_CLIENT_ID;
  private readonly CLIENT_SECRET = Constants.expoConfig?.extra?.SLACK_CLIENT_SECRET;
  private readonly REDIRECT_URI = Constants.expoConfig?.extra?.SLACK_REDIRECT_URI || 'https://yourapp.com/auth/slack/callback';
  private readonly SCOPE = 'channels:read,groups:read,im:read,mpim:read,users:read,chat:write,bot,commands,files:read,files:write,reactions:read,reactions:write,reminders:read,reminders:write,team:read,usergroups:read,usergroups:write';

  private constructor() {}

  public static getInstance(): SlackbotService {
    if (!SlackbotService.instance) {
      SlackbotService.instance = new SlackbotService();
    }
    return SlackbotService.instance;
  }

  /**
   * Get Slack OAuth URL for authentication
   */
  public getOAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: this.CLIENT_ID || '',
      scope: this.SCOPE,
      redirect_uri: this.REDIRECT_URI,
      response_type: 'code',
      state: this.generateState(),
    });

    return `https://slack.com/oauth/v2/authorize?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  public async exchangeCodeForToken(code: string, state: string): Promise<boolean> {
    try {
      if (!this.CLIENT_ID || !this.CLIENT_SECRET) {
        throw new Error('Slack credentials not configured');
      }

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
      this.botToken = data.bot_user_o_auth_access_token;

      // Load user and team data
      await this.loadUserData();
      await this.loadTeamData();
      await this.loadChannels();

      this.isConnected = true;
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
          'Authorization': `Bearer ${this.accessToken}`,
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
        real_name: data.user.real_name,
        email: data.user.email,
        image_24: data.user.image_24,
        image_32: data.user.image_32,
        image_48: data.user.image_48,
        image_72: data.user.image_72,
        image_192: data.user.image_192,
        image_512: data.user.image_512,
        team_id: data.team.id,
        is_admin: data.user.is_admin || false,
        is_owner: data.user.is_owner || false,
        is_primary_owner: data.user.is_primary_owner || false,
        is_restricted: data.user.is_restricted || false,
        is_ultra_restricted: data.user.is_ultra_restricted || false,
        is_bot: data.user.is_bot || false,
        updated: data.user.updated || 0,
        has_2fa: data.user.has_2fa || false,
        locale: data.user.locale || 'en',
      };
    } catch (error) {
      console.error('Error loading Slack user data:', error);
    }
  }

  /**
   * Load Slack team data
   */
  private async loadTeamData(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://slack.com/api/team.info', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load team data: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to load team data');
      }

      this.team = {
        id: data.team.id,
        name: data.team.name,
        domain: data.team.domain,
        email_domain: data.team.email_domain,
        icon: data.team.icon,
        enterprise_id: data.team.enterprise_id,
        enterprise_name: data.team.enterprise_name,
        is_verified: data.team.is_verified,
        url: data.team.url,
      };
    } catch (error) {
      console.error('Error loading Slack team data:', error);
    }
  }

  /**
   * Load Slack channels
   */
  private async loadChannels(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://slack.com/api/conversations.list', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load channels: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to load channels');
      }

      this.channels = data.channels.map((channel: any) => ({
        id: channel.id,
        name: channel.name,
        is_channel: channel.is_channel,
        is_group: channel.is_group,
        is_im: channel.is_im,
        is_mpim: channel.is_mpim,
        is_private: channel.is_private,
        is_archived: channel.is_archived,
        is_general: channel.is_general,
        is_member: channel.is_member,
        is_muted: channel.is_muted,
        is_pending_ext_shared: channel.is_pending_ext_shared,
        pending_shared: channel.pending_shared || [],
        is_read_only: channel.is_read_only,
        is_thread_only: channel.is_thread_only,
        is_non_threadable: channel.is_non_threadable,
        conversation_host_id: channel.conversation_host_id,
        created: channel.created,
        creator: channel.creator,
        is_shared: channel.is_shared,
        is_org_shared: channel.is_org_shared,
        shared_team_ids: channel.shared_team_ids || [],
        pending_connected_team_ids: channel.pending_connected_team_ids || [],
        is_pending_ext_shared: channel.is_pending_ext_shared,
        is_ext_shared: channel.is_ext_shared,
        is_global_shared: channel.is_global_shared,
        is_org_default: channel.is_org_default,
        is_org_mandatory: channel.is_org_mandatory,
        is_org_shared: channel.is_org_shared,
        is_frozen: channel.is_frozen,
        internal_team_ids: channel.internal_team_ids || [],
        previous_names: channel.previous_names || [],
        priority: channel.priority,
        topic: channel.topic,
        purpose: channel.purpose,
        num_members: channel.num_members,
      }));
    } catch (error) {
      console.error('Error loading Slack channels:', error);
      this.channels = [];
    }
  }

  /**
   * Send a message to a Slack channel
   */
  public async sendMessage(channelId: string, text: string, threadTs?: string): Promise<boolean> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const payload: any = {
        channel: channelId,
        text: text,
      };

      if (threadTs) {
        payload.thread_ts = threadTs;
      }

      const response = await fetch('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error sending message:', error);
      return false;
    }
  }

  /**
   * Get messages from a Slack channel
   */
  public async getMessages(channelId: string, limit: number = 100): Promise<SlackMessage[]> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch(`https://slack.com/api/conversations.history?channel=${channelId}&limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get messages: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to get messages');
      }

      return data.messages.map((message: any) => ({
        type: message.type,
        subtype: message.subtype,
        text: message.text,
        user: message.user,
        ts: message.ts,
        thread_ts: message.thread_ts,
        reply_count: message.reply_count,
        reply_users: message.reply_users,
        reply_users_count: message.reply_users_count,
        latest_reply: message.latest_reply,
        subscribed: message.subscribed,
        last_read: message.last_read,
        parent_user_id: message.parent_user_id,
        bot_id: message.bot_id,
        attachments: message.attachments,
        blocks: message.blocks,
        files: message.files,
        reactions: message.reactions,
        edited: message.edited,
      }));
    } catch (error) {
      console.error('Error getting messages:', error);
      return [];
    }
  }

  /**
   * Upload a file to Slack
   */
  public async uploadFile(channelId: string, file: any, title?: string, initialComment?: string): Promise<boolean> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const formData = new FormData();
      formData.append('channels', channelId);
      formData.append('file', file);
      
      if (title) formData.append('title', title);
      if (initialComment) formData.append('initial_comment', initialComment);

      const response = await fetch('https://slack.com/api/files.upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Failed to upload file: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error uploading file:', error);
      return false;
    }
  }

  /**
   * Add a reaction to a message
   */
  public async addReaction(channelId: string, timestamp: string, emoji: string): Promise<boolean> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const response = await fetch('https://slack.com/api/reactions.add', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          channel: channelId,
          timestamp: timestamp,
          name: emoji,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to add reaction: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error adding reaction:', error);
      return false;
    }
  }

  /**
   * Create a reminder
   */
  public async createReminder(text: string, time?: string, user?: string): Promise<boolean> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const payload: any = {
        text: text,
      };

      if (time) payload.time = time;
      if (user) payload.user = user;

      const response = await fetch('https://slack.com/api/reminders.add', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to create reminder: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error creating reminder:', error);
      return false;
    }
  }

  /**
   * Check if user is authenticated
   */
  public isAuthenticated(): boolean {
    return this.isConnected && this.accessToken !== null && this.user !== null;
  }

  /**
   * Get current Slack user
   */
  public getCurrentUser(): SlackUser | null {
    return this.user;
  }

  /**
   * Get current Slack team
   */
  public getCurrentTeam(): SlackTeam | null {
    return this.team;
  }

  /**
   * Get Slack channels
   */
  public getChannels(): SlackChannel[] {
    return this.channels;
  }

  /**
   * Get channel by ID
   */
  public getChannelById(channelId: string): SlackChannel | null {
    return this.channels.find(channel => channel.id === channelId) || null;
  }

  /**
   * Disconnect from Slack
   */
  public async disconnect(): Promise<void> {
    this.accessToken = null;
    this.botToken = null;
    this.user = null;
    this.team = null;
    this.channels = [];
    this.isConnected = false;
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
   * Send a rich message with blocks (similar to Discord embeds)
   */
  public async sendRichMessage(channelId: string, blocks: any[], text?: string): Promise<boolean> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const payload: any = {
        channel: channelId,
        blocks: blocks,
      };

      if (text) {
        payload.text = text;
      }

      const response = await fetch('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to send rich message: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error sending rich message:', error);
      return false;
    }
  }

  /**
   * Create a thread in a channel (similar to Discord threads)
   */
  public async createThread(channelId: string, message: string, threadTs: string): Promise<boolean> {
    return await this.sendMessage(channelId, message, threadTs);
  }

  /**
   * Get thread messages (similar to Discord thread history)
   */
  public async getThreadMessages(channelId: string, threadTs: string, limit: number = 100): Promise<SlackMessage[]> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch(`https://slack.com/api/conversations.replies?channel=${channelId}&ts=${threadTs}&limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get thread messages: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to get thread messages');
      }

      return data.messages.map((message: any) => ({
        type: message.type,
        subtype: message.subtype,
        text: message.text,
        user: message.user,
        ts: message.ts,
        thread_ts: message.thread_ts,
        reply_count: message.reply_count,
        reply_users: message.reply_users,
        reply_users_count: message.reply_users_count,
        latest_reply: message.latest_reply,
        subscribed: message.subscribed,
        last_read: message.last_read,
        parent_user_id: message.parent_user_id,
        bot_id: message.bot_id,
        attachments: message.attachments,
        blocks: message.blocks,
        files: message.files,
        reactions: message.reactions,
        edited: message.edited,
      }));
    } catch (error) {
      console.error('Error getting thread messages:', error);
      return [];
    }
  }

  /**
   * Start a direct message conversation (similar to Discord DMs)
   */
  public async startDirectMessage(userId: string): Promise<string | null> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const response = await fetch('https://slack.com/api/conversations.open', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          users: userId
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to start DM: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to start DM');
      }

      return data.channel.id;
    } catch (error) {
      console.error('Error starting DM:', error);
      return null;
    }
  }

  /**
   * Send a direct message (similar to Discord DM)
   */
  public async sendDirectMessage(userId: string, text: string): Promise<boolean> {
    const channelId = await this.startDirectMessage(userId);
    if (!channelId) {
      return false;
    }

    return await this.sendMessage(channelId, text);
  }

  /**
   * Create a user group (similar to Discord roles)
   */
  public async createUserGroup(name: string, description: string, userIds: string[]): Promise<string | null> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const response = await fetch('https://slack.com/api/usergroups.create', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name,
          description: description,
          handle: name.toLowerCase().replace(/\s+/g, '-'),
          include_count: true
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create user group: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to create user group');
      }

      // Add users to the group
      if (userIds.length > 0) {
        await this.updateUserGroup(data.usergroup.id, { users: userIds.join(',') });
      }

      return data.usergroup.id;
    } catch (error) {
      console.error('Error creating user group:', error);
      return null;
    }
  }

  /**
   * Update a user group
   */
  public async updateUserGroup(groupId: string, updates: any): Promise<boolean> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const response = await fetch('https://slack.com/api/usergroups.update', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          usergroup: groupId,
          ...updates
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update user group: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error updating user group:', error);
      return false;
    }
  }

  /**
   * Get user groups (similar to Discord roles)
   */
  public async getUserGroups(): Promise<any[]> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch('https://slack.com/api/usergroups.list', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get user groups: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.ok) {
        throw new Error(data.error || 'Failed to get user groups');
      }

      return data.usergroups;
    } catch (error) {
      console.error('Error getting user groups:', error);
      return [];
    }
  }

  /**
   * Set channel topic (similar to Discord channel topics)
   */
  public async setChannelTopic(channelId: string, topic: string): Promise<boolean> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const response = await fetch('https://slack.com/api/conversations.setTopic', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channel: channelId,
          topic: topic
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to set channel topic: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error setting channel topic:', error);
      return false;
    }
  }

  /**
   * Set channel purpose (similar to Discord channel descriptions)
   */
  public async setChannelPurpose(channelId: string, purpose: string): Promise<boolean> {
    if (!this.botToken) {
      throw new Error('Bot token not available');
    }

    try {
      const response = await fetch('https://slack.com/api/conversations.setPurpose', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channel: channelId,
          purpose: purpose
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to set channel purpose: ${response.statusText}`);
      }

      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Error setting channel purpose:', error);
      return false;
    }
  }

  /**
   * Get bot configuration
   */
  public getBotConfig(): SlackBotConfig | null {
    if (!this.CLIENT_ID || !this.CLIENT_SECRET) {
      return null;
    }

    return {
      botToken: this.botToken || '',
      clientId: this.CLIENT_ID,
      clientSecret: this.CLIENT_SECRET,
      redirectUri: this.REDIRECT_URI,
      scopes: this.SCOPE.split(','),
      signingSecret: Constants.expoConfig?.extra?.SLACK_SIGNING_SECRET || '',
    };
  }

  /**
   * Get workspace statistics (similar to Discord server stats)
   */
  public async getWorkspaceStats(): Promise<any> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const [teamInfo, usersList, channelsList] = await Promise.all([
        fetch('https://slack.com/api/team.info', {
          headers: { 'Authorization': `Bearer ${this.accessToken}` }
        }),
        fetch('https://slack.com/api/users.list', {
          headers: { 'Authorization': `Bearer ${this.accessToken}` }
        }),
        fetch('https://slack.com/api/conversations.list', {
          headers: { 'Authorization': `Bearer ${this.accessToken}` }
        })
      ]);

      const [teamData, usersData, channelsData] = await Promise.all([
        teamInfo.json(),
        usersList.json(),
        channelsList.json()
      ]);

      return {
        team: teamData.team,
        totalUsers: usersData.members?.length || 0,
        totalChannels: channelsData.channels?.length || 0,
        activeUsers: usersData.members?.filter((user: any) => !user.deleted && !user.is_bot).length || 0,
        botCount: usersData.members?.filter((user: any) => user.is_bot).length || 0
      };
    } catch (error) {
      console.error('Error getting workspace stats:', error);
      return null;
    }
  }
}

export default SlackbotService.getInstance();
