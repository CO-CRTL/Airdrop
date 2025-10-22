/**
 * OnChainClaudeCreditsService
 * Privacy-first Claude AI credits system
 * Credits earned only through on-chain secret signs
 * 2 credits per 24-hour period, infinite stacking
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface OnChainClaudeCredits {
  walletAddress: string;
  totalCredits: number;
  creditsEarned: number;
  lastEarnedAt: Date;
  onChainProof: string;
  stackingDays: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface OnChainSecretSign {
  walletAddress: string;
  signature: string;
  message: string;
  timestamp: Date;
  onChainProof: string;
  creditsAwarded: number;
}

export interface ClaudeCreditTransaction {
  id: string;
  walletAddress: string;
  type: 'earned' | 'used';
  amount: number;
  description: string;
  onChainProof: string;
  timestamp: Date;
  remainingCredits: number;
}

class OnChainClaudeCreditsService {
  private static instance: OnChainClaudeCreditsService;
  private readonly CREDITS_PER_24H = 2;
  private readonly STACKING_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

  private constructor() {}

  public static getInstance(): OnChainClaudeCreditsService {
    if (!OnChainClaudeCreditsService.instance) {
      OnChainClaudeCreditsService.instance = new OnChainClaudeCreditsService();
    }
    return OnChainClaudeCreditsService.instance;
  }

  /**
   * Process on-chain secret sign and award Claude credits
   */
  public async processOnChainSecretSign(
    walletAddress: string,
    signature: string,
    message: string
  ): Promise<{
    success: boolean;
    creditsAwarded: number;
    totalCredits: number;
    stackingDays: number;
    error?: string;
  }> {
    try {
      // Verify on-chain signature
      const isValidSignature = await this.verifyOnChainSignature(
        walletAddress,
        message,
        signature
      );

      if (!isValidSignature) {
        return {
          success: false,
          creditsAwarded: 0,
          totalCredits: 0,
          stackingDays: 0,
          error: 'Invalid on-chain signature'
        };
      }

      // Check if user can earn credits (24-hour cooldown)
      const canEarnCredits = await this.canEarnCredits(walletAddress);
      if (!canEarnCredits) {
        return {
          success: false,
          creditsAwarded: 0,
          totalCredits: 0,
          stackingDays: 0,
          error: 'Credits already earned in this 24-hour period'
        };
      }

      // Get current credits
      const currentCredits = await this.getClaudeCredits(walletAddress);
      
      // Calculate stacking days
      const stackingDays = this.calculateStackingDays(currentCredits);
      
      // Award credits (2 per day, infinite stacking)
      const creditsAwarded = this.CREDITS_PER_24H;
      const newTotalCredits = currentCredits.totalCredits + creditsAwarded;

      // Create on-chain proof
      const onChainProof = await this.generateOnChainProof(
        walletAddress,
        signature,
        message,
        creditsAwarded
      );

      // Update credits
      const updatedCredits: OnChainClaudeCredits = {
        walletAddress,
        totalCredits: newTotalCredits,
        creditsEarned: currentCredits.creditsEarned + creditsAwarded,
        lastEarnedAt: new Date(),
        onChainProof,
        stackingDays: stackingDays + 1,
        createdAt: currentCredits.createdAt,
        updatedAt: new Date()
      };

      await this.saveClaudeCredits(updatedCredits);

      // Record transaction
      await this.recordCreditTransaction({
        id: `claude_credit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        walletAddress,
        type: 'earned',
        amount: creditsAwarded,
        description: `On-chain secret sign - Day ${stackingDays + 1}`,
        onChainProof,
        timestamp: new Date(),
        remainingCredits: newTotalCredits
      });

      return {
        success: true,
        creditsAwarded,
        totalCredits: newTotalCredits,
        stackingDays: stackingDays + 1
      };

    } catch (error) {
      console.error('Error processing on-chain secret sign:', error);
      return {
        success: false,
        creditsAwarded: 0,
        totalCredits: 0,
        stackingDays: 0,
        error: 'Failed to process on-chain secret sign'
      };
    }
  }

  /**
   * Get Claude credits for wallet
   */
  public async getClaudeCredits(walletAddress: string): Promise<OnChainClaudeCredits> {
    try {
      const result = await client.models.OnChainClaudeCredits.list({
        filter: { walletAddress: { eq: walletAddress } }
      });

      if (result.data && result.data.length > 0) {
        const credits = result.data[0];
        return {
          walletAddress: credits.walletAddress,
          totalCredits: credits.totalCredits,
          creditsEarned: credits.creditsEarned,
          lastEarnedAt: new Date(credits.lastEarnedAt),
          onChainProof: credits.onChainProof,
          stackingDays: credits.stackingDays,
          createdAt: new Date(credits.createdAt),
          updatedAt: new Date(credits.updatedAt)
        };
      }

      // Create new credits record
      return await this.createNewCreditsRecord(walletAddress);

    } catch (error) {
      console.error('Error getting Claude credits:', error);
      return await this.createNewCreditsRecord(walletAddress);
    }
  }

  /**
   * Use Claude credits
   */
  public async useClaudeCredits(
    walletAddress: string,
    amount: number,
    description: string
  ): Promise<{
    success: boolean;
    remainingCredits: number;
    error?: string;
  }> {
    try {
      const credits = await this.getClaudeCredits(walletAddress);

      if (credits.totalCredits < amount) {
        return {
          success: false,
          remainingCredits: credits.totalCredits,
          error: 'Insufficient Claude credits'
        };
      }

      const newTotalCredits = credits.totalCredits - amount;

      // Update credits
      const updatedCredits: OnChainClaudeCredits = {
        ...credits,
        totalCredits: newTotalCredits,
        updatedAt: new Date()
      };

      await this.saveClaudeCredits(updatedCredits);

      // Record transaction
      await this.recordCreditTransaction({
        id: `claude_usage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        walletAddress,
        type: 'used',
        amount: -amount,
        description,
        onChainProof: credits.onChainProof,
        timestamp: new Date(),
        remainingCredits: newTotalCredits
      });

      return {
        success: true,
        remainingCredits: newTotalCredits
      };

    } catch (error) {
      console.error('Error using Claude credits:', error);
      return {
        success: false,
        remainingCredits: 0,
        error: 'Failed to use Claude credits'
      };
    }
  }

  /**
   * Get credit history for wallet
   */
  public async getCreditHistory(walletAddress: string): Promise<ClaudeCreditTransaction[]> {
    try {
      const result = await client.models.ClaudeCreditTransaction.list({
        filter: { walletAddress: { eq: walletAddress } }
      });

      return result.data?.map(transaction => ({
        id: transaction.id,
        walletAddress: transaction.walletAddress,
        type: transaction.type as 'earned' | 'used',
        amount: transaction.amount,
        description: transaction.description,
        onChainProof: transaction.onChainProof,
        timestamp: new Date(transaction.timestamp),
        remainingCredits: transaction.remainingCredits
      })) || [];

    } catch (error) {
      console.error('Error getting credit history:', error);
      return [];
    }
  }

  /**
   * Check if user can earn credits (24-hour cooldown)
   */
  private async canEarnCredits(walletAddress: string): Promise<boolean> {
    const credits = await this.getClaudeCredits(walletAddress);
    const now = new Date();
    const timeSinceLastEarned = now.getTime() - credits.lastEarnedAt.getTime();
    
    return timeSinceLastEarned >= this.STACKING_WINDOW_MS;
  }

  /**
   * Calculate stacking days
   */
  private calculateStackingDays(credits: OnChainClaudeCredits): number {
    const now = new Date();
    const daysSinceCreated = Math.floor(
      (now.getTime() - credits.createdAt.getTime()) / this.STACKING_WINDOW_MS
    );
    
    return Math.max(credits.stackingDays, daysSinceCreated);
  }

  /**
   * Verify on-chain signature
   */
  private async verifyOnChainSignature(
    walletAddress: string,
    message: string,
    signature: string
  ): Promise<boolean> {
    try {
      // In a real implementation, this would verify the signature against the Cardano blockchain
      // For now, we'll do basic validation
      return signature.length >= 64 && message.includes('Claude AI Credits');
    } catch (error) {
      console.error('Error verifying on-chain signature:', error);
      return false;
    }
  }

  /**
   * Generate on-chain proof
   */
  private async generateOnChainProof(
    walletAddress: string,
    signature: string,
    message: string,
    creditsAwarded: number
  ): Promise<string> {
    const proofData = {
      walletAddress,
      signature,
      message,
      creditsAwarded,
      timestamp: Date.now()
    };
    
    return `proof_${Buffer.from(JSON.stringify(proofData)).toString('base64')}`;
  }

  /**
   * Create new credits record
   */
  private async createNewCreditsRecord(walletAddress: string): Promise<OnChainClaudeCredits> {
    const now = new Date();
    const newCredits: OnChainClaudeCredits = {
      walletAddress,
      totalCredits: 0,
      creditsEarned: 0,
      lastEarnedAt: now,
      onChainProof: '',
      stackingDays: 0,
      createdAt: now,
      updatedAt: now
    };

    await this.saveClaudeCredits(newCredits);
    return newCredits;
  }

  /**
   * Save Claude credits to database
   */
  private async saveClaudeCredits(credits: OnChainClaudeCredits): Promise<void> {
    try {
      await client.models.OnChainClaudeCredits.create({
        walletAddress: credits.walletAddress,
        totalCredits: credits.totalCredits,
        creditsEarned: credits.creditsEarned,
        lastEarnedAt: credits.lastEarnedAt.toISOString(),
        onChainProof: credits.onChainProof,
        stackingDays: credits.stackingDays,
        createdAt: credits.createdAt.toISOString(),
        updatedAt: credits.updatedAt.toISOString()
      });
    } catch (error) {
      console.error('Error saving Claude credits:', error);
      throw error;
    }
  }

  /**
   * Record credit transaction
   */
  private async recordCreditTransaction(transaction: ClaudeCreditTransaction): Promise<void> {
    try {
      await client.models.ClaudeCreditTransaction.create({
        id: transaction.id,
        walletAddress: transaction.walletAddress,
        type: transaction.type,
        amount: transaction.amount,
        description: transaction.description,
        onChainProof: transaction.onChainProof,
        timestamp: transaction.timestamp.toISOString(),
        remainingCredits: transaction.remainingCredits
      });
    } catch (error) {
      console.error('Error recording credit transaction:', error);
      throw error;
    }
  }

  /**
   * Get stacking statistics
   */
  public async getStackingStats(walletAddress: string): Promise<{
    totalDays: number;
    totalCredits: number;
    creditsPerDay: number;
    nextEarnTime?: Date;
  }> {
    const credits = await this.getClaudeCredits(walletAddress);
    const now = new Date();
    const timeSinceLastEarned = now.getTime() - credits.lastEarnedAt.getTime();
    const nextEarnTime = new Date(credits.lastEarnedAt.getTime() + this.STACKING_WINDOW_MS);

    return {
      totalDays: credits.stackingDays,
      totalCredits: credits.totalCredits,
      creditsPerDay: credits.stackingDays > 0 ? credits.creditsEarned / credits.stackingDays : 0,
      nextEarnTime: timeSinceLastEarned < this.STACKING_WINDOW_MS ? nextEarnTime : undefined
    };
  }
}

export default OnChainClaudeCreditsService;
