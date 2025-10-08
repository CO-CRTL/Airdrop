import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/api';
import amplifyconfig from '../aws-config';

Amplify.configure(amplifyconfig);
const client = generateClient();

export interface TreasuryRecord {
  id: string;
  month: string; // YYYY-MM format
  totalUnclaimedProfits: number;
  adaAirdropAmount: number;
  playersEligible: number;
  airdropPerPlayer: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  transactionHash?: string;
  createdAt: string;
  processedAt?: string;
}

export interface ADRevenueShare {
  id: string;
  userId: string;
  widgetId?: string;
  botId?: string;
  adRevenue: number;
  customerShare: number; // 50%
  snekShare: number; // 25%
  platformShare: number; // 25%
  month: string;
  createdAt: string;
}

class TreasuryService {
  private static instance: TreasuryService;
  
  // Revenue split: 50% Customer, 25% Snek, 25% Platform
  private readonly AD_REVENUE_SPLITS = {
    CUSTOMER: 0.50,
    SNEK: 0.25,
    PLATFORM: 0.25
  };

  // Minimum ADA per player for airdrop
  private readonly MIN_ADA_PER_PLAYER = 0.1; // 0.1 ADA minimum

  private constructor() {}

  public static getInstance(): TreasuryService {
    if (!TreasuryService.instance) {
      TreasuryService.instance = new TreasuryService();
    }
    return TreasuryService.instance;
  }

  /**
   * Track AD revenue and distribute shares
   */
  public async trackADRevenue(
    userId: string,
    adRevenue: number,
    widgetId?: string,
    botId?: string
  ): Promise<ADRevenueShare> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);
      
      const adRevenueShare: ADRevenueShare = {
        id: `ad-revenue-${userId}-${Date.now()}`,
        userId,
        widgetId,
        botId,
        adRevenue,
        customerShare: adRevenue * this.AD_REVENUE_SPLITS.CUSTOMER,
        snekShare: adRevenue * this.AD_REVENUE_SPLITS.SNEK,
        platformShare: adRevenue * this.AD_REVENUE_SPLITS.PLATFORM,
        month: currentMonth,
        createdAt: new Date().toISOString()
      };

      // Store AD revenue share record
      await client.models.ADRevenueShare.create(adRevenueShare);

      console.log(`AD revenue tracked: ${adRevenue} ADA for user ${userId}`);
      return adRevenueShare;
    } catch (error) {
      console.error('Error tracking AD revenue:', error);
      throw error;
    }
  }

  /**
   * Process monthly treasury distribution
   * Unclaimed profits go to ADA airdrops for players
   */
  public async processMonthlyTreasury(month: string): Promise<TreasuryRecord> {
    try {
      // Get all unclaimed profits for the month
      const unclaimedProfits = await this.getUnclaimedProfits(month);
      
      // Get eligible players (active in the last 30 days)
      const eligiblePlayers = await this.getEligiblePlayers();
      
      // Calculate airdrop per player
      const airdropPerPlayer = eligiblePlayers.length > 0 
        ? unclaimedProfits / eligiblePlayers.length 
        : 0;

      // Check if meets minimum requirement
      const meetsMinimum = airdropPerPlayer >= this.MIN_ADA_PER_PLAYER;
      
      const treasuryRecord: TreasuryRecord = {
        id: `treasury-${month}-${Date.now()}`,
        month,
        totalUnclaimedProfits: unclaimedProfits,
        adaAirdropAmount: meetsMinimum ? unclaimedProfits : 0,
        playersEligible: eligiblePlayers.length,
        airdropPerPlayer: meetsMinimum ? airdropPerPlayer : 0,
        status: meetsMinimum ? 'processing' : 'pending',
        createdAt: new Date().toISOString()
      };

      if (meetsMinimum) {
        // Process ADA airdrop to eligible players
        const txHash = await this.processADAAirdrop(eligiblePlayers, airdropPerPlayer);
        treasuryRecord.transactionHash = txHash;
        treasuryRecord.status = 'completed';
        treasuryRecord.processedAt = new Date().toISOString();
      } else {
        // Save for next month
        await this.saveForNextMonth(unclaimedProfits, month);
        treasuryRecord.status = 'pending';
      }

      // Store treasury record
      await client.models.TreasuryRecord.create(treasuryRecord);

      console.log(`Treasury processed for ${month}:`, {
        unclaimedProfits,
        eligiblePlayers: eligiblePlayers.length,
        airdropPerPlayer,
        meetsMinimum
      });

      return treasuryRecord;
    } catch (error) {
      console.error('Error processing monthly treasury:', error);
      throw error;
    }
  }

  /**
   * Get unclaimed profits for a month
   */
  private async getUnclaimedProfits(month: string): Promise<number> {
    try {
      // Get all widget and bot profits where no wallet address was provided
      const { data: widgetProfits } = await client.models.WidgetProfitShare.list({
        filter: {
          month: { eq: month },
          developerWallet: { eq: '' } // No wallet address provided
        }
      });

      const { data: botProfits } = await client.models.DiscordBotProfitShare.list({
        filter: {
          month: { eq: month },
          developerWallet: { eq: '' } // No wallet address provided
        }
      });

      const totalUnclaimed = (widgetProfits?.reduce((sum, profit) => sum + (profit.developerShare || 0), 0) || 0) +
                            (botProfits?.reduce((sum, profit) => sum + (profit.developerShare || 0), 0) || 0);

      return totalUnclaimed;
    } catch (error) {
      console.error('Error getting unclaimed profits:', error);
      return 0;
    }
  }

  /**
   * Get eligible players for ADA airdrop
   */
  private async getEligiblePlayers(): Promise<string[]> {
    try {
      // Get players who were active in the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: activePlayers } = await client.models.DailyActivity.list({
        filter: {
          date: { ge: thirtyDaysAgo.toISOString().split('T')[0] },
          isVerified: { eq: true }
        }
      });

      // Get unique user IDs
      const playerIds = [...new Set(activePlayers?.map(activity => activity.userId) || [])];
      
      return playerIds;
    } catch (error) {
      console.error('Error getting eligible players:', error);
      return [];
    }
  }

  /**
   * Process ADA airdrop to eligible players
   */
  private async processADAAirdrop(playerIds: string[], airdropPerPlayer: number): Promise<string> {
    try {
      // Use your existing transaction service
      const PlutsTxBuilder = (await import('./PlutsTxBuilder')).default;
      const txBuilder = PlutsTxBuilder.getInstance();
      
      // For now, create a single transaction that distributes to all players
      // In production, you'd want to batch these or use a smart contract
      const totalAmount = airdropPerPlayer * playerIds.length;
      
      const txHash = await txBuilder.buildSelfSendTxCbor({
        fromAddress: process.env.TREASURY_WALLET_ADDRESS || process.env.PLATFORM_WALLET_ADDRESS || '',
        amountAda: totalAmount,
        metadataJson: {
          type: 'treasury_airdrop',
          playerCount: playerIds.length,
          airdropPerPlayer,
          timestamp: new Date().toISOString()
        }
      });

      // Record individual airdrops for each player
      for (const playerId of playerIds) {
        await client.models.TreasuryAirdrop.create({
          playerId,
          amount: airdropPerPlayer,
          transactionHash: txHash,
          month: new Date().toISOString().slice(0, 7),
          createdAt: new Date().toISOString()
        });
      }

      return txHash;
    } catch (error) {
      console.error('Error processing ADA airdrop:', error);
      throw error;
    }
  }

  /**
   * Save unclaimed profits for next month
   */
  private async saveForNextMonth(amount: number, currentMonth: string): Promise<void> {
    try {
      await client.models.TreasurySavings.create({
        month: currentMonth,
        amount,
        status: 'saved',
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error saving for next month:', error);
    }
  }

  /**
   * Get treasury history
   */
  public async getTreasuryHistory(): Promise<TreasuryRecord[]> {
    try {
      const { data: treasuryRecords } = await client.models.TreasuryRecord.list({
        limit: 12 // Last 12 months
      });

      return treasuryRecords?.map(record => ({
        id: record.id,
        month: record.month,
        totalUnclaimedProfits: record.totalUnclaimedProfits || 0,
        adaAirdropAmount: record.adaAirdropAmount || 0,
        playersEligible: record.playersEligible || 0,
        airdropPerPlayer: record.airdropPerPlayer || 0,
        status: record.status || 'pending',
        transactionHash: record.transactionHash,
        createdAt: record.createdAt || '',
        processedAt: record.processedAt
      })) || [];
    } catch (error) {
      console.error('Error getting treasury history:', error);
      return [];
    }
  }

  /**
   * Get AD revenue history for a user
   */
  public async getUserADRevenueHistory(userId: string): Promise<ADRevenueShare[]> {
    try {
      const { data: adRevenue } = await client.models.ADRevenueShare.list({
        filter: {
          userId: { eq: userId }
        }
      });

      return adRevenue?.map(revenue => ({
        id: revenue.id,
        userId: revenue.userId,
        widgetId: revenue.widgetId,
        botId: revenue.botId,
        adRevenue: revenue.adRevenue || 0,
        customerShare: revenue.customerShare || 0,
        snekShare: revenue.snekShare || 0,
        platformShare: revenue.platformShare || 0,
        month: revenue.month || '',
        createdAt: revenue.createdAt || ''
      })) || [];
    } catch (error) {
      console.error('Error getting user AD revenue history:', error);
      return [];
    }
  }
}

export default TreasuryService.getInstance();
