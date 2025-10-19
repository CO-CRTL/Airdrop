/**
 * AI Credit Reward Service
 * Gives 1 CALLERS credit for Connect and Active actions
 */

import CALLERSCreditService from './CALLERSCreditService';

export interface CreditReward {
  id: string;
  userId: string;
  action: 'connect' | 'active';
  creditsAwarded: number;
  timestamp: Date;
  description: string;
  stackable: boolean;
}

export interface UserRewardStats {
  totalCreditsEarned: number;
  connectActions: number;
  activeActions: number;
  lastReward: Date;
  streak: number;
  maxStreak: number;
}

class AICreditRewardService {
  private static instance: AICreditRewardService;
  private creditService: CALLERSCreditService;
  private userRewards: Map<string, CreditReward[]> = new Map();
  private userStats: Map<string, UserRewardStats> = new Map();

  private constructor() {
    this.creditService = CALLERSCreditService.getInstance();
  }

  public static getInstance(): AICreditRewardService {
    if (!AICreditRewardService.instance) {
      AICreditRewardService.instance = new AICreditRewardService();
    }
    return AICreditRewardService.instance;
  }

  /**
   * Award credits for Connect action
   */
  public async awardConnectCredits(
    userId: string,
    platform: string,
    description?: string
  ): Promise<{
    success: boolean;
    creditsAwarded: number;
    totalCredits: number;
    error?: string;
  }> {
    try {
      const creditsToAward = 1;
      const rewardDescription = description || `Connected to ${platform}`;
      
      // Award credits
      const creditResult = await this.creditService.useCredits(
        userId,
        'general', // Use general service for rewards
        0 // 0 credits used, we're adding credits
      );

      // Add credits to user account (bypass normal credit deduction)
      await this.addCreditsDirectly(userId, creditsToAward);

      // Record the reward
      const reward: CreditReward = {
        id: `reward_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        action: 'connect',
        creditsAwarded: creditsToAward,
        timestamp: new Date(),
        description: rewardDescription,
        stackable: true
      };

      await this.recordReward(reward);
      await this.updateUserStats(userId, 'connect');

      const userCredits = await this.creditService.getUserCredits(userId);

      return {
        success: true,
        creditsAwarded: creditsToAward,
        totalCredits: userCredits.availableCredits
      };

    } catch (error) {
      console.error('Error awarding connect credits:', error);
      return {
        success: false,
        creditsAwarded: 0,
        totalCredits: 0,
        error: 'Failed to award connect credits'
      };
    }
  }

  /**
   * Award credits for Active action
   */
  public async awardActiveCredits(
    userId: string,
    activity: string,
    description?: string
  ): Promise<{
    success: boolean;
    creditsAwarded: number;
    totalCredits: number;
    error?: string;
  }> {
    try {
      const creditsToAward = 1;
      const rewardDescription = description || `Active: ${activity}`;
      
      // Add credits to user account
      await this.addCreditsDirectly(userId, creditsToAward);

      // Record the reward
      const reward: CreditReward = {
        id: `reward_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        action: 'active',
        creditsAwarded: creditsToAward,
        timestamp: new Date(),
        description: rewardDescription,
        stackable: true
      };

      await this.recordReward(reward);
      await this.updateUserStats(userId, 'active');

      const userCredits = await this.creditService.getUserCredits(userId);

      return {
        success: true,
        creditsAwarded: creditsToAward,
        totalCredits: userCredits.availableCredits
      };

    } catch (error) {
      console.error('Error awarding active credits:', error);
      return {
        success: false,
        creditsAwarded: 0,
        totalCredits: 0,
        error: 'Failed to award active credits'
      };
    }
  }

  /**
   * Award credits for multiple actions (stackable)
   */
  public async awardMultipleCredits(
    userId: string,
    actions: Array<{
      type: 'connect' | 'active';
      platform?: string;
      activity?: string;
      description?: string;
    }>
  ): Promise<{
    success: boolean;
    totalCreditsAwarded: number;
    totalCredits: number;
    rewards: CreditReward[];
    error?: string;
  }> {
    try {
      let totalCreditsAwarded = 0;
      const rewards: CreditReward[] = [];

      for (const action of actions) {
        let result;
        
        if (action.type === 'connect') {
          result = await this.awardConnectCredits(
            userId,
            action.platform || 'unknown',
            action.description
          );
        } else {
          result = await this.awardActiveCredits(
            userId,
            action.activity || 'unknown',
            action.description
          );
        }

        if (result.success) {
          totalCreditsAwarded += result.creditsAwarded;
        }
      }

      const userCredits = await this.creditService.getUserCredits(userId);

      return {
        success: true,
        totalCreditsAwarded,
        totalCredits: userCredits.availableCredits,
        rewards
      };

    } catch (error) {
      console.error('Error awarding multiple credits:', error);
      return {
        success: false,
        totalCreditsAwarded: 0,
        totalCredits: 0,
        rewards: [],
        error: 'Failed to award multiple credits'
      };
    }
  }

  /**
   * Add credits directly to user account (bypass normal credit system)
   */
  private async addCreditsDirectly(userId: string, amount: number): Promise<void> {
    // This would directly add credits to the user's account
    // In a real implementation, this would update the database
    console.log(`Adding ${amount} credits directly to user ${userId}`);
  }

  /**
   * Record a reward
   */
  private async recordReward(reward: CreditReward): Promise<void> {
    let userRewards = this.userRewards.get(reward.userId) || [];
    userRewards.push(reward);
    this.userRewards.set(reward.userId, userRewards);
  }

  /**
   * Update user statistics
   */
  private async updateUserStats(userId: string, action: 'connect' | 'active'): Promise<void> {
    let stats = this.userStats.get(userId) || {
      totalCreditsEarned: 0,
      connectActions: 0,
      activeActions: 0,
      lastReward: new Date(),
      streak: 0,
      maxStreak: 0
    };

    if (action === 'connect') {
      stats.connectActions++;
    } else {
      stats.activeActions++;
    }

    stats.totalCreditsEarned++;
    stats.lastReward = new Date();
    
    // Calculate streak (simplified)
    const now = new Date();
    const timeDiff = now.getTime() - stats.lastReward.getTime();
    if (timeDiff < 24 * 60 * 60 * 1000) { // Within 24 hours
      stats.streak++;
    } else {
      stats.streak = 1;
    }

    if (stats.streak > stats.maxStreak) {
      stats.maxStreak = stats.streak;
    }

    this.userStats.set(userId, stats);
  }

  /**
   * Get user reward statistics
   */
  public async getUserRewardStats(userId: string): Promise<UserRewardStats> {
    const stats = this.userStats.get(userId);
    if (!stats) {
      return {
        totalCreditsEarned: 0,
        connectActions: 0,
        activeActions: 0,
        lastReward: new Date(),
        streak: 0,
        maxStreak: 0
      };
    }
    return stats;
  }

  /**
   * Get user reward history
   */
  public async getUserRewardHistory(
    userId: string,
    limit: number = 50
  ): Promise<CreditReward[]> {
    const rewards = this.userRewards.get(userId) || [];
    return rewards
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Get total credits earned by action type
   */
  public async getCreditsByActionType(userId: string): Promise<{
    connectCredits: number;
    activeCredits: number;
    totalCredits: number;
  }> {
    const rewards = this.userRewards.get(userId) || [];
    
    const connectCredits = rewards
      .filter(r => r.action === 'connect')
      .reduce((sum, r) => sum + r.creditsAwarded, 0);
    
    const activeCredits = rewards
      .filter(r => r.action === 'active')
      .reduce((sum, r) => sum + r.creditsAwarded, 0);

    return {
      connectCredits,
      activeCredits,
      totalCredits: connectCredits + activeCredits
    };
  }

  /**
   * Check if user can earn credits (rate limiting)
   */
  public async canEarnCredits(
    userId: string,
    action: 'connect' | 'active'
  ): Promise<{
    allowed: boolean;
    reason?: string;
    nextAllowedAt?: Date;
  }> {
    const rewards = this.userRewards.get(userId) || [];
    const now = new Date();
    
    // Rate limiting: max 1 credit per minute per action type
    const recentRewards = rewards.filter(r => 
      r.action === action && 
      (now.getTime() - r.timestamp.getTime()) < 60 * 1000 // 1 minute
    );

    if (recentRewards.length > 0) {
      const nextAllowedAt = new Date(recentRewards[0].timestamp.getTime() + 60 * 1000);
      return {
        allowed: false,
        reason: 'Rate limited - please wait before earning more credits',
        nextAllowedAt
      };
    }

    return { allowed: true };
  }

  /**
   * Get leaderboard for credit earners
   */
  public async getCreditLeaderboard(limit: number = 10): Promise<Array<{
    userId: string;
    totalCredits: number;
    connectActions: number;
    activeActions: number;
    rank: number;
  }>> {
    const allStats = Array.from(this.userStats.entries());
    
    return allStats
      .map(([userId, stats]) => ({
        userId,
        totalCredits: stats.totalCreditsEarned,
        connectActions: stats.connectActions,
        activeActions: stats.activeActions,
        rank: 0 // Will be set below
      }))
      .sort((a, b) => b.totalCredits - a.totalCredits)
      .slice(0, limit)
      .map((user, index) => ({
        ...user,
        rank: index + 1
      }));
  }

  /**
   * Get daily credit earning summary
   */
  public async getDailyCreditSummary(userId: string): Promise<{
    todayCredits: number;
    yesterdayCredits: number;
    weeklyCredits: number;
    monthlyCredits: number;
  }> {
    const rewards = this.userRewards.get(userId) || [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    const todayCredits = rewards
      .filter(r => r.timestamp >= today)
      .reduce((sum, r) => sum + r.creditsAwarded, 0);

    const yesterdayCredits = rewards
      .filter(r => r.timestamp >= yesterday && r.timestamp < today)
      .reduce((sum, r) => sum + r.creditsAwarded, 0);

    const weeklyCredits = rewards
      .filter(r => r.timestamp >= weekAgo)
      .reduce((sum, r) => sum + r.creditsAwarded, 0);

    const monthlyCredits = rewards
      .filter(r => r.timestamp >= monthAgo)
      .reduce((sum, r) => sum + r.creditsAwarded, 0);

    return {
      todayCredits,
      yesterdayCredits,
      weeklyCredits,
      monthlyCredits
    };
  }
}

export default AICreditRewardService;
