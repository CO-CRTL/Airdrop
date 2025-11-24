/**
 * Discord Stream Service
 * Discord live streaming integration
 * People view in server and access from live/watch/feed screens
 * Can do this on Creative page and invite people to canvas
 */

export interface DiscordStreamSession {
  streamId: string;
  userId: string;
  discordChannelId: string;
  discordServerId: string;
  participants: string[]; // User IDs
  canvasInvite?: string; // Creative canvas invite
  accessibleFrom: ('live' | 'watch' | 'feed')[];
  isActive: boolean;
  createdAt: Date;
  title?: string;
  description?: string;
}

export interface CanvasInvite {
  inviteCode: string;
  canvasId: string;
  createdBy: string;
  expiresAt?: Date;
  maxParticipants?: number;
}

class DiscordStreamService {
  private static instance: DiscordStreamService;
  private streams: Map<string, DiscordStreamSession> = new Map(); // streamId -> Session
  private canvasInvites: Map<string, CanvasInvite> = new Map(); // inviteCode -> Invite

  private constructor() {}

  public static getInstance(): DiscordStreamService {
    if (!DiscordStreamService.instance) {
      DiscordStreamService.instance = new DiscordStreamService();
    }
    return DiscordStreamService.instance;
  }

  /**
   * Create Discord stream session
   */
  public async createStreamSession(params: {
    userId: string;
    discordServerId?: string;
    accessibleFrom: ('live' | 'watch' | 'feed')[];
    canvasInvite?: boolean;
    title?: string;
    description?: string;
  }): Promise<DiscordStreamSession> {
    const streamId = `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      // Get or create Discord server/channel
      const DiscordService = (await import('./DiscordService')).default;
      const discordService = DiscordService;
      
      // Get user's Discord servers
      let discordServerId = params.discordServerId;
      if (!discordServerId) {
        // Use default server or create one
        discordServerId = 'default_server'; // Would get from DiscordService
      }
      
      // Create Discord channel for streaming
      const channelId = await this.createDiscordChannel(discordServerId, streamId, params.title);
      
      const session: DiscordStreamSession = {
        streamId,
        userId: params.userId,
        discordChannelId: channelId,
        discordServerId,
        participants: [params.userId],
        accessibleFrom: params.accessibleFrom,
        isActive: true,
        createdAt: new Date(),
        title: params.title,
        description: params.description,
      };
      
      // Create canvas invite if requested
      if (params.canvasInvite) {
        const CreativeCanvasInviteService = (await import('./CreativeCanvasInviteService')).default;
        const invite = await CreativeCanvasInviteService.createCanvasInvite(params.userId);
        session.canvasInvite = invite.inviteCode;
      }
      
      this.streams.set(streamId, session);
      
      // Integrate with CrossScreenLivestreamService
      try {
        const CrossScreenLivestreamService = (await import('./CrossScreenLivestreamService')).default;
        await CrossScreenLivestreamService.startCrossScreenStream(params.userId, {
          title: params.title || 'Discord Stream',
          description: params.description || 'Live stream via Discord',
          category: 'streaming',
          tags: ['discord'],
          screens: params.accessibleFrom,
        });
      } catch (error) {
        console.warn('Failed to start cross-screen stream:', error);
      }
      
      return session;
    } catch (error) {
      // Fallback if Discord integration fails
      const session: DiscordStreamSession = {
        streamId,
        userId: params.userId,
        discordChannelId: `channel_${streamId}`,
        discordServerId: params.discordServerId || 'default_server',
        participants: [params.userId],
        accessibleFrom: params.accessibleFrom,
        isActive: true,
        createdAt: new Date(),
        title: params.title,
        description: params.description,
      };
      
      this.streams.set(streamId, session);
      return session;
    }
  }

  /**
   * Create Discord channel (placeholder - would use Discord API)
   */
  private async createDiscordChannel(
    serverId: string,
    streamId: string,
    title?: string
  ): Promise<string> {
    // In production, this would use Discord API to create a channel
    // For now, return a placeholder channel ID
    return `channel_${serverId}_${streamId}`;
  }

  /**
   * Invite to canvas (Creative page)
   */
  public async inviteToCanvas(streamId: string, userIds: string[]): Promise<{ success: boolean; error?: string }> {
    const session = this.streams.get(streamId);
    if (!session) {
      return { success: false, error: 'Stream session not found' };
    }
    
    try {
      const CreativeCanvasInviteService = (await import('./CreativeCanvasInviteService')).default;
      const invite = await CreativeCanvasInviteService.createCanvasInvite(session.userId);
      
      session.canvasInvite = invite.inviteCode;
      session.participants.push(...userIds);
      this.streams.set(streamId, session);
      
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create canvas invite',
      };
    }
  }

  /**
   * Get streams accessible from specific screen
   */
  public async getStreamsForScreen(screen: 'live' | 'watch' | 'feed'): Promise<DiscordStreamSession[]> {
    return Array.from(this.streams.values()).filter(
      stream => stream.isActive && stream.accessibleFrom.includes(screen)
    );
  }

  /**
   * Get stream session
   */
  public getStream(streamId: string): DiscordStreamSession | null {
    return this.streams.get(streamId) || null;
  }

  /**
   * Join stream session
   */
  public async joinStream(streamId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    const session = this.streams.get(streamId);
    if (!session) {
      return { success: false, error: 'Stream not found' };
    }
    
    if (!session.participants.includes(userId)) {
      session.participants.push(userId);
      this.streams.set(streamId, session);
    }
    
    return { success: true };
  }

  /**
   * End stream session
   */
  public async endStream(streamId: string): Promise<{ success: boolean; error?: string }> {
    const session = this.streams.get(streamId);
    if (!session) {
      return { success: false, error: 'Stream not found' };
    }
    
    session.isActive = false;
    this.streams.set(streamId, session);
    
    return { success: true };
  }
}

export default DiscordStreamService.getInstance();

