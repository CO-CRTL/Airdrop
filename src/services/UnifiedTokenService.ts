/**
 * Unified Token Service
 * Unifies tokens across all models with XP/HP leveling system
 * For decentralized wallets only when they run multiple cloud solutions or 1+QP operator
 * XP earned on token usage, not purchase
 * Fixed rate based on cost only - no multipliers
 * Leveling produces real output (not just cosmetic)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TokenUsage {
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  characterCount: number;
  dollarValue: number; // Calculated via API
  timestamp: string;
}

export interface ModelLevel {
  modelId: string;
  level: number;
  xp: number;
  hp: number; // Health Points - rewarded per XP ratio
  totalTokensUsed: number;
  totalInputTokens: number;
  totalOutputTokens: number;
}

export interface TokenPurchase {
  userId: string;
  modelId: string;
  tokens: number;
  dollarValue: number;
  xpRate: number; // XP per dollar (fixed rate only - no multipliers)
  timestamp: string;
}

class UnifiedTokenService {
  private static instance: UnifiedTokenService;
  private readonly STORAGE_KEY = 'unified_tokens';
  private readonly LEVELS_KEY = 'model_levels';
  private readonly PURCHASES_KEY = 'token_purchases';
  
  // Leveling curve: 22.15% curve starting at 10,000 XP for level 1
  private readonly BASE_XP = 10000;
  private readonly CURVE_MULTIPLIER = 1.2215;
  
  // $1 = Level 1 equivalent
  private readonly DOLLAR_TO_XP_BASE = 1;

  public static getInstance(): UnifiedTokenService {
    if (!UnifiedTokenService.instance) {
      UnifiedTokenService.instance = new UnifiedTokenService();
    }
    return UnifiedTokenService.instance;
  }

  /**
   * Calculate XP required for a level
   * Level 1 = 10,000 XP, then 22.15% curve
   */
  private calculateXPForLevel(level: number): number {
    if (level === 1) {
      return this.BASE_XP;
    }
    // 22.15% curve: each level requires 22.15% more XP than previous
    return Math.floor(this.BASE_XP * Math.pow(this.CURVE_MULTIPLIER, level - 1));
  }

  /**
   * Calculate level from total XP
   */
  private calculateLevelFromXP(totalXP: number): number {
    if (totalXP < this.BASE_XP) {
      return 0; // Not yet level 1
    }

    let level = 1;
    let requiredXP = this.BASE_XP;
    
    while (totalXP >= requiredXP) {
      level++;
      requiredXP = this.calculateXPForLevel(level);
    }
    
    return level - 1; // Return the level we just passed
  }

  /**
   * Calculate token value in dollars via API
   * Uses character count and token count
   */
  async calculateTokenValue(
    inputTokens: number,
    outputTokens: number,
    characterCount: number
  ): Promise<number> {
    try {
      // Calculate based on API pricing
      // Input tokens: ~$0.25 per 1M tokens
      // Output tokens: ~$1.00 per 1M tokens
      const inputCost = (inputTokens / 1000000) * 0.25;
      const outputCost = (outputTokens / 1000000) * 1.00;
      
      // Also factor in character count (rough estimate: 4 chars = 1 token)
      const charBasedTokens = characterCount / 4;
      const charCost = (charBasedTokens / 1000000) * 0.5; // Average cost
      
      return inputCost + outputCost + charCost;
    } catch (error) {
      console.error('Error calculating token value:', error);
      // Fallback: estimate based on tokens
      return (inputTokens + outputTokens) / 1000000 * 0.5;
    }
  }

  /**
   * Record token usage and award XP
   * Fixed rate based on cost only - no multipliers
   * Levels are cosmetic (displayed on leaderboard)
   * For decentralized wallets only (multiple cloud solutions or 1+QP operator)
   */
  async recordTokenUsage(
    userId: string,
    modelId: string,
    inputTokens: number,
    outputTokens: number,
    characterCount: number
  ): Promise<{ xpEarned: number; hpEarned: number; newLevel: number }> {
    try {
      // Calculate dollar value (fixed rate based on cost only)
      const dollarValue = await this.calculateTokenValue(inputTokens, outputTokens, characterCount);
      
      // Get current model level
      const currentLevel = await this.getModelLevel(userId, modelId);
      
      // Calculate XP earned (fixed rate: $1 = 10,000 XP)
      // No multipliers - just cost-based
      const xpEarned = Math.floor(dollarValue * this.BASE_XP);
      
      // Calculate HP earned (scales with XP ratio, not exponential)
      // HP = XP * ratio (constant ratio, doesn't increase exponentially)
      const hpRatio = 0.1; // 10% of XP becomes HP
      const hpEarned = Math.floor(xpEarned * hpRatio);
      
      // Update model level
      const newTotalXP = currentLevel.xp + xpEarned;
      const newTotalHP = currentLevel.hp + hpEarned;
      const newLevel = this.calculateLevelFromXP(newTotalXP);
      
      // Update level data
      await this.updateModelLevel(userId, modelId, {
        xp: newTotalXP,
        hp: newTotalHP,
        level: newLevel,
        totalTokensUsed: currentLevel.totalTokensUsed + inputTokens + outputTokens,
        totalInputTokens: currentLevel.totalInputTokens + inputTokens,
        totalOutputTokens: currentLevel.totalOutputTokens + outputTokens,
      });
      
      // Record usage
      const usage: TokenUsage = {
        modelId,
        inputTokens,
        outputTokens,
        characterCount,
        dollarValue,
        timestamp: new Date().toISOString(),
      };
      
      await this.saveTokenUsage(userId, usage);
      
      return {
        xpEarned,
        hpEarned,
        newLevel,
      };
    } catch (error) {
      console.error('Error recording token usage:', error);
      throw error;
    }
  }

  /**
   * Record token purchase (calculates XP rate)
   * Fixed rate based on cost only - no multipliers
   * For decentralized wallets only (multiple cloud solutions or 1+QP operator)
   */
  async recordTokenPurchase(
    userId: string,
    modelId: string,
    tokens: number,
    dollarValue: number
  ): Promise<{ xpRate: number }> {
    try {
      // Fixed rate: $1 = 10,000 XP (no multipliers)
      // This is for decentralized wallets only when they run multiple cloud solutions or 1+QP operator
      const xpRate = this.BASE_XP / dollarValue; // XP per dollar (fixed rate only)
      
      const purchase: TokenPurchase = {
        userId,
        modelId,
        tokens,
        dollarValue,
        xpRate,
        timestamp: new Date().toISOString(),
      };
      
      await this.saveTokenPurchase(purchase);
      
      return { xpRate };
    } catch (error) {
      console.error('Error recording token purchase:', error);
      throw error;
    }
  }

  /**
   * Get model level
   */
  async getModelLevel(userId: string, modelId: string): Promise<ModelLevel> {
    try {
      const key = `${this.LEVELS_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const levels: ModelLevel[] = JSON.parse(data);
        const level = levels.find(l => l.modelId === modelId);
        if (level) {
          return level;
        }
      }
      
      // Return default level
      return {
        modelId,
        level: 0,
        xp: 0,
        hp: 0,
        totalTokensUsed: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
      };
    } catch (error) {
      console.error('Error getting model level:', error);
      return {
        modelId,
        level: 0,
        xp: 0,
        hp: 0,
        totalTokensUsed: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
      };
    }
  }

  /**
   * Update model level
   */
  private async updateModelLevel(
    userId: string,
    modelId: string,
    updates: Partial<ModelLevel>
  ): Promise<void> {
    try {
      const key = `${this.LEVELS_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      let levels: ModelLevel[] = data ? JSON.parse(data) : [];
      
      const existingIndex = levels.findIndex(l => l.modelId === modelId);
      
      if (existingIndex !== -1) {
        levels[existingIndex] = { ...levels[existingIndex], ...updates };
      } else {
        levels.push({
          modelId,
          level: 0,
          xp: 0,
          hp: 0,
          totalTokensUsed: 0,
          totalInputTokens: 0,
          totalOutputTokens: 0,
          ...updates,
        });
      }
      
      await AsyncStorage.setItem(key, JSON.stringify(levels));
    } catch (error) {
      console.error('Error updating model level:', error);
      throw error;
    }
  }

  /**
   * Save token usage
   */
  private async saveTokenUsage(userId: string, usage: TokenUsage): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      const usages: TokenUsage[] = data ? JSON.parse(data) : [];
      usages.push(usage);
      
      // Keep last 1000 usages
      const recentUsages = usages.slice(-1000);
      await AsyncStorage.setItem(key, JSON.stringify(recentUsages));
    } catch (error) {
      console.error('Error saving token usage:', error);
    }
  }

  /**
   * Save token purchase
   */
  private async saveTokenPurchase(purchase: TokenPurchase): Promise<void> {
    try {
      const key = `${this.PURCHASES_KEY}_${purchase.userId}`;
      const data = await AsyncStorage.getItem(key);
      const purchases: TokenPurchase[] = data ? JSON.parse(data) : [];
      purchases.push(purchase);
      
      await AsyncStorage.setItem(key, JSON.stringify(purchases));
    } catch (error) {
      console.error('Error saving token purchase:', error);
    }
  }

  /**
   * Get all model levels for a user
   */
  async getAllModelLevels(userId: string): Promise<ModelLevel[]> {
    try {
      const key = `${this.LEVELS_KEY}_${userId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting all model levels:', error);
      return [];
    }
  }

  /**
   * Check if model needs stock notification (x402 style)
   * 10tx/s+ = 1c charge
   * For decentralized wallets only (multiple cloud solutions or 1+QP operator)
   */
  async checkStockStatus(modelId: string, currentThroughput: number): Promise<{
    needsStock: boolean;
    chargePerSecond: number;
  }> {
    const chargePerSecond = currentThroughput >= 10 ? 0.01 : 0; // 1 cent per second if 10+ tx/s
    
    return {
      needsStock: currentThroughput >= 10,
      chargePerSecond,
    };
  }

  /**
   * Get leaderboard data for Coinmarkets MODELS tab
   * Levels are cosmetic - displayed on leaderboard with time frames
   */
  async getModelLeaderboard(
    timeframe: '24h' | '7d' | '30d' | 'all',
    limit: number = 100
  ): Promise<Array<ModelLevel & { walletAddress: string; modelName: string }>> {
    try {
      // Get all model levels across all users
      // In production, this would query from a centralized database
      // For now, we'll need to aggregate from all user storage
      // This is a placeholder - would need proper database implementation
      
      const leaderboard: Array<ModelLevel & { walletAddress: string; modelName: string }> = [];
      
      // TODO: Implement proper leaderboard aggregation
      // Would need to:
      // 1. Query all users' model levels
      // 2. Filter by timeframe
      // 3. Sort by level/XP
      // 4. Return top N results
      
      return leaderboard;
    } catch (error) {
      console.error('Error getting model leaderboard:', error);
      return [];
    }
  }
}

export default UnifiedTokenService;

