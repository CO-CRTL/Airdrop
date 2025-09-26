import { Platform } from 'react-native';
// import { 
//   InterstitialAd, 
//   AdEventType, 
//   TestIds,
//   AdMobBanner,
//   AdMobInterstitial
// } from 'expo-ads-admob';

export interface VerificationResult {
  success: boolean;
  error?: string;
  adType: 'interstitial' | 'rewarded' | 'banner';
}

class AdMobVerificationService {
  private static instance: AdMobVerificationService;
  private interstitialAd: any | null = null;
  private isVerificationInProgress = false;

  // Test Ad IDs for development
  private readonly TEST_AD_IDS = {
    // Android Test IDs
    android: {
      interstitial: 'ca-app-pub-3940256099942544/1033173712', // TestIds.INTERSTITIAL,
      rewarded: 'ca-app-pub-3940256099942544/5224354917', // TestIds.REWARDED,
      banner: 'ca-app-pub-3940256099942544/6300978111', // TestIds.BANNER,
    },
    // iOS Test IDs  
    ios: {
      interstitial: 'ca-app-pub-3940256099942544/4411468910', // TestIds.INTERSTITIAL,
      rewarded: 'ca-app-pub-3940256099942544/1712485313', // TestIds.REWARDED,
      banner: 'ca-app-pub-3940256099942544/2934735716', // TestIds.BANNER,
    }
  };

  // Production Ad IDs (replace with your actual AdMob ad unit IDs)
  private readonly PRODUCTION_AD_IDS = {
    android: {
      interstitial: 'ca-app-pub-3940256099942544/1033173712', // Replace with your Android interstitial ID
      rewarded: 'ca-app-pub-3940256099942544/5224354917', // Replace with your Android rewarded ID
      banner: 'ca-app-pub-3940256099942544/6300978111', // Replace with your Android banner ID
    },
    ios: {
      interstitial: 'ca-app-pub-3940256099942544/4411468910', // Replace with your iOS interstitial ID
      rewarded: 'ca-app-pub-3940256099942544/1712485313', // Replace with your iOS rewarded ID
      banner: 'ca-app-pub-3940256099942544/2934735716', // Replace with your iOS banner ID
    }
  };

  private constructor() {
    this.initializeAds();
  }

  public static getInstance(): AdMobVerificationService {
    if (!AdMobVerificationService.instance) {
      AdMobVerificationService.instance = new AdMobVerificationService();
    }
    return AdMobVerificationService.instance;
  }

  private initializeAds() {
    try {
      // Initialize AdMob
      AdMobInterstitial.setAdUnitID(this.getAdId('interstitial'));
      
      // Set up event listeners
      AdMobInterstitial.addEventListener(AdEventType.LOADED, () => {
        console.log('Interstitial ad loaded');
      });

      AdMobInterstitial.addEventListener(AdEventType.ERROR, (error) => {
        console.error('Interstitial ad error:', error);
        this.isVerificationInProgress = false;
      });

      AdMobInterstitial.addEventListener(AdEventType.OPENED, () => {
        console.log('Interstitial ad opened');
      });

      AdMobInterstitial.addEventListener(AdEventType.CLOSED, () => {
        console.log('Interstitial ad closed');
        this.isVerificationInProgress = false;
      });

    } catch (error) {
      console.error('Failed to initialize AdMob:', error);
    }
  }

  private getAdId(adType: 'interstitial' | 'rewarded' | 'banner'): string {
    const isDevelopment = __DEV__;
    const platform = Platform.OS as 'android' | 'ios';
    
    if (isDevelopment) {
      return this.TEST_AD_IDS[platform][adType];
    } else {
      return this.PRODUCTION_AD_IDS[platform][adType];
    }
  }

  /**
   * Show interstitial ad for mining verification
   */
  public async verifyMiningWithAd(): Promise<VerificationResult> {
    if (this.isVerificationInProgress) {
      return {
        success: false,
        error: 'Verification already in progress',
        adType: 'interstitial'
      };
    }

    try {
      this.isVerificationInProgress = true;

      // Load the ad
      await AdMobInterstitial.requestAdAsync();
      
      // Show the ad
      await AdMobInterstitial.showAdAsync();

      return {
        success: true,
        adType: 'interstitial'
      };

    } catch (error) {
      console.error('Ad verification failed:', error);
      this.isVerificationInProgress = false;
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Ad verification failed',
        adType: 'interstitial'
      };
    }
  }

  /**
   * Show rewarded ad for bonus rewards
   */
  public async showRewardedAd(): Promise<VerificationResult> {
    try {
      // For now, use interstitial as rewarded
      // In production, implement proper rewarded ad
      return await this.verifyMiningWithAd();
    } catch (error) {
      console.error('Rewarded ad failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Rewarded ad failed',
        adType: 'rewarded'
      };
    }
  }

  /**
   * Get banner ad unit ID for clicking score ads
   */
  public getBannerAdId(): string {
    return this.getAdId('banner');
  }

  /**
   * Check if ads are available
   */
  public async areAdsAvailable(): Promise<boolean> {
    try {
      // Try to load an ad to check availability
      await AdMobInterstitial.requestAdAsync();
      return true;
    } catch (error) {
      console.error('Ads not available:', error);
      return false;
    }
  }

  /**
   * Preload ads for better performance
   */
  public async preloadAds(): Promise<void> {
    try {
      await AdMobInterstitial.requestAdAsync();
      console.log('Ads preloaded successfully');
    } catch (error) {
      console.error('Failed to preload ads:', error);
    }
  }
}

export default AdMobVerificationService;
