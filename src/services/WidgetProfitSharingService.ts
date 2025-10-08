import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/api';
import amplifyconfig from '../aws-config';

Amplify.configure(amplifyconfig);
const client = generateClient();

export interface WidgetUsage {
  id: string;
  userId: string;
  widgetId: string;
  widgetType: 'verification' | 'portfolio' | 'staking' | 'trading' | 'snek';
  subscribeFees: number;
  usageCount: number;
  lastUsed: string;
  month: string; // YYYY-MM format
  isActive: boolean;
}

export interface WidgetDeveloper {
  userId: string;
  developerWallet: string;
  widgetId: string;
  widgetType: string;
  totalUsage: number;
  totalFees: number;
  monthlyEarnings: number;
  lastPayout: string;
  nextPayout: string;
}

export interface WidgetProfitShare {
  widgetId: string;
  developerId: string;
  developerWallet: string;
  totalFees: number;
  snekShare: number; // 25%
  platformShare: number; // 25%
  developerShare: number; // 50%
  payoutDate: string;
  transactionHash: string;
}

class WidgetProfitSharingService {
  private static instance: WidgetProfitSharingService;
  
  // Profit split: 25% Snek, 25% Platform, 50% Developer
  private readonly PROFIT_SPLITS = {
    SNEK: 0.25,
    PLATFORM: 0.25,
    DEVELOPER: 0.50
  };

  private constructor() {}

  public static getInstance(): WidgetProfitSharingService {
    if (!WidgetProfitSharingService.instance) {
      WidgetProfitSharingService.instance = new WidgetProfitSharingService();
    }
    return WidgetProfitSharingService.instance;
  }

  /**
   * Track widget usage and DON fees
   */
  public async trackWidgetUsage(
    userId: string,
    widgetId: string,
    widgetType: 'verification' | 'portfolio' | 'staking' | 'trading' | 'snek',
    subscribeFee: number = 1.0 // 1 ADA DON fee
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
      
      // Check if usage already exists for this month
      const { data: existingUsage } = await client.models.WidgetUsage.list({
        filter: {
          userId: { eq: userId },
          widgetId: { eq: widgetId },
          month: { eq: currentMonth }
        }
      });

      if (existingUsage && existingUsage.length > 0) {
        // Update existing usage
        const usage = existingUsage[0];
        await client.models.WidgetUsage.update({
          id: usage.id,
          usageCount: (usage.usageCount || 0) + 1,
          subscribeFees: (usage.subscribeFees || 0) + subscribeFee,
          lastUsed: new Date().toISOString()
        });
      } else {
        // Create new usage record
        await client.models.WidgetUsage.create({
          userId,
          widgetId,
          widgetType,
          subscribeFees: subscribeFee,
          usageCount: 1,
          lastUsed: new Date().toISOString(),
          month: currentMonth,
          isActive: true
        });
      }

      console.log(`Widget usage tracked: ${widgetId} for user ${userId}, fee: ${subscribeFee} ADA`);
      return { success: true };
    } catch (error) {
      console.error('Error tracking widget usage:', error);
      return {
        success: false,
        error: 'Failed to track widget usage'
      };
    }
  }

  /**
   * Calculate monthly widget profits for developers
   */
  public async calculateMonthlyWidgetProfits(month: string): Promise<{
    totalProfits: number;
    developerShares: WidgetDeveloper[];
  }> {
    try {
      // Get all widget usage for the month
      const { data: widgetUsage } = await client.models.WidgetUsage.list({
        filter: {
          month: { eq: month },
          isActive: { eq: true }
        }
      });

      const totalProfits = widgetUsage?.reduce((sum, usage) => {
        return sum + (usage.subscribeFees || 0);
      }, 0) || 0;

      // Get all developers with custom wallets
      const { data: developers } = await client.models.DeveloperProfile.list({
        filter: {
          hasCustomWallet: { eq: true }
        }
      });

      // Calculate each developer's share based on their widget usage
      const developerShares: WidgetDeveloper[] = developers?.map(dev => {
        // Get this developer's widget usage for the month
        const devUsage = widgetUsage?.filter(usage => usage.userId === dev.userId) || [];
        const totalUsage = devUsage.reduce((sum, usage) => sum + (usage.usageCount || 0), 0);
        const totalFees = devUsage.reduce((sum, usage) => sum + (usage.subscribeFees || 0), 0);
        
        return {
          userId: dev.userId,
          developerWallet: dev.customWalletAddress || '',
          widgetId: devUsage[0]?.widgetId || '',
          widgetType: devUsage[0]?.widgetType || 'verification',
          totalUsage,
          totalFees,
          monthlyEarnings: totalFees * this.PROFIT_SPLITS.DEVELOPER,
          lastPayout: dev.lastPayout || '',
          nextPayout: this.getNextPayoutDate()
        };
      }) || [];

      return {
        totalProfits,
        developerShares
      };
    } catch (error) {
      console.error('Error calculating monthly widget profits:', error);
      throw error;
    }
  }

  /**
   * Process widget profit sharing for a developer
   */
  public async processWidgetProfitShare(
    developerId: string,
    widgetId: string,
    totalFees: number
  ): Promise<WidgetProfitShare> {
    try {
      // Get developer's wallet address
      const { data: developer } = await client.models.DeveloperProfile.get({ userId: developerId });
      if (!developer || !developer.customWalletAddress) {
        throw new Error('Developer wallet address not found');
      }

      // Calculate profit shares
      const snekShare = totalFees * this.PROFIT_SPLITS.SNEK;
      const platformShare = totalFees * this.PROFIT_SPLITS.PLATFORM;
      const developerShare = totalFees * this.PROFIT_SPLITS.DEVELOPER;

      // Send payouts
      const snekTxHash = await this.sendPayout(
        process.env.SNEK_WALLET_ADDRESS || '',
        snekShare,
        `Widget profit share - Snek (${widgetId})`
      );

      const platformTxHash = await this.sendPayout(
        process.env.PLATFORM_WALLET_ADDRESS || '',
        platformShare,
        `Widget profit share - Platform (${widgetId})`
      );

      const developerTxHash = await this.sendPayout(
        developer.customWalletAddress,
        developerShare,
        `Widget profit share - Developer (${widgetId})`
      );

      // Create profit share record
      const profitShare: WidgetProfitShare = {
        widgetId,
        developerId,
        developerWallet: developer.customWalletAddress,
        totalFees,
        snekShare,
        platformShare,
        developerShare,
        payoutDate: new Date().toISOString(),
        transactionHash: developerTxHash
      };

      // Store profit share record
      await this.storeProfitShareRecord(profitShare);

      console.log(`Widget profit share processed for ${widgetId}:`, {
        totalFees,
        snekShare,
        platformShare,
        developerShare
      });

      return profitShare;
    } catch (error) {
      console.error('Error processing widget profit share:', error);
      throw error;
    }
  }

  /**
   * Get developer's widget profit history
   */
  public async getDeveloperWidgetHistory(developerId: string): Promise<WidgetProfitShare[]> {
    try {
      const { data: profitShares } = await client.models.WidgetProfitShare.list({
        filter: {
          developerId: { eq: developerId }
        }
      });

      return profitShares?.map(share => ({
        widgetId: share.widgetId,
        developerId: share.developerId,
        developerWallet: share.developerWallet,
        totalFees: share.totalFees || 0,
        snekShare: share.snekShare || 0,
        platformShare: share.platformShare || 0,
        developerShare: share.developerShare || 0,
        payoutDate: share.payoutDate || '',
        transactionHash: share.transactionHash || ''
      })) || [];
    } catch (error) {
      console.error('Error getting developer widget history:', error);
      return [];
    }
  }

  /**
   * Get widget usage statistics
   */
  public async getWidgetUsageStats(month?: string): Promise<{
    totalWidgets: number;
    totalUsage: number;
    totalFees: number;
    topWidgets: Array<{
      widgetId: string;
      widgetType: string;
      usageCount: number;
      totalFees: number;
    }>;
  }> {
    try {
      const currentMonth = month || new Date().toISOString().slice(0, 7);
      
      const { data: widgetUsage } = await client.models.WidgetUsage.list({
        filter: {
          month: { eq: currentMonth },
          isActive: { eq: true }
        }
      });

      const totalWidgets = new Set(widgetUsage?.map(usage => usage.widgetId) || []).size;
      const totalUsage = widgetUsage?.reduce((sum, usage) => sum + (usage.usageCount || 0), 0) || 0;
      const totalFees = widgetUsage?.reduce((sum, usage) => sum + (usage.subscribeFees || 0), 0) || 0;

      // Group by widget ID to get top widgets
      const widgetStats = new Map<string, { usageCount: number; totalFees: number; widgetType: string }>();
      
      widgetUsage?.forEach(usage => {
        const widgetId = usage.widgetId;
        const existing = widgetStats.get(widgetId) || { usageCount: 0, totalFees: 0, widgetType: usage.widgetType || 'verification' };
        existing.usageCount += usage.usageCount || 0;
        existing.totalFees += usage.subscribeFees || 0;
        widgetStats.set(widgetId, existing);
      });

      const topWidgets = Array.from(widgetStats.entries())
        .map(([widgetId, stats]) => ({
          widgetId,
          widgetType: stats.widgetType,
          usageCount: stats.usageCount,
          totalFees: stats.totalFees
        }))
        .sort((a, b) => b.totalFees - a.totalFees)
        .slice(0, 10);

      return {
        totalWidgets,
        totalUsage,
        totalFees,
        topWidgets
      };
    } catch (error) {
      console.error('Error getting widget usage stats:', error);
      return {
        totalWidgets: 0,
        totalUsage: 0,
        totalFees: 0,
        topWidgets: []
      };
    }
  }

  /**
   * Send payout to wallet address
   */
  private async sendPayout(walletAddress: string, amount: number, description: string): Promise<string> {
    try {
      // Use your existing transaction service
      const PlutsTxBuilder = (await import('./PlutsTxBuilder')).default;
      const txBuilder = PlutsTxBuilder.getInstance();
      
      // Build and send transaction
      const txHash = await txBuilder.buildSelfSendTxCbor({
        fromAddress: process.env.PLATFORM_WALLET_ADDRESS || '',
        amountAda: amount,
        metadataJson: {
          description,
          type: 'widget_profit_share',
          timestamp: new Date().toISOString()
        }
      });

      return txHash;
    } catch (error) {
      console.error('Error sending widget payout:', error);
      throw error;
    }
  }

  /**
   * Store profit share record
   */
  private async storeProfitShareRecord(profitShare: WidgetProfitShare): Promise<void> {
    try {
      await client.models.WidgetProfitShare.create({
        widgetId: profitShare.widgetId,
        developerId: profitShare.developerId,
        developerWallet: profitShare.developerWallet,
        totalFees: profitShare.totalFees,
        snekShare: profitShare.snekShare,
        platformShare: profitShare.platformShare,
        developerShare: profitShare.developerShare,
        payoutDate: profitShare.payoutDate,
        transactionHash: profitShare.transactionHash
      });
    } catch (error) {
      console.error('Error storing profit share record:', error);
    }
  }

  /**
   * Get next payout date (7th of next month)
   */
  private getNextPayoutDate(): string {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 7);
    return nextMonth.toISOString();
  }
}

export default WidgetProfitSharingService.getInstance();
