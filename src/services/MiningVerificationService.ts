import { Platform } from 'react-native';
import AdMobVerificationService, { VerificationResult } from './AdMobVerificationService';
import WebVerificationService, { WebVerificationResult } from './WebVerificationService';
import SubscriptionService from './SubscriptionService';
import { getCurrentUser } from 'aws-amplify/auth';

export interface UnifiedVerificationResult {
  success: boolean;
  error?: string;
  platform: 'mobile' | 'web';
  adType?: 'interstitial' | 'rewarded' | 'banner';
  transactionHash?: string;
  feePaid?: number;
  requiresRenewal?: boolean;
}

class MiningVerificationService {
  private static instance: MiningVerificationService;
  private adMobService: AdMobVerificationService;
  private webService: WebVerificationService;
  private subscriptionService: SubscriptionService;

  private constructor() {
    this.adMobService = AdMobVerificationService.getInstance();
    this.webService = WebVerificationService.getInstance();
    this.subscriptionService = SubscriptionService.getInstance();
  }

  public static getInstance(): MiningVerificationService {
    if (!MiningVerificationService.instance) {
      MiningVerificationService.instance = new MiningVerificationService();
    }
    return MiningVerificationService.instance;
  }

  /**
   * Verify mining based on platform and verification method
   */
  public async verifyMining(verificationMethod: 'online' | 'onchain' = 'online'): Promise<UnifiedVerificationResult> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return {
          success: false,
          error: 'User not authenticated',
          platform: Platform.OS === 'web' ? 'web' : 'mobile'
        };
      }

      // Check if subscription is expired (for crypto subscriptions)
      const isExpired = await this.subscriptionService.isSubscriptionExpired(user.userId);
      const isCrypto = await this.subscriptionService.isCryptoSubscription(user.userId);
      
      if (isExpired && isCrypto) {
        return {
          success: false,
          error: 'subscription_expired',
          platform: Platform.OS === 'web' ? 'web' : 'mobile',
          requiresRenewal: true
        };
      }

      // Check if user has subscription that skips ad verification
      const canSkipAdVerification = await this.subscriptionService.canSkipAdVerification(user.userId);
      
      if (Platform.OS === 'web') {
        return await this.verifyWebMining(canSkipAdVerification, verificationMethod);
      } else {
        return await this.verifyMobileMining(canSkipAdVerification, verificationMethod);
      }
    } catch (error) {
      console.error('Error in verifyMining:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Verification failed',
        platform: Platform.OS === 'web' ? 'web' : 'mobile'
      };
    }
  }

  /**
   * Verify mining on mobile with AdMob ads or on-chain payment
   */
  private async verifyMobileMining(canSkipAdVerification: boolean, verificationMethod: 'online' | 'onchain' = 'online'): Promise<UnifiedVerificationResult> {
    try {
      // If user has subscription, skip ad verification
      if (canSkipAdVerification) {
        return {
          success: true,
          platform: 'mobile',
          adType: 'rewarded'
        };
      }

      // Choose verification method
      if (verificationMethod === 'onchain') {
        // Use on-chain payment for mobile
        return await this.verifyMobileOnChainPayment();
      } else {
        // Use AdMob ad for mobile
        const result = await this.adMobService.verifyMiningWithAd();
        
        return {
          success: result.success,
          error: result.error,
          platform: 'mobile',
          adType: result.adType
        };
      }
    } catch (error) {
      console.error('Mobile verification failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Mobile verification failed',
        platform: 'mobile'
      };
    }
  }

  /**
   * Verify mining on web with on-chain transaction or ads
   */
  private async verifyWebMining(canSkipAdVerification: boolean, verificationMethod: 'online' | 'onchain' = 'onchain'): Promise<UnifiedVerificationResult> {
    try {
      // Choose verification method for web
      if (verificationMethod === 'onchain') {
        // Use on-chain transaction for web
        const result = await this.webService.verifyMiningWithTransaction();
        
        return {
          success: result.success,
          error: result.error,
          platform: 'web',
          transactionHash: result.transactionHash,
          feePaid: result.feePaid
        };
      } else {
        // Use online ads for web (if available)
        if (canSkipAdVerification) {
          return {
            success: true,
            platform: 'web',
            adType: 'banner'
          };
        }
        
        // Show web ads
        const result = await this.webService.verifyMiningWithAd();
        
        return {
          success: result.success,
          error: result.error,
          platform: 'web',
          adType: result.adType
        };
      }
    } catch (error) {
      console.error('Web verification failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Web verification failed',
        platform: 'web'
      };
    }
  }

  /**
   * Show clicking score ad (AdSense on web, AdMob on mobile)
   */
  public async showClickingScoreAd(): Promise<UnifiedVerificationResult> {
    if (Platform.OS === 'web') {
      // On web, use periodic AdSense ads
      try {
        const PeriodicAdService = (await import('./PeriodicAdService')).default;
        const periodicAdService = PeriodicAdService.getInstance();
        
        if (!periodicAdService.isAdAvailable()) {
          return {
            success: false,
            error: 'No periodic ad available yet. Please wait.',
            platform: 'web',
            adType: 'banner'
          };
        }

        // Show the periodic ad
        const adShown = await periodicAdService.showPeriodicAd('periodic-ad-container');
        
        return {
          success: adShown,
          error: adShown ? undefined : 'Failed to display periodic ad',
          platform: 'web',
          adType: 'banner'
        };
      } catch (error) {
        console.error('Web clicking ad failed:', error);
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Web clicking ad failed',
          platform: 'web'
        };
      }
    } else {
      // On mobile, show AdMob rewarded ad
      try {
        const result = await this.adMobService.showRewardedAd();
        
        return {
          success: result.success,
          error: result.error,
          platform: 'mobile',
          adType: result.adType
        };
      } catch (error) {
        console.error('Mobile clicking ad failed:', error);
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Mobile clicking ad failed',
          platform: 'mobile'
        };
      }
    }
  }

  /**
   * Check if verification is available
   */
  public async isVerificationAvailable(): Promise<boolean> {
    if (Platform.OS === 'web') {
      return await this.webService.hasSufficientBalance();
    } else {
      return await this.adMobService.areAdsAvailable();
    }
  }

  /**
   * Get verification requirements for current platform
   */
  public getVerificationRequirements(): string {
    if (Platform.OS === 'web') {
      const fee = this.webService.getVerificationFee();
      return `Pay ${fee} ADA transaction fee to verify mining`;
    } else {
      return 'Watch a short ad to verify mining';
    }
  }

  /**
   * Preload verification resources
   */
  public async preloadResources(): Promise<void> {
    if (Platform.OS !== 'web') {
      await this.adMobService.preloadAds();
    }
  }

  /**
   * Get banner ad ID for clicking score ads
   */
  public getBannerAdId(): string | null {
    if (Platform.OS === 'web') {
      // Return AdSense publisher ID or null
      return null; // AdSense integration would return publisher ID
    } else {
      return this.adMobService.getBannerAdId();
    }
  }

  /**
   * Verify mining on mobile with on-chain payment
   */
  private async verifyMobileOnChainPayment(): Promise<UnifiedVerificationResult> {
    try {
      // Use the same web service for on-chain transactions on mobile
      const result = await this.webService.verifyMiningWithTransaction();
      
      return {
        success: result.success,
        error: result.error,
        platform: 'mobile',
        transactionHash: result.transactionHash,
        feePaid: result.feePaid
      };
    } catch (error) {
      console.error('Mobile on-chain verification failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Mobile on-chain verification failed',
        platform: 'mobile'
      };
    }
  }
}

export default MiningVerificationService;