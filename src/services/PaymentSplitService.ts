/**
 * Payment Split Service
 * 
 * Features:
 * - Card splits payments for delivery
 * - Split payments across multiple cards
 * - Split payments for any transaction
 */

export interface PaymentSplit {
  id: string;
  transactionId: string;
  totalAmount: number;
  currency: string;
  splits: PaymentSplitItem[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
}

export interface PaymentSplitItem {
  id: string;
  cardId: string;
  cardLast4: string;
  amount: number;
  percentage?: number; // If percentage-based split
  status: 'pending' | 'processing' | 'completed' | 'failed';
  transactionHash?: string;
  error?: string;
}

export interface SplitConfig {
  id: string;
  userId: string;
  name: string;
  splits: Array<{
    cardId: string;
    percentage: number; // 0-100
  }>;
  isDefault: boolean;
  createdAt: string;
}

class PaymentSplitService {
  private static instance: PaymentSplitService;
  private splits: Map<string, PaymentSplit> = new Map();
  private configs: Map<string, SplitConfig> = new Map();

  private constructor() {}

  public static getInstance(): PaymentSplitService {
    if (!PaymentSplitService.instance) {
      PaymentSplitService.instance = new PaymentSplitService();
    }
    return PaymentSplitService.instance;
  }

  /**
   * Create payment split
   */
  async createSplit(params: {
    transactionId: string;
    totalAmount: number;
    currency: string;
    splits: Array<{
      cardId: string;
      cardLast4: string;
      amount?: number;
      percentage?: number;
    }>;
  }): Promise<{ success: boolean; splitId?: string; error?: string }> {
    try {
      // Validate splits
      const totalSplit = params.splits.reduce((sum, s) => {
        if (s.amount) {
          return sum + s.amount;
        } else if (s.percentage) {
          return sum + (params.totalAmount * s.percentage) / 100;
        }
        return sum;
      }, 0);

      if (Math.abs(totalSplit - params.totalAmount) > 0.01) {
        return { success: false, error: 'Split amounts do not match total amount' };
      }

      const splitId = `split_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const splitItems: PaymentSplitItem[] = params.splits.map((s, index) => {
        const amount = s.amount || (s.percentage ? (params.totalAmount * s.percentage) / 100 : 0);
        
        return {
          id: `item_${splitId}_${index}`,
          cardId: s.cardId,
          cardLast4: s.cardLast4,
          amount,
          percentage: s.percentage,
          status: 'pending',
        };
      });

      const split: PaymentSplit = {
        id: splitId,
        transactionId: params.transactionId,
        totalAmount: params.totalAmount,
        currency: params.currency,
        splits: splitItems,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      this.splits.set(splitId, split);

      // Process split
      await this.processSplit(splitId);

      return { success: true, splitId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create split',
      };
    }
  }

  /**
   * Process payment split
   */
  private async processSplit(splitId: string): Promise<void> {
    const split = this.splits.get(splitId);
    if (!split) {
      return;
    }

    split.status = 'processing';
    this.splits.set(splitId, split);

    // Process each split item
    const results = await Promise.allSettled(
      split.splits.map(item => this.processSplitItem(splitId, item.id))
    );

    // Check if all succeeded
    const allSucceeded = results.every(r => r.status === 'fulfilled');
    
    if (allSucceeded) {
      split.status = 'completed';
      split.completedAt = new Date().toISOString();
    } else {
      split.status = 'failed';
    }

    this.splits.set(splitId, split);
  }

  /**
   * Process individual split item
   */
  private async processSplitItem(splitId: string, itemId: string): Promise<void> {
    const split = this.splits.get(splitId);
    if (!split) {
      return;
    }

    const item = split.splits.find(s => s.id === itemId);
    if (!item) {
      return;
    }

    item.status = 'processing';
    this.splits.set(splitId, split);

    try {
      // In production, would process actual card payment
      // For now, simulate success
      item.status = 'completed';
      item.transactionHash = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
    } catch (error) {
      item.status = 'failed';
      item.error = error instanceof Error ? error.message : 'Payment failed';
    }

    this.splits.set(splitId, split);
  }

  /**
   * Create split config (save split configuration for reuse)
   */
  async createSplitConfig(params: {
    userId: string;
    name: string;
    splits: Array<{
      cardId: string;
      percentage: number;
    }>;
    isDefault?: boolean;
  }): Promise<{ success: boolean; configId?: string; error?: string }> {
    try {
      // Validate percentages sum to 100
      const totalPercentage = params.splits.reduce((sum, s) => sum + s.percentage, 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        return { success: false, error: 'Percentages must sum to 100' };
      }

      const configId = `config_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // If this is default, unset other defaults
      if (params.isDefault) {
        const userConfigs = this.getUserConfigs(params.userId);
        userConfigs.forEach(c => {
          if (c.isDefault) {
            c.isDefault = false;
            this.configs.set(c.id, c);
          }
        });
      }

      const config: SplitConfig = {
        id: configId,
        userId: params.userId,
        name: params.name,
        splits: params.splits,
        isDefault: params.isDefault || false,
        createdAt: new Date().toISOString(),
      };

      this.configs.set(configId, config);

      return { success: true, configId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create config',
      };
    }
  }

  /**
   * Get split configs for a user
   */
  getUserConfigs(userId: string): SplitConfig[] {
    return Array.from(this.configs.values()).filter(c => c.userId === userId);
  }

  /**
   * Get default split config for a user
   */
  getDefaultConfig(userId: string): SplitConfig | null {
    const configs = this.getUserConfigs(userId);
    return configs.find(c => c.isDefault) || null;
  }

  /**
   * Get split by ID
   */
  getSplit(splitId: string): PaymentSplit | undefined {
    return this.splits.get(splitId);
  }

  /**
   * Get splits for a transaction
   */
  getSplitsForTransaction(transactionId: string): PaymentSplit[] {
    return Array.from(this.splits.values()).filter(s => s.transactionId === transactionId);
  }
}

export default PaymentSplitService.getInstance();

