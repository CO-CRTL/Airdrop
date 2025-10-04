import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import MiningSystemService from './MiningSystemService';
import BlockfrostService from './BlockfrostService';

export interface DailyActivity {
  userId: string;
  address: string;
  connectCompleted: boolean;
  activeCompleted: boolean;
  circleOfTrustMembers: number;
  bondsCount: number;
  chainDays: number;
  stakeStatus: boolean;
  basePlay: number; // 10 for Connect + 10 for Active = 20
  totalPlay: number; // After BUFFS and BONUSES calculation
}

export interface AirdropDistribution {
  tokenPolicyId: string;
  tokenName: string;
  totalAmount: number;
  userShare: number;
  userAmount: number;
}

export interface SettlementResult {
  settlementId: string;
  timestamp: string;
  totalUsers: number;
  totalPlayDistributed: number;
  airdropDistributions: AirdropDistribution[];
  userRewards: {
    userId: string;
    address: string;
    playEarned: number;
    airdrops: AirdropDistribution[];
  }[];
}

class SettlementService {
  private static instance: SettlementService;

  public static getInstance(): SettlementService {
    if (!SettlementService.instance) {
      SettlementService.instance = new SettlementService();
    }
    return SettlementService.instance;
  }

  /**
   * Main settlement process that runs at 00:00 UTC daily
   */
  public async processDailySettlement(): Promise<SettlementResult> {
    try {
      console.log('Starting daily settlement at 00:00 UTC...');

      // 1. Get all users who completed Connect + Active today
      const dailyActivities = await this.getDailyActivities();
      console.log(`Found ${dailyActivities.length} users with daily activity`);

      // 2. Calculate total PLAY for each user based on BUFFS × BONUSES
      const calculatedRewards = await this.calculateUserRewards(dailyActivities);
      console.log(`Calculated rewards for ${calculatedRewards.length} users`);

      // 3. Get total PLAY supply for airdrop calculation
      const totalPlaySupply = calculatedRewards.reduce((sum, user) => sum + user.totalPlay, 0);
      console.log(`Total PLAY supply: ${totalPlaySupply}`);

      // 4. Calculate airdrop distributions
      const airdropDistributions = await this.calculateAirdropDistributions(calculatedRewards, totalPlaySupply);
      console.log(`Calculated airdrop distributions for ${airdropDistributions.length} assets`);

      // 5. Distribute PLAY to smart contract
      await this.distributePlayRewards(calculatedRewards);

      // 6. Process airdrop distributions
      await this.processAirdropDistributions(airdropDistributions);

      // 7. Reset daily counts for next day
      await this.resetDailyCounts();

      // 8. Create settlement record
      const settlementResult = await this.createSettlementRecord(calculatedRewards, airdropDistributions);

      console.log('Daily settlement completed successfully');
      return settlementResult;

    } catch (error) {
      console.error('Error processing daily settlement:', error);
      throw error;
    }
  }

  /**
   * Get all users who completed Connect + Active today
   */
  private async getDailyActivities(): Promise<DailyActivity[]> {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
      
      // Get all users who completed Connect + Active today
      const { data: activities } = await client.models.DailyActivity.list({
        filter: {
          date: { eq: today },
          connectCompleted: { eq: true },
          activeCompleted: { eq: true }
        }
      });

      if (!activities) return [];

      // Get additional data for each user
      const dailyActivities: DailyActivity[] = [];
      
      for (const activity of activities) {
        // Get user's current reward multipliers
        const miningRates = MiningSystemService.getMiningRates();
        
        // Calculate base PLAY (10 for Connect + 10 for Active)
        const basePlay = 20;
        
        // Calculate total PLAY with BUFFS and BONUSES
        const totalPlay = this.calculateTotalPlay(basePlay, miningRates);

        dailyActivities.push({
          userId: activity.userId,
          address: activity.address,
          connectCompleted: activity.connectCompleted,
          activeCompleted: activity.activeCompleted,
          circleOfTrustMembers: miningRates.boosters.circleOfTrust.members,
          bondsCount: miningRates.bonuses.bonds.count,
          chainDays: miningRates.bonuses.chain.consecutiveDays,
          stakeStatus: miningRates.boosters.stake.isStaked,
          basePlay,
          totalPlay
        });
      }

      return dailyActivities;
    } catch (error) {
      console.error('Error getting daily activities:', error);
      return [];
    }
  }

  /**
   * Calculate total PLAY for each user based on BUFFS × BONUSES
   */
  private async calculateUserRewards(activities: DailyActivity[]): Promise<DailyActivity[]> {
    return activities.map(activity => {
      // Base PLAY is already calculated (20)
      // BUFFS and BONUSES are already applied in getDailyActivities
      return activity;
    });
  }

  /**
   * Calculate airdrop distributions based on YourPlay/TotalPlaySupply
   */
  private async calculateAirdropDistributions(
    userRewards: DailyActivity[], 
    totalPlaySupply: number
  ): Promise<AirdropDistribution[]> {
    try {
      // Get available Cardano native assets for airdrop
      const availableAssets = await this.getAvailableAirdropAssets();
      
      const distributions: AirdropDistribution[] = [];
      
      for (const asset of availableAssets) {
        // Calculate each user's share of this asset
        const userShares = userRewards.map(user => ({
          userId: user.userId,
          address: user.address,
          share: user.totalPlay / totalPlaySupply,
          amount: (asset.totalAmount * user.totalPlay) / totalPlaySupply
        }));

        distributions.push({
          tokenPolicyId: asset.tokenPolicyId,
          tokenName: asset.tokenName,
          totalAmount: asset.totalAmount,
          userShare: userShares.reduce((sum, share) => sum + share.share, 0),
          userAmount: userShares.reduce((sum, share) => sum + share.amount, 0)
        });
      }

      return distributions;
    } catch (error) {
      console.error('Error calculating airdrop distributions:', error);
      return [];
    }
  }

  /**
   * Get available Cardano native assets for airdrop
   */
  private async getAvailableAirdropAssets(): Promise<{
    tokenPolicyId: string;
    tokenName: string;
    totalAmount: number;
  }[]> {
    // This would integrate with your airdrop asset management
    // For now, return mock data
    return [
      {
        tokenPolicyId: 'policy1',
        tokenName: 'ASSET1',
        totalAmount: 1000000
      },
      {
        tokenPolicyId: 'policy2', 
        tokenName: 'ASSET2',
        totalAmount: 500000
      }
    ];
  }

  /**
   * Distribute PLAY rewards to smart contract
   */
  private async distributePlayRewards(userRewards: DailyActivity[]): Promise<void> {
    try {
      // This would integrate with your smart contract to distribute PLAY tokens
      console.log(`Distributing PLAY rewards to ${userRewards.length} users`);
      
      for (const user of userRewards) {
        // Add PLAY to user's balance in smart contract
        await this.addPlayToUserBalance(user.address, user.totalPlay);
      }
    } catch (error) {
      console.error('Error distributing PLAY rewards:', error);
      throw error;
    }
  }

  /**
   * Add PLAY to user's balance in smart contract
   */
  private async addPlayToUserBalance(address: string, amount: number): Promise<void> {
    // This would integrate with your smart contract
    console.log(`Adding ${amount} PLAY to ${address}`);
  }

  /**
   * Process airdrop distributions
   */
  private async processAirdropDistributions(distributions: AirdropDistribution[]): Promise<void> {
    try {
      console.log(`Processing airdrop distributions for ${distributions.length} assets`);
      
      for (const distribution of distributions) {
        // Create airdrop records for each user
        await this.createAirdropRecords(distribution);
      }
    } catch (error) {
      console.error('Error processing airdrop distributions:', error);
      throw error;
    }
  }

  /**
   * Create airdrop records for users
   */
  private async createAirdropRecords(distribution: AirdropDistribution): Promise<void> {
    // This would create records in your database for users to claim
    console.log(`Creating airdrop records for ${distribution.tokenName}`);
  }

  /**
   * Reset daily counts for next day
   */
  private async resetDailyCounts(): Promise<void> {
    try {
      console.log('Resetting daily counts for next day...');
      
      // Reset Circle of Trust members to 0
      await MiningSystemService.updateCircleOfTrustMembers(0);
      
      // Reset Bonds count to 0
      await MiningSystemService.updateBondsCount(0);
      
      // Check if users completed today's verification for chain
      await this.updateChainForUsers();
      
      console.log('Daily counts reset completed');
    } catch (error) {
      console.error('Error resetting daily counts:', error);
      throw error;
    }
  }

  /**
   * Update chain for users based on today's completion
   */
  private async updateChainForUsers(): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Get all users who completed today
      const { data: activities } = await client.models.DailyActivity.list({
        filter: {
          date: { eq: today },
          connectCompleted: { eq: true },
          activeCompleted: { eq: true }
        }
      });

      if (!activities) return;

      for (const activity of activities) {
        // Get user's current chain
        const miningRates = MiningSystemService.getMiningRates();
        const currentChain = miningRates.bonuses.chain.consecutiveDays;
        
        // Increment chain for completing today
        await MiningSystemService.updateChain(currentChain + 1);
      }
    } catch (error) {
      console.error('Error updating chain for users:', error);
    }
  }

  /**
   * Create settlement record
   */
  private async createSettlementRecord(
    userRewards: DailyActivity[],
    airdropDistributions: AirdropDistribution[]
  ): Promise<SettlementResult> {
    const settlementId = `settlement_${Date.now()}`;
    const timestamp = new Date().toISOString();
    
    const totalPlayDistributed = userRewards.reduce((sum, user) => sum + user.totalPlay, 0);
    
    const userRewardsList = userRewards.map(user => ({
      userId: user.userId,
      address: user.address,
      playEarned: user.totalPlay,
      airdrops: airdropDistributions.map(dist => ({
        tokenPolicyId: dist.tokenPolicyId,
        tokenName: dist.tokenName,
        totalAmount: dist.totalAmount,
        userShare: dist.userShare,
        userAmount: dist.userAmount
      }))
    }));

    return {
      settlementId,
      timestamp,
      totalUsers: userRewards.length,
      totalPlayDistributed,
      airdropDistributions,
      userRewards: userRewardsList
    };
  }

  /**
   * Calculate total PLAY using the formula: Base × BUFFS × BONUSES
   */
  private calculateTotalPlay(basePlay: number, miningRates: any): number {
    // BUFFS: Connect (100%) + Circle of Trust (0% or 100%) + Stake (0% or 100%)
    const connectBoost = miningRates.boosters.connect.connected ? 100 : 0;
    const circleOfTrustBoost = miningRates.boosters.circleOfTrust.members === 7 ? 100 : 0;
    const stakeBoost = miningRates.boosters.stake.isStaked ? 100 : 0;
    const boosterMultiplier = (connectBoost + circleOfTrustBoost + stakeBoost) / 100;
    
    // BONUSES: Connect (100%) + Bonds (0-100%) + Chain (0-100%)
    const bonusMultiplier = (miningRates.bonuses.connect * 100 + 
                           (miningRates.bonuses.bonds.total || 0) + 
                           (miningRates.bonuses.chain.total || 0)) / 100;
    
    // Total = Base × BUFFS × BONUSES
    return basePlay * boosterMultiplier * bonusMultiplier;
  }

  /**
   * Record daily activity for a user
   */
  public async recordDailyActivity(
    userId: string, 
    address: string, 
    connectCompleted: boolean, 
    activeCompleted: boolean
  ): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      await client.models.DailyActivity.create({
        userId: [userId],
        address: [address],
        date: [today],
        connectCompleted: [connectCompleted],
        activeCompleted: [activeCompleted],
        timestamp: [new Date().toISOString()]
      });
    } catch (error) {
      console.error('Error recording daily activity:', error);
      throw error;
    }
  }
}

export default SettlementService.getInstance();
