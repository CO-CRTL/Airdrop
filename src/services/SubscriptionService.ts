import { Platform } from 'react-native';
import { client } from '../aws-config';
import AdaPriceService from './AdaPriceService';

export interface Subscription {
  id: string;
  userId: string;
  type: 'sub' | 'premium';
  status: 'active' | 'cancelled' | 'expired';
  startDate: string;
  endDate: string;
  price: number;
  paymentMethod?: string;
  transactionId?: string;
}

export interface SubscriptionPurchase {
  success: boolean;
  subscription?: Subscription;
  error?: string;
  paymentUrl?: string;
}

class SubscriptionService {
  private static instance: SubscriptionService;
  private readonly SUB_PRICE_GBP = 1.00; // £1 for Sub
  private readonly SUB_DURATION_DAYS = 30; // 30 days

  private constructor() {}

  public static getInstance(): SubscriptionService {
    if (!SubscriptionService.instance) {
      SubscriptionService.instance = new SubscriptionService();
    }
    return SubscriptionService.instance;
  }

  /**
   * Check if user has active subscription
   */
  public async hasActiveSubscription(userId: string): Promise<boolean> {
    try {
      const { data: subscriptions } = await client.models.Subscription.list({
        filter: {
          userId: { eq: userId },
          status: { eq: 'active' }
        }
      });

      if (!subscriptions || subscriptions.length === 0) {
        return false;
      }

      // Check if subscription is still valid
      const now = new Date();
      const activeSub = subscriptions.find(sub => {
        const endDate = new Date(sub.endDate);
        return endDate > now;
      });

      return !!activeSub;
    } catch (error) {
      console.error('Error checking subscription:', error);
      return false;
    }
  }

  /**
   * Get user's subscription details
   */
  public async getUserSubscription(userId: string): Promise<Subscription | null> {
    try {
      const { data: subscriptions } = await client.models.Subscription.list({
        filter: {
          userId: { eq: userId },
          status: { eq: 'active' }
        }
      });

      if (!subscriptions || subscriptions.length === 0) {
        return null;
      }

      // Return the most recent active subscription
      const sortedSubs = subscriptions.sort((a, b) => 
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
      );

      return sortedSubs[0] as Subscription;
    } catch (error) {
      console.error('Error getting user subscription:', error);
      return null;
    }
  }

  /**
   * Get current ADA price for subscription
   */
  public async getAdaPriceForSubscription(): Promise<{ adaAmount: number; gbpPrice: number; adaPrice: number }> {
    try {
      const adaPriceService = AdaPriceService.getInstance();
      const adaPrice = await adaPriceService.getGbpToAdaRate();
      
      return {
        adaAmount: this.SUB_PRICE_GBP * adaPrice,
        gbpPrice: this.SUB_PRICE_GBP,
        adaPrice: adaPrice
      };
    } catch (error) {
      console.error('Error getting ADA price:', error);
      // Fallback price
      return {
        adaAmount: 2.5,
        gbpPrice: 1.0,
        adaPrice: 2.5
      };
    }
  }

  /**
   * Purchase a subscription
   */
  public async purchaseSubscription(userId: string, paymentMethod: string = 'stripe'): Promise<SubscriptionPurchase> {
    try {
      // Calculate subscription dates
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + this.SUB_DURATION_DAYS);

      // For now, simulate successful payment
      // In production, integrate with Stripe or other payment processor
      const subscriptionData = {
        userId,
        type: 'sub' as const,
        status: 'active' as const,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        price: this.SUB_PRICE_GBP,
        paymentMethod,
        transactionId: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      const { data: subscription } = await client.models.Subscription.create(subscriptionData);

      if (subscription) {
        return {
          success: true,
          subscription: subscription as unknown as Subscription
        };
      } else {
        return {
          success: false,
          error: 'Failed to create subscription'
        };
      }
    } catch (error) {
      console.error('Error purchasing subscription:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Subscription purchase failed'
      };
    }
  }

  /**
   * Cancel subscription
   */
  public async cancelSubscription(subscriptionId: string): Promise<boolean> {
    try {
      await client.models.Subscription.update({
        id: subscriptionId,
        status: 'cancelled'
      });

      return true;
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      return false;
    }
  }

  /**
   * Purchase subscription with ADA payment
   */
  public async purchaseSubscriptionWithAda(userId: string, userWalletAddress: string): Promise<SubscriptionPurchase> {
    try {
      // Get current ADA price
      const priceInfo = await this.getAdaPriceForSubscription();
      
      // In production, this would:
      // 1. Create a payment request to user's wallet
      // 2. Wait for transaction confirmation
      // 3. Verify the transaction on-chain
      // 4. Create subscription record
      
      // For now, simulate successful ADA payment
      const subscriptionData = {
        userId,
        type: 'sub' as const,
        status: 'active' as const,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + this.SUB_DURATION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
        price: this.SUB_PRICE_GBP,
        paymentMethod: 'ada',
        transactionId: `ada_sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      const { data: subscription } = await client.models.Subscription.create(subscriptionData);

      if (subscription) {
        return {
          success: true,
          subscription: subscription as unknown as Subscription
        };
      } else {
        return {
          success: false,
          error: 'Failed to create subscription'
        };
      }
    } catch (error) {
      console.error('Error purchasing subscription with ADA:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'ADA payment failed'
      };
    }
  }

  /**
   * Get subscription price in GBP
   */
  public getSubscriptionPrice(): number {
    return this.SUB_PRICE_GBP;
  }

  /**
   * Check if subscription removes ad verification
   */
  public async canSkipAdVerification(userId: string): Promise<boolean> {
    if (Platform.OS === 'web') {
      // On web, subscription only removes ad verification, not on-chain verification
      return await this.hasActiveSubscription(userId);
    } else {
      // On mobile, subscription removes ad verification
      return await this.hasActiveSubscription(userId);
    }
  }

  /**
   * Check if subscription removes on-chain verification (web only)
   */
  public async canSkipOnChainVerification(userId: string): Promise<boolean> {
    // Subscriptions never remove on-chain verification on web
    // This is for future premium tiers if needed
    return false;
  }
}

export default SubscriptionService;
