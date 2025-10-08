import { AssetLevel } from './AssetLevelService';

export interface LevelingSystemAnalysis {
  currentLevel: number;
  currentValue: number;
  nextLevel: number;
  nextValue: number;
  progress: number;
  followsExponentialCurve: boolean;
  growthRate: number;
  curveAnalysis: {
    expectedValue: number;
    actualValue: number;
    deviation: number;
    deviationPercentage: number;
  };
}

export interface ExponentialCurveParams {
  startingValue: number; // A
  growthRate: number;    // r
  maxLevel: number;      // 100
  maxValue: number;      // 1 trillion
}

class LevelingSystemService {
  private static instance: LevelingSystemService;
  
  // Exponential curve parameters from your specification
  private readonly EXPONENTIAL_CURVE: ExponentialCurveParams = {
    startingValue: 10000,        // $10,000 at level 1
    growthRate: 1.2215,          // r ≈ 1.2215 (22.15% growth per level)
    maxLevel: 100,               // Level 100
    maxValue: 1000000000000      // $1 trillion at level 100
  };

  private constructor() {}

  public static getInstance(): LevelingSystemService {
    if (!LevelingSystemService.instance) {
      LevelingSystemService.instance = new LevelingSystemService();
    }
    return LevelingSystemService.instance;
  }

  /**
   * Calculate value for a given level using exponential formula
   * V = A * r^(L-1)
   */
  public calculateExponentialValue(level: number): number {
    const { startingValue, growthRate } = this.EXPONENTIAL_CURVE;
    return startingValue * Math.pow(growthRate, level - 1);
  }

  /**
   * Analyze if current leveling system follows exponential curve
   */
  public analyzeLevelingSystem(assetLevels: AssetLevel[]): LevelingSystemAnalysis[] {
    return assetLevels.map(level => {
      const expectedValue = this.calculateExponentialValue(level.level);
      const actualValue = level.totalAdaDispensed;
      
      const deviation = Math.abs(actualValue - expectedValue);
      const deviationPercentage = (deviation / expectedValue) * 100;
      
      const followsExponentialCurve = deviationPercentage < 20; // Within 20% tolerance
      
      return {
        currentLevel: level.level,
        currentValue: actualValue,
        nextLevel: level.level + 1,
        nextValue: this.calculateExponentialValue(level.level + 1),
        progress: this.calculateProgress(level.level, actualValue),
        followsExponentialCurve,
        growthRate: this.EXPONENTIAL_CURVE.growthRate,
        curveAnalysis: {
          expectedValue,
          actualValue,
          deviation,
          deviationPercentage
        }
      };
    });
  }

  /**
   * Calculate progress towards next level
   */
  private calculateProgress(currentLevel: number, currentValue: number): number {
    const currentLevelValue = this.calculateExponentialValue(currentLevel);
    const nextLevelValue = this.calculateExponentialValue(currentLevel + 1);
    
    if (currentValue >= nextLevelValue) return 100;
    if (currentValue <= currentLevelValue) return 0;
    
    return ((currentValue - currentLevelValue) / (nextLevelValue - currentLevelValue)) * 100;
  }

  /**
   * Generate leveling curve comparison data
   */
  public generateCurveComparison(): {
    level: number;
    exponentialValue: number;
    currentSystemValue: number;
    difference: number;
    differencePercentage: number;
  }[] {
    const comparison = [];
    
    for (let level = 1; level <= 100; level++) {
      const exponentialValue = this.calculateExponentialValue(level);
      
      // Get current system value (if available)
      const currentSystemValue = this.getCurrentSystemValue(level);
      
      const difference = Math.abs(exponentialValue - currentSystemValue);
      const differencePercentage = (difference / exponentialValue) * 100;
      
      comparison.push({
        level,
        exponentialValue,
        currentSystemValue,
        difference,
        differencePercentage
      });
    }
    
    return comparison;
  }

  /**
   * Get current system value for a level (placeholder - would need actual data)
   */
  private getCurrentSystemValue(level: number): number {
    // This would need to be populated with your actual leveling system values
    // For now, returning a placeholder that shows the system doesn't follow exponential curve
    const baseValues = [10000, 25000, 50000, 250000, 500000, 1000000, 10000000];
    return baseValues[Math.min(level - 1, baseValues.length - 1)] || 10000000;
  }

  /**
   * Check if system should be updated to follow exponential curve
   */
  public shouldUpdateToExponentialCurve(): {
    shouldUpdate: boolean;
    reasons: string[];
    benefits: string[];
  } {
    const analysis = this.analyzeLevelingSystem([]); // Would need actual asset levels
    const reasons: string[] = [];
    const benefits: string[] = [];
    
    // Check if current system follows exponential curve
    const followsCurve = analysis.every(level => level.followsExponentialCurve);
    
    if (!followsCurve) {
      reasons.push('Current leveling system does not follow exponential curve');
      reasons.push('Level progression is not mathematically consistent');
      reasons.push('Early levels may be too cheap or late levels too expensive');
    }
    
    benefits.push('Smooth, predictable progression from $10K to $1T');
    benefits.push('22.15% growth per level creates balanced difficulty');
    benefits.push('Mathematically sound scaling prevents exploitation');
    benefits.push('Consistent with modern game design principles');
    
    return {
      shouldUpdate: !followsCurve,
      reasons,
      benefits
    };
  }

  /**
   * Generate new leveling system based on exponential curve
   */
  public generateExponentialLevelingSystem(): AssetLevel[] {
    const levels: AssetLevel[] = [];
    
    for (let level = 1; level <= 100; level++) {
      const value = this.calculateExponentialValue(level);
      
      levels.push({
        level,
        name: level === 100 ? 'MAX LEVEL' : `Level ${level}`,
        minAdaRequired: Math.floor(value * 0.1), // 10% of total value
        totalAdaDispensed: Math.floor(value),
        minPlayers: Math.max(1, Math.floor(level / 10)), // Scale with level
        maxPlayers: level >= 50 ? undefined : Math.floor(level * 2), // Unlimited after level 50
        isHidden: level > 10 && level % 10 !== 0, // Hide intermediate levels
        description: `${Math.floor(value / 1000)}K+ ADA / ${Math.floor(value / 1000)}K ADA Dispensed / ${Math.max(1, Math.floor(level / 10))}-${level >= 50 ? '∞' : Math.floor(level * 2)} Players`
      });
    }
    
    return levels;
  }

  /**
   * Get key milestone levels for the exponential curve
   */
  public getKeyMilestones(): {
    level: number;
    value: number;
    description: string;
  }[] {
    const milestones = [
      { level: 1, description: 'Starting point' },
      { level: 10, description: 'Early game' },
      { level: 25, description: 'Mid game' },
      { level: 50, description: 'Late game' },
      { level: 75, description: 'End game' },
      { level: 90, description: 'Elite' },
      { level: 100, description: 'Maximum' }
    ];
    
    return milestones.map(milestone => ({
      level: milestone.level,
      value: this.calculateExponentialValue(milestone.level),
      description: milestone.description
    }));
  }
}

export default LevelingSystemService.getInstance();
