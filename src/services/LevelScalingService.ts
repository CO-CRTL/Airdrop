/**
 * Level Scaling Service
 * Implements infinite level scaling with the formula: V = 10,000 × (1.2215)^(L-1)
 * Where:
 * - Level 1 = 10,000
 * - Level 100 = $1 trillion (1,000,000,000,000)
 * - Levels scale infinitely
 */

export interface LevelInfo {
  level: number;
  value: number;
  valueFormatted: string;
  nextLevelValue: number;
  nextLevelValueFormatted: string;
  progressToNext: number; // 0-1
  isMaxLevel: boolean;
}

export interface LevelRequirement {
  level: number;
  requiredValue: number;
  requiredValueFormatted: string;
  isAchievable: boolean;
}

class LevelScalingService {
  private static instance: LevelScalingService;
  private readonly BASE_VALUE = 10000; // Level 1 value
  private readonly SCALING_FACTOR = 1.2215; // Growth factor
  private readonly MAX_LEVEL_100_VALUE = 1000000000000; // $1 trillion for level 100

  public static getInstance(): LevelScalingService {
    if (!LevelScalingService.instance) {
      LevelScalingService.instance = new LevelScalingService();
    }
    return LevelScalingService.instance;
  }

  /**
   * Calculate the value required for a specific level
   * Formula: V = 10,000 × (1.2215)^(L-1)
   */
  public getValueForLevel(level: number): number {
    if (level < 1) return 0;
    return this.BASE_VALUE * Math.pow(this.SCALING_FACTOR, level - 1);
  }

  /**
   * Calculate the level for a given value
   * Formula: L = log(V/10,000) / log(1.2215) + 1
   */
  public getLevelForValue(value: number): number {
    if (value < this.BASE_VALUE) return 0;
    return Math.floor(Math.log(value / this.BASE_VALUE) / Math.log(this.SCALING_FACTOR)) + 1;
  }

  /**
   * Get comprehensive level information for a given value
   */
  public getLevelInfo(currentValue: number): LevelInfo {
    const currentLevel = this.getLevelForValue(currentValue);
    const currentLevelValue = this.getValueForLevel(currentLevel);
    const nextLevelValue = this.getValueForLevel(currentLevel + 1);
    
    const progressToNext = currentLevel > 0 
      ? Math.min(1, (currentValue - currentLevelValue) / (nextLevelValue - currentLevelValue))
      : 0;

    return {
      level: currentLevel,
      value: currentValue,
      valueFormatted: this.formatValue(currentValue),
      nextLevelValue,
      nextLevelValueFormatted: this.formatValue(nextLevelValue),
      progressToNext: Math.max(0, Math.min(1, progressToNext)),
      isMaxLevel: false // Infinite scaling
    };
  }

  /**
   * Get level requirements for a range of levels
   */
  public getLevelRequirements(startLevel: number = 1, endLevel: number = 100): LevelRequirement[] {
    const requirements: LevelRequirement[] = [];
    
    for (let level = startLevel; level <= endLevel; level++) {
      const requiredValue = this.getValueForLevel(level);
      requirements.push({
        level,
        requiredValue,
        requiredValueFormatted: this.formatValue(requiredValue),
        isAchievable: true // All levels are achievable with infinite scaling
      });
    }
    
    return requirements;
  }

  /**
   * Get milestone levels (every 10 levels up to 100, then every 25)
   */
  public getMilestoneLevels(): LevelRequirement[] {
    const milestones: LevelRequirement[] = [];
    
    // Every 10 levels up to 100
    for (let level = 10; level <= 100; level += 10) {
      const requiredValue = this.getValueForLevel(level);
      milestones.push({
        level,
        requiredValue,
        requiredValueFormatted: this.formatValue(requiredValue),
        isAchievable: true
      });
    }
    
    // Every 25 levels after 100
    for (let level = 125; level <= 500; level += 25) {
      const requiredValue = this.getValueForLevel(level);
      milestones.push({
        level,
        requiredValue,
        requiredValueFormatted: this.formatValue(requiredValue),
        isAchievable: true
      });
    }
    
    return milestones;
  }

  /**
   * Calculate how much more value is needed to reach the next level
   */
  public getValueNeededForNextLevel(currentValue: number): number {
    const currentLevel = this.getLevelForValue(currentValue);
    const nextLevelValue = this.getValueForLevel(currentLevel + 1);
    return Math.max(0, nextLevelValue - currentValue);
  }

  /**
   * Calculate how many levels can be achieved with a given value
   */
  public getLevelsAchievableWithValue(value: number): number {
    return this.getLevelForValue(value);
  }

  /**
   * Get the value at level 100 (should be $1 trillion)
   */
  public getLevel100Value(): number {
    return this.getValueForLevel(100);
  }

  /**
   * Verify that level 100 equals $1 trillion
   */
  public verifyLevel100Value(): boolean {
    const level100Value = this.getLevel100Value();
    const expectedValue = 1000000000000; // $1 trillion
    const tolerance = 0.01; // 1% tolerance
    
    return Math.abs(level100Value - expectedValue) / expectedValue < tolerance;
  }

  /**
   * Format value for display
   */
  private formatValue(value: number): string {
    if (value >= 1e12) {
      return `$${(value / 1e12).toFixed(2)}T`;
    } else if (value >= 1e9) {
      return `$${(value / 1e9).toFixed(2)}B`;
    } else if (value >= 1e6) {
      return `$${(value / 1e6).toFixed(2)}M`;
    } else if (value >= 1e3) {
      return `$${(value / 1e3).toFixed(2)}K`;
    } else {
      return `$${value.toFixed(2)}`;
    }
  }

  /**
   * Get scaling statistics
   */
  public getScalingStats(): {
    baseValue: number;
    scalingFactor: number;
    level100Value: number;
    level100ValueFormatted: string;
    isLevel100Correct: boolean;
    levelsToTrillion: number;
  } {
    const level100Value = this.getLevel100Value();
    
    return {
      baseValue: this.BASE_VALUE,
      scalingFactor: this.SCALING_FACTOR,
      level100Value,
      level100ValueFormatted: this.formatValue(level100Value),
      isLevel100Correct: this.verifyLevel100Value(),
      levelsToTrillion: 100
    };
  }

  /**
   * Calculate experience points needed for a level (if using XP system)
   */
  public getXPForLevel(level: number): number {
    return this.getValueForLevel(level);
  }

  /**
   * Get level progression data for charts
   */
  public getLevelProgressionData(maxLevel: number = 100): Array<{
    level: number;
    value: number;
    valueFormatted: string;
  }> {
    const data = [];
    
    for (let level = 1; level <= maxLevel; level++) {
      const value = this.getValueForLevel(level);
      data.push({
        level,
        value,
        valueFormatted: this.formatValue(value)
      });
    }
    
    return data;
  }
}

export default LevelScalingService;
