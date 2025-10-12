import AsyncStorage from '@react-native-async-storage/async-storage';

export interface GuildReward {
  id: string;
  provider: string;
  amount: number;
  claimedAt: Date;
  expiresAt: Date;
}

export interface GuildStatus {
  hasClaimedGuild: boolean;
  availableReward: number;
  lastClaimed?: Date;
  totalClaimed: number;
  totalGuildEarned: number;
}

export default class GuildService {
  private static instance: GuildService;
  private readonly GUILD_KEY = 'guild_status';
  private readonly GUILD_REWARDS_KEY = 'guild_rewards';
  private readonly GUILD_BASE_REWARD = 100; // +100 Py base reward

  private constructor() {}

  public static getInstance(): GuildService {
    if (!GuildService.instance) {
      GuildService.instance = new GuildService();
    }
    return GuildService.instance;
  }

  /**
   * Check if user can claim guild reward for a provider
   * Requires Active (on-chain) transaction to be completed
   */
  async canClaimGuildReward(provider: string, hasActiveTransaction: boolean = false): Promise<boolean> {
    try {
      // Guild requires Active (on-chain) transaction
      if (!hasActiveTransaction) {
        return false;
      }

      const guildStatus = await this.getGuildStatus();
      const rewards = await this.getGuildRewards();
      
      // Check if already claimed for this provider today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const existingReward = rewards.find(r => {
        const rewardDate = new Date(r.claimedAt);
        rewardDate.setHours(0, 0, 0, 0);
        return r.provider === provider && rewardDate.getTime() === today.getTime();
      });
      
      if (existingReward) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking guild reward eligibility:', error);
      return false;
    }
  }

  /**
   * Claim guild reward for a provider
   * Requires Active (on-chain) transaction to be completed
   */
  async claimGuildReward(provider: string, hasActiveTransaction: boolean = false, buffs: number = 1, benefits: number = 1): Promise<{ success: boolean; reward?: number; error?: string }> {
    try {
      const canClaim = await this.canClaimGuildReward(provider, hasActiveTransaction);
      if (!canClaim) {
        return {
          success: false,
          error: hasActiveTransaction 
            ? 'Guild reward not available for this provider or already claimed today'
            : 'Guild reward requires Active (on-chain) transaction to be completed first'
        };
      }

      // Calculate reward with buffs and benefits
      const baseReward = this.GUILD_BASE_REWARD;
      const totalReward = Math.floor(baseReward * buffs * benefits);

      // Create reward record
      const reward: GuildReward = {
        id: `${provider}_${Date.now()}`,
        provider,
        amount: totalReward,
        claimedAt: new Date(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      };

      // Save reward
      await this.saveGuildReward(reward);

      // Update guild status
      await this.updateGuildStatus(totalReward);

      return {
        success: true,
        reward: totalReward
      };
    } catch (error) {
      console.error('Error claiming guild reward:', error);
      return {
        success: false,
        error: 'Failed to claim guild reward'
      };
    }
  }

  /**
   * Get guild status
   */
  async getGuildStatus(): Promise<GuildStatus> {
    try {
      const statusJson = await AsyncStorage.getItem(this.GUILD_KEY);
      if (statusJson) {
        const status = JSON.parse(statusJson);
        return {
          ...status,
          lastClaimed: status.lastClaimed ? new Date(status.lastClaimed) : undefined
        };
      }
      
      return {
        hasClaimedGuild: false,
        availableReward: this.GUILD_BASE_REWARD,
        totalClaimed: 0,
        totalGuildEarned: 0
      };
    } catch (error) {
      console.error('Error getting guild status:', error);
      return {
        hasClaimedGuild: false,
        availableReward: this.GUILD_BASE_REWARD,
        totalClaimed: 0,
        totalGuildEarned: 0
      };
    }
  }

  /**
   * Get all guild rewards
   */
  async getGuildRewards(): Promise<GuildReward[]> {
    try {
      const rewardsJson = await AsyncStorage.getItem(this.GUILD_REWARDS_KEY);
      if (rewardsJson) {
        const rewards = JSON.parse(rewardsJson);
        return rewards.map((r: any) => ({
          ...r,
          claimedAt: new Date(r.claimedAt),
          expiresAt: new Date(r.expiresAt)
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting guild rewards:', error);
      return [];
    }
  }

  /**
   * Get active guild rewards (not expired)
   */
  async getActiveGuildRewards(): Promise<GuildReward[]> {
    try {
      const rewards = await this.getGuildRewards();
      const now = new Date();
      return rewards.filter(reward => reward.expiresAt > now);
    } catch (error) {
      console.error('Error getting active guild rewards:', error);
      return [];
    }
  }

  /**
   * Calculate total active guild rewards
   */
  async getTotalActiveGuildRewards(): Promise<number> {
    try {
      const activeRewards = await this.getActiveGuildRewards();
      return activeRewards.reduce((total, reward) => total + reward.amount, 0);
    } catch (error) {
      console.error('Error calculating total active guild rewards:', error);
      return 0;
    }
  }

  /**
   * Check if user has claimed guild reward today
   */
  async hasClaimedGuildToday(): Promise<boolean> {
    try {
      const status = await this.getGuildStatus();
      if (!status.lastClaimed) return false;

      const today = new Date();
      const lastClaimed = new Date(status.lastClaimed);
      
      return today.toDateString() === lastClaimed.toDateString();
    } catch (error) {
      console.error('Error checking if guild claimed today:', error);
      return false;
    }
  }

  /**
   * Get available providers for guild reward
   */
  async getAvailableProvidersForGuild(allProviders: string[]): Promise<string[]> {
    try {
      const rewards = await this.getGuildRewards();
      const claimedProviders = rewards.map(r => r.provider);
      
      return allProviders.filter(provider => !claimedProviders.includes(provider));
    } catch (error) {
      console.error('Error getting available providers for guild:', error);
      return allProviders;
    }
  }

  /**
   * Reset guild status (for testing or admin purposes)
   */
  async resetGuildStatus(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.GUILD_KEY);
      await AsyncStorage.removeItem(this.GUILD_REWARDS_KEY);
    } catch (error) {
      console.error('Error resetting guild status:', error);
    }
  }

  /**
   * Save guild reward
   */
  private async saveGuildReward(reward: GuildReward): Promise<void> {
    try {
      const rewards = await this.getGuildRewards();
      rewards.push(reward);
      await AsyncStorage.setItem(this.GUILD_REWARDS_KEY, JSON.stringify(rewards));
    } catch (error) {
      console.error('Error saving guild reward:', error);
      throw error;
    }
  }

  /**
   * Update guild status
   */
  private async updateGuildStatus(rewardAmount: number): Promise<void> {
    try {
      const status = await this.getGuildStatus();
      const updatedStatus: GuildStatus = {
        hasClaimedGuild: true,
        availableReward: this.GUILD_BASE_REWARD,
        lastClaimed: new Date(),
        totalClaimed: status.totalClaimed + rewardAmount,
        totalGuildEarned: status.totalGuildEarned + rewardAmount
      };
      
      await AsyncStorage.setItem(this.GUILD_KEY, JSON.stringify(updatedStatus));
    } catch (error) {
      console.error('Error updating guild status:', error);
      throw error;
    }
  }

  /**
   * Clean up expired rewards
   */
  async cleanupExpiredRewards(): Promise<void> {
    try {
      const rewards = await this.getGuildRewards();
      const now = new Date();
      const activeRewards = rewards.filter(reward => reward.expiresAt > now);
      
      await AsyncStorage.setItem(this.GUILD_REWARDS_KEY, JSON.stringify(activeRewards));
    } catch (error) {
      console.error('Error cleaning up expired rewards:', error);
    }
  }
}
