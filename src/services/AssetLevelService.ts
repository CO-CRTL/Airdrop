import { client } from '../aws-config';

export interface AssetLevel {
  level: number;
  name: string;
  minAdaRequired: number;
  totalAdaDispensed: number;
  minPlayers: number;
  maxPlayers?: number;
  isHidden: boolean;
  description: string;
}

export interface TokenAsset {
  policyId: string;
  tokenName: string;
  currentLevel: number;
  totalAdaDispensed: number;
  totalPlayers: number;
  firstDispensedAt?: Date;
  lastLevelUnlockedAt?: Date;
  isActive: boolean;
}

class AssetLevelService {
  private static instance: AssetLevelService;
  
  // Asset Level Definitions
  private readonly ASSET_LEVELS: AssetLevel[] = [
    {
      level: 1,
      name: "Level 1",
      minAdaRequired: 10000,
      totalAdaDispensed: 10000,
      minPlayers: 1,
      maxPlayers: 1,
      isHidden: false,
      description: "10,000+ ADA / 10k ADA Dispensed / 1 Player"
    },
    {
      level: 2,
      name: "Level 2", 
      minAdaRequired: 2500,
      totalAdaDispensed: 25000,
      minPlayers: 1,
      maxPlayers: 7,
      isHidden: false,
      description: "2,500+ ADA / 25k ADA Dispensed / 1-7 Players"
    },
    {
      level: 3,
      name: "Level 3",
      minAdaRequired: 500,
      totalAdaDispensed: 50000,
      minPlayers: 1,
      maxPlayers: 32,
      isHidden: false,
      description: "500+ ADA / 50k ADA Dispensed / 1-32 Players"
    },
    {
      level: 4,
      name: "Level 4",
      minAdaRequired: 250,
      totalAdaDispensed: 250000,
      minPlayers: 1,
      isHidden: false,
      description: "250+ ADA / 250k ADA Dispensed / 1-∞ Players"
    },
    {
      level: 5,
      name: "Level 5",
      minAdaRequired: 100,
      totalAdaDispensed: 500000,
      minPlayers: 1,
      isHidden: false,
      description: "100+ ADA / 500k ADA Dispensed / 1-∞ Players"
    },
    {
      level: 6,
      name: "Level 6",
      minAdaRequired: 50,
      totalAdaDispensed: 1000000,
      minPlayers: 1,
      isHidden: false,
      description: "50+ ADA / 1 Million ADA Dispensed / 1-∞ Players"
    },
    {
      level: 7,
      name: "PLAYFUL",
      minAdaRequired: 10,
      totalAdaDispensed: 10000000,
      minPlayers: 1,
      isHidden: false,
      description: "10+ ADA / 10 Million ADA Dispensed / 1-∞ Players"
    },
  ];

  private constructor() {}

  public static getInstance(): AssetLevelService {
    if (!AssetLevelService.instance) {
      AssetLevelService.instance = new AssetLevelService();
    }
    return AssetLevelService.instance;
  }

  /**
   * Get all asset levels
   */
  public getAllLevels(): AssetLevel[] {
    return this.ASSET_LEVELS;
  }

  /**
   * Get visible asset levels (excluding hidden ones)
   */
  public getVisibleLevels(): AssetLevel[] {
    return this.ASSET_LEVELS.filter(level => !level.isHidden);
  }

  /**
   * Get level by number
   */
  public getLevel(levelNumber: number): AssetLevel | undefined {
    return this.ASSET_LEVELS.find(level => level.level === levelNumber);
  }

  /**
   * Calculate current level for a token based on total ADA dispensed
   */
  public calculateTokenLevel(totalAdaDispensed: number): AssetLevel {
    // Find the highest level the token qualifies for
    const qualifyingLevels = this.ASSET_LEVELS.filter(level => 
      totalAdaDispensed >= level.totalAdaDispensed
    );
    
    if (qualifyingLevels.length === 0) {
      return this.ASSET_LEVELS[0]; // Level 1 as default
    }
    
    // Return the highest qualifying level
    return qualifyingLevels[qualifyingLevels.length - 1];
  }

  /**
   * Check if a token can unlock the next level
   */
  public canUnlockNextLevel(currentLevel: number, totalAdaDispensed: number): boolean {
    const nextLevel = this.getLevel(currentLevel + 1);
    if (!nextLevel) return false;
    
    return totalAdaDispensed >= nextLevel.totalAdaDispensed;
  }

  /**
   * Get minimum ADA required for current level
   */
  public getMinAdaForLevel(level: number): number {
    const levelInfo = this.getLevel(level);
    return levelInfo?.minAdaRequired || 0;
  }

  /**
   * Check if token meets minimum daily ADA requirement
   */
  public meetsDailyMinimum(level: number, dailyAda: number): boolean {
    const minAda = this.getMinAdaForLevel(level);
    return dailyAda >= minAda;
  }

  /**
   * Process token level updates
   */
  public async processTokenLevelUpdate(
    policyId: string, 
    tokenName: string, 
    totalAdaDispensed: number,
    totalPlayers: number
  ): Promise<{ levelChanged: boolean; newLevel: number; notification?: string }> {
    try {
      // Get current token info
      const tokenInfo = await this.getTokenInfo(policyId, tokenName);
      const currentLevel = tokenInfo?.currentLevel || 1;
      
      // Calculate new level
      const newLevelInfo = this.calculateTokenLevel(totalAdaDispensed);
      const newLevel = newLevelInfo.level;
      
      // Check if level changed
      const levelChanged = newLevel > currentLevel;
      
      if (levelChanged) {
        // Update token level in database
        await this.updateTokenLevel(policyId, tokenName, newLevel, totalAdaDispensed, totalPlayers);
        
        // Generate notification
        const notification = this.generateLevelUnlockNotification(tokenName, newLevel, newLevelInfo);
        
        return {
          levelChanged: true,
          newLevel,
          notification
        };
      }
      
      return {
        levelChanged: false,
        newLevel: currentLevel
      };
      
    } catch (error) {
      console.error('Error processing token level update:', error);
      return {
        levelChanged: false,
        newLevel: 1
      };
    }
  }

  /**
   * Generate level unlock notification
   */
  private generateLevelUnlockNotification(
    tokenName: string, 
    level: number, 
    levelInfo: AssetLevel
  ): string {
    if (level === 1) {
      return `Token ${tokenName} is dispensing ${levelInfo.minAdaRequired.toLocaleString()} ADA over X Days!`;
    } else {
      return `Token ${tokenName} has Unlocked Level ${level}, start dispensing a minimum of ${levelInfo.minAdaRequired.toLocaleString()} ADA today!`;
    }
  }

  /**
   * Get token information from database
   */
  private async getTokenInfo(policyId: string, tokenName: string): Promise<TokenAsset | null> {
    try {
      // This would query your database for token info
      // For now, return null as placeholder
      return null;
    } catch (error) {
      console.error('Error getting token info:', error);
      return null;
    }
  }

  /**
   * Update token level in database
   */
  private async updateTokenLevel(
    policyId: string,
    tokenName: string,
    level: number,
    totalAdaDispensed: number,
    totalPlayers: number
  ): Promise<void> {
    try {
      // This would update the database with new token level
      console.log(`Updated ${tokenName} to level ${level}: ${totalAdaDispensed} ADA dispensed to ${totalPlayers} players`);
    } catch (error) {
      console.error('Error updating token level:', error);
    }
  }

  /**
   * Get level display name for UI
   */
  public getLevelDisplayName(level: number): string {
    const levelInfo = this.getLevel(level);
    return levelInfo?.name || `Level ${level}`;
  }

  /**
   * Check if level is unlocked (not hidden)
   */
  public isLevelUnlocked(level: number): boolean {
    const levelInfo = this.getLevel(level);
    return levelInfo ? !levelInfo.isHidden : false;
  }

  /**
   * Get progress towards next level
   */
  public getProgressToNextLevel(currentLevel: number, totalAdaDispensed: number): {
    current: number;
    target: number;
    percentage: number;
    nextLevel: AssetLevel | null;
  } {
    const nextLevel = this.getLevel(currentLevel + 1);
    if (!nextLevel) {
      return {
        current: totalAdaDispensed,
        target: totalAdaDispensed,
        percentage: 100,
        nextLevel: null
      };
    }
    
    const current = totalAdaDispensed;
    const target = nextLevel.totalAdaDispensed;
    const percentage = Math.min((current / target) * 100, 100);
    
    return {
      current,
      target,
      percentage,
      nextLevel
    };
  }
}

export default AssetLevelService.getInstance();
