import { client } from '../aws-config';

export interface DonSubscription {
  id: string;
  subscriberId: string;
  subscriberWallet: string;
  creatorId: string;
  creatorName: string;
  creatorWallet: string;
  amount: number; // in ADA
  currency: 'ADA';
  status: 'active' | 'paused' | 'cancelled';
  startDate: string;
  lastPaymentDate: string;
  nextPaymentDate: string;
  totalPaid: number;
  paymentCount: number;
  isDonPlus: boolean; // $100+ total donations
  donPlusActivatedAt?: string;
}

export interface DonPayment {
  id: string;
  subscriptionId: string;
  subscriberId: string;
  creatorId: string;
  amount: number;
  currency: 'ADA';
  paymentDate: string;
  transactionHash: string;
  status: 'pending' | 'confirmed' | 'failed';
  usdValue: number; // USD value at time of payment
}

export interface DonStats {
  totalDonations: number;
  totalValue: number;
  totalValueUSD: number;
  monthlyDonations: number;
  monthlyValue: number;
  isDonPlus: boolean;
  donPlusActivatedAt?: string;
  topCreators: Array<{
    creatorId: string;
    creatorName: string;
    totalDonated: number;
    donationCount: number;
  }>;
}

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  value: number;
  count: number;
  rank: number;
  change: number; // rank change from previous period
}

export interface LeaderboardData {
  period: '24H' | '7D' | '1M' | 'ALL';
  category: string;
  entries: LeaderboardEntry[];
  lastUpdated: string;
}

class DonSystemService {
  private static instance: DonSystemService;
  private readonly DON_AMOUNT = 1; // $1 USD equivalent in ADA
  private readonly DON_PLUS_THRESHOLD = 100; // $100 USD equivalent
  private readonly MONTHLY_DON_LIMIT = Infinity; // No limit on donations
  private readonly DON_PLUS_BONUS_FEATURES = [
    'Priority support',
    'Exclusive content access',
    'Advanced analytics',
    'Custom themes',
    'Early feature access'
  ];

  private constructor() {}

  public static getInstance(): DonSystemService {
    if (!DonSystemService.instance) {
      DonSystemService.instance = new DonSystemService();
    }
    return DonSystemService.instance;
  }

  /**
   * Create a Don subscription
   */
  public async createDonSubscription(params: {
    subscriberId: string;
    subscriberWallet: string;
    creatorId: string;
    creatorName: string;
    creatorWallet: string;
  }): Promise<{ success: boolean; subscriptionId?: string; error?: string }> {
    try {
      // Check if user already has active Don subscription to this creator
      const existingSubscription = await this.getActiveDonSubscription(
        params.subscriberId,
        params.creatorId
      );

      if (existingSubscription) {
        return {
          success: false,
          error: 'You already have an active Don subscription to this creator'
        };
      }

      // Get current ADA price in USD
      const adaPriceUSD = await this.getAdaPriceUSD();
      const donAmountADA = this.DON_AMOUNT / adaPriceUSD;

      const subscriptionId = `don_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());

      const subscription: DonSubscription = {
        id: subscriptionId,
        subscriberId: params.subscriberId,
        subscriberWallet: params.subscriberWallet,
        creatorId: params.creatorId,
        creatorName: params.creatorName,
        creatorWallet: params.creatorWallet,
        amount: donAmountADA,
        currency: 'ADA',
        status: 'active',
        startDate: now.toISOString(),
        lastPaymentDate: now.toISOString(),
        nextPaymentDate: nextMonth.toISOString(),
        totalPaid: donAmountADA,
        paymentCount: 1,
        isDonPlus: false
      };

      // Store subscription
      await client.models.DonSubscription.create(subscription);

      // Create initial payment record
      await this.recordDonPayment({
        subscriptionId,
        subscriberId: params.subscriberId,
        creatorId: params.creatorId,
        amount: donAmountADA,
        transactionHash: `don_tx_${Date.now()}`,
        usdValue: this.DON_AMOUNT
      });

      // Check if user qualifies for Don+
      await this.checkDonPlusEligibility(params.subscriberId);

      return {
        success: true,
        subscriptionId
      };
    } catch (error) {
      console.error('Error creating Don subscription:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create Don subscription'
      };
    }
  }

  /**
   * Process monthly Don payment
   */
  public async processMonthlyDonPayment(subscriptionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: subscription } = await client.models.DonSubscription.get({ id: subscriptionId });
      
      if (!subscription) {
        return { success: false, error: 'Subscription not found' };
      }

      if (subscription.status !== 'active') {
        return { success: false, error: 'Subscription is not active' };
      }

      // Check if payment is due
      const now = new Date();
      const nextPayment = new Date(subscription.nextPaymentDate);
      
      if (now < nextPayment) {
        return { success: false, error: 'Payment not due yet' };
      }

      // Get current ADA price
      const adaPriceUSD = await this.getAdaPriceUSD();
      const donAmountADA = this.DON_AMOUNT / adaPriceUSD;

      // Process payment
      const paymentResult = await this.processPayment({
        fromWallet: subscription.subscriberWallet,
        toWallet: subscription.creatorWallet,
        amount: donAmountADA,
        description: `Don payment to ${subscription.creatorName}`
      });

      if (!paymentResult.success) {
        return { success: false, error: paymentResult.error };
      }

      // Update subscription
      const nextPaymentDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
      
      await client.models.DonSubscription.update({
        id: subscriptionId,
        lastPaymentDate: now.toISOString(),
        nextPaymentDate: nextPaymentDate.toISOString(),
        totalPaid: subscription.totalPaid + donAmountADA,
        paymentCount: subscription.paymentCount + 1
      });

      // Record payment
      await this.recordDonPayment({
        subscriptionId,
        subscriberId: subscription.subscriberId,
        creatorId: subscription.creatorId,
        amount: donAmountADA,
        transactionHash: paymentResult.transactionHash!,
        usdValue: this.DON_AMOUNT
      });

      // Check Don+ eligibility
      await this.checkDonPlusEligibility(subscription.subscriberId);

      return { success: true };
    } catch (error) {
      console.error('Error processing Don payment:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process payment'
      };
    }
  }

  /**
   * Check if user qualifies for Don+
   */
  private async checkDonPlusEligibility(userId: string): Promise<void> {
    try {
      const stats = await this.getDonStats(userId);
      
      if (stats.totalValueUSD >= this.DON_PLUS_THRESHOLD && !stats.isDonPlus) {
        // Activate Don+
        await client.models.DonSubscription.update({
          subscriberId: userId,
          isDonPlus: true,
          donPlusActivatedAt: new Date().toISOString()
        });

        // Send notification
        await this.sendDonPlusActivationNotification(userId);
      }
    } catch (error) {
      console.error('Error checking Don+ eligibility:', error);
    }
  }

  /**
   * Get Don statistics for user
   */
  public async getDonStats(userId: string): Promise<DonStats> {
    try {
      const { data: subscriptions } = await client.models.DonSubscription.list({
        filter: { subscriberId: { eq: userId } }
      });

      const { data: payments } = await client.models.DonPayment.list({
        filter: { subscriberId: { eq: userId } }
      });

      if (!subscriptions || !payments) {
        return {
          totalDonations: 0,
          totalValue: 0,
          totalValueUSD: 0,
          monthlyDonations: 0,
          monthlyValue: 0,
          isDonPlus: false,
          topCreators: []
        };
      }

      const totalValue = payments.reduce((sum, p) => sum + p.amount, 0);
      const totalValueUSD = payments.reduce((sum, p) => sum + p.usdValue, 0);
      
      const currentMonth = new Date().toISOString().slice(0, 7);
      const monthlyPayments = payments.filter(p => p.paymentDate.startsWith(currentMonth));
      const monthlyValue = monthlyPayments.reduce((sum, p) => sum + p.amount, 0);

      // Calculate top creators
      const creatorTotals = new Map<string, { name: string; total: number; count: number }>();
      payments.forEach(payment => {
        const existing = creatorTotals.get(payment.creatorId);
        if (existing) {
          existing.total += payment.amount;
          existing.count += 1;
        } else {
          creatorTotals.set(payment.creatorId, {
            name: payment.creatorId, // Would be resolved from creator data
            total: payment.amount,
            count: 1
          });
        }
      });

      const topCreators = Array.from(creatorTotals.entries())
        .map(([creatorId, data]) => ({
          creatorId,
          creatorName: data.name,
          totalDonated: data.total,
          donationCount: data.count
        }))
        .sort((a, b) => b.totalDonated - a.totalDonated)
        .slice(0, 5);

      const isDonPlus = subscriptions.some(s => s.isDonPlus) || totalValueUSD >= this.DON_PLUS_THRESHOLD;

      return {
        totalDonations: payments.length,
        totalValue,
        totalValueUSD,
        monthlyDonations: monthlyPayments.length,
        monthlyValue,
        isDonPlus,
        donPlusActivatedAt: subscriptions.find(s => s.isDonPlus)?.donPlusActivatedAt,
        topCreators
      };
    } catch (error) {
      console.error('Error getting Don stats:', error);
      return {
        totalDonations: 0,
        totalValue: 0,
        totalValueUSD: 0,
        monthlyDonations: 0,
        monthlyValue: 0,
        isDonPlus: false,
        topCreators: []
      };
    }
  }

  /**
   * Get leaderboard data
   */
  public async getLeaderboard(
    category: string,
    period: '24H' | '7D' | '1M' | 'ALL'
  ): Promise<LeaderboardData> {
    try {
      let startDate: Date;
      const now = new Date();

      switch (period) {
        case '24H':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7D':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '1M':
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
          break;
        case 'ALL':
          startDate = new Date(0);
          break;
      }

      // This would be implemented based on the specific category
      // For now, returning mock data structure
      const entries: LeaderboardEntry[] = [];

      return {
        period,
        category,
        entries,
        lastUpdated: now.toISOString()
      };
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      return {
        period,
        category,
        entries: [],
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Get active Don subscription
   */
  private async getActiveDonSubscription(
    subscriberId: string,
    creatorId: string
  ): Promise<DonSubscription | null> {
    try {
      const { data: subscription } = await client.models.DonSubscription.get({
        subscriberId,
        creatorId,
        status: 'active'
      });
      return subscription || null;
    } catch (error) {
      console.error('Error getting active Don subscription:', error);
      return null;
    }
  }

  /**
   * Record Don payment
   */
  private async recordDonPayment(params: {
    subscriptionId: string;
    subscriberId: string;
    creatorId: string;
    amount: number;
    transactionHash: string;
    usdValue: number;
  }): Promise<void> {
    try {
      await client.models.DonPayment.create({
        id: `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        subscriptionId: params.subscriptionId,
        subscriberId: params.subscriberId,
        creatorId: params.creatorId,
        amount: params.amount,
        currency: 'ADA',
        paymentDate: new Date().toISOString(),
        transactionHash: params.transactionHash,
        status: 'confirmed',
        usdValue: params.usdValue
      });
    } catch (error) {
      console.error('Error recording Don payment:', error);
    }
  }

  /**
   * Process payment (placeholder - would integrate with payment system)
   */
  private async processPayment(params: {
    fromWallet: string;
    toWallet: string;
    amount: number;
    description: string;
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    // This would integrate with your payment processing system
    return {
      success: true,
      transactionHash: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  }

  /**
   * Get current ADA price in USD
   */
  private async getAdaPriceUSD(): Promise<number> {
    try {
      // This would fetch from a price API
      // For now, returning a mock value
      return 0.25; // $0.25 per ADA
    } catch (error) {
      console.error('Error getting ADA price:', error);
      return 0.25; // Fallback price
    }
  }

  /**
   * Send Don+ activation notification
   */
  private async sendDonPlusActivationNotification(userId: string): Promise<void> {
    try {
      // This would send a notification to the user
      console.log(`Don+ activated for user ${userId}`);
    } catch (error) {
      console.error('Error sending Don+ notification:', error);
    }
  }
}

export default DonSystemService;
