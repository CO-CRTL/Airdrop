/**
 * Stars and Trophy System
 * Stars = XP/Points, Trophies = Py burning for prestige
 */

export interface UserStars {
  userId: string;
  totalStars: number;
  starsByPlatform: { [platformId: string]: number };
  starsByAction: { [action: string]: number };
  level: number;
  experience: number;
  nextLevelExp: number;
  lastUpdated: Date;
  achievements: Achievement[];
  leaderboardPosition: number;
}

export interface Trophy {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  pyCost: number;
  platformId: string;
  platformName: string;
  awardedAt: Date;
  awardedBy: string;
  isActive: boolean;
  benefits: TrophyBenefits;
}

export interface TrophyBenefits {
  apiRateLimit: number;
  prioritySupport: boolean;
  customBranding: boolean;
  advancedAnalytics: boolean;
  revenueShare: number;
  featuredPlacement: boolean;
  exclusiveAccess: string[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'stars' | 'platform' | 'social' | 'content' | 'gaming' | 'sports';
  requirement: number;
  current: number;
  completed: boolean;
  completedAt?: Date;
  reward: {
    stars: number;
    credits: number;
    py: number;
  };
}

export interface PlatformLevel {
  platformId: string;
  platformName: string;
  level: number;
  experience: number;
  nextLevelExp: number;
  starsEarned: number;
  starsGiven: number;
  rank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  lastActivity: Date;
  achievements: Achievement[];
}

export interface StarsTransaction {
  id: string;
  userId: string;
  platformId: string;
  action: string;
  starsEarned: number;
  starsGiven: number;
  timestamp: Date;
  description: string;
  multiplier: number;
}

export interface TrophyTransaction {
  id: string;
  userId: string;
  platformId: string;
  trophyId: string;
  pyBurned: number;
  timestamp: Date;
  transactionHash?: string;
  status: 'pending' | 'confirmed' | 'failed';
}

class StarsTrophyService {
  private static instance: StarsTrophyService;
  private userStars: Map<string, UserStars> = new Map();
  private userTrophies: Map<string, Trophy[]> = new Map();
  private platformLevels: Map<string, Map<string, PlatformLevel>> = new Map();
  private starsTransactions: Map<string, StarsTransaction[]> = new Map();
  private trophyTransactions: Map<string, TrophyTransaction[]> = new Map();
  private achievements: Map<string, Achievement> = new Map();

  // XP configuration
  private static readonly BASE_LEVEL_REQUIREMENT = 100; // Level 1 requirement
  private static readonly LEVEL_GROWTH_MULTIPLIER = 1.2215; // 22.15% growth per level
  private static readonly VIEW_SECOND_XP = 1; // 1 XP per second of view time
  private static readonly STAR_XP = 3; // 3 XP per star
  private static readonly COMMENT_XP = 10; // 10 XP per comment/interaction

  private constructor() {
    this.initializeAchievements();
  }

  public static getInstance(): StarsTrophyService {
    if (!StarsTrophyService.instance) {
      StarsTrophyService.instance = new StarsTrophyService();
    }
    return StarsTrophyService.instance;
  }

  /**
   * Initialize achievements
   */
  private initializeAchievements(): void {
    const achievementConfigs = [
      // Stars achievements
      {
        id: 'first_star',
        name: 'First Star',
        description: 'Earn your first star',
        icon: '⭐',
        category: 'stars',
        requirement: 1,
        reward: { stars: 10, credits: 5, py: 0 }
      },
      {
        id: 'star_collector',
        name: 'Star Collector',
        description: 'Earn 100 stars',
        icon: '⭐⭐',
        category: 'stars',
        requirement: 100,
        reward: { stars: 50, credits: 25, py: 10 }
      },
      {
        id: 'star_master',
        name: 'Star Master',
        description: 'Earn 1,000 stars',
        icon: '⭐⭐⭐',
        category: 'stars',
        requirement: 1000,
        reward: { stars: 200, credits: 100, py: 50 }
      },
      {
        id: 'star_legend',
        name: 'Star Legend',
        description: 'Earn 10,000 stars',
        icon: '🌟',
        category: 'stars',
        requirement: 10000,
        reward: { stars: 1000, credits: 500, py: 250 }
      },
      
      // Platform achievements
      {
        id: 'platform_explorer',
        name: 'Platform Explorer',
        description: 'Connect to 5 platforms',
        icon: '🔗',
        category: 'platform',
        requirement: 5,
        reward: { stars: 25, credits: 15, py: 5 }
      },
      {
        id: 'platform_master',
        name: 'Platform Master',
        description: 'Connect to 15 platforms',
        icon: '🔗🔗',
        category: 'platform',
        requirement: 15,
        reward: { stars: 100, credits: 50, py: 25 }
      },
      
      // Content achievements
      {
        id: 'content_creator',
        name: 'Content Creator',
        description: 'Upload 10 pieces of content',
        icon: '📝',
        category: 'content',
        requirement: 10,
        reward: { stars: 30, credits: 20, py: 10 }
      },
      {
        id: 'viral_creator',
        name: 'Viral Creator',
        description: 'Get 1,000 views on content',
        icon: '📈',
        category: 'content',
        requirement: 1000,
        reward: { stars: 75, credits: 40, py: 20 }
      },
      
      // Social achievements
      {
        id: 'social_butterfly',
        name: 'Social Butterfly',
        description: 'Make 100 social interactions',
        icon: '🦋',
        category: 'social',
        requirement: 100,
        reward: { stars: 40, credits: 25, py: 15 }
      },
      {
        id: 'community_leader',
        name: 'Community Leader',
        description: 'Lead 10 community discussions',
        icon: '👑',
        category: 'social',
        requirement: 10,
        reward: { stars: 60, credits: 35, py: 20 }
      }
    ];

    achievementConfigs.forEach(config => {
      this.achievements.set(config.id, config as Achievement);
    });
  }

  /**
   * Calculate XP gained from engagement signals
   */
  public calculateEngagementXp(params: { viewSeconds?: number; stars?: number; comments?: number }): number {
    const viewXp = (params.viewSeconds || 0) * StarsTrophyService.VIEW_SECOND_XP;
    const starXp = (params.stars || 0) * StarsTrophyService.STAR_XP;
    const commentXp = (params.comments || 0) * StarsTrophyService.COMMENT_XP;
    return Math.max(0, Math.floor(viewXp + starXp + commentXp));
  }

  /**
   * Get required XP to advance from a given level to the next
   * Level 1 requirement is 100 XP, then grows by ~22.15% per level.
   */
  public getLevelRequirement(level: number): number {
    if (level <= 1) return StarsTrophyService.BASE_LEVEL_REQUIREMENT;
    const req = StarsTrophyService.BASE_LEVEL_REQUIREMENT * Math.pow(StarsTrophyService.LEVEL_GROWTH_MULTIPLIER, level - 1);
    return Math.max(StarsTrophyService.BASE_LEVEL_REQUIREMENT, Math.floor(req));
  }

  /**
   * Calculate trophy-based XP multiplier
   * 100 trophies = 0.1x boost, max 100% (1000 trophies)
   * Trophies stack multiplicatively across platforms
   */
  public getTrophyXpMultiplier(userId: string): number {
    const trophies = this.userTrophies.get(userId) || [];
    const activeTrophies = trophies.filter(t => t.isActive);
    
    // Each trophy gives 0.001x boost (100 trophies = 0.1x)
    const trophyCount = activeTrophies.length;
    const baseMultiplier = trophyCount * 0.001;
    
    // Cap at 100% boost (1000 trophies)
    const cappedMultiplier = Math.min(baseMultiplier, 1.0);
    
    return 1 + cappedMultiplier;
  }

  /**
   * Award stars to user
   */
  public async awardStars(
    userId: string,
    platformId: string,
    action: string,
    stars: number,
    description?: string
  ): Promise<{
    success: boolean;
    totalStars: number;
    level: number;
    achievements: Achievement[];
    error?: string;
  }> {
    try {
      const userStars = await this.getUserStars(userId);
      const platformLevel = await this.getPlatformLevel(userId, platformId);

      // Calculate multiplier based on platform rank
      const multiplier = this.calculateStarsMultiplier(platformLevel.rank);
      const actualStars = Math.floor(stars * multiplier);

      // Award stars
      userStars.totalStars += actualStars;
      userStars.starsByPlatform[platformId] = (userStars.starsByPlatform[platformId] || 0) + actualStars;
      userStars.starsByAction[action] = (userStars.starsByAction[action] || 0) + actualStars;
      userStars.experience += actualStars;
      userStars.lastUpdated = new Date();

      // Update platform level
      platformLevel.starsEarned += actualStars;
      platformLevel.experience += actualStars;
      platformLevel.lastActivity = new Date();

      // Check for level up
      const levelUpResult = this.checkLevelUp(userStars, platformLevel);
      
      // Update platform level
      this.updatePlatformLevel(userId, platformId, platformLevel);

      // Record transaction
      this.recordStarsTransaction(userId, platformId, action, actualStars, 0, description || action, multiplier);

      // Check achievements
      const newAchievements = await this.checkAchievements(userId, userStars, platformLevel);

      // Update user stars
      this.userStars.set(userId, userStars);

      return {
        success: true,
        totalStars: userStars.totalStars,
        level: userStars.level,
        achievements: newAchievements
      };

    } catch (error) {
      console.error('Award stars error:', error);
      return {
        success: false,
        totalStars: 0,
        level: 0,
        achievements: [],
        error: 'Failed to award stars'
      };
    }
  }

  /**
   * Give stars to another user
   */
  public async giveStars(
    fromUserId: string,
    toUserId: string,
    platformId: string,
    stars: number,
    description?: string
  ): Promise<{
    success: boolean;
    starsGiven: number;
    error?: string;
  }> {
    try {
      const fromUserStars = await this.getUserStars(fromUserId);
      const toUserStars = await this.getUserStars(toUserId);

      // Check if user has enough stars
      if (fromUserStars.totalStars < stars) {
        return {
          success: false,
          starsGiven: 0,
          error: 'Insufficient stars'
        };
      }

      // Transfer stars
      fromUserStars.totalStars -= stars;
      fromUserStars.starsByAction['given'] = (fromUserStars.starsByAction['given'] || 0) + stars;
      fromUserStars.lastUpdated = new Date();

      toUserStars.totalStars += stars;
      toUserStars.starsByPlatform[platformId] = (toUserStars.starsByPlatform[platformId] || 0) + stars;
      toUserStars.starsByAction['received'] = (toUserStars.starsByAction['received'] || 0) + stars;
      toUserStars.lastUpdated = new Date();

      // Update platform levels
      const fromPlatformLevel = await this.getPlatformLevel(fromUserId, platformId);
      const toPlatformLevel = await this.getPlatformLevel(toUserId, platformId);

      fromPlatformLevel.starsGiven += stars;
      toPlatformLevel.starsEarned += stars;

      this.updatePlatformLevel(fromUserId, platformId, fromPlatformLevel);
      this.updatePlatformLevel(toUserId, platformId, toPlatformLevel);

      // Record transactions
      this.recordStarsTransaction(fromUserId, platformId, 'given', 0, stars, description || 'Stars given', 1);
      this.recordStarsTransaction(toUserId, platformId, 'received', stars, 0, description || 'Stars received', 1);

      // Update user stars
      this.userStars.set(fromUserId, fromUserStars);
      this.userStars.set(toUserId, toUserStars);

      return {
        success: true,
        starsGiven: stars
      };

    } catch (error) {
      console.error('Give stars error:', error);
      return {
        success: false,
        starsGiven: 0,
        error: 'Failed to give stars'
      };
    }
  }

  /**
   * Purchase trophy with PY tokens
   */
  public async purchaseTrophy(
    userId: string,
    platformId: string,
    trophyId: string,
    pyAmount: number
  ): Promise<{
    success: boolean;
    trophy?: Trophy;
    transactionId?: string;
    error?: string;
  }> {
    try {
      // Get trophy definition
      const trophyDef = this.getTrophyDefinition(trophyId);
      if (!trophyDef) {
        return { success: false, error: 'Trophy not found' };
      }

      // Check PY amount
      if (pyAmount < trophyDef.pyCost) {
        return {
          success: false,
          error: `Insufficient PY amount. Required: ${trophyDef.pyCost}, Provided: ${pyAmount}`
        };
      }

      // Create trophy
      const trophy: Trophy = {
        id: `trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: trophyDef.name,
        description: trophyDef.description,
        icon: trophyDef.icon,
        rarity: trophyDef.rarity,
        pyCost: trophyDef.pyCost,
        platformId,
        platformName: this.getPlatformName(platformId),
        awardedAt: new Date(),
        awardedBy: userId,
        isActive: true,
        benefits: trophyDef.benefits
      };

      // Add trophy to user
      const userTrophies = this.userTrophies.get(userId) || [];
      userTrophies.push(trophy);
      this.userTrophies.set(userId, userTrophies);

      // Record transaction
      const transactionId = this.recordTrophyTransaction(userId, platformId, trophyId, pyAmount);

      // Mock PY burning
      console.log(`🔥 BURNING ${pyAmount} PY tokens for trophy: ${trophy.name}`);

      return {
        success: true,
        trophy,
        transactionId
      };

    } catch (error) {
      console.error('Purchase trophy error:', error);
      return {
        success: false,
        error: 'Failed to purchase trophy'
      };
    }
  }

  /**
   * Get user stars
   */
  public async getUserStars(userId: string): Promise<UserStars> {
    let userStars = this.userStars.get(userId);
    
    if (!userStars) {
      userStars = {
        userId,
        totalStars: 0,
        starsByPlatform: {},
        starsByAction: {},
        level: 1,
        experience: 0,
        nextLevelExp: 100,
        lastUpdated: new Date(),
        achievements: [],
        leaderboardPosition: 0
      };
      this.userStars.set(userId, userStars);
    }

    return userStars;
  }

  /**
   * Get platform level
   */
  public async getPlatformLevel(userId: string, platformId: string): Promise<PlatformLevel> {
    let userPlatforms = this.platformLevels.get(userId);
    if (!userPlatforms) {
      userPlatforms = new Map();
      this.platformLevels.set(userId, userPlatforms);
    }

    let platformLevel = userPlatforms.get(platformId);
    if (!platformLevel) {
      platformLevel = {
        platformId,
        platformName: this.getPlatformName(platformId),
        level: 1,
        experience: 0,
        nextLevelExp: 100,
        starsEarned: 0,
        starsGiven: 0,
        rank: 'bronze',
        lastActivity: new Date(),
        achievements: []
      };
      userPlatforms.set(platformId, platformLevel);
    }

    return platformLevel;
  }

  /**
   * Calculate stars multiplier based on platform rank
   */
  private calculateStarsMultiplier(rank: string): number {
    const multipliers = {
      bronze: 1.0,
      silver: 1.2,
      gold: 1.5,
      platinum: 2.0,
      diamond: 3.0
    };
    return multipliers[rank as keyof typeof multipliers] || 1.0;
  }

  /**
   * Check for level up
   */
  private checkLevelUp(userStars: UserStars, platformLevel: PlatformLevel): {
    userLevelUp: boolean;
    platformLevelUp: boolean;
    newLevel: number;
    newPlatformLevel: number;
  } {
    let userLevelUp = false;
    let platformLevelUp = false;
    let newLevel = userStars.level;
    let newPlatformLevel = platformLevel.level;

    // Check user level up using 22.15% curve
    while (userStars.experience >= userStars.nextLevelExp) {
      userLevelUp = true;
      newLevel++;
      userStars.level = newLevel;
      userStars.nextLevelExp = this.getLevelRequirement(newLevel);
    }

    // Check platform level up using same curve
    while (platformLevel.experience >= platformLevel.nextLevelExp) {
      platformLevelUp = true;
      newPlatformLevel++;
      platformLevel.level = newPlatformLevel;
      platformLevel.nextLevelExp = this.getLevelRequirement(newPlatformLevel);
    }

    return { userLevelUp, platformLevelUp, newLevel, newPlatformLevel };
  }

  /**
   * Update platform level
   */
  private updatePlatformLevel(userId: string, platformId: string, platformLevel: PlatformLevel): void {
    const userPlatforms = this.platformLevels.get(userId);
    if (userPlatforms) {
      userPlatforms.set(platformId, platformLevel);
    }
  }

  /**
   * Record stars transaction
   */
  private recordStarsTransaction(
    userId: string,
    platformId: string,
    action: string,
    starsEarned: number,
    starsGiven: number,
    description: string,
    multiplier: number
  ): void {
    const transaction: StarsTransaction = {
      id: `stars_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      platformId,
      action,
      starsEarned,
      starsGiven,
      timestamp: new Date(),
      description,
      multiplier
    };

    const userTransactions = this.starsTransactions.get(userId) || [];
    userTransactions.push(transaction);
    this.starsTransactions.set(userId, userTransactions);
  }

  /**
   * Record trophy transaction
   */
  private recordTrophyTransaction(
    userId: string,
    platformId: string,
    trophyId: string,
    pyAmount: number
  ): string {
    const transactionId = `trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const transaction: TrophyTransaction = {
      id: transactionId,
      userId,
      platformId,
      trophyId,
      pyAmount,
      timestamp: new Date(),
      status: 'confirmed'
    };

    const userTransactions = this.trophyTransactions.get(userId) || [];
    userTransactions.push(transaction);
    this.trophyTransactions.set(userId, userTransactions);

    return transactionId;
  }

  /**
   * Check achievements
   */
  private async checkAchievements(
    userId: string,
    userStars: UserStars,
    platformLevel: PlatformLevel
  ): Promise<Achievement[]> {
    const newAchievements: Achievement[] = [];

    for (const [achievementId, achievement] of this.achievements) {
      // Check if already completed
      if (userStars.achievements.some(a => a.id === achievementId && a.completed)) {
        continue;
      }

      let current = 0;
      switch (achievement.category) {
        case 'stars':
          current = userStars.totalStars;
          break;
        case 'platform':
          current = Object.keys(userStars.starsByPlatform).length;
          break;
        case 'content':
          current = userStars.starsByAction['upload'] || 0;
          break;
        case 'social':
          current = userStars.starsByAction['social'] || 0;
          break;
        default:
          current = 0;
      }

      if (current >= achievement.requirement) {
        const completedAchievement = {
          ...achievement,
          current,
          completed: true,
          completedAt: new Date()
        };

        userStars.achievements.push(completedAchievement);
        newAchievements.push(completedAchievement);

        // Award achievement rewards
        userStars.totalStars += achievement.reward.stars;
        userStars.experience += achievement.reward.stars;
      }
    }

    return newAchievements;
  }

  /**
   * Get trophy definition
   */
  private getTrophyDefinition(trophyId: string): any {
    const trophyDefinitions = {
      'bronze_trophy': {
        name: 'Bronze Trophy',
        description: 'Awarded for platform excellence',
        icon: '🥉',
        rarity: 'common',
        pyCost: 100,
        benefits: {
          apiRateLimit: 1.2,
          prioritySupport: false,
          customBranding: false,
          advancedAnalytics: true,
          revenueShare: 5,
          featuredPlacement: false,
          exclusiveAccess: []
        }
      },
      'silver_trophy': {
        name: 'Silver Trophy',
        description: 'Awarded for outstanding platform performance',
        icon: '🥈',
        rarity: 'rare',
        pyCost: 500,
        benefits: {
          apiRateLimit: 1.5,
          prioritySupport: true,
          customBranding: true,
          advancedAnalytics: true,
          revenueShare: 10,
          featuredPlacement: true,
          exclusiveAccess: ['beta_features']
        }
      },
      'gold_trophy': {
        name: 'Gold Trophy',
        description: 'Awarded for exceptional platform leadership',
        icon: '🥇',
        rarity: 'epic',
        pyCost: 1000,
        benefits: {
          apiRateLimit: 2.0,
          prioritySupport: true,
          customBranding: true,
          advancedAnalytics: true,
          revenueShare: 15,
          featuredPlacement: true,
          exclusiveAccess: ['beta_features', 'premium_support']
        }
      },
      'platinum_trophy': {
        name: 'Platinum Trophy',
        description: 'Awarded for platform mastery',
        icon: '💎',
        rarity: 'legendary',
        pyCost: 2500,
        benefits: {
          apiRateLimit: 3.0,
          prioritySupport: true,
          customBranding: true,
          advancedAnalytics: true,
          revenueShare: 20,
          featuredPlacement: true,
          exclusiveAccess: ['beta_features', 'premium_support', 'white_label']
        }
      },
      'diamond_trophy': {
        name: 'Diamond Trophy',
        description: 'Awarded for platform supremacy',
        icon: '💠',
        rarity: 'mythic',
        pyCost: 5000,
        benefits: {
          apiRateLimit: 5.0,
          prioritySupport: true,
          customBranding: true,
          advancedAnalytics: true,
          revenueShare: 25,
          featuredPlacement: true,
          exclusiveAccess: ['beta_features', 'premium_support', 'white_label', 'exclusive_events']
        }
      }
    };

    return trophyDefinitions[trophyId as keyof typeof trophyDefinitions];
  }

  /**
   * Get platform name
   */
  private getPlatformName(platformId: string): string {
    const platformNames: { [key: string]: string } = {
      'youtube': 'YouTube',
      'xbox': 'Xbox',
      'playstation': 'PlayStation',
      'steam': 'Steam',
      'nfl': 'NFL',
      'nba': 'NBA',
      'discord': 'Discord',
      'telegram': 'Telegram'
    };
    return platformNames[platformId] || platformId;
  }

  /**
   * Get user trophies
   */
  public getUserTrophies(userId: string): Trophy[] {
    return this.userTrophies.get(userId) || [];
  }

  /**
   * Get stars leaderboard
   */
  public getStarsLeaderboard(limit: number = 10): UserStars[] {
    return Array.from(this.userStars.values())
      .sort((a, b) => b.totalStars - a.totalStars)
      .slice(0, limit)
      .map((user, index) => ({
        ...user,
        leaderboardPosition: index + 1
      }));
  }

  /**
   * Get platform leaderboard
   */
  public getPlatformLeaderboard(platformId: string, limit: number = 10): PlatformLevel[] {
    const allPlatforms = Array.from(this.platformLevels.values())
      .flat()
      .filter(platform => platform.platformId === platformId)
      .sort((a, b) => b.starsEarned - a.starsEarned)
      .slice(0, limit);

    return allPlatforms;
  }

  /**
   * Get user's stars transactions
   */
  public getUserStarsTransactions(userId: string, limit: number = 50): StarsTransaction[] {
    const transactions = this.starsTransactions.get(userId) || [];
    return transactions
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Get user's trophy transactions
   */
  public getUserTrophyTransactions(userId: string, limit: number = 50): TrophyTransaction[] {
    const transactions = this.trophyTransactions.get(userId) || [];
    return transactions
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }
}

export default StarsTrophyService;
