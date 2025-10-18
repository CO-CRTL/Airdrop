import { Platform } from 'react-native';
import { client } from '../aws-config';
import AdaPriceService from './AdaPriceService';
import SnekPriceService from './SnekPriceService';
import DynamicPricingService from './DynamicPricingService';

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
  private readonly SUB_PRICE_ADA = 1.0; // 1 ADA for 30-day subscription (on-chain only)
  private readonly SUB_DURATION_DAYS = 30; // 30 days from settlement
  private dynamicPricingService = DynamicPricingService.getInstance();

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
      const { data: subscriptions } = await client.models.UserSubscription.list({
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
      const { data: subscriptions } = await client.models.UserSubscription.list({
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
   * DEPRECATED - Use getSubscriptionPrice() instead
   * On-chain only: Fixed 1 ADA for 30 days
   */
  public async getAdaPriceForSubscription(): Promise<{ adaAmount: number; gbpPrice: number; adaPrice: number }> {
    console.warn('DEPRECATED: getAdaPriceForSubscription() - Use getSubscriptionPrice() for fixed 1 ADA pricing');
    return {
      adaAmount: this.SUB_PRICE_ADA,
      gbpPrice: 0, // No longer GBP-based
      adaPrice: 1.0
    };
  }

  /**
   * DEPRECATED - SNEK subscription option removed
   * On-chain ADA only: Fixed 1 ADA for 30 days
   */
  public async getSnekPriceForSubscription(): Promise<{ snekAmount: number; gbpPrice: number; snekPrice: number }> {
    console.warn('DEPRECATED: SNEK subscription removed - On-chain ADA only (1 ADA fixed)');
    return {
      snekAmount: 0,
      gbpPrice: 0,
      snekPrice: 0
    };
  }

  /**
   * Purchase on-chain subscription (1 ADA for 30 days)
   * Called when user toggles "Skip AD" in settings
   */
  public async purchaseSubscription(
    userId: string, 
    transactionHash: string,
    walletAddress: string
  ): Promise<SubscriptionPurchase> {
    try {
      // Calculate subscription dates (30 days from settlement)
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + this.SUB_DURATION_DAYS);

      const subscriptionData: any = {
        userId,
        type: 'sub',
        status: 'active',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        price: this.SUB_PRICE_ADA,
        paymentMethod: 'ada_onchain', // On-chain ADA payment only
        transactionId: transactionHash // Cardano transaction hash
      };

      const { data: subscription } = await client.models.UserSubscription.create(subscriptionData);

      if (subscription) {
        console.log(`Subscription activated: 1 ADA paid, valid until ${endDate.toISOString()}`);
        console.log(`Fee split: 0.5 ADA → FEE_WALLET_A, 0.5 ADA → FEE_WALLET_B (immediate on settlement)`);
        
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
      await (client.models.UserSubscription.update as any)({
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
      const subscriptionData: any = {
        userId,
        type: 'sub',
        status: 'active',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + this.SUB_DURATION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
        price: this.SUB_PRICE_ADA,
        paymentMethod: 'snek_burn',
        transactionId: `snek_burn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      const { data: subscription } = await client.models.UserSubscription.create(subscriptionData);

      if (subscription) {
        // Trigger Connect booster for SNEK subscription (on-chain transaction)
        try {
          const { default: miningSystem } = await import('./MiningSystemService');
          
          // Activate Connect booster for crypto subscription
          miningSystem.updateBoosters({
            connect: {
              connected: true,
              rate: 1.0,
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
      const subscriptionData: any = {
        userId,
        type: 'sub',
        status: 'active',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + this.SUB_DURATION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
        price: this.SUB_PRICE_ADA,
        paymentMethod: 'ada',
        transactionId: `ada_sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      const { data: subscription } = await (client.models.UserSubscription.create as any)(subscriptionData);

      if (subscription) {
        // Trigger Connect booster for ADA subscription (on-chain transaction)
        try {
          const { default: miningSystem } = await import('./MiningSystemService');
          
          // Activate Connect booster for crypto subscription
          miningSystem.updateBoosters({
            connect: {
              connected: true,
              rate: 1.0,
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
   * Get subscription price (fixed 1 ADA for 30 days)
   */
  public getSubscriptionPrice(): { adaAmount: number; durationDays: number } {
    return {
      adaAmount: this.SUB_PRICE_ADA,
      durationDays: this.SUB_DURATION_DAYS
    };
  }

  /**
   * Get dynamic player pricing (new system)
   */
  public async getPlayerPricing(): Promise<{
    dailyRate: number;
    yearlyRate: number;
    currentRate: number;
    isAboveThreshold: boolean;
    playerCount: number;
    treasuryAmount: number;
  }> {
    try {
      const pricing = await this.dynamicPricingService.calculateCurrentPricing();
      return {
        dailyRate: pricing.baseRate,
        yearlyRate: pricing.yearlyRate,
        currentRate: pricing.currentRate,
        isAboveThreshold: pricing.isAboveThreshold,
        playerCount: pricing.playerCount,
        treasuryAmount: pricing.treasuryAmount
      };
    } catch (error) {
      console.error('Error getting player pricing:', error);
      // Return fallback pricing
      return {
        dailyRate: 0.01,
        yearlyRate: 3.65,
        currentRate: 0.01,
        isAboveThreshold: false,
        playerCount: 0,
        treasuryAmount: 0
      };
    }
  }

  /**
   * Purchase player subscription with dynamic pricing
   */
  public async purchasePlayerSubscription(
    userId: string,
    paymentMethod: 'ada' | 'usd'
  ): Promise<{
    success: boolean;
    transactionId?: string;
    error?: string;
  }> {
    try {
      const pricing = await this.dynamicPricingService.calculateCurrentPricing();
      const amount = pricing.currentRate * 365; // Convert daily rate to yearly amount
      
      const result = await this.dynamicPricingService.processPlayerPayment(
        userId,
        amount,
        paymentMethod
      );

      return result;
    } catch (error) {
      console.error('Error purchasing player subscription:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Player subscription purchase failed'
      };
    }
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
