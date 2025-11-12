/**
 * Widget Sharing Service
 * Sharing custom widget screen with friend doesn't reward QP to sharer
 * Friend gets QP for using it when it interacts with OAuth
 */

import QualityPointsService from './QualityPointsService';
import OAuthService from './OAuthService';

export interface WidgetShare {
  shareId: string;
  sharerUserId: string;
  friendUserId: string;
  widgetId: string;
  widgetType: string;
  sharedAt: Date;
  usedByFriend: boolean;
  usedAt?: Date;
  qpAwardedToFriend?: number;
}

class WidgetSharingService {
  private static instance: WidgetSharingService;
  private shares: Map<string, WidgetShare[]> = new Map(); // userId -> shares[]
  private qpService: QualityPointsService;
  private oauthService: OAuthService;

  private constructor() {
    this.qpService = QualityPointsService.getInstance();
    this.oauthService = OAuthService.getInstance();
  }

  public static getInstance(): WidgetSharingService {
    if (!WidgetSharingService.instance) {
      WidgetSharingService.instance = new WidgetSharingService();
    }
    return WidgetSharingService.instance;
  }

  /**
   * Share widget with friend
   * Sharer gets NO QP for sharing
   */
  async shareWidget(
    sharerUserId: string,
    friendUserId: string,
    widgetId: string,
    widgetType: string
  ): Promise<{ success: boolean; shareId?: string; error?: string }> {
    try {
      const share: WidgetShare = {
        shareId: `widget_share_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        sharerUserId,
        friendUserId,
        widgetId,
        widgetType,
        sharedAt: new Date(),
        usedByFriend: false,
      };

      // Record share (but NO QP for sharer)
      const sharerShares = this.shares.get(sharerUserId) || [];
      sharerShares.push(share);
      this.shares.set(sharerUserId, sharerShares);

      // Also record for friend
      const friendShares = this.shares.get(friendUserId) || [];
      friendShares.push(share);
      this.shares.set(friendUserId, friendShares);

      return {
        success: true,
        shareId: share.shareId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to share widget',
      };
    }
  }

  /**
   * Friend uses shared widget with OAuth
   * Friend gets QP for using it when it interacts with OAuth
   */
  async useSharedWidgetWithOAuth(
    friendUserId: string,
    shareId: string,
    oauthProvider: string
  ): Promise<{ success: boolean; qpAwarded: number; error?: string }> {
    try {
      // Find the share
      const friendShares = this.shares.get(friendUserId) || [];
      const share = friendShares.find(s => s.shareId === shareId);

      if (!share) {
        return {
          success: false,
          qpAwarded: 0,
          error: 'Share not found',
        };
      }

      if (share.usedByFriend) {
        return {
          success: false,
          qpAwarded: 0,
          error: 'Widget already used',
        };
      }

      // Verify OAuth connection
      const oauthUsers = await this.oauthService.getAllOAuthUsers(friendUserId);
      const hasOAuthConnection = oauthUsers.some(u => u.provider === oauthProvider);

      if (!hasOAuthConnection) {
        return {
          success: false,
          qpAwarded: 0,
          error: 'OAuth connection required to use widget',
        };
      }

      // Award QP to friend for using widget with OAuth
      const result = await this.qpService.recordManualInteraction({
        userId: friendUserId,
        action: 'widget_used_with_oauth',
        words: 0,
        qualityTier: 'II', // Friend gets QP for using shared widget with OAuth
        metadata: {
          shareId,
          widgetId: share.widgetId,
          widgetType: share.widgetType,
          oauthProvider,
        },
      });

      // Mark as used
      share.usedByFriend = true;
      share.usedAt = new Date();
      share.qpAwardedToFriend = result.qpEarned;

      // Update both sharer and friend's share records
      const sharerShares = this.shares.get(share.sharerUserId) || [];
      const sharerShare = sharerShares.find(s => s.shareId === shareId);
      if (sharerShare) {
        sharerShare.usedByFriend = true;
        sharerShare.usedAt = share.usedAt;
        sharerShare.qpAwardedToFriend = result.qpEarned;
      }

      return {
        success: true,
        qpAwarded: result.qpEarned,
      };
    } catch (error) {
      return {
        success: false,
        qpAwarded: 0,
        error: error instanceof Error ? error.message : 'Failed to use widget',
      };
    }
  }

  /**
   * Get shared widgets for user
   */
  async getSharedWidgets(userId: string): Promise<WidgetShare[]> {
    return this.shares.get(userId) || [];
  }

  /**
   * Get widgets shared by user (as sharer)
   */
  async getWidgetsSharedByUser(userId: string): Promise<WidgetShare[]> {
    const allShares = this.shares.get(userId) || [];
    return allShares.filter(s => s.sharerUserId === userId);
  }

  /**
   * Get widgets shared with user (as friend)
   */
  async getWidgetsSharedWithUser(userId: string): Promise<WidgetShare[]> {
    const allShares = this.shares.get(userId) || [];
    return allShares.filter(s => s.friendUserId === userId);
  }
}

export default WidgetSharingService.getInstance();

