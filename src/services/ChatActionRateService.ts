/**
 * Chat Action Rate Service
 * 
 * Hourly rate for react, join, and message on-chain actions for chat pages
 */

export interface ChatActionRate {
  action: 'react' | 'join' | 'message';
  hourlyRate: number; // Rate per hour
  onChainFee: number; // On-chain transaction fee
  totalCost: number; // hourlyRate + onChainFee
}

export interface ChatActionUsage {
  userId: string;
  action: 'react' | 'join' | 'message';
  timestamp: Date;
  onChainTxHash?: string;
  cost: number;
}

class ChatActionRateService {
  private static instance: ChatActionRateService;
  private actionUsage: Map<string, ChatActionUsage[]> = new Map(); // userId -> usage history
  
  // Hourly rates for chat actions
  private readonly HOURLY_RATES: Record<'react' | 'join' | 'message', number> = {
    react: 0.01,    // $0.01 per hour for reactions
    join: 0.05,     // $0.05 per hour for joining chats
    message: 0.02,  // $0.02 per hour for messaging
  };
  
  // On-chain transaction fees (estimated)
  private readonly ON_CHAIN_FEES: Record<'react' | 'join' | 'message', number> = {
    react: 0.001,   // Lower fee for reactions
    join: 0.005,    // Medium fee for joining
    message: 0.002, // Lower-medium fee for messages
  };

  private constructor() {}

  public static getInstance(): ChatActionRateService {
    if (!ChatActionRateService.instance) {
      ChatActionRateService.instance = new ChatActionRateService();
    }
    return ChatActionRateService.instance;
  }

  /**
   * Get hourly rate for a chat action
   */
  getActionRate(action: 'react' | 'join' | 'message'): ChatActionRate {
    const hourlyRate = this.HOURLY_RATES[action];
    const onChainFee = this.ON_CHAIN_FEES[action];
    const totalCost = hourlyRate + onChainFee;

    return {
      action,
      hourlyRate,
      onChainFee,
      totalCost,
    };
  }

  /**
   * Record chat action usage (on-chain)
   */
  async recordChatAction(
    userId: string,
    action: 'react' | 'join' | 'message',
    onChainTxHash?: string
  ): Promise<{ success: boolean; cost: number; error?: string }> {
    try {
      const rate = this.getActionRate(action);
      const usage: ChatActionUsage = {
        userId,
        action,
        timestamp: new Date(),
        onChainTxHash,
        cost: rate.totalCost,
      };

      // Store usage history
      const userUsage = this.actionUsage.get(userId) || [];
      userUsage.push(usage);
      this.actionUsage.set(userId, userUsage);

      // Execute on-chain transaction if needed
      if (onChainTxHash) {
        // On-chain action recorded
        console.log(`On-chain ${action} action recorded: ${onChainTxHash}`);
      }

      return {
        success: true,
        cost: rate.totalCost,
      };
    } catch (error) {
      console.error('Error recording chat action:', error);
      return {
        success: false,
        cost: 0,
        error: error instanceof Error ? error.message : 'Failed to record chat action',
      };
    }
  }

  /**
   * Get user's chat action usage for current hour
   */
  getUserHourlyUsage(userId: string): {
    react: number;
    join: number;
    message: number;
    totalCost: number;
  } {
    const userUsage = this.actionUsage.get(userId) || [];
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const hourlyUsage = userUsage.filter(
      u => u.timestamp >= oneHourAgo
    );

    const reactCount = hourlyUsage.filter(u => u.action === 'react').length;
    const joinCount = hourlyUsage.filter(u => u.action === 'join').length;
    const messageCount = hourlyUsage.filter(u => u.action === 'message').length;

    const reactCost = reactCount * this.getActionRate('react').totalCost;
    const joinCost = joinCount * this.getActionRate('join').totalCost;
    const messageCost = messageCount * this.getActionRate('message').totalCost;

    return {
      react: reactCount,
      join: joinCount,
      message: messageCount,
      totalCost: reactCost + joinCost + messageCost,
    };
  }

  /**
   * Calculate total cost for multiple actions
   */
  calculateTotalCost(actions: Array<{ action: 'react' | 'join' | 'message'; count: number }>): number {
    let total = 0;
    for (const { action, count } of actions) {
      const rate = this.getActionRate(action);
      total += rate.totalCost * count;
    }
    return total;
  }
}

export default ChatActionRateService;

