export interface DiscordServer {
  id: string;
  name: string;
  ownerId: string;
  isBotJoined: boolean;
  permissions: string[];
  channels: DiscordChannel[];
}

export interface DiscordChannel {
  id: string;
  name: string;
  type: 'text' | 'voice' | 'category';
  parentId?: string;
  permissions: string[];
}

export interface DiscordInvite {
  id: string;
  serverId: string;
  serverName: string;
  inviterId: string;
  expiresAt: string;
  isAccepted: boolean;
  acceptedAt?: string;
}

export interface DiscordStreamChannel {
  id: string;
  streamId: string;
  serverId: string;
  channelName: string;
  isActive: boolean;
  createdAt: string;
}

class DiscordBotService {
  private static instance: DiscordBotService;
  
  private readonly BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
  private readonly BOT_CLIENT_ID = process.env.DISCORD_BOT_CLIENT_ID;
  private readonly BOT_PERMISSIONS = [
    'MANAGE_CHANNELS',
    'SEND_MESSAGES',
    'EMBED_LINKS',
    'ATTACH_FILES',
    'READ_MESSAGE_HISTORY',
    'ADD_REACTIONS'
  ];
  
  private constructor() {}

  public static getInstance(): DiscordBotService {
    if (!DiscordBotService.instance) {
      DiscordBotService.instance = new DiscordBotService();
    }
    return DiscordBotService.instance;
  }

  /**
   * Generate bot invite URL
   */
  public generateBotInviteUrl(): string {
    const permissions = this.BOT_PERMISSIONS.join('%20');
    return `https://discord.com/api/oauth2/authorize?client_id=${this.BOT_CLIENT_ID}&permissions=${permissions}&scope=bot`;
  }

  /**
   * Handle bot join to server
   */
  public async handleBotJoin(
    serverId: string,
    serverName: string,
    ownerId: string
  ): Promise<{
    success: boolean;
    server?: DiscordServer;
    error?: string;
  }> {
    try {
      const server: DiscordServer = {
        id: serverId,
        name: serverName,
        ownerId,
        isBotJoined: true,
        permissions: this.BOT_PERMISSIONS,
        channels: []
      };

      // Store server info
      await this.storeServer(server);

      // Send welcome message to server owner
      await this.sendWelcomeMessage(serverId, ownerId);

      return {
        success: true,
        server
      };
    } catch (error) {
      console.error('Error handling bot join:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to join server'
      };
    }
  }

  /**
   * Request stream channel creation
   */
  public async requestStreamChannel(
    userId: string,
    streamId: string,
    streamTitle: string
  ): Promise<{
    success: boolean;
    invite?: DiscordInvite;
    error?: string;
  }> {
    try {
      // Get user's joined servers
      const userServers = await this.getUserServers(userId);
      
      if (userServers.length === 0) {
        return {
          success: false,
          error: 'No Discord servers found. Please invite the bot to a server first.'
        };
      }

      // Create invite for stream channel creation
      const inviteId = `invite_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour expiry

      const invite: DiscordInvite = {
        id: inviteId,
        serverId: userServers[0].id, // Use first server for now
        serverName: userServers[0].name,
        inviterId: userId,
        expiresAt: expiresAt.toISOString(),
        isAccepted: false
      };

      // Store invite
      await this.storeInvite(invite);

      // Send DM to user with server selection
      await this.sendStreamChannelRequest(userId, invite, userServers);

      return {
        success: true,
        invite
      };
    } catch (error) {
      console.error('Error requesting stream channel:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to request stream channel'
      };
    }
  }

  /**
   * Create stream channel after user confirms
   */
  public async createStreamChannel(
    inviteId: string,
    userId: string,
    serverId: string,
    streamTitle: string
  ): Promise<{
    success: boolean;
    channel?: DiscordStreamChannel;
    error?: string;
  }> {
    try {
      const invite = await this.getInvite(inviteId);
      if (!invite) {
        return {
          success: false,
          error: 'Invite not found'
        };
      }

      if (invite.inviterId !== userId) {
        return {
          success: false,
          error: 'Unauthorized to create channel'
        };
      }

      if (new Date() > new Date(invite.expiresAt)) {
        return {
          success: false,
          error: 'Invite has expired'
        };
      }

      // Create channel in Discord
      const channelName = `stream-${streamTitle.toLowerCase().replace(/\s+/g, '-').substring(0, 20)}`;
      const channel = await this.createDiscordChannel(serverId, channelName);

      if (!channel) {
        return {
          success: false,
          error: 'Failed to create Discord channel'
        };
      }

      const streamChannel: DiscordStreamChannel = {
        id: channel.id,
        streamId: inviteId, // Using inviteId as streamId for now
        serverId,
        channelName: channel.name,
        isActive: true,
        createdAt: new Date().toISOString()
      };

      // Store stream channel
      await this.storeStreamChannel(streamChannel);

      // Mark invite as accepted
      await this.updateInvite(inviteId, {
        isAccepted: true,
        acceptedAt: new Date().toISOString()
      });

      return {
        success: true,
        channel: streamChannel
      };
    } catch (error) {
      console.error('Error creating stream channel:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create stream channel'
      };
    }
  }

  /**
   * Send message to stream channel
   */
  public async sendStreamMessage(
    streamId: string,
    message: string,
    username: string,
    isModerator: boolean = false
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const streamChannel = await this.getStreamChannel(streamId);
      if (!streamChannel) {
        return {
          success: false,
          error: 'Stream channel not found'
        };
      }

      // Send message to Discord channel
      await this.sendDiscordMessage(streamChannel.id, message, username, isModerator);

      return {
        success: true
      };
    } catch (error) {
      console.error('Error sending stream message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send message'
      };
    }
  }

  /**
   * Archive stream channel
   */
  public async archiveStreamChannel(streamId: string): Promise<void> {
    try {
      const streamChannel = await this.getStreamChannel(streamId);
      if (!streamChannel) return;

      // Archive Discord channel
      await this.archiveDiscordChannel(streamChannel.id);

      // Mark as inactive
      await this.updateStreamChannel(streamId, {
        isActive: false
      });
    } catch (error) {
      console.error('Error archiving stream channel:', error);
    }
  }

  /**
   * Get user's Discord servers
   */
  public async getUserServers(userId: string): Promise<DiscordServer[]> {
    try {
      // This would query the database for user's servers
      return [];
    } catch (error) {
      console.error('Error getting user servers:', error);
      return [];
    }
  }

  // Helper methods (placeholders)
  private async storeServer(server: DiscordServer): Promise<void> {
    console.log('Storing Discord server:', server);
  }

  private async sendWelcomeMessage(serverId: string, ownerId: string): Promise<void> {
    console.log('Sending welcome message to server:', serverId, 'owner:', ownerId);
  }

  private async storeInvite(invite: DiscordInvite): Promise<void> {
    console.log('Storing Discord invite:', invite);
  }

  private async getInvite(inviteId: string): Promise<DiscordInvite | null> {
    console.log('Getting Discord invite:', inviteId);
    return null;
  }

  private async updateInvite(inviteId: string, updates: Partial<DiscordInvite>): Promise<void> {
    console.log('Updating Discord invite:', inviteId, updates);
  }

  private async sendStreamChannelRequest(userId: string, invite: DiscordInvite, servers: DiscordServer[]): Promise<void> {
    console.log('Sending stream channel request to user:', userId, invite, servers);
  }

  private async createDiscordChannel(serverId: string, channelName: string): Promise<{id: string, name: string} | null> {
    console.log('Creating Discord channel:', serverId, channelName);
    return {
      id: `channel_${Date.now()}`,
      name: channelName
    };
  }

  private async storeStreamChannel(channel: DiscordStreamChannel): Promise<void> {
    console.log('Storing stream channel:', channel);
  }

  private async getStreamChannel(streamId: string): Promise<DiscordStreamChannel | null> {
    console.log('Getting stream channel:', streamId);
    return null;
  }

  private async updateStreamChannel(streamId: string, updates: Partial<DiscordStreamChannel>): Promise<void> {
    console.log('Updating stream channel:', streamId, updates);
  }

  private async sendDiscordMessage(channelId: string, message: string, username: string, isModerator: boolean): Promise<void> {
    console.log('Sending Discord message:', channelId, message, username, isModerator);
  }

  private async archiveDiscordChannel(channelId: string): Promise<void> {
    console.log('Archiving Discord channel:', channelId);
  }
}

export default DiscordBotService;
