/**
 * Sharing Service
 * Handles sharing with Link, Message, QR, Airdrop, and invite code
 */

export interface ShareOptions {
  type: 'link' | 'message' | 'qr' | 'airdrop' | 'invite_code';
  content: {
    title?: string;
    description?: string;
    url?: string;
    data?: any;
  };
  targetUserId?: string;
  targetWalletAddress?: string;
  referralCode?: string;
}

export interface ShareResult {
  success: boolean;
  shareId?: string;
  link?: string;
  qrCode?: string;
  inviteCode?: string;
  error?: string;
}

class SharingService {
  private static instance: SharingService;
  private shares: Map<string, ShareOptions> = new Map();

  private constructor() {}

  public static getInstance(): SharingService {
    if (!SharingService.instance) {
      SharingService.instance = new SharingService();
    }
    return SharingService.instance;
  }

  /**
   * Share content
   */
  public async share(options: ShareOptions): Promise<ShareResult> {
    const shareId = `share_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    try {
      switch (options.type) {
        case 'link':
          return this.createShareLink(shareId, options);
        
        case 'message':
          return this.sendShareMessage(shareId, options);
        
        case 'qr':
          return this.generateQRCode(shareId, options);
        
        case 'airdrop':
          return this.createAirdrop(shareId, options);
        
        case 'invite_code':
          return this.createInviteCode(shareId, options);
        
        default:
          return {
            success: false,
            error: 'Invalid share type',
          };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Create share link
   */
  private async createShareLink(shareId: string, options: ShareOptions): Promise<ShareResult> {
    const baseUrl = 'https://app.trueco.io'; // Would come from config
    const link = `${baseUrl}/share/${shareId}`;
    
    this.shares.set(shareId, options);

    return {
      success: true,
      shareId,
      link,
    };
  }

  /**
   * Send share message
   */
  private async sendShareMessage(shareId: string, options: ShareOptions): Promise<ShareResult> {
    if (!options.targetUserId) {
      return {
        success: false,
        error: 'Target user ID required for message sharing',
      };
    }

    // Would integrate with messaging service
    this.shares.set(shareId, options);

    return {
      success: true,
      shareId,
    };
  }

  /**
   * Generate QR code
   */
  private async generateQRCode(shareId: string, options: ShareOptions): Promise<ShareResult> {
    const link = options.content.url || `https://app.trueco.io/share/${shareId}`;
    
    // Use QR code API (would integrate with QR code library in production)
    // For now, return a placeholder URL that would be used to generate QR code
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(link)}`;

    this.shares.set(shareId, options);

    return {
      success: true,
      shareId,
      qrCode: qrCodeUrl,
    };
  }

  /**
   * Create airdrop
   */
  private async createAirdrop(shareId: string, options: ShareOptions): Promise<ShareResult> {
    if (!options.targetWalletAddress) {
      return {
        success: false,
        error: 'Target wallet address required for airdrop',
      };
    }

    // Would integrate with airdrop service
    this.shares.set(shareId, options);

    return {
      success: true,
      shareId,
    };
  }

  /**
   * Create invite code
   */
  private async createInviteCode(shareId: string, options: ShareOptions): Promise<ShareResult> {
    const inviteCode = options.referralCode || this.generateInviteCode();
    
    this.shares.set(shareId, options);

    return {
      success: true,
      shareId,
      inviteCode,
    };
  }

  /**
   * Generate random invite code
   */
  private generateInviteCode(): string {
    return Math.random().toString(36).substr(2, 8).toUpperCase();
  }

  /**
   * Get share by ID
   */
  public getShare(shareId: string): ShareOptions | null {
    return this.shares.get(shareId) || null;
  }
}

export default SharingService.getInstance();

