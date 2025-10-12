import AsyncStorage from '@react-native-async-storage/async-storage';
import OAuthService from './OAuthService';
import AdaPriceService from './AdaPriceService';

export interface APISubscription {
  id: string;
  oauthProvider: string;
  oauthUserId: string;
  tier: 'basic' | 'pro' | 'enterprise';
  billingCycle: 'monthly' | 'yearly';
  priceUsd: number;
  priceAda: number;
  startDate: string;
  expiryDate: string;
  isActive: boolean;
  apiCallsUsed: number;
  apiCallsLimit: number;
  storageUsed: number; // in MB
  storageLimit: number; // in MB
}

export interface APIPricing {
  hobby: {
    monthly: { usd: number; ada: number };
    yearly: { usd: number; ada: number };
    features: string[];
    limits: {
      apiCalls: number;
      storage: number; // in MB
      webhooks: boolean;
      realTime: boolean;
    };
  };
  pro: {
    monthly: { usd: number; ada: number };
    yearly: { usd: number; ada: number };
    features: string[];
    limits: {
      apiCalls: number;
      storage: number;
      webhooks: boolean;
      realTime: boolean;
    };
  };
  payAsYouGo: {
    perRequest: { usd: number; ada: number };
    features: string[];
    limits: {
      apiCalls: number; // -1 for unlimited
      storage: number; // -1 for unlimited
      webhooks: boolean;
      realTime: boolean;
    };
  };
}

class APISubscriptionService {
  private static instance: APISubscriptionService;
  private adaPriceService = AdaPriceService.getInstance();
  private oauthService = OAuthService.getInstance();
  
  // 1000% markup (10x) from compute costs
  private readonly MARKUP_MULTIPLIER = 10;
  
  // Revenue distribution
  private readonly REVENUE_DISTRIBUTION = {
    snekburn: 0.5,  // 50% to SNEKBURN wallet
    airdrop: 0.5,   // 50% to airdrop system
  };
  
  // SNEKBURN wallet address
  private readonly SNEKBURN_WALLET = process.env.SNEKBURN_WALLET || 'addr1q9...'; // Replace with actual SNEKBURN wallet
  
  private readonly PRICING: APIPricing = {
    hobby: {
      monthly: { usd: 2.5, ada: 25 }, // Fixed pricing
      yearly: { usd: 25, ada: 250 }, // 20% discount
      features: ['10,000 API calls', '5 GB storage', 'Basic analytics', 'Email support', 'Standard rate limits'],
      limits: {
        apiCalls: 10000,
        storage: 5120, // 5 GB in MB
        webhooks: false,
        realTime: false,
      }
    },
    pro: {
      monthly: { usd: 10, ada: 100 }, // Fixed pricing
      yearly: { usd: 100, ada: 1000 }, // 20% discount
      features: ['100,000 API calls', '50 GB storage', 'Advanced analytics', 'Webhooks', 'Priority support', 'Real-time data'],
      limits: {
        apiCalls: 100000,
        storage: 51200, // 50 GB in MB
        webhooks: true,
        realTime: true,
      }
    },
    payAsYouGo: {
      perRequest: { usd: 0.0000044, ada: 0.0000044 }, // Flexible compute-based
      features: ['No monthly commitment', 'Pay only for what you use', 'Unlimited potential', 'Full access to all features', 'Resources never expire', 'Pay with ADA'],
      limits: {
        apiCalls: -1, // Unlimited
        storage: -1, // Unlimited
        webhooks: true,
        realTime: true,
      }
    }
  };

  private constructor() {}

  public static getInstance(): APISubscriptionService {
    if (!APISubscriptionService.instance) {
      APISubscriptionService.instance = new APISubscriptionService();
    }
    return APISubscriptionService.instance;
  }

  /**
   * Get current pricing with live ADA conversion
   */
  async getCurrentPricing(): Promise<APIPricing> {
    try {
      const adaToUsdRate = await this.adaPriceService.getAdaToUsdRate();
      
      // Calculate pay-as-you-go pricing based on previous month's compute costs
      const computeCosts = await this.getPreviousMonthComputeCosts();
      const payAsYouGoUsd = computeCosts * this.MARKUP_MULTIPLIER;
      const payAsYouGoAda = payAsYouGoUsd / adaToUsdRate;
      
      const pricing = { ...this.PRICING };
      
      // Update pay-as-you-go pricing based on compute costs
      pricing.payAsYouGo.perRequest.usd = payAsYouGoUsd;
      pricing.payAsYouGo.perRequest.ada = payAsYouGoAda;
      
      return pricing;
    } catch (error) {
      console.error('Error getting current pricing:', error);
      return this.PRICING;
    }
  }

  /**
   * Get previous month's compute costs for flexible pricing
   */
  private async getPreviousMonthComputeCosts(): Promise<number> {
    try {
      // This would integrate with your compute cost tracking system
      // For now, return a base rate that gets adjusted monthly
      const baseRate = 0.0000044; // Base rate per request
      
      // In a real implementation, this would:
      // 1. Query your compute cost database
      // 2. Calculate average cost per request from previous month
      // 3. Apply the 1000% markup
      
      return baseRate;
    } catch (error) {
      console.error('Error getting compute costs:', error);
      return 0.0000044; // Fallback rate
    }
  }

  /**
   * Create a new API subscription
   */
  async createSubscription(
    tier: 'basic' | 'pro' | 'enterprise',
    billingCycle: 'monthly' | 'yearly'
  ): Promise<APISubscription> {
    try {
      const oauthUser = await this.oauthService.getCurrentOAuthUser();
      if (!oauthUser) {
        throw new Error('OAuth user not found');
      }

      const pricing = await this.getCurrentPricing();
      const tierPricing = pricing[tier];
      const priceAda = billingCycle === 'monthly' ? tierPricing.monthly.ada : tierPricing.yearly.ada;
      
      const now = new Date();
      const expiryDate = new Date(now);
      
      if (billingCycle === 'monthly') {
        expiryDate.setMonth(expiryDate.getMonth() + 1);
      } else {
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      }

      const subscription: APISubscription = {
        id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        oauthProvider: oauthUser.provider,
        oauthUserId: oauthUser.id,
        tier,
        billingCycle,
        priceUsd: billingCycle === 'monthly' ? tierPricing.monthly.usd : tierPricing.yearly.usd,
        priceAda,
        startDate: now.toISOString(),
        expiryDate: expiryDate.toISOString(),
        isActive: true,
        apiCallsUsed: 0,
        apiCallsLimit: tierPricing.limits.apiCalls,
        storageUsed: 0,
        storageLimit: tierPricing.limits.storage,
      };

      // Store subscription
      await this.saveSubscription(subscription);
      
      // Add to airdrop funding
      await this.addToAirdropFunding(priceAda);

      return subscription;
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw error;
    }
  }

  /**
   * Get user's current subscription
   */
  async getUserSubscription(): Promise<APISubscription | null> {
    try {
      const oauthUser = await this.oauthService.getCurrentOAuthUser();
      if (!oauthUser) {
        return null;
      }

      const subscriptions = await this.getAllSubscriptions();
      const activeSubscription = subscriptions.find(
        sub => sub.oauthProvider === oauthUser.provider && 
               sub.oauthUserId === oauthUser.id && 
               sub.isActive &&
               new Date(sub.expiryDate) > new Date()
      );

      return activeSubscription || null;
    } catch (error) {
      console.error('Error getting user subscription:', error);
      return null;
    }
  }

  /**
   * Check if user can make API call
   */
  async canMakeAPICall(): Promise<{ allowed: boolean; reason?: string; remainingCalls?: number }> {
    try {
      const subscription = await this.getUserSubscription();
      
      if (!subscription) {
        return { allowed: false, reason: 'No active subscription' };
      }

      if (subscription.apiCallsLimit === -1) {
        // Unlimited calls
        return { allowed: true };
      }

      if (subscription.apiCallsUsed >= subscription.apiCallsLimit) {
        return { 
          allowed: false, 
          reason: 'API call limit exceeded',
          remainingCalls: 0
        };
      }

      return { 
        allowed: true, 
        remainingCalls: subscription.apiCallsLimit - subscription.apiCallsUsed
      };
    } catch (error) {
      console.error('Error checking API call permission:', error);
      return { allowed: false, reason: 'Error checking permissions' };
    }
  }

  /**
   * Record API call usage
   */
  async recordAPICall(): Promise<void> {
    try {
      const subscription = await this.getUserSubscription();
      if (!subscription) {
        throw new Error('No active subscription');
      }

      subscription.apiCallsUsed += 1;
      await this.saveSubscription(subscription);
    } catch (error) {
      console.error('Error recording API call:', error);
    }
  }

  /**
   * Check if user has Active status and spending password
   */
  async canAccessDeveloperFeatures(): Promise<{ allowed: boolean; reason?: string }> {
    try {
      // Check if user is authenticated
      const oauthUser = await this.oauthService.getCurrentOAuthUser();
      if (!oauthUser) {
        return { allowed: false, reason: 'Not authenticated' };
      }

      // Check Active status (this would integrate with your verification system)
      const isActive = await this.checkActiveStatus(oauthUser.id);
      if (!isActive) {
        return { allowed: false, reason: 'Active status required' };
      }

      // Check spending password (this would integrate with your password system)
      const hasSpendingPassword = await this.checkSpendingPassword(oauthUser.id);
      if (!hasSpendingPassword) {
        return { allowed: false, reason: 'Spending password required' };
      }

      return { allowed: true };
    } catch (error) {
      console.error('Error checking developer access:', error);
      return { allowed: false, reason: 'Error checking permissions' };
    }
  }

  /**
   * Get subscription statistics for airdrop funding
   */
  async getAirdropFundingStats(): Promise<{
    totalAdaCollected: number;
    totalSubscriptions: number;
    monthlyRevenue: number;
    yearlyRevenue: number;
  }> {
    try {
      const subscriptions = await this.getAllSubscriptions();
      const activeSubscriptions = subscriptions.filter(sub => sub.isActive);
      
      const totalAdaCollected = activeSubscriptions.reduce((sum, sub) => sum + sub.priceAda, 0);
      const totalSubscriptions = activeSubscriptions.length;
      
      const monthlyRevenue = activeSubscriptions
        .filter(sub => sub.billingCycle === 'monthly')
        .reduce((sum, sub) => sum + sub.priceAda, 0);
        
      const yearlyRevenue = activeSubscriptions
        .filter(sub => sub.billingCycle === 'yearly')
        .reduce((sum, sub) => sum + sub.priceAda, 0);

      return {
        totalAdaCollected,
        totalSubscriptions,
        monthlyRevenue,
        yearlyRevenue,
      };
    } catch (error) {
      console.error('Error getting airdrop funding stats:', error);
      return {
        totalAdaCollected: 0,
        totalSubscriptions: 0,
        monthlyRevenue: 0,
        yearlyRevenue: 0,
      };
    }
  }

  // Private helper methods
  private async saveSubscription(subscription: APISubscription): Promise<void> {
    const subscriptions = await this.getAllSubscriptions();
    const existingIndex = subscriptions.findIndex(sub => sub.id === subscription.id);
    
    if (existingIndex >= 0) {
      subscriptions[existingIndex] = subscription;
    } else {
      subscriptions.push(subscription);
    }
    
    await AsyncStorage.setItem('api_subscriptions', JSON.stringify(subscriptions));
  }

  private async getAllSubscriptions(): Promise<APISubscription[]> {
    try {
      const data = await AsyncStorage.getItem('api_subscriptions');
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting subscriptions:', error);
      return [];
    }
  }

  private async addToAirdropFunding(adaAmount: number): Promise<void> {
    try {
      // Calculate distribution
      const snekburnAmount = adaAmount * this.REVENUE_DISTRIBUTION.snekburn;
      const airdropAmount = adaAmount * this.REVENUE_DISTRIBUTION.airdrop;
      
      // Send to SNEKBURN wallet
      await this.sendToSnekburnWallet(snekburnAmount);
      
      // Add to airdrop system
      await this.addToAirdropSystem(airdropAmount);
      
      console.log(`Revenue distribution: ${snekburnAmount} ADA to SNEKBURN, ${airdropAmount} ADA to airdrop`);
    } catch (error) {
      console.error('Error adding to airdrop funding:', error);
    }
  }

  /**
   * Send ADA to SNEKBURN wallet
   */
  private async sendToSnekburnWallet(adaAmount: number): Promise<void> {
    try {
      // This would integrate with your Cardano transaction system
      // For now, just log the transaction
      console.log(`Sending ${adaAmount} ADA to SNEKBURN wallet: ${this.SNEKBURN_WALLET}`);
      
      // In a real implementation, this would:
      // 1. Create Cardano transaction
      // 2. Send ADA to SNEKBURN wallet
      // 3. Record transaction hash
      // 4. Update SNEKBURN tracking
    } catch (error) {
      console.error('Error sending to SNEKBURN wallet:', error);
    }
  }

  /**
   * Add ADA to airdrop system
   */
  private async addToAirdropSystem(adaAmount: number): Promise<void> {
    try {
      // This would integrate with your airdrop system
      console.log(`Adding ${adaAmount} ADA to airdrop system`);
      
      // In a real implementation, this would:
      // 1. Add to airdrop pool
      // 2. Update airdrop calculations
      // 3. Notify airdrop system of new funding
    } catch (error) {
      console.error('Error adding to airdrop system:', error);
    }
  }

  private async checkActiveStatus(userId: string): Promise<boolean> {
    // This would integrate with your verification system
    // For now, return true for testing
    return true;
  }

  private async checkSpendingPassword(userId: string): Promise<boolean> {
    // This would integrate with your spending password system
    // For now, return true for testing
    return true;
  }
}

export default APISubscriptionService;
