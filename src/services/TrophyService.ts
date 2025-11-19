import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import SeasonService from './SeasonService';

const client = generateClient<Schema>();

export interface Trophy {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  points: number;
  category: 'mining' | 'social' | 'achievement' | 'platform' | 'special';
  requirements: {
    type: 'py_earned' | 'days_active' | 'trophies_earned' | 'platform_connected' | 'custom';
    value: number;
    description: string;
  };
  earnedAt?: Date;
  isEarned: boolean;
}

export interface TrophyProgress {
  trophyId: string;
  currentProgress: number;
  requiredProgress: number;
  percentage: number;
  isEarned: boolean;
}

export default class TrophyService {
  private static instance: TrophyService;
  private readonly TROPHY_DEFINITIONS: Trophy[] = [
    // Mining Trophies
    {
      id: 'first_py',
      name: 'First Steps',
      description: 'Earn your first Py token',
      icon: 'star',
      rarity: 'common',
      points: 10,
      category: 'mining',
      requirements: {
        type: 'py_earned',
        value: 1,
        description: 'Earn 1 Py token',
      },
      isEarned: false,
    },
    {
      id: 'py_collector',
      name: 'Py Collector',
      description: 'Earn 1,000 Py tokens',
      icon: 'diamond',
      rarity: 'rare',
      points: 50,
      category: 'mining',
      requirements: {
        type: 'py_earned',
        value: 1000,
        description: 'Earn 1,000 Py tokens',
      },
      isEarned: false,
    },
    {
      id: 'py_master',
      name: 'Py Master',
      description: 'Earn 10,000 Py tokens',
      icon: 'trophy',
      rarity: 'epic',
      points: 100,
      category: 'mining',
      requirements: {
        type: 'py_earned',
        value: 10000,
        description: 'Earn 10,000 Py tokens',
      },
      isEarned: false,
    },
    {
      id: 'py_legend',
      name: 'Py Legend',
      description: 'Earn 100,000 Py tokens',
      icon: 'crown',
      rarity: 'legendary',
      points: 500,
      category: 'mining',
      requirements: {
        type: 'py_earned',
        value: 100000,
        description: 'Earn 100,000 Py tokens',
      },
      isEarned: false,
    },
    // Activity Trophies
    {
      id: 'week_warrior',
      name: 'Week Warrior',
      description: 'Stay active for 7 consecutive days',
      icon: 'calendar',
      rarity: 'common',
      points: 25,
      category: 'achievement',
      requirements: {
        type: 'days_active',
        value: 7,
        description: 'Stay active for 7 consecutive days',
      },
      isEarned: false,
    },
    {
      id: 'month_master',
      name: 'Month Master',
      description: 'Stay active for 30 consecutive days',
      icon: 'calendar-outline',
      rarity: 'rare',
      points: 100,
      category: 'achievement',
      requirements: {
        type: 'days_active',
        value: 30,
        description: 'Stay active for 30 consecutive days',
      },
      isEarned: false,
    },
    {
      id: 'year_yokai',
      name: 'Year Yokai',
      description: 'Stay active for 365 consecutive days',
      icon: 'time',
      rarity: 'legendary',
      points: 1000,
      category: 'achievement',
      requirements: {
        type: 'days_active',
        value: 365,
        description: 'Stay active for 365 consecutive days',
      },
      isEarned: false,
    },
    // Platform Trophies
    {
      id: 'platform_connector',
      name: 'Platform Connector',
      description: 'Connect to 5 different platforms',
      icon: 'link',
      rarity: 'rare',
      points: 75,
      category: 'platform',
      requirements: {
        type: 'platform_connected',
        value: 5,
        description: 'Connect to 5 different platforms',
      },
      isEarned: false,
    },
    {
      id: 'platform_master',
      name: 'Platform Master',
      description: 'Connect to 10 different platforms',
      icon: 'globe',
      rarity: 'epic',
      points: 200,
      category: 'platform',
      requirements: {
        type: 'platform_connected',
        value: 10,
        description: 'Connect to 10 different platforms',
      },
      isEarned: false,
    },
    // Social Trophies
    {
      id: 'trophy_hunter',
      name: 'Trophy Hunter',
      description: 'Earn 10 different trophies',
      icon: 'medal',
      rarity: 'epic',
      points: 150,
      category: 'social',
      requirements: {
        type: 'trophies_earned',
        value: 10,
        description: 'Earn 10 different trophies',
      },
      isEarned: false,
    },
    {
      id: 'trophy_collector',
      name: 'Trophy Collector',
      description: 'Earn 25 different trophies',
      icon: 'ribbon',
      rarity: 'legendary',
      points: 500,
      category: 'social',
      requirements: {
        type: 'trophies_earned',
        value: 25,
        description: 'Earn 25 different trophies',
      },
      isEarned: false,
    },

    // Medium Trophies
    {
      id: 'first_medium_post',
      name: 'First Medium Post',
      description: 'Publish your first Medium article',
      icon: 'book',
      rarity: 'common',
      points: 10,
      category: 'achievement',
      requirements: {
        type: 'custom',
        value: 1,
        description: 'medium_posts_published >= 1',
      },
      isEarned: false,
    },
    {
      id: 'medium_author',
      name: 'Medium Author',
      description: 'Publish 10 Medium articles',
      icon: 'medal',
      rarity: 'rare',
      points: 50,
      category: 'achievement',
      requirements: {
        type: 'custom',
        value: 10,
        description: 'medium_posts_published >= 10',
      },
      isEarned: false,
    },
    {
      id: 'deep_writer',
      name: 'Deep Writer',
      description: 'Write 20,000 words on Medium',
      icon: 'document-text',
      rarity: 'epic',
      points: 100,
      category: 'achievement',
      requirements: {
        type: 'custom',
        value: 20000,
        description: 'medium_words_written >= 20000',
      },
      isEarned: false,
    },

    // Pinterest Trophies
    {
      id: 'pinterest_starter',
      name: 'Pinterest Starter',
      description: 'Create your first pin',
      icon: 'pin',
      rarity: 'common',
      points: 10,
      category: 'achievement',
      requirements: {
        type: 'custom',
        value: 1,
        description: 'pinterest_pins_created >= 1',
      },
      isEarned: false,
    },
    {
      id: 'pin_pro',
      name: 'Pin Pro',
      description: 'Create 50 pins',
      icon: 'images',
      rarity: 'rare',
      points: 50,
      category: 'achievement',
      requirements: {
        type: 'custom',
        value: 50,
        description: 'pinterest_pins_created >= 50',
      },
      isEarned: false,
    },
    {
      id: 'curator',
      name: 'Curator',
      description: 'Create 5 boards',
      icon: 'albums',
      rarity: 'rare',
      points: 30,
      category: 'achievement',
      requirements: {
        type: 'custom',
        value: 5,
        description: 'pinterest_boards_created >= 5',
      },
      isEarned: false,
    },
  ];

  private constructor() {}

  public static getInstance(): TrophyService {
    if (!TrophyService.instance) {
      TrophyService.instance = new TrophyService();
    }
    return TrophyService.instance;
  }

  /**
   * Get user's seasonal trophy points for current season (sum of trophy points earned within season window)
   */
  async getUserSeasonTrophyPoints(userId: string): Promise<number> {
    try {
      const season = await SeasonService.getInstance().getCurrentSeason();
      const { data: earnedTrophies } = await client.models.UserTrophy.list({
        filter: {
          userId: { eq: userId },
          earnedAt: { ge: season.startsAt.toISOString() }
        },
      } as any);
      const total = (earnedTrophies || [])
        .filter((t: any) => !!t.earnedAt && new Date(t.earnedAt) < season.endsAt)
        .reduce((sum: number, t: any) => sum + (t.points || 0), 0);
      return total;
    } catch (error) {
      console.error('Error getting seasonal trophy points:', error);
      return 0;
    }
  }

  /**
   * End-of-season: burn PY for trophies and (optionally) archive/reset season state per user
   * Returns burned amount summary. Intended to be called by a scheduler per user.
   */
  async burnPYForSeasonAndReset(userId: string): Promise<{ ok: boolean; burnedPy: number }>{
    try {
      const seasonalPoints = await this.getUserSeasonTrophyPoints(userId);
      // Rule-of-thumb: burn amount equals seasonal trophy points (adjust if policy differs)
      const burnAmountPy = seasonalPoints;
      const result = await SeasonService.getInstance().burnSeasonPYForUser(userId, burnAmountPy);
      // Reset is implicit: next season window ignores prior earnedAt timestamps
      return result;
    } catch (error) {
      console.error('Seasonal burn/reset failed:', error);
      return { ok: false, burnedPy: 0 };
    }
  }

  /**
   * Get all available trophies with user's progress
   */
  async getUserTrophies(userId: string): Promise<Trophy[]> {
    try {
      const user = await getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      // Get user's earned trophies
      const { data: earnedTrophies } = await client.models.UserTrophy.list({
        filter: { userId: { eq: userId } },
      });

      const earnedTrophyIds = new Set(earnedTrophies?.map(t => t.trophyId) || []);

      // Get user stats for progress calculation
      const userStats = await this.getUserStats(userId);

      // Process trophies with earned status and progress
      const trophies = this.TROPHY_DEFINITIONS.map(trophy => {
        const isEarned = earnedTrophyIds.has(trophy.id);
        const earnedTrophy = earnedTrophies?.find(t => t.trophyId === trophy.id);
        
        return {
          ...trophy,
          isEarned,
          earnedAt: earnedTrophy?.earnedAt ? new Date(earnedTrophy.earnedAt) : undefined,
        };
      });

      return trophies;
    } catch (error) {
      console.error('Error getting user trophies:', error);
      return this.TROPHY_DEFINITIONS;
    }
  }

  /**
   * Get trophy progress for a specific trophy
   */
  async getTrophyProgress(userId: string, trophyId: string): Promise<TrophyProgress | null> {
    try {
      const trophy = this.TROPHY_DEFINITIONS.find(t => t.id === trophyId);
      if (!trophy) return null;

      const userStats = await this.getUserStats(userId);
      const currentProgress = this.calculateProgress(userStats, trophy.requirements);
      const requiredProgress = trophy.requirements.value;
      const percentage = Math.min((currentProgress / requiredProgress) * 100, 100);
      const isEarned = currentProgress >= requiredProgress;

      return {
        trophyId,
        currentProgress,
        requiredProgress,
        percentage,
        isEarned,
      };
    } catch (error) {
      console.error('Error getting trophy progress:', error);
      return null;
    }
  }

  /**
   * Check and award trophies based on user stats
   */
  async checkAndAwardTrophies(userId: string): Promise<Trophy[]> {
    try {
      const userStats = await this.getUserStats(userId);
      const newlyEarnedTrophies: Trophy[] = [];

      for (const trophy of this.TROPHY_DEFINITIONS) {
        const progress = this.calculateProgress(userStats, trophy.requirements);
        
        if (progress >= trophy.requirements.value) {
          // Check if already earned
          const { data: existingTrophy } = await client.models.UserTrophy.list({
            filter: { 
              userId: { eq: userId },
              trophyId: { eq: trophy.id }
            },
          });

          if (!existingTrophy || existingTrophy.length === 0) {
            // Award the trophy
            await client.models.UserTrophy.create({
              userId,
              trophyId: trophy.id,
              earnedAt: new Date().toISOString(),
              points: trophy.points,
            } as any);

            newlyEarnedTrophies.push(trophy);
          }
        }
      }

      return newlyEarnedTrophies;
    } catch (error) {
      console.error('Error checking and awarding trophies:', error);
      return [];
    }
  }

  /**
   * Get user's total trophy points
   */
  async getUserTrophyPoints(userId: string): Promise<number> {
    try {
      const { data: earnedTrophies } = await client.models.UserTrophy.list({
        filter: { userId: { eq: userId } },
      });

      return earnedTrophies?.reduce((total, trophy) => total + (trophy.points || 0), 0) || 0;
    } catch (error) {
      console.error('Error getting user trophy points:', error);
      return 0;
    }
  }

  /**
   * Get user stats for trophy calculations
   */
  private async getUserStats(userId: string): Promise<{
    totalPyEarned: number;
    daysActive: number;
    platformsConnected: number;
    trophiesEarned: number;
    customCounters?: Record<string, number>;
  }> {
    try {
      // Get total Py earned
      const { data: pyTransactions } = await client.models.PyTransaction.list({
        filter: { 
          userId: { eq: userId },
          type: { eq: 'earned' }
        },
      });
      const totalPyEarned = pyTransactions?.reduce((total, tx) => total + (tx.amount || 0), 0) || 0;

      // Get days active (simplified - would need proper calculation)
      const { data: activityLogs } = await client.models.ActivityLog.list({
        filter: { userId: { eq: userId } },
      });
      const uniqueDays = new Set(activityLogs?.map(log => 
        new Date(log.createdAt || '').toDateString()
      )).size;

      // Get platforms connected
      const { data: oauthConnections } = await client.models.OAuthConnection.list({
        filter: { userId: { eq: userId } },
      });
      const platformsConnected = oauthConnections?.length || 0;

      // Get trophies earned
      const { data: earnedTrophies } = await client.models.UserTrophy.list({
        filter: { userId: { eq: userId } },
      });
      const trophiesEarned = earnedTrophies?.length || 0;

      // Custom counters (Medium/Pinterest) can be sourced from a stats service; default empty for now
      let customCounters: Record<string, number> = {};

      return {
        totalPyEarned,
        daysActive: uniqueDays,
        platformsConnected,
        trophiesEarned,
        customCounters,
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        totalPyEarned: 0,
        daysActive: 0,
        platformsConnected: 0,
        trophiesEarned: 0,
        customCounters: {},
      };
    }
  }

  /**
   * Calculate progress for a specific trophy requirement
   */
  private calculateProgress(userStats: any, requirements: Trophy['requirements']): number {
    switch (requirements.type) {
      case 'py_earned':
        return userStats.totalPyEarned;
      case 'days_active':
        return userStats.daysActive;
      case 'platform_connected':
        return userStats.platformsConnected;
      case 'trophies_earned':
        return userStats.trophiesEarned;
      case 'custom': {
        // Expect userStats.customCounters to contain keyed counters
        // e.g., { medium_posts_published: number, medium_words_written: number, pinterest_pins_created: number, pinterest_boards_created: number }
        const key = (requirements.description || '').split(' ')[0]; // e.g., 'medium_posts_published'
        const value = userStats.customCounters?.[key] || 0;
        return value;
      }
      default:
        return 0;
    }
  }

  /**
   * Get trophies by category
   */
  getTrophiesByCategory(category: Trophy['category']): Trophy[] {
    return this.TROPHY_DEFINITIONS.filter(trophy => trophy.category === category);
  }

  /**
   * Get trophies by rarity
   */
  getTrophiesByRarity(rarity: Trophy['rarity']): Trophy[] {
    return this.TROPHY_DEFINITIONS.filter(trophy => trophy.rarity === rarity);
  }

  /**
   * Burn 10 PY or equivalent CO (based on ADA) for a trophy
   * Value is sent to community smart contracts:
   * - 25% Short-Medium
   * - 25% Long (released at proposals)
   * - 10% $snekpit
   * - 40% $burnsnek
   */
  async burnForTrophy(
    userId: string,
    trophyId: string,
    burnType: 'py' | 'co' = 'py',
    adaPrice?: number // Current ADA price for CO conversion
  ): Promise<{ success: boolean; error?: string; transactionHash?: string; distribution?: any }> {
    try {
      const trophy = this.TROPHY_DEFINITIONS.find(t => t.id === trophyId);
      if (!trophy) {
        return { success: false, error: 'Trophy not found' };
      }

      const BURN_AMOUNT_PY = 10;
      // CO amount is equivalent based on ADA price
      const BURN_AMOUNT_CO = adaPrice ? BURN_AMOUNT_PY / adaPrice : 10;

      const burnAmount = burnType === 'py' ? BURN_AMOUNT_PY : BURN_AMOUNT_CO;
      
      // Distribution percentages
      const SHORT_MEDIUM_PERCENT = 0.25; // 25%
      const LONG_PERCENT = 0.25; // 25% (released at proposals)
      const SNEKPIT_PERCENT = 0.10; // 10%
      const BURNSNEK_PERCENT = 0.40; // 40%

      const distribution = {
        shortMedium: burnAmount * SHORT_MEDIUM_PERCENT,
        long: burnAmount * LONG_PERCENT,
        snekpit: burnAmount * SNEKPIT_PERCENT,
        burnsnek: burnAmount * BURNSNEK_PERCENT,
      };

      // Burn tokens and distribute to community smart contracts
      console.log(`Burning ${burnAmount} ${burnType.toUpperCase()} for trophy ${trophyId}`);
      console.log('Distribution:', distribution);
      
      // TODO: Integrate with actual on-chain burn and distribution mechanism
      // This would:
      // 1. Burn tokens on-chain
      // 2. Send 25% to Short-Medium contract
      // 3. Send 25% to Long contract (released at proposals)
      // 4. Send 10% to $snekpit
      // 5. Send 40% to $burnsnek
        
      // Award trophy after successful burn
      const { data: existingTrophy } = await client.models.UserTrophy.list({
        filter: { 
          userId: { eq: userId },
          trophyId: { eq: trophyId }
        },
      });

      if (!existingTrophy || existingTrophy.length === 0) {
        await client.models.UserTrophy.create({
          userId,
          trophyId,
          earnedAt: new Date().toISOString(),
          points: trophy.points,
          burnedPy: burnType === 'py' ? burnAmount : 0,
          burnedCo: burnType === 'co' ? burnAmount : 0,
          burnType,
          distribution,
        } as any);
      }

      return { 
        success: true, 
        transactionHash: `${burnType}_burn_${Date.now()}`,
        distribution,
      };
    } catch (error) {
      console.error('Error burning for trophy:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to burn for trophy',
      };
    }
  }
}
