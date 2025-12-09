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
  
  // Asset Level Definitions - Converted to Rank System
  // Ranks are 100 ADA base: V = 100 ADA × (1.2215)^(L-1)
  // Rank system: Bronze, Silver, Gold, Platinum, Diamond (old ranks)
  private readonly ASSET_LEVELS: AssetLevel[] = this.generateRankLevels();

  /**
   * Generate rank-based leveling system
   * V = 100 ADA × (1.2215)^(L-1)
   * Ranks: Bronze, Silver, Gold, Platinum, Diamond
   */
  private generateRankLevels(): AssetLevel[] {
    const levels: AssetLevel[] = [];
    const startingValue = 100; // 100 ADA base for ranks
    const growthRate = 1.2215; // 22.15% per level
    const maxLevel = 200; // Extended to 200 levels

    // Rank names mapping (old ranks)
    const rankNames = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];
    const getRankName = (level: number): string => {
      if (level <= 40) return 'Bronze';
      if (level <= 80) return 'Silver';
      if (level <= 120) return 'Gold';
      if (level <= 160) return 'Platinum';
      return 'Diamond';
    };

    for (let level = 1; level <= maxLevel; level++) {
      const totalAdaDispensed = Math.floor(startingValue * Math.pow(growthRate, level - 1));
      const minAdaRequired = Math.floor(totalAdaDispensed * 0.1); // 10% of total value
      
      // Player scaling: 1-10 players for early levels, unlimited for high levels
      const minPlayers = Math.max(1, Math.floor(level / 10));
      const maxPlayers = level >= 50 ? undefined : Math.floor(level * 2);
      
      // Hide intermediate levels (show every 5th level and key milestones)
      const isHidden = level > 10 && level % 5 !== 0 && level !== 25 && level !== 50 && level !== 75 && level !== 100 && level !== 150 && level !== 200;
      
      // Rank-based names (old ranks)
      const rankName = getRankName(level);
      const name = `${rankName} ${level}`;
      
      // Format description based on value size
      let description = this.formatLevelDescription(totalAdaDispensed, minPlayers, maxPlayers);
      
      levels.push({
        level,
        name,
        minAdaRequired,
        totalAdaDispensed,
        minPlayers,
        maxPlayers,
        isHidden,
        description
      });
    }
    
    return levels;
  }

  /**
   * Format level description based on value size
   */
  private formatLevelDescription(totalAda: number, minPlayers: number, maxPlayers?: number): string {
    let adaText: string;
    
    if (totalAda >= 1e12) {
      adaText = `${(totalAda / 1e12).toFixed(1)}T ADA`;
    } else if (totalAda >= 1e9) {
      adaText = `${(totalAda / 1e9).toFixed(1)}B ADA`;
    } else if (totalAda >= 1e6) {
      adaText = `${(totalAda / 1e6).toFixed(1)}M ADA`;
    } else if (totalAda >= 1e3) {
      adaText = `${(totalAda / 1e3).toFixed(0)}K ADA`;
    } else {
      adaText = `${totalAda} ADA`;
    }
    
    const minAdaText = totalAda >= 1e6 ? `${Math.floor(totalAda * 0.1 / 1e6)}M+` : `${Math.floor(totalAda * 0.1)}+`;
    const playerText = maxPlayers ? `${minPlayers}-${maxPlayers}` : `${minPlayers}-∞`;
    
    return `${minAdaText} ADA / ${adaText} Dispensed / ${playerText} Players`;
  }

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
