/**
 * QP Tip Service
 * 
 * qp (lowercase) = tips, soulbound
 * QP (uppercase) = Quality Points, transferable
 */

export interface QPTip {
  tipId: string;
  fromWallet: string;
  toWallet: string;
  amount: number; // qp (lowercase) - soulbound
  soulBound: true; // qp is soulbound
  context: 'tip' | 'reward' | 'gift';
  timestamp: string;
  transactionHash: string;
  // Links to content/action that earned the tip
  contentId?: string;
  contentType?: string;
}

export interface QPTipResult {
  success: boolean;
  tipId?: string;
  transactionHash?: string;
  error?: string;
}

export default class QPTipService {
  private static instance: QPTipService;
  private tips: Map<string, QPTip> = new Map();

  private constructor() {}

  public static getInstance(): QPTipService {
    if (!QPTipService.instance) {
      QPTipService.instance = new QPTipService();
    }
    return QPTipService.instance;
  }

  /**
   * Send qp tip (lowercase, soulbound)
   */
  async sendTip(params: {
    fromWallet: string;
    toWallet: string;
    amount: number; // qp (lowercase)
    context?: 'tip' | 'reward' | 'gift';
    contentId?: string;
    contentType?: string;
  }): Promise<QPTipResult> {
    try {
      // Validate amount
      if (params.amount <= 0) {
        return {
          success: false,
          error: 'Tip amount must be greater than 0',
        };
      }

      // Check if sender has enough qp
      // In production, this would check on-chain qp balance
      // For now, assume they have enough

      // Execute tip transaction (qp is soulbound)
      const txHash = await this.executeTipTransaction({
        fromWallet: params.fromWallet,
        toWallet: params.toWallet,
        amount: params.amount,
      });

      const tipId = `tip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const tip: QPTip = {
        tipId,
        fromWallet: params.fromWallet,
        toWallet: params.toWallet,
        amount: params.amount,
        soulBound: true, // qp is soulbound
        context: params.context || 'tip',
        timestamp: new Date().toISOString(),
        transactionHash: txHash,
        contentId: params.contentId,
        contentType: params.contentType,
      };

      this.tips.set(tipId, tip);

      return {
        success: true,
        tipId,
        transactionHash: txHash,
      };
    } catch (error) {
      console.error('Error sending qp tip:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send tip',
      };
    }
  }

  /**
   * Execute tip transaction (qp is soulbound)
   */
  private async executeTipTransaction(params: {
    fromWallet: string;
    toWallet: string;
    amount: number;
  }): Promise<string> {
    // Implementation: Execute on-chain tip transaction
    // qp (lowercase) is soulbound - cannot be transferred after receiving
    // In production, this would:
    // 1. Transfer qp from sender to receiver
    // 2. Mark qp as soulbound (cannot be transferred)
    // 3. Return transaction hash
    
    return `tip_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get tip by ID
   */
  getTip(tipId: string): QPTip | undefined {
    return this.tips.get(tipId);
  }

  /**
   * Get tips received by wallet
   */
  getTipsReceived(walletAddress: string): QPTip[] {
    return Array.from(this.tips.values()).filter(
      t => t.toWallet === walletAddress
    );
  }

  /**
   * Get tips sent by wallet
   */
  getTipsSent(walletAddress: string): QPTip[] {
    return Array.from(this.tips.values()).filter(
      t => t.fromWallet === walletAddress
    );
  }

  /**
   * Get total tips received
   */
  getTotalTipsReceived(walletAddress: string): number {
    return this.getTipsReceived(walletAddress).reduce(
      (sum, tip) => sum + tip.amount,
      0
    );
  }

  /**
   * Get total tips sent
   */
  getTotalTipsSent(walletAddress: string): number {
    return this.getTipsSent(walletAddress).reduce(
      (sum, tip) => sum + tip.amount,
      0
    );
  }
}

