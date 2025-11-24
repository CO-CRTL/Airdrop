/**
 * Creative Canvas Invite Service
 * Invite people to canvas on Creative page
 * Syncs with chat and allows collaborative editing
 */

export interface CanvasInvite {
  inviteCode: string;
  canvasId: string;
  createdBy: string;
  chatId?: string;
  participants: string[]; // User IDs
  expiresAt?: Date;
  maxParticipants?: number;
  isActive: boolean;
  createdAt: Date;
}

class CreativeCanvasInviteService {
  private static instance: CreativeCanvasInviteService;
  private invites: Map<string, CanvasInvite> = new Map(); // inviteCode -> Invite
  private canvasInvites: Map<string, string[]> = new Map(); // canvasId -> inviteCodes[]

  private constructor() {}

  public static getInstance(): CreativeCanvasInviteService {
    if (!CreativeCanvasInviteService.instance) {
      CreativeCanvasInviteService.instance = new CreativeCanvasInviteService();
    }
    return CreativeCanvasInviteService.instance;
  }

  /**
   * Create canvas invite
   */
  public async createCanvasInvite(
    userId: string,
    chatId?: string,
    canvasId?: string
  ): Promise<CanvasInvite> {
    const inviteCode = this.generateInviteCode();
    
    // If no canvasId provided, create or get default canvas
    let targetCanvasId = canvasId;
    if (!targetCanvasId) {
      try {
        const CustomWidgetScreenService = (await import('./CustomWidgetScreenService')).default;
        const screens = await CustomWidgetScreenService.getUserScreens(userId);
        if (screens.length > 0) {
          targetCanvasId = screens[0].id;
        } else {
          // Create new canvas
          const newScreen = await CustomWidgetScreenService.createScreen(userId, {
            name: 'Collaborative Canvas',
            visibility: 'collaborative',
          });
          targetCanvasId = newScreen.id;
        }
      } catch (error) {
        // Fallback canvas ID
        targetCanvasId = `canvas_${Date.now()}_${userId}`;
      }
    }
    
    const invite: CanvasInvite = {
      inviteCode,
      canvasId: targetCanvasId,
      createdBy: userId,
      chatId,
      participants: [userId],
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      maxParticipants: 50,
      isActive: true,
      createdAt: new Date(),
    };
    
    this.invites.set(inviteCode, invite);
    
    // Track by canvas
    const canvasInvites = this.canvasInvites.get(targetCanvasId) || [];
    canvasInvites.push(inviteCode);
    this.canvasInvites.set(targetCanvasId, canvasInvites);
    
    return invite;
  }

  /**
   * Join canvas via invite code
   */
  public async joinCanvas(inviteCode: string, userId: string): Promise<{ success: boolean; error?: string }> {
    const invite = this.invites.get(inviteCode);
    if (!invite) {
      return { success: false, error: 'Invalid invite code' };
    }
    
    if (!invite.isActive) {
      return { success: false, error: 'Invite is no longer active' };
    }
    
    if (invite.expiresAt && new Date() > invite.expiresAt) {
      return { success: false, error: 'Invite has expired' };
    }
    
    if (invite.maxParticipants && invite.participants.length >= invite.maxParticipants) {
      return { success: false, error: 'Canvas is full' };
    }
    
    if (!invite.participants.includes(userId)) {
      invite.participants.push(userId);
      this.invites.set(inviteCode, invite);
    }
    
    return { success: true };
  }

  /**
   * Get invite by code
   */
  public getInvite(inviteCode: string): CanvasInvite | null {
    return this.invites.get(inviteCode) || null;
  }

  /**
   * Get invites for canvas
   */
  public getCanvasInvites(canvasId: string): CanvasInvite[] {
    const inviteCodes = this.canvasInvites.get(canvasId) || [];
    return inviteCodes
      .map(code => this.invites.get(code))
      .filter((invite): invite is CanvasInvite => invite !== undefined);
  }

  /**
   * Revoke invite
   */
  public async revokeInvite(inviteCode: string, userId: string): Promise<{ success: boolean; error?: string }> {
    const invite = this.invites.get(inviteCode);
    if (!invite) {
      return { success: false, error: 'Invite not found' };
    }
    
    if (invite.createdBy !== userId) {
      return { success: false, error: 'Only creator can revoke invite' };
    }
    
    invite.isActive = false;
    this.invites.set(inviteCode, invite);
    
    return { success: true };
  }

  /**
   * Generate unique invite code
   */
  private generateInviteCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }
}

export default CreativeCanvasInviteService.getInstance();

