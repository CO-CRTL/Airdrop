import { Platform } from 'react-native';
import { client } from '../aws-config';
import AdaPriceService from './AdaPriceService';
import SnekPriceService from './SnekPriceService';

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
   * Get current SNEK price for subscription (100% burnt)
   */
  public async getSnekPriceForSubscription(): Promise<{ snekAmount: number; gbpPrice: number; snekPrice: number }> {
    try {
      const snekPriceService = SnekPriceService.getInstance();
      const snekPrice = await snekPriceService.getGbpToSnekRate();
      
      return {
        snekAmount: this.SUB_PRICE_GBP * snekPrice,
        gbpPrice: this.SUB_PRICE_GBP,
        snekPrice: snekPrice
      };
    } catch (error) {
      console.error('Error getting SNEK price:', error);
      // Fallback price (example: £1 = 10,000 SNEK)
      return {
        snekAmount: 10000,
        gbpPrice: 1.0,
        snekPrice: 10000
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
   * Purchase subscription with SNEK payment (100% burnt)
   */
  public async purchaseSubscriptionWithSnek(userId: string, userWalletAddress: string): Promise<SubscriptionPurchase> {
    try {
      // Get current SNEK price
      const priceInfo = await this.getSnekPriceForSubscription();
      
      // In production, this would:
      // 1. Create a burn transaction for SNEK tokens
      // 2. Wait for transaction confirmation
      // 3. Verify the burn transaction on-chain
      // 4. Create subscription record
      
      // For now, simulate successful SNEK burn payment
      const subscriptionData = {
        userId,
        type: 'sub' as const,
        status: 'active' as const,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + this.SUB_DURATION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
        price: this.SUB_PRICE_GBP,
        paymentMethod: 'snek_burn',
        transactionId: `snek_burn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      const { data: subscription } = await client.models.Subscription.create(subscriptionData);

      if (subscription) {
        // Trigger Connect booster for SNEK subscription (on-chain transaction)
        try {
          const { default: miningSystem } = await import('./MiningSystemService');
          
          // Activate Connect booster for crypto subscription
          miningSystem.updateBoosters({
            connect: {
              connected: true,
              ratePerConnection: 1.0,
              total: 1.0,
              lastConnectedAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
            }
          });
        } catch (error) {
          console.error('Error activating Connect booster for SNEK subscription:', error);
          // Don't fail the subscription creation if booster activation fails
        }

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
      console.error('Error purchasing subscription with SNEK burn:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'SNEK burn payment failed'
      };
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
        // Trigger Connect booster for ADA subscription (on-chain transaction)
        try {
          const { default: miningSystem } = await import('./MiningSystemService');
          
          // Activate Connect booster for crypto subscription
          miningSystem.updateBoosters({
            connect: {
              connected: true,
              ratePerConnection: 1.0,
              total: 1.0,
              lastConnectedAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
            }
          });
        } catch (error) {
          console.error('Error activating Connect booster for ADA subscription:', error);
          // Don't fail the subscription creation if booster activation fails
        }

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

  /**
   * Check if user's subscription is expired
   */
  public async isSubscriptionExpired(userId: string): Promise<boolean> {
    try {
      const subscription = await this.getUserSubscription(userId);
      if (!subscription) {
        return true; // No subscription = expired
      }

      const now = new Date();
      const endDate = new Date(subscription.endDate);
      return endDate <= now;
    } catch (error) {
      console.error('Error checking subscription expiry:', error);
      return true; // Assume expired on error
    }
  }

  /**
   * Check if subscription was purchased with crypto (ADA/SNEK)
   */
  public async isCryptoSubscription(userId: string): Promise<boolean> {
    try {
      const subscription = await this.getUserSubscription(userId);
      if (!subscription) {
        return false;
      }

      return subscription.paymentMethod === 'ada' || subscription.paymentMethod === 'snek_burn';
    } catch (error) {
      console.error('Error checking crypto subscription:', error);
      return false;
    }
  }

  /**
   * Get subscription expiry info
   */
  public async getSubscriptionExpiryInfo(userId: string): Promise<{
    isExpired: boolean;
    isCrypto: boolean;
    daysUntilExpiry: number;
    expiryDate: string | null;
  }> {
    try {
      const subscription = await this.getUserSubscription(userId);
      if (!subscription) {
        return {
          isExpired: true,
          isCrypto: false,
          daysUntilExpiry: 0,
          expiryDate: null
        };
      }

      const now = new Date();
      const endDate = new Date(subscription.endDate);
      const isExpired = endDate <= now;
      const isCrypto = subscription.paymentMethod === 'ada' || subscription.paymentMethod === 'snek_burn';
      const daysUntilExpiry = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      return {
        isExpired,
        isCrypto,
        daysUntilExpiry: Math.max(0, daysUntilExpiry),
        expiryDate: subscription.endDate
      };
    } catch (error) {
      console.error('Error getting subscription expiry info:', error);
      return {
        isExpired: true,
        isCrypto: false,
        daysUntilExpiry: 0,
        expiryDate: null
      };
    }
  }
}

export default SubscriptionService;
