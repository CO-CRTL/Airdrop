/**
 * OnChainSecretSignService
 * Handles on-chain secret signs for Claude AI credits
 * Integrates with existing Active system
 */

import OnChainClaudeCreditsService from './OnChainClaudeCreditsService';
import { ActiveSignService } from './ActiveSignService';

export interface OnChainSecretSignRequest {
  walletAddress: string;
  message: string;
  signature: string;
  timestamp: Date;
}

export interface OnChainSecretSignResponse {
  success: boolean;
  claudeCreditsAwarded: number;
  totalClaudeCredits: number;
  stackingDays: number;
  pyEarned?: number;
  queuePosition?: number;
  error?: string;
}

class OnChainSecretSignService {
  private static instance: OnChainSecretSignService;
  private onChainCreditsService = OnChainClaudeCreditsService.getInstance();
  private activeSignService = ActiveSignService.getInstance();

  private constructor() {}

  public static getInstance(): OnChainSecretSignService {
    if (!OnChainSecretSignService.instance) {
      OnChainSecretSignService.instance = new OnChainSecretSignService();
    }
    return OnChainSecretSignService.instance;
  }

  /**
   * Process on-chain secret sign for Claude AI credits
   */
  public async processOnChainSecretSign(
    request: OnChainSecretSignRequest
  ): Promise<OnChainSecretSignResponse> {
    try {
      // Process Claude AI credits (2 per 24h, infinite stacking)
      const claudeResult = await this.onChainCreditsService.processOnChainSecretSign(
        request.walletAddress,
        request.signature,
        request.message
      );

      if (!claudeResult.success) {
        return {
          success: false,
          claudeCreditsAwarded: 0,
          totalClaudeCredits: 0,
          stackingDays: 0,
          error: claudeResult.error
        };
      }

      // Check if this is also an Active sign (for PY rewards)
      const isActiveSign = request.message.includes('Active') || 
                          request.message.includes('PY') ||
                          request.message.includes('Cardano Online');

      let pyEarned = 0;
      let queuePosition = -1;

      if (isActiveSign) {
        // Process Active sign for PY rewards
        const activeResult = await this.activeSignService.signActive(
          request.walletAddress,
          request.signature,
          ['PY']
        );

        if (activeResult.success) {
          pyEarned = activeResult.pyEarned;
          queuePosition = activeResult.queuePosition;
        }
      }

      return {
        success: true,
        claudeCreditsAwarded: claudeResult.creditsAwarded,
        totalClaudeCredits: claudeResult.totalCredits,
        stackingDays: claudeResult.stackingDays,
        pyEarned,
        queuePosition
      };

    } catch (error) {
      console.error('Error processing on-chain secret sign:', error);
      return {
        success: false,
        claudeCreditsAwarded: 0,
        totalClaudeCredits: 0,
        stackingDays: 0,
        error: 'Failed to process on-chain secret sign'
      };
    }
  }

  /**
   * Get Claude AI credits for wallet
   */
  public async getClaudeCredits(walletAddress: string) {
    return await this.onChainCreditsService.getClaudeCredits(walletAddress);
  }

  /**
   * Use Claude AI credits
   */
  public async useClaudeCredits(
    walletAddress: string,
    amount: number,
    description: string
  ) {
    return await this.onChainCreditsService.useClaudeCredits(
      walletAddress,
      amount,
      description
    );
  }

  /**
   * Get stacking statistics
   */
  public async getStackingStats(walletAddress: string) {
    return await this.onChainCreditsService.getStackingStats(walletAddress);
  }

  /**
   * Get credit history
   */
  public async getCreditHistory(walletAddress: string) {
    return await this.onChainCreditsService.getCreditHistory(walletAddress);
  }

  /**
   * Generate message for on-chain secret sign
   */
  public generateSecretSignMessage(
    walletAddress: string,
    purpose: 'claude' | 'active' | 'both' = 'both'
  ): string {
    const timestamp = Date.now();
    const baseMessage = `Cardano Online - ${walletAddress} - ${timestamp}`;
    
    switch (purpose) {
      case 'claude':
        return `${baseMessage} - Claude AI Credits`;
      case 'active':
        return `${baseMessage} - Active PY Rewards`;
      case 'both':
        return `${baseMessage} - Claude AI Credits & Active PY Rewards`;
      default:
        return baseMessage;
    }
  }

  /**
   * Verify on-chain signature
   */
  public async verifyOnChainSignature(
    walletAddress: string,
    message: string,
    signature: string
  ): Promise<boolean> {
    try {
      // In a real implementation, this would verify against Cardano blockchain
      // For now, we'll do basic validation
      return signature.length >= 64 && 
             message.includes(walletAddress) &&
             message.includes('Cardano Online');
    } catch (error) {
      console.error('Error verifying on-chain signature:', error);
      return false;
    }
  }

  /**
   * Get next earning time
   */
  public async getNextEarningTime(walletAddress: string): Promise<Date | null> {
    try {
      const stats = await this.getStackingStats(walletAddress);
      return stats.nextEarnTime || null;
    } catch (error) {
      console.error('Error getting next earning time:', error);
      return null;
    }
  }

  /**
   * Check if user can earn credits now
   */
  public async canEarnCreditsNow(walletAddress: string): Promise<boolean> {
    try {
      const nextEarnTime = await this.getNextEarningTime(walletAddress);
      return !nextEarnTime || new Date() >= nextEarnTime;
    } catch (error) {
      console.error('Error checking if user can earn credits:', error);
      return false;
    }
  }
}

export default OnChainSecretSignService;
