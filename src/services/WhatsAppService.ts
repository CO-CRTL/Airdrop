import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';

export interface WhatsAppUser {
  id: string;
  name: string;
  phone: string;
  profile_picture?: string;
  verified: boolean;
}

export interface WhatsAppGroup {
  id: string;
  name: string;
  description?: string;
  participants: string[];
  is_admin: boolean;
  created_at: string;
}

export interface WhatsAppMessage {
  id: string;
  from: string;
  to: string;
  text: string;
  timestamp: string;
  type: 'text' | 'voice' | 'image' | 'document';
  media_url?: string;
}

class WhatsAppService {
  private static instance: WhatsAppService;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private user: WhatsAppUser | null = null;
  private groups: WhatsAppGroup[] = [];

  // WhatsApp Business API configuration
  private readonly CLIENT_ID = 'YOUR_WHATSAPP_CLIENT_ID';
  private readonly CLIENT_SECRET = 'YOUR_WHATSAPP_CLIENT_SECRET';
  private readonly REDIRECT_URI = 'YOUR_REDIRECT_URI';
  private readonly SCOPE = 'whatsapp_business_messaging,whatsapp_business_management';

  private constructor() {}

  public static getInstance(): WhatsAppService {
    if (!WhatsAppService.instance) {
      WhatsAppService.instance = new WhatsAppService();
    }
    return WhatsAppService.instance;
  }

  /**
   * Get WhatsApp OAuth URL for authentication
   */
  public getOAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: this.CLIENT_ID,
      redirect_uri: this.REDIRECT_URI,
      response_type: 'code',
      scope: this.SCOPE,
      state: this.generateState(),
    });

    return `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`;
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

      const response = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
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
      await this.loadUserGroups();

      return true;
    } catch (error) {
      console.error('Error exchanging code for token:', error);
      return false;
    }
  }

  /**
   * Load WhatsApp user data
   */
  private async loadUserData(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://graph.facebook.com/v18.0/me', {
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
        name: data.name,
        phone: data.phone || '',
        profile_picture: data.picture?.data?.url,
        verified: data.verified || false,
      };
    } catch (error) {
      console.error('Error loading WhatsApp user data:', error);
    }
  }

  /**
   * Load user's WhatsApp groups
   */
  private async loadUserGroups(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://graph.facebook.com/v18.0/me/groups', {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load groups: ${response.statusText}`);
      }

      const data = await response.json();
      this.groups = data.data?.map((group: any) => ({
        id: group.id,
        name: group.name,
        description: group.description,
        participants: group.members?.data?.map((member: any) => member.id) || [],
        is_admin: group.administrator || false,
        created_at: group.created_time,
      })) || [];
    } catch (error) {
      console.error('Error loading WhatsApp groups:', error);
      this.groups = [];
    }
  }

  /**
   * Send a text message
   */
  public async sendTextMessage(to: string, message: string): Promise<boolean> {
    if (!this.accessToken) return false;

    try {
      const response = await fetch(`https://graph.facebook.com/v18.0/${to}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: to,
          type: 'text',
          text: {
            body: message
          }
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending text message:', error);
      return false;
    }
  }

  /**
   * Send a voice message
   */
  public async sendVoiceMessage(to: string, audioUrl: string): Promise<boolean> {
    if (!this.accessToken) return false;

    try {
      const response = await fetch(`https://graph.facebook.com/v18.0/${to}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: to,
          type: 'audio',
          audio: {
            link: audioUrl
          }
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending voice message:', error);
      return false;
    }
  }

  /**
   * Send a media message (image/document)
   */
  public async sendMediaMessage(to: string, mediaUrl: string, type: 'image' | 'document', caption?: string): Promise<boolean> {
    if (!this.accessToken) return false;

    try {
      const response = await fetch(`https://graph.facebook.com/v18.0/${to}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: to,
          type: type,
          [type]: {
            link: mediaUrl,
            caption: caption
          }
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending media message:', error);
      return false;
    }
  }

  /**
   * Get group information
   */
  public async getGroupInfo(groupId: string): Promise<WhatsAppGroup | null> {
    if (!this.accessToken) return null;

    try {
      const response = await fetch(`https://graph.facebook.com/v18.0/${groupId}`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get group info: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        id: data.id,
        name: data.name,
        description: data.description,
        participants: data.members?.data?.map((member: any) => member.id) || [],
        is_admin: data.administrator || false,
        created_at: data.created_time,
      };
    } catch (error) {
      console.error('Error getting group info:', error);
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
   * Get current WhatsApp user
   */
  public getCurrentUser(): WhatsAppUser | null {
    return this.user;
  }

  /**
   * Get user's WhatsApp groups
   */
  public getUserGroups(): WhatsAppGroup[] {
    return this.groups;
  }

  /**
   * Get group by ID
   */
  public getGroupById(groupId: string): WhatsAppGroup | null {
    return this.groups.find(group => group.id === groupId) || null;
  }

  /**
   * Disconnect WhatsApp account
   */
  public async disconnect(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
    this.user = null;
    this.groups = [];

    // TODO: Revoke token on Facebook's side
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
      const response = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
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
   * Verify user has access to official group
   */
  public async verifyGroupAccess(groupId: string): Promise<boolean> {
    try {
      if (!this.accessToken) return false;

      const group = await this.getGroupInfo(groupId);
      if (!group) return false;

      // Check if user is admin or member
      const hasAccess = group.is_admin || group.participants.includes(this.user?.id || '');
      
      if (hasAccess) {
        // Record verification for analytics
        await this.recordGroupVerification(groupId, this.user?.id || '');
      }

      return hasAccess;
    } catch (error) {
      console.error('Error verifying group access:', error);
      return false;
    }
  }

  /**
   * Record group verification for analytics
   */
  private async recordGroupVerification(groupId: string, userId: string): Promise<void> {
    try {
      // TODO: Implement verification recording to backend
      console.log(`User ${userId} verified for group ${groupId}`);
    } catch (error) {
      console.error('Error recording group verification:', error);
    }
  }

  /**
   * Get verification status for multiple groups
   */
  public async getVerificationStatus(groupIds: string[]): Promise<{ [key: string]: boolean }> {
    const status: { [key: string]: boolean } = {};
    
    for (const groupId of groupIds) {
      status[groupId] = await this.verifyGroupAccess(groupId);
    }
    
    return status;
  }
}

export default WhatsAppService.getInstance();
