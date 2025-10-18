export interface SigningSession {
  id: string;
  userId: string;
  platform: 'web' | 'mobile' | 'widget';
  signType: 'connect' | 'active';
  amount: number; // $0.01 per sign
  timestamp: string;
  expiresAt: string;
  isCompleted: boolean;
  transactionHash?: string;
  receiptId?: string;
}

export interface CreditCap {
  userId: string;
  dailySigns: number;
  maxDailySigns: number;
  lastResetDate: string;
  isCapped: boolean;
}

export interface SigningReceipt {
  id: string;
  userId: string;
  amount: number;
  signType: 'connect' | 'active';
  platform: string;
  timestamp: string;
  transactionHash?: string;
  treasuryAmount: number;
  currentTier: number;
  nextTierThreshold: number;
}

class SigningFlowService {
  private static instance: SigningFlowService;
  
  // Constants
  private readonly SIGN_AMOUNT = 0.01; // $0.01 per sign
  private readonly SESSION_TIMEOUT_HOURS = 1; // 1 hour timeout - reduced to prevent gamification while staying player-friendly
  private readonly MAX_DAILY_SIGNS = Infinity; // No daily limit for Active and Connect
  private readonly CNFTHARVEY_WALLET = '$cnftharvey';
  private readonly WIDGET_REVENUE_SPLIT = 0.99; // 99% to widget owner, 1% to $cnftharvey
  
  private constructor() {}

  public static getInstance(): SigningFlowService {
    if (!SigningFlowService.instance) {
      SigningFlowService.instance = new SigningFlowService();
    }
    return SigningFlowService.instance;
  }

  /**
   * Start a new signing session
   */
  public async startSigningSession(
    userId: string,
    platform: 'web' | 'mobile' | 'widget',
    signType: 'connect' | 'active'
  ): Promise<{
    success: boolean;
    session?: SigningSession;
    error?: string;
  }> {
    try {
      // Check if user has reached daily cap
      const creditCap = await this.getUserCreditCap(userId);
      if (creditCap.isCapped) {
        return {
          success: false,
          error: "You've hit your credit cap! Upgrade for more on higher plans!"
        };
      }

      // Check if user can sign (Connect requires Active to be completed first)
      if (signType === 'connect') {
        const canConnect = await this.canUserConnect(userId);
        if (!canConnect) {
          return {
            success: false,
            error: 'Connect cannot be refreshed until Active is completed'
          };
        }
      }

      const sessionId = `sign_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();
      const expiresAt = new Date(now.getTime() + this.SESSION_TIMEOUT_HOURS * 60 * 60 * 1000);

      const session: SigningSession = {
        id: sessionId,
        userId,
        platform,
        signType,
        amount: this.SIGN_AMOUNT,
        timestamp: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        isCompleted: false
      };

      // Store session
      await this.storeSigningSession(session);

      return {
        success: true,
        session
      };
    } catch (error) {
      console.error('Error starting signing session:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start signing session'
      };
    }
  }

  /**
   * Complete a signing session
   */
  public async completeSigningSession(
    sessionId: string,
    transactionHash: string,
    signMessage?: string,
    signSecret?: string
  ): Promise<{
    success: boolean;
    receipt?: SigningReceipt;
    error?: string;
  }> {
    try {
      const session = await this.getSigningSession(sessionId);
      if (!session) {
        return {
          success: false,
          error: 'Signing session not found'
        };
      }

      if (session.isCompleted) {
        return {
          success: false,
          error: 'Session already completed'
        };
      }

      // Check if session has expired
      if (new Date() > new Date(session.expiresAt)) {
        return {
          success: false,
          error: 'Signing session has expired'
        };
      }

      // Process the signing
      const receipt = await this.processSigning(session, transactionHash, signMessage, signSecret);

      // Update session as completed
      await this.updateSigningSession(sessionId, {
        isCompleted: true,
        transactionHash,
        receiptId: receipt.id
      });

      // Update user's daily sign count
      await this.incrementDailySigns(session.userId);

      // Send receipt notification
      await this.sendReceiptNotification(receipt);

      return {
        success: true,
        receipt
      };
    } catch (error) {
      console.error('Error completing signing session:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to complete signing session'
      };
    }
  }

  /**
   * Get user's credit cap status
   */
  public async getUserCreditCap(userId: string): Promise<CreditCap> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Get user's daily signs
      const dailySigns = await this.getUserDailySigns(userId, today);
      
      return {
        userId,
        dailySigns,
        maxDailySigns: this.MAX_DAILY_SIGNS,
        lastResetDate: today,
        isCapped: dailySigns >= this.MAX_DAILY_SIGNS
      };
    } catch (error) {
      console.error('Error getting user credit cap:', error);
      return {
        userId,
        dailySigns: 0,
        maxDailySigns: this.MAX_DAILY_SIGNS,
        lastResetDate: new Date().toISOString().split('T')[0],
        isCapped: false
      };
    }
  }

  /**
   * Check if user can connect (requires Active to be completed)
   */
  private async canUserConnect(userId: string): Promise<boolean> {
    try {
      // Check if user has completed Active in the last 24 hours
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const recentActiveSigns = await this.getUserSignsByType(userId, 'active', yesterday.toISOString());
      return recentActiveSigns.length > 0;
    } catch (error) {
      console.error('Error checking if user can connect:', error);
      return false;
    }
  }

  /**
   * Process the actual signing
   */
  private async processSigning(
    session: SigningSession,
    transactionHash: string,
    signMessage?: string,
    signSecret?: string
  ): Promise<SigningReceipt> {
    try {
      // Get current treasury data for receipt
      const treasuryData = await this.getTreasuryData();
      
      const receiptId = `receipt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const receipt: SigningReceipt = {
        id: receiptId,
        userId: session.userId,
        amount: session.amount,
        signType: session.signType,
        platform: session.platform,
        timestamp: new Date().toISOString(),
        transactionHash,
        treasuryAmount: treasuryData.totalAmount,
        currentTier: treasuryData.currentTier,
        nextTierThreshold: treasuryData.nextTierThreshold
      };

      // Store receipt
      await this.storeSigningReceipt(receipt);

      // Process revenue split
      await this.processRevenueSplit(session, receipt);

      return receipt;
    } catch (error) {
      console.error('Error processing signing:', error);
      throw error;
    }
  }

  /**
   * Process revenue split (99:1 for widget, 100% to $cnftharvey for others)
   */
  private async processRevenueSplit(session: SigningSession, receipt: SigningReceipt): Promise<void> {
    try {
      if (session.platform === 'widget') {
        // 99% to widget owner, 1% to $cnftharvey
        const widgetAmount = receipt.amount * this.WIDGET_REVENUE_SPLIT;
        const cnftharveyAmount = receipt.amount * (1 - this.WIDGET_REVENUE_SPLIT);
        
        await this.distributeRevenue({
          widgetOwner: widgetAmount,
          cnftharvey: cnftharveyAmount,
          transactionHash: receipt.transactionHash
        });
      } else {
        // 100% to $cnftharvey for web/mobile
        await this.distributeRevenue({
          cnftharvey: receipt.amount,
          transactionHash: receipt.transactionHash
        });
      }
    } catch (error) {
      console.error('Error processing revenue split:', error);
      throw error;
    }
  }

  /**
   * Send receipt notification
   */
  private async sendReceiptNotification(receipt: SigningReceipt): Promise<void> {
    try {
      // Send in-app notification
      await this.sendInAppNotification(receipt);
      
      // Send push notification for mobile
      await this.sendPushNotification(receipt);
    } catch (error) {
      console.error('Error sending receipt notification:', error);
    }
  }

  /**
   * Send in-app notification (appears in bell)
   */
  private async sendInAppNotification(receipt: SigningReceipt): Promise<void> {
    try {
      const notification = {
        id: `receipt_${receipt.id}`,
        title: '✅ Signing Complete!',
        message: `You've earned $${receipt.amount} for ${receipt.signType} verification`,
        type: 'receipt',
        priority: 'medium' as const,
        data: {
          receiptId: receipt.id,
          amount: receipt.amount,
          signType: receipt.signType,
          transactionHash: receipt.transactionHash
        },
        timestamp: new Date().toISOString(),
        isRead: false
      };

      // Store notification
      await this.storeNotification(receipt.userId, notification);
    } catch (error) {
      console.error('Error sending in-app notification:', error);
    }
  }

  /**
   * Send push notification
   */
  private async sendPushNotification(receipt: SigningReceipt): Promise<void> {
    try {
      // This would integrate with your push notification service
      console.log(`Sending push notification for receipt ${receipt.id}`);
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  }

  // Helper methods (these would integrate with your storage/database)
  private async storeSigningSession(session: SigningSession): Promise<void> {
    console.log('Storing signing session:', session);
  }

  private async getSigningSession(sessionId: string): Promise<SigningSession | null> {
    console.log('Getting signing session:', sessionId);
    return null; // Placeholder
  }

  private async updateSigningSession(sessionId: string, updates: Partial<SigningSession>): Promise<void> {
    console.log('Updating signing session:', sessionId, updates);
  }

  private async getUserDailySigns(userId: string, date: string): Promise<number> {
    console.log('Getting user daily signs:', userId, date);
    return 0; // Placeholder
  }

  private async getUserSignsByType(userId: string, signType: string, since: string): Promise<any[]> {
    console.log('Getting user signs by type:', userId, signType, since);
    return []; // Placeholder
  }

  private async incrementDailySigns(userId: string): Promise<void> {
    console.log('Incrementing daily signs for user:', userId);
  }

  private async getTreasuryData(): Promise<any> {
    console.log('Getting treasury data');
    return {
      totalAmount: 1000000,
      currentTier: 1,
      nextTierThreshold: 3650000000
    };
  }

  private async storeSigningReceipt(receipt: SigningReceipt): Promise<void> {
    console.log('Storing signing receipt:', receipt);
  }

  private async distributeRevenue(split: any): Promise<void> {
    console.log('Distributing revenue:', split);
  }

  private async storeNotification(userId: string, notification: any): Promise<void> {
    console.log('Storing notification for user:', userId, notification);
  }

  /**
   * Get signing history for user
   */
  public async getUserSigningHistory(userId: string, limit: number = 50): Promise<SigningReceipt[]> {
    try {
      // This would query the database for user's signing history
      return [];
    } catch (error) {
      console.error('Error getting user signing history:', error);
      return [];
    }
  }

  /**
   * Get platform statistics
   */
  public async getPlatformStats(): Promise<{
    totalSigns: number;
    totalRevenue: number;
    averageSignsPerUser: number;
    topPlatforms: Array<{platform: string, count: number}>;
  }> {
    try {
      // This would query platform statistics
      return {
        totalSigns: 0,
        totalRevenue: 0,
        averageSignsPerUser: 0,
        topPlatforms: []
      };
    } catch (error) {
      console.error('Error getting platform stats:', error);
      return {
        totalSigns: 0,
        totalRevenue: 0,
        averageSignsPerUser: 0,
        topPlatforms: []
      };
    }
  }
}

export default SigningFlowService;

