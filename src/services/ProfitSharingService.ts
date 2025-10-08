import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/api';
import amplifyconfig from '../aws-config';

Amplify.configure(amplifyconfig);
const client = generateClient();

export interface DeveloperProfitShare {
  userId: string;
  developerWallet: string;
  widgetProfits: number;
  discordBotProfits: number;
  totalProfits: number;
  snekShare: number; // 25%
  platformShare: number; // 25%
  developerShare: number; // 50%
  lastPayout: string;
  nextPayout: string;
}

export interface MonthlyPayoutRecord {
  id: string;
  month: string; // YYYY-MM format
  totalProfits: number;
  snekAmount: number;
  platformAmount: number;
  developerAmount: number;
  payoutDate: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  transactionHashes: {
    snek: string;
    platform: string;
    developer: string;
  };
}

class ProfitSharingService {
  private static instance: ProfitSharingService;
  
  // Wallet addresses for profit distribution
  private readonly SNEK_WALLET = process.env.SNEK_WALLET_ADDRESS || 'addr1q9...'; // Snek wallet
  private readonly PLATFORM_WALLET = process.env.PLATFORM_WALLET_ADDRESS || 'addr1q9...'; // Your wallet
  
  // Profit split: 25% Snek, 25% Platform, 50% Developer
  private readonly PROFIT_SPLITS = {
    SNEK: 0.25,
    PLATFORM: 0.25,
    DEVELOPER: 0.50
  };

  // AD Revenue split: 50% Customer, 25% Snek, 25% Platform
  private readonly AD_REVENUE_SPLITS = {
    CUSTOMER: 0.50,
    SNEK: 0.25,
    PLATFORM: 0.25
  };

  private constructor() {}

  public static getInstance(): ProfitSharingService {
    if (!ProfitSharingService.instance) {
      ProfitSharingService.instance = new ProfitSharingService();
    }
    return ProfitSharingService.instance;
  }

  /**
   * Calculate monthly profits for widget and Discord bot developers
   */
  public async calculateMonthlyProfits(month: string): Promise<{
    totalWidgetProfits: number;
    totalDiscordBotProfits: number;
    totalProfits: number;
    developerShares: DeveloperProfitShare[];
  }> {
    try {
      // Get all widget and Discord bot usage for the month
      const { data: widgetUsage } = await client.models.WidgetUsage.list({
        filter: {
          month: { eq: month },
          isActive: { eq: true }
        }
      });

      const { data: discordBotUsage } = await client.models.DiscordBotUsage.list({
        filter: {
          month: { eq: month },
          isActive: { eq: true }
        }
      });

      // Calculate widget profits (DON fees from widget usage)
      const totalWidgetProfits = widgetUsage?.reduce((sum, usage) => {
        return sum + (usage.subscribeFees || 0);
      }, 0) || 0;

      // Calculate Discord bot profits (DON fees from bot usage)
      const totalDiscordBotProfits = discordBotUsage?.reduce((sum, usage) => {
        return sum + (usage.subscribeFees || 0);
      }, 0) || 0;

      const totalProfits = totalWidgetProfits + totalDiscordBotProfits;

      // Get all developers with custom wallet addresses
      const { data: developers } = await client.models.DeveloperProfile.list({
        filter: {
          hasCustomWallet: { eq: true }
        }
      });

      // Calculate each developer's share
      const developerShares: DeveloperProfitShare[] = developers?.map(dev => {
        const widgetProfits = (dev.widgetUsage || 0) * (totalWidgetProfits / (widgetUsage?.length || 1));
        const discordBotProfits = (dev.discordBotUsage || 0) * (totalDiscordBotProfits / (discordBotUsage?.length || 1));
        const totalDevProfits = widgetProfits + discordBotProfits;
        
        return {
          userId: dev.userId,
          developerWallet: dev.customWalletAddress || '',
          widgetProfits,
          discordBotProfits,
          totalProfits: totalDevProfits,
          snekShare: totalDevProfits * this.PROFIT_SPLITS.SNEK,
          platformShare: totalDevProfits * this.PROFIT_SPLITS.PLATFORM,
          developerShare: totalDevProfits * this.PROFIT_SPLITS.DEVELOPER,
          lastPayout: dev.lastPayout || '',
          nextPayout: this.getNextPayoutDate()
        };
      }) || [];

      return {
        totalWidgetProfits,
        totalDiscordBotProfits,
        totalProfits,
        developerShares
      };
    } catch (error) {
      console.error('Error calculating monthly profits:', error);
      throw error;
    }
  }

  /**
   * Process monthly payout on the 7th of each month
   */
  public async processMonthlyPayout(month: string): Promise<MonthlyPayoutRecord> {
    try {
      const profits = await this.calculateMonthlyProfits(month);
      
      // Create payout record
      const payoutRecord: MonthlyPayoutRecord = {
        id: `payout-${month}-${Date.now()}`,
        month,
        totalProfits: profits.totalProfits,
        snekAmount: profits.totalProfits * this.PROFIT_SPLITS.SNEK,
        platformAmount: profits.totalProfits * this.PROFIT_SPLITS.PLATFORM,
        developerAmount: profits.totalProfits * this.PROFIT_SPLITS.DEVELOPER,
        payoutDate: new Date().toISOString(),
        status: 'processing',
        transactionHashes: {
          snek: '',
          platform: '',
          developer: ''
        }
      };

      // Process Snek payout (25%)
      if (payoutRecord.snekAmount > 0) {
        const snekTxHash = await this.sendPayout(
          this.SNEK_WALLET,
          payoutRecord.snekAmount,
          `Monthly profit share - Snek (${month})`
        );
        payoutRecord.transactionHashes.snek = snekTxHash;
      }

      // Process Platform payout (25%)
      if (payoutRecord.platformAmount > 0) {
        const platformTxHash = await this.sendPayout(
          this.PLATFORM_WALLET,
          payoutRecord.platformAmount,
          `Monthly profit share - Platform (${month})`
        );
        payoutRecord.transactionHashes.platform = platformTxHash;
      }

      // Process Developer payouts (50% total, distributed to individual developers)
      for (const developer of profits.developerShares) {
        if (developer.developerShare > 0 && developer.developerWallet) {
          const devTxHash = await this.sendPayout(
            developer.developerWallet,
            developer.developerShare,
            `Monthly profit share - Developer (${month})`
          );
          
          // Update developer's last payout
          await this.updateDeveloperPayout(developer.userId, devTxHash);
        }
      }

      payoutRecord.status = 'completed';
      
      // Store payout record
      await this.storePayoutRecord(payoutRecord);
      
      console.log(`Monthly payout completed for ${month}:`, {
        total: payoutRecord.totalProfits,
        snek: payoutRecord.snekAmount,
        platform: payoutRecord.platformAmount,
        developer: payoutRecord.developerAmount
      });

      return payoutRecord;
    } catch (error) {
      console.error('Error processing monthly payout:', error);
      throw error;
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
          type: 'profit_share',
          timestamp: new Date().toISOString()
        }
      });

      return txHash;
    } catch (error) {
      console.error('Error sending payout:', error);
      throw error;
    }
  }

  /**
   * Update developer's last payout record
   */
  private async updateDeveloperPayout(userId: string, txHash: string): Promise<void> {
    try {
      await client.models.DeveloperProfile.update({
        userId,
        lastPayout: new Date().toISOString(),
        lastPayoutTxHash: txHash
      });
    } catch (error) {
      console.error('Error updating developer payout:', error);
    }
  }

  /**
   * Store payout record in database
   */
  private async storePayoutRecord(record: MonthlyPayoutRecord): Promise<void> {
    try {
      await client.models.MonthlyPayoutRecord.create(record);
    } catch (error) {
      console.error('Error storing payout record:', error);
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

  /**
   * Check if it's time for monthly payout (7th of the month)
   */
  public shouldProcessMonthlyPayout(): boolean {
    const today = new Date();
    return today.getDate() === 7;
  }

  /**
   * Track AD revenue sharing
   */
  public async trackADRevenue(
    userId: string,
    adRevenue: number,
    widgetId?: string,
    botId?: string
  ): Promise<{
    customerShare: number;
    snekShare: number;
    platformShare: number;
  }> {
    try {
      const customerShare = adRevenue * this.AD_REVENUE_SPLITS.CUSTOMER;
      const snekShare = adRevenue * this.AD_REVENUE_SPLITS.SNEK;
      const platformShare = adRevenue * this.AD_REVENUE_SPLITS.PLATFORM;

      // Store AD revenue share record
      await client.models.ADRevenueShare.create({
        userId,
        widgetId,
        botId,
        adRevenue,
        customerShare,
        snekShare,
        platformShare,
        month: new Date().toISOString().slice(0, 7),
        createdAt: new Date().toISOString()
      });

      console.log(`AD revenue tracked: ${adRevenue} ADA for user ${userId}`);
      return { customerShare, snekShare, platformShare };
    } catch (error) {
      console.error('Error tracking AD revenue:', error);
      throw error;
    }
  }

  /**
   * Get developer's profit history
   */
  public async getDeveloperProfitHistory(userId: string): Promise<DeveloperProfitShare[]> {
    try {
      const { data: payouts } = await client.models.DeveloperPayout.list({
        filter: {
          userId: { eq: userId }
        }
      });

      return payouts?.map(payout => ({
        userId: payout.userId,
        developerWallet: payout.developerWallet,
        widgetProfits: payout.widgetProfits || 0,
        discordBotProfits: payout.discordBotProfits || 0,
        totalProfits: payout.totalProfits || 0,
        snekShare: payout.snekShare || 0,
        platformShare: payout.platformShare || 0,
        developerShare: payout.developerShare || 0,
        lastPayout: payout.payoutDate || '',
        nextPayout: this.getNextPayoutDate()
      })) || [];
    } catch (error) {
      console.error('Error getting developer profit history:', error);
      return [];
    }
  }
}

export default ProfitSharingService.getInstance();
