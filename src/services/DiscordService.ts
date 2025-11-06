import { Auth } from 'aws-amplify';
import Constants from 'expo-constants';

export interface DiscordUser {
  id: string;
  username: string;
  discriminator: string;
  avatar?: string;
  email?: string;
  verified: boolean;
}

export interface DiscordGuild {
  id: string;
  name: string;
  icon?: string;
  owner: boolean;
  permissions: string;
  features: string[];
}

export interface DiscordChannel {
  id: string;
  name: string;
  type: number; // 0 = text, 2 = voice, 4 = category
  guild_id: string;
  position: number;
  permission_overwrites: any[];
  topic?: string;
  nsfw: boolean;
  last_message_id?: string;
  parent_id?: string;
}

class DiscordService {
  private static instance: DiscordService;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private user: DiscordUser | null = null;
  private guilds: DiscordGuild[] = [];

  // Discord OAuth configuration
  private readonly CLIENT_ID: string;
  private readonly CLIENT_SECRET: string;
  private readonly REDIRECT_URI: string;
  private readonly SCOPE = 'identify email guilds';

  private constructor() {
    this.CLIENT_ID = Constants.expoConfig?.extra?.DISCORD_CLIENT_ID || process.env.DISCORD_CLIENT_ID || '';
    this.CLIENT_SECRET = Constants.expoConfig?.extra?.DISCORD_CLIENT_SECRET || process.env.DISCORD_CLIENT_SECRET || '';
    this.REDIRECT_URI = process.env.DISCORD_REDIRECT_URI || 
                       (typeof window !== 'undefined' ? `${window.location.origin}/auth/discord/callback` : '');
  }

  public static getInstance(): DiscordService {
    if (!DiscordService.instance) {
      DiscordService.instance = new DiscordService();
    }
    return DiscordService.instance;
  }

  /**
   * Get Discord OAuth URL for authentication
   */
  public getOAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: this.CLIENT_ID,
      redirect_uri: this.REDIRECT_URI,
      response_type: 'code',
      scope: this.SCOPE,
      state: this.generateState(), // CSRF protection
    });

    return `https://discord.com/api/oauth2/authorize?${params.toString()}`;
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

      const response = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: this.REDIRECT_URI,
        }),
      });

      if (!response.ok) {
        throw new Error(`Token exchange failed: ${response.statusText}`);
      }

      const data = await response.json();
      this.accessToken = data.access_token;
      this.refreshToken = data.refresh_token;

      // Load user data
      await this.loadUserData();
      await this.loadUserGuilds();

      return true;
    } catch (error) {
      console.error('Error exchanging code for token:', error);
      return false;
    }
  }

  /**
   * Load Discord user data
   */
  private async loadUserData(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://discord.com/api/users/@me', {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load user data: ${response.statusText}`);
      }

      const data = await response.json();
      this.user = {
        id: data.id,
        username: data.username,
        discriminator: data.discriminator,
        avatar: data.avatar,
        email: data.email,
        verified: data.verified,
      };
    } catch (error) {
      console.error('Error loading Discord user data:', error);
    }
  }

  /**
   * Load user's Discord guilds (servers)
   */
  private async loadUserGuilds(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://discord.com/api/users/@me/guilds', {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load guilds: ${response.statusText}`);
      }

      const data = await response.json();
      this.guilds = data.map((guild: any) => ({
        id: guild.id,
        name: guild.name,
        icon: guild.icon,
        owner: guild.owner,
        permissions: guild.permissions,
        features: guild.features || [],
      }));
    } catch (error) {
      console.error('Error loading Discord guilds:', error);
      this.guilds = [];
    }
  }

  /**
   * Get channels for a specific guild
   */
  public async getGuildChannels(guildId: string): Promise<DiscordChannel[]> {
    if (!this.accessToken) return [];

    try {
      const response = await fetch(`https://discord.com/api/guilds/${guildId}/channels`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load channels: ${response.statusText}`);
      }

      const data = await response.json();
      return data.map((channel: any) => ({
        id: channel.id,
        name: channel.name,
        type: channel.type,
        guild_id: channel.guild_id,
        position: channel.position,
        permission_overwrites: channel.permission_overwrites || [],
        topic: channel.topic,
        nsfw: channel.nsfw,
        last_message_id: channel.last_message_id,
        parent_id: channel.parent_id,
      }));
    } catch (error) {
      console.error('Error loading Discord channels:', error);
      return [];
    }
  }

  /**
   * Check if user is authenticated
   */
  public isAuthenticated(): boolean {
    return this.accessToken !== null && this.user !== null;
  }

  /**
   * Get current Discord user
   */
  public getCurrentUser(): DiscordUser | null {
    return this.user;
  }

  /**
   * Get user's Discord guilds
   */
  public getUserGuilds(): DiscordGuild[] {
    return this.guilds;
  }

  /**
   * Get guild by ID
   */
  public getGuildById(guildId: string): DiscordGuild | null {
    return this.guilds.find(guild => guild.id === guildId) || null;
  }

  /**
   * Generate invite link for a guild
   */
  public getGuildInviteLink(guildId: string): string {
    return `https://discord.gg/${guildId}`; // This would need to be replaced with actual invite links
  }

  /**
   * Disconnect Discord account
   */
  public async disconnect(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
    this.user = null;
    this.guilds = [];

    // TODO: Revoke token on Discord's side
    // This would require calling Discord's token revocation endpoint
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
   * Refresh access token if needed
   */
  public async refreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken) return false;

    try {
      const response = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
          grant_type: 'refresh_token',
          refresh_token: this.refreshToken,
        }),
      });

      if (!response.ok) {
        throw new Error(`Token refresh failed: ${response.statusText}`);
      }

      const data = await response.json();
      this.accessToken = data.access_token;
      this.refreshToken = data.refresh_token;

      return true;
    } catch (error) {
      console.error('Error refreshing access token:', error);
      return false;
    }
  }

  /**
   * Verify user has access to official token channel
   */
  public async verifyTokenChannelAccess(tokenSymbol: string): Promise<boolean> {
    try {
      if (!this.accessToken) return false;

      // Get user's guilds to check if they have access to official channels
      const guilds = await this.getUserGuilds();
      
      // Check if user is in the official server for this token
      const officialServerId = this.getOfficialServerId(tokenSymbol);
      if (!officialServerId) return false;

      const hasAccess = guilds.some(guild => guild.id === officialServerId);
      
      if (hasAccess) {
        // Record verification for analytics
        await this.recordTokenVerification(tokenSymbol, this.user?.id || '');
      }

      return hasAccess;
    } catch (error) {
      console.error('Error verifying token channel access:', error);
      return false;
    }
  }

  /**
   * Get official server ID for a token symbol
   */
  private getOfficialServerId(tokenSymbol: string): string | null {
    const officialServers: { [key: string]: string } = {
      'SNEK': 'snek-official',
      'ADA': 'cardano-official',
      'CO': 'coins-online',
      'FUN': 'fun-token'
    };
    return officialServers[tokenSymbol] || null;
  }

  /**
   * Record token verification for analytics
   */
  private async recordTokenVerification(tokenSymbol: string, userId: string): Promise<void> {
    try {
      // TODO: Implement verification recording to backend
      console.log(`User ${userId} verified for ${tokenSymbol} official channel`);
    } catch (error) {
      console.error('Error recording token verification:', error);
    }
  }

  /**
   * Get verification status for multiple tokens
   */
  public async getVerificationStatus(tokenSymbols: string[]): Promise<{ [key: string]: boolean }> {
    const status: { [key: string]: boolean } = {};
    
    for (const symbol of tokenSymbols) {
      status[symbol] = await this.verifyTokenChannelAccess(symbol);
    }
    
    return status;
  }

  /**
   * Join official token server
   */
  public async joinOfficialTokenServer(tokenSymbol: string): Promise<boolean> {
    try {
      const serverId = this.getOfficialServerId(tokenSymbol);
      if (!serverId) return false;

      // Generate invite link for the official server
      const inviteLink = this.generateInviteLink(serverId);
      
      // TODO: Open invite link in browser
      console.log(`Opening invite link for ${tokenSymbol}: ${inviteLink}`);
      
      return true;
    } catch (error) {
      console.error('Error joining official token server:', error);
      return false;
    }
  }

  /**
   * Generate invite link for a server
   */
  private generateInviteLink(serverId: string): string {
    const inviteCodes: { [key: string]: string } = {
      'snek-official': 'snek123',
      'cardano-official': 'cardano456',
      'coins-online': 'coins789',
      'fun-token': 'fun101'
    };
    
    const inviteCode = inviteCodes[serverId] || 'default';
    return `https://discord.gg/${inviteCode}`;
  }
}

export default DiscordService.getInstance();

  public async verifyTokenChannelAccess(tokenSymbol: string): Promise<boolean> {
    try {
      if (!this.accessToken) return false;

      // Get user's guilds to check if they have access to official channels
      const guilds = await this.getUserGuilds();
      
      // Check if user is in the official server for this token
      const officialServerId = this.getOfficialServerId(tokenSymbol);
      if (!officialServerId) return false;

      const hasAccess = guilds.some(guild => guild.id === officialServerId);
      
      if (hasAccess) {
        // Record verification for analytics
        await this.recordTokenVerification(tokenSymbol, this.user?.id || '');
      }

      return hasAccess;
    } catch (error) {
      console.error('Error verifying token channel access:', error);
      return false;
    }
  }

  /**
   * Get official server ID for a token symbol
   */
  private getOfficialServerId(tokenSymbol: string): string | null {
    const officialServers: { [key: string]: string } = {
      'SNEK': 'snek-official',
      'ADA': 'cardano-official',
      'CO': 'coins-online',
      'FUN': 'fun-token'
    };
    return officialServers[tokenSymbol] || null;
  }

  /**
   * Record token verification for analytics
   */
  private async recordTokenVerification(tokenSymbol: string, userId: string): Promise<void> {
    try {
      // TODO: Implement verification recording to backend
      console.log(`User ${userId} verified for ${tokenSymbol} official channel`);
    } catch (error) {
      console.error('Error recording token verification:', error);
    }
  }

  /**
   * Get verification status for multiple tokens
   */
  public async getVerificationStatus(tokenSymbols: string[]): Promise<{ [key: string]: boolean }> {
    const status: { [key: string]: boolean } = {};
    
    for (const symbol of tokenSymbols) {
      status[symbol] = await this.verifyTokenChannelAccess(symbol);
    }
    
    return status;
  }

  /**
   * Join official token server
   */
  public async joinOfficialTokenServer(tokenSymbol: string): Promise<boolean> {
    try {
      const serverId = this.getOfficialServerId(tokenSymbol);
      if (!serverId) return false;

      // Generate invite link for the official server
      const inviteLink = this.generateInviteLink(serverId);
      
      // TODO: Open invite link in browser
      console.log(`Opening invite link for ${tokenSymbol}: ${inviteLink}`);
      
      return true;
    } catch (error) {
      console.error('Error joining official token server:', error);
      return false;
    }
  }

  /**
   * Generate invite link for a server
   */
  private generateInviteLink(serverId: string): string {
    const inviteCodes: { [key: string]: string } = {
      'snek-official': 'snek123',
      'cardano-official': 'cardano456',
      'coins-online': 'coins789',
      'fun-token': 'fun101'
    };
    
    const inviteCode = inviteCodes[serverId] || 'default';
    return `https://discord.gg/${inviteCode}`;
  }
}

export default DiscordService.getInstance();
