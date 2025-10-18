import { ClaudeAIService } from './ClaudeAIService';

export interface ClaudePlusSubscription {
  id: string;
  userId: string;
  isActive: boolean;
  creditsRemaining: number;
  dailyCredits: number;
  lastResetDate: string;
  startDate: string;
  endDate: string;
  tier: 'claude' | 'claude_plus';
}

export interface SearchCredits {
  activeCredits: number; // From Active player status
  connectCredits: number; // From Connect verification
  purchasedCredits: number; // From credit packages
  totalCredits: number;
  lastResetDate: string;
}

export interface CreditPackage {
  id: string;
  name: string;
  price: number;
  credits: number;
  description: string;
  popular?: boolean;
}

class ClaudePlusService {
  private static instance: ClaudePlusService;
  private claudeService = ClaudeAIService.getInstance();
  
  // Credit packages
  private readonly CREDIT_PACKAGES: CreditPackage[] = [
    {
      id: 'claude_10',
      name: 'Claude+ Credits - $10',
      price: 10,
      credits: 200,
      description: '200 AI Credits for Claude+ searches',
      popular: false
    },
    {
      id: 'claude_25',
      name: 'Claude+ Credits - $25',
      price: 25,
      credits: 600,
      description: '600 AI Credits for Claude+ searches (20% bonus)',
      popular: true
    },
    {
      id: 'claude_50',
      name: 'Claude+ Credits - $50',
      price: 50,
      credits: 1400,
      description: '1400 AI Credits for Claude+ searches (40% bonus)',
      popular: false
    }
  ];

  // Daily credit allocation
  private readonly DAILY_ACTIVE_CREDITS = 1; // 1 search from Active
  private readonly DAILY_CONNECT_CREDITS = 1; // 1 search from Connect
  private readonly DAILY_TOTAL_FREE_CREDITS = 2; // 2 total free searches per day

  private constructor() {}

  public static getInstance(): ClaudePlusService {
    if (!ClaudePlusService.instance) {
      ClaudePlusService.instance = new ClaudePlusService();
    }
    return ClaudePlusService.instance;
  }

  /**
   * Get user's current search credits
   */
  public async getUserCredits(userId: string): Promise<SearchCredits> {
    try {
      const subscription = await this.getUserSubscription(userId);
      const lastResetDate = subscription?.lastResetDate || new Date().toISOString().split('T')[0];
      const today = new Date().toISOString().split('T')[0];
      
      // Reset daily credits if it's a new day
      if (lastResetDate !== today) {
        await this.resetDailyCredits(userId);
      }

      const activeCredits = await this.getActivePlayerCredits(userId);
      const connectCredits = await this.getConnectPlayerCredits(userId);
      const purchasedCredits = subscription?.creditsRemaining || 0;

      return {
        activeCredits,
        connectCredits,
        purchasedCredits,
        totalCredits: activeCredits + connectCredits + purchasedCredits,
        lastResetDate: today
      };
    } catch (error) {
      console.error('Error getting user credits:', error);
      return {
        activeCredits: 0,
        connectCredits: 0,
        purchasedCredits: 0,
        totalCredits: 0,
        lastResetDate: new Date().toISOString().split('T')[0]
      };
    }
  }

  /**
   * Perform Claude+ search
   */
  public async performSearch(
    userId: string,
    query: string,
    useClaudePlus: boolean = true
  ): Promise<{
    success: boolean;
    response?: string;
    creditsUsed?: number;
    error?: string;
  }> {
    try {
      const credits = await this.getUserCredits(userId);
      
      if (useClaudePlus) {
        // Check if user has credits for Claude+
        if (credits.totalCredits < 1) {
          return {
            success: false,
            error: 'Insufficient credits for Claude+ search. Purchase credits or use regular Claude.'
          };
        }

        // Use Claude+ (best model)
        const response = await this.claudeService.processQuery({
          message: query,
          userId,
          serverId: 'claude_plus',
          commandType: 'search'
        });

        if (response) {
          // Deduct credit
          await this.deductCredit(userId, 1);
          
          return {
            success: true,
            response: response.content,
            creditsUsed: 1
          };
        } else {
          return {
            success: false,
            error: 'Failed to process search query'
          };
        }
      } else {
        // Use regular Claude (older model)
        const response = await this.claudeService.processQuery({
          message: query,
          userId,
          serverId: 'claude_regular',
          commandType: 'search'
        });

        return {
          success: true,
          response: response?.content || 'Search completed',
          creditsUsed: 0
        };
      }
    } catch (error) {
      console.error('Error performing search:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Search failed'
      };
    }
  }

  /**
   * Purchase credit package
   */
  public async purchaseCredits(
    userId: string,
    packageId: string,
    paymentMethod: 'ada' | 'usd'
  ): Promise<{
    success: boolean;
    transactionId?: string;
    error?: string;
  }> {
    try {
      const creditPackage = this.CREDIT_PACKAGES.find(pkg => pkg.id === packageId);
      if (!creditPackage) {
        return {
          success: false,
          error: 'Invalid credit package'
        };
      }

      // Process payment (integrate with your payment system)
      const transactionId = `claude_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Add credits to user's account
      await this.addCredits(userId, creditPackage.credits, transactionId);

      return {
        success: true,
        transactionId
      };
    } catch (error) {
      console.error('Error purchasing credits:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Credit purchase failed'
      };
    }
  }

  /**
   * Get available credit packages
   */
  public getCreditPackages(): CreditPackage[] {
    return this.CREDIT_PACKAGES;
  }

  /**
   * Check if user has Active player status
   */
  private async getActivePlayerCredits(userId: string): Promise<number> {
    try {
      // Check if user is an Active player
      const isActivePlayer = await this.checkActivePlayerStatus(userId);
      return isActivePlayer ? this.DAILY_ACTIVE_CREDITS : 0;
    } catch (error) {
      console.error('Error checking Active player status:', error);
      return 0;
    }
  }

  /**
   * Check if user has Connect verification
   */
  private async getConnectPlayerCredits(userId: string): Promise<number> {
    try {
      // Check if user has completed Connect verification
      const hasConnect = await this.checkConnectStatus(userId);
      return hasConnect ? this.DAILY_CONNECT_CREDITS : 0;
    } catch (error) {
      console.error('Error checking Connect status:', error);
      return 0;
    }
  }

  /**
   * Check Active player status
   */
  private async checkActivePlayerStatus(userId: string): Promise<boolean> {
    try {
      // This would check if user has Active player status
      // For now, return true as placeholder
      return true;
    } catch (error) {
      console.error('Error checking Active player status:', error);
      return false;
    }
  }

  /**
   * Check Connect verification status
   */
  private async checkConnectStatus(userId: string): Promise<boolean> {
    try {
      // This would check if user has completed Connect verification
      // For now, return true as placeholder
      return true;
    } catch (error) {
      console.error('Error checking Connect status:', error);
      return false;
    }
  }

  /**
   * Reset daily credits
   */
  private async resetDailyCredits(userId: string): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Update subscription with new reset date
      const subscription = await this.getUserSubscription(userId);
      if (subscription) {
        await this.updateSubscription(userId, {
          lastResetDate: today
        });
      }
    } catch (error) {
      console.error('Error resetting daily credits:', error);
    }
  }

  /**
   * Deduct credit from user's account
   */
  private async deductCredit(userId: string, credits: number): Promise<void> {
    try {
      const subscription = await this.getUserSubscription(userId);
      if (subscription) {
        const newCredits = Math.max(0, subscription.creditsRemaining - credits);
        await this.updateSubscription(userId, {
          creditsRemaining: newCredits
        });
      }
    } catch (error) {
      console.error('Error deducting credit:', error);
    }
  }

  /**
   * Add credits to user's account
   */
  private async addCredits(userId: string, credits: number, transactionId: string): Promise<void> {
    try {
      const subscription = await this.getUserSubscription(userId);
      if (subscription) {
        await this.updateSubscription(userId, {
          creditsRemaining: subscription.creditsRemaining + credits
        });
      } else {
        // Create new subscription
        await this.createSubscription(userId, {
          creditsRemaining: credits,
          dailyCredits: this.DAILY_TOTAL_FREE_CREDITS,
          tier: 'claude_plus'
        });
      }
    } catch (error) {
      console.error('Error adding credits:', error);
    }
  }

  /**
   * Get user's subscription
   */
  private async getUserSubscription(userId: string): Promise<ClaudePlusSubscription | null> {
    try {
      // This would query the database for user's subscription
      // For now, return null as placeholder
      return null;
    } catch (error) {
      console.error('Error getting user subscription:', error);
      return null;
    }
  }

  /**
   * Create new subscription
   */
  private async createSubscription(
    userId: string,
    data: {
      creditsRemaining: number;
      dailyCredits: number;
      tier: 'claude' | 'claude_plus';
    }
  ): Promise<void> {
    try {
      // This would create a new subscription in the database
      console.log(`Creating subscription for user ${userId}:`, data);
    } catch (error) {
      console.error('Error creating subscription:', error);
    }
  }

  /**
   * Update subscription
   */
  private async updateSubscription(
    userId: string,
    updates: Partial<ClaudePlusSubscription>
  ): Promise<void> {
    try {
      // This would update the subscription in the database
      console.log(`Updating subscription for user ${userId}:`, updates);
    } catch (error) {
      console.error('Error updating subscription:', error);
    }
  }

  /**
   * Show daily credit purchase prompt in chat
   */
  public async showDailyCreditPrompt(userId: string): Promise<{
    shouldShow: boolean;
    message: string;
    packages: CreditPackage[];
  }> {
    try {
      const credits = await this.getUserCredits(userId);
      const today = new Date().toISOString().split('T')[0];
      
      // Show prompt if user has used all free credits and it's a new day
      if (credits.totalCredits === 0 && credits.lastResetDate === today) {
        return {
          shouldShow: true,
          message: "You've used all your free Claude+ searches for today! Purchase credits to continue using the best AI search experience.",
          packages: this.CREDIT_PACKAGES
        };
      }

      return {
        shouldShow: false,
        message: '',
        packages: []
      };
    } catch (error) {
      console.error('Error checking daily credit prompt:', error);
      return {
        shouldShow: false,
        message: '',
        packages: []
      };
    }
  }
}

export default ClaudePlusService;


