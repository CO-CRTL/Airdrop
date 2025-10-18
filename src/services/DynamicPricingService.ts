import { client } from '../aws-config';

export interface PlayerPricingData {
  baseRate: number; // $0.01 per day
  yearlyRate: number; // $3.65 per year
  currentRate: number; // Current rate per day (scales: $0.01 → $0.02 → $0.03 → $0.04)
  currentTier: number; // 1, 2, 3, or 4
  scalingThresholds: number[]; // [3.65B, 14.6B, 131.4B, 2.1T]
  isAboveThreshold: boolean;
  playerCount: number;
  treasuryAmount: number;
  nextTierThreshold: number;
  lastUpdated: string;
}

export interface TreasuryData {
  totalAmount: number;
  playerCount: number;
  averagePlayerBase: number;
  ratio: number; // treasury:player ratio
  lastCalculated: string;
}

class DynamicPricingService {
  private static instance: DynamicPricingService;
  private readonly BASE_RATE_PER_DAY = 0.01; // $0.01 per day
  private readonly YEARLY_RATE = 3.65; // $3.65 per year
  // Anchor thresholds for curve fitting (treasury USD) and target daily rates
  // The curve will interpolate in log-space between these anchors and extrapolate beyond the last one
  private readonly CURVE_ANCHORS = [
    { treasuryUsd: 0, ratePerDay: 0.01 },
    { treasuryUsd: 3.65e9, ratePerDay: 0.02 },
    { treasuryUsd: 14.6e9, ratePerDay: 0.03 },
    { treasuryUsd: 131.4e9, ratePerDay: 0.04 },
  ];
  private readonly CNFTHARVEY_WALLET = '$cnftharvey'; // Your wallet address
  
  private constructor() {}

  public static getInstance(): DynamicPricingService {
    if (!DynamicPricingService.instance) {
      DynamicPricingService.instance = new DynamicPricingService();
    }
    return DynamicPricingService.instance;
  }

  /**
   * Calculate current player pricing based on treasury and player base
   */
  public async calculateCurrentPricing(): Promise<PlayerPricingData> {
    try {
      const treasuryData = await this.getTreasuryData();
      const { currentRate, currentTier, nextTierThreshold } = this.calculateRateFromTreasury(treasuryData);
      const isAboveThreshold = treasuryData.totalAmount >= this.CURVE_ANCHORS[1].treasuryUsd;

      return {
        baseRate: this.BASE_RATE_PER_DAY,
        yearlyRate: this.YEARLY_RATE,
        currentRate,
        currentTier,
        scalingThresholds: this.CURVE_ANCHORS.map(a => a.treasuryUsd),
        isAboveThreshold,
        playerCount: treasuryData.playerCount,
        treasuryAmount: treasuryData.totalAmount,
        nextTierThreshold,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error calculating current pricing:', error);
      // Return base pricing as fallback
      return {
        baseRate: this.BASE_RATE_PER_DAY,
        yearlyRate: this.YEARLY_RATE,
        currentRate: this.BASE_RATE_PER_DAY,
        currentTier: 1,
        scalingThresholds: this.CURVE_ANCHORS.map(a => a.treasuryUsd),
        isAboveThreshold: false,
        playerCount: 0,
        treasuryAmount: 0,
        nextTierThreshold: this.CURVE_ANCHORS[1].treasuryUsd,
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Get treasury data and player count
   */
  private async getTreasuryData(): Promise<TreasuryData> {
    try {
      // Get current player count from active users
      const playerCount = await this.getActivePlayerCount();
      
      // Get treasury amount (this would come from your treasury tracking)
      const treasuryAmount = await this.getTreasuryAmount();
      
      // Calculate average player base over the last year
      const averagePlayerBase = await this.getAveragePlayerBase();
      
      const ratio = treasuryAmount / averagePlayerBase;
      
      return {
        totalAmount: treasuryAmount,
        playerCount,
        averagePlayerBase,
        ratio,
        lastCalculated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error getting treasury data:', error);
      throw error;
    }
  }

  /**
   * Calculate rate based on treasury ratio
   */
  private calculateRateFromTreasury(treasuryData: TreasuryData): {
    currentRate: number;
    currentTier: number;
    nextTierThreshold: number;
  } {
    const t = Math.max(0, treasuryData.totalAmount);
    const anchors = this.CURVE_ANCHORS;

    // Helper: linear interpolate between two points in log10-t space for rate
    const interpolateLog = (t0: number, r0: number, t1: number, r1: number, tv: number): number => {
      const x0 = Math.log10(Math.max(1, t0));
      const x1 = Math.log10(Math.max(1, t1));
      const xv = Math.log10(Math.max(1, tv));
      if (x1 === x0) return r0;
      const alpha = (xv - x0) / (x1 - x0);
      return r0 + alpha * (r1 - r0);
    };

    // Find surrounding anchors
    let rate = anchors[0].ratePerDay;
    let nextThreshold = anchors[1].treasuryUsd;
    let tier = 1;

    if (t <= anchors[1].treasuryUsd) {
      rate = interpolateLog(anchors[0].treasuryUsd, anchors[0].ratePerDay, anchors[1].treasuryUsd, anchors[1].ratePerDay, t);
      tier = 1;
      nextThreshold = anchors[1].treasuryUsd;
    } else if (t <= anchors[2].treasuryUsd) {
      rate = interpolateLog(anchors[1].treasuryUsd, anchors[1].ratePerDay, anchors[2].treasuryUsd, anchors[2].ratePerDay, t);
      tier = 2;
      nextThreshold = anchors[2].treasuryUsd;
    } else if (t <= anchors[3].treasuryUsd) {
      rate = interpolateLog(anchors[2].treasuryUsd, anchors[2].ratePerDay, anchors[3].treasuryUsd, anchors[3].ratePerDay, t);
      tier = 3;
      nextThreshold = anchors[3].treasuryUsd;
    } else {
      // Extrapolate beyond last anchor using the slope between last two anchors in log space
      const x2 = Math.log10(anchors[2].treasuryUsd);
      const x3 = Math.log10(anchors[3].treasuryUsd);
      const slope = (anchors[3].ratePerDay - anchors[2].ratePerDay) / (x3 - x2);
      const xv = Math.log10(t);
      rate = anchors[3].ratePerDay + slope * (xv - x3);
      tier = 4 + Math.max(0, Math.floor(xv - x3));
      nextThreshold = Math.pow(10, Math.floor(xv) + 1); // next order of magnitude as a hint
    }

    // Ensure rate never falls below base
    rate = Math.max(this.BASE_RATE_PER_DAY, rate);

    return {
      currentRate: rate,
      currentTier: tier,
      nextTierThreshold: nextThreshold
    };
  }

  /**
   * Get active player count
   */
  private async getActivePlayerCount(): Promise<number> {
    try {
      // Query active users from the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data: activeUsers } = await client.models.User.list({
        filter: {
          lastActiveAt: {
            ge: thirtyDaysAgo.toISOString()
          }
        }
      });

      return activeUsers?.length || 0;
    } catch (error) {
      console.error('Error getting active player count:', error);
      return 0;
    }
  }

  /**
   * Get treasury amount
   */
  private async getTreasuryAmount(): Promise<number> {
    try {
      // This would integrate with your treasury tracking system
      // For now, return a placeholder value
      return 1000000; // $1M placeholder
    } catch (error) {
      console.error('Error getting treasury amount:', error);
      return 0;
    }
  }

  /**
   * Get average player base over the last year
   */
  private async getAveragePlayerBase(): Promise<number> {
    try {
      // Calculate average player count over the last 365 days
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      
      // This would query historical player data
      // For now, return a placeholder
      return 100000; // 100K average players
    } catch (error) {
      console.error('Error getting average player base:', error);
      return 100000;
    }
  }

  /**
   * Calculate subscription cost for a player
   */
  public async calculatePlayerSubscriptionCost(playerId: string): Promise<{
    dailyCost: number;
    yearlyCost: number;
    currentRate: number;
    isPremium: boolean;
  }> {
    const pricing = await this.calculateCurrentPricing();
    
    return {
      dailyCost: pricing.currentRate,
      yearlyCost: pricing.currentRate * 365,
      currentRate: pricing.currentRate,
      isPremium: pricing.isAboveThreshold
    };
  }

  /**
   * Process payment and redirect to $cnftharvey wallet
   */
  public async processPlayerPayment(
    playerId: string,
    amount: number,
    paymentMethod: 'ada' | 'usd'
  ): Promise<{
    success: boolean;
    transactionId?: string;
    error?: string;
  }> {
    try {
      // Process payment (this would integrate with your payment system)
      const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Redirect funds to $cnftharvey wallet instead of dispenser
      await this.redirectToCNFTHarvey(amount, transactionId);
      
      // Update player subscription
      await this.updatePlayerSubscription(playerId, {
        isActive: true,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year
        amount,
        transactionId
      });

      return {
        success: true,
        transactionId
      };
    } catch (error) {
      console.error('Error processing player payment:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payment processing failed'
      };
    }
  }

  /**
   * Redirect payment to $cnftharvey wallet
   */
  private async redirectToCNFTHarvey(amount: number, transactionId: string): Promise<void> {
    try {
      // This would integrate with your payment processing system
      // to redirect funds to $cnftharvey instead of the dispenser
      console.log(`Redirecting $${amount} to ${this.CNFTHARVEY_WALLET} (tx: ${transactionId})`);
      
      // Store the transaction record
      await client.models.PaymentTransaction.create({
        amount,
        recipientWallet: this.CNFTHARVEY_WALLET,
        transactionId,
        type: 'player_subscription',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error redirecting to CNFTHarvey wallet:', error);
      throw error;
    }
  }

  /**
   * Update player subscription
   */
  private async updatePlayerSubscription(
    playerId: string,
    subscriptionData: {
      isActive: boolean;
      startDate: string;
      endDate: string;
      amount: number;
      transactionId: string;
    }
  ): Promise<void> {
    try {
      await client.models.PlayerSubscription.create({
        playerId,
        isActive: subscriptionData.isActive,
        startDate: subscriptionData.startDate,
        endDate: subscriptionData.endDate,
        amount: subscriptionData.amount,
        transactionId: subscriptionData.transactionId,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error updating player subscription:', error);
      throw error;
    }
  }

  /**
   * Get pricing history for analytics
   */
  public async getPricingHistory(days: number = 30): Promise<PlayerPricingData[]> {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      // This would query historical pricing data
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Error getting pricing history:', error);
      return [];
    }
  }

  /**
   * Check if player has active subscription
   */
  public async hasActiveSubscription(playerId: string): Promise<boolean> {
    try {
      const { data: subscriptions } = await client.models.PlayerSubscription.list({
        filter: {
          playerId,
          isActive: { eq: true },
          endDate: { ge: new Date().toISOString() }
        }
      });

      return subscriptions && subscriptions.length > 0;
    } catch (error) {
      console.error('Error checking active subscription:', error);
      return false;
    }
  }
}

export default DynamicPricingService;
