/**
 * Multiplayer App Service
 * View multiplayer apps, see screens playing, go live on all accounts
 */

export interface MultiplayerApp {
  id: string;
  name: string;
  description: string;
  category: string;
  maxPlayers?: number;
  isActive: boolean;
}

export interface MultiplayerAppSession {
  appId: string;
  appName: string;
  participants: Array<{
    userId: string;
    walletAddress: string;
    screenShareUrl?: string;
    isLive: boolean;
    platforms: string[]; // Discord, Twitch, YouTube, etc.
  }>;
  groupStreamId?: string;
  discordChannelId?: string;
  isGroupLive: boolean;
  createdAt: Date;
}

class MultiplayerAppService {
  private static instance: MultiplayerAppService;
  private apps: Map<string, MultiplayerApp> = new Map();
  private sessions: Map<string, MultiplayerAppSession> = new Map(); // sessionId -> Session

  private constructor() {
    this.initializeApps();
  }

  public static getInstance(): MultiplayerAppService {
    if (!MultiplayerAppService.instance) {
      MultiplayerAppService.instance = new MultiplayerAppService();
    }
    return MultiplayerAppService.instance;
  }

  /**
   * Initialize available apps
   */
  private initializeApps(): void {
    const defaultApps: MultiplayerApp[] = [
      { id: 'collaborative-editor', name: 'Collaborative Editor', description: 'Real-time collaborative editing', category: 'productivity', maxPlayers: 50 },
      { id: 'multiplayer-game', name: 'Multiplayer Game', description: 'Play together', category: 'gaming', maxPlayers: 10 },
      { id: 'virtual-space', name: 'Virtual Space', description: 'Shared virtual environment', category: 'social', maxPlayers: 100 },
    ];
    
    defaultApps.forEach(app => {
      this.apps.set(app.id, app);
    });
  }

  /**
   * Get app by name or ID
   */
  public async getApp(nameOrId: string): Promise<MultiplayerApp | null> {
    // Try by ID first
    let app = this.apps.get(nameOrId);
    
    // Try by name
    if (!app) {
      app = Array.from(this.apps.values()).find(
        a => a.name.toLowerCase() === nameOrId.toLowerCase()
      ) || null;
    }
    
    return app;
  }

  /**
   * Create multiplayer app session
   */
  public async createSession(
    appId: string,
    userId: string,
    walletAddress: string
  ): Promise<MultiplayerAppSession> {
    const app = this.apps.get(appId);
    if (!app) {
      throw new Error('App not found');
    }
    
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const session: MultiplayerAppSession = {
      appId,
      appName: app.name,
      participants: [{
        userId,
        walletAddress,
        isLive: false,
        platforms: [],
      }],
      isGroupLive: false,
      createdAt: new Date(),
    };
    
    this.sessions.set(sessionId, session);
    
    return session;
  }

  /**
   * Join app session
   */
  public async joinSession(
    sessionId: string,
    userId: string,
    walletAddress: string
  ): Promise<{ success: boolean; error?: string }> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return { success: false, error: 'Session not found' };
    }
    
    const app = this.apps.get(session.appId);
    if (app?.maxPlayers && session.participants.length >= app.maxPlayers) {
      return { success: false, error: 'Session is full' };
    }
    
    session.participants.push({
      userId,
      walletAddress,
      isLive: false,
      platforms: [],
    });
    
    this.sessions.set(sessionId, session);
    
    return { success: true };
  }

  /**
   * Go live on all accounts
   */
  public async goLiveOnAllAccounts(
    sessionId: string,
    userId: string,
    platforms: string[]
  ): Promise<{ success: boolean; error?: string }> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return { success: false, error: 'Session not found' };
    }
    
    const participant = session.participants.find(p => p.userId === userId);
    if (!participant) {
      return { success: false, error: 'Not a participant' };
    }
    
    participant.isLive = true;
    participant.platforms = platforms;
    
    // If all participants are live, create group stream
    if (session.participants.every(p => p.isLive)) {
      session.isGroupLive = true;
      
      // Create Discord channel for group stream
      try {
        const DiscordStreamService = (await import('./DiscordStreamService')).default;
        const streamSession = await DiscordStreamService.createStreamSession({
          userId,
          accessibleFrom: ['live', 'watch', 'feed'],
          title: `${session.appName} - Group Stream`,
        });
        session.groupStreamId = streamSession.streamId;
        session.discordChannelId = streamSession.discordChannelId;
      } catch (error) {
        console.warn('Failed to create group stream:', error);
      }
    }
    
    this.sessions.set(sessionId, session);
    
    return { success: true };
  }

  /**
   * Get session
   */
  public getSession(sessionId: string): MultiplayerAppSession | null {
    return this.sessions.get(sessionId) || null;
  }
}

export default MultiplayerAppService.getInstance();

