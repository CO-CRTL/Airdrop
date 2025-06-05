import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Conditional import for native platforms only
let RewardedAd: any = null;
let RewardedAdEventType: any = null;
let AdEventType: any = null;

const { extra } = Constants.expoConfig || {};

const REWARDED_AD_UNIT_ID = Platform.select({
  ios: extra?.IOS_MINING_FUNCTION,
  android: extra?.ANDROID_MINING_FUNCTION
});

class AdService {
  private static instance: AdService;
  private rewardedAd: any = null;
  private isAdLoaded: boolean = false;
  private adsImported: boolean = false;

  private constructor() {
    this.initializeAds();
  }

  public static getInstance(): AdService {
    if (!AdService.instance) {
      AdService.instance = new AdService();
    }
    return AdService.instance;
  }

  private async importAds() {
    if (Platform.OS === 'web' || this.adsImported) {
      return;
    }

    try {
      const googleAds = await import('react-native-google-mobile-ads');
      RewardedAd = googleAds.RewardedAd;
      RewardedAdEventType = googleAds.RewardedAdEventType;
      AdEventType = googleAds.AdEventType;
      this.adsImported = true;
    } catch (error) {
      console.error('Error importing Google Mobile Ads:', error);
    }
  }

  private async initializeAds() {
    if (Platform.OS === 'web') {
      console.log('AdMob not supported on web');
      return;
    }

    try {
      await this.importAds();
      
      if (!RewardedAd || !REWARDED_AD_UNIT_ID) {
        console.warn('Google Mobile Ads not available or no ad unit ID configured');
        return;
      }

      this.rewardedAd = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID);
      
      // Set up event listeners
      this.rewardedAd.addAdEventListener(RewardedAdEventType.LOADED, () => {
        this.isAdLoaded = true;
      });

      this.rewardedAd.addAdEventListener(AdEventType.ERROR, (error: any) => {
        console.error('Ad failed to load:', error);
        this.isAdLoaded = false;
      });

      // Load the ad
      await this.rewardedAd.load();
    } catch (error) {
      console.error('Error initializing ads:', error);
      this.isAdLoaded = false;
    }
  }

  public async showRewardedAd(): Promise<boolean> {
    if (Platform.OS === 'web') {
      console.log('Ads not supported on web - simulating ad reward');
      return true; // Simulate successful ad view on web
    }

    if (!this.isAdLoaded || !this.rewardedAd) {
      await this.initializeAds();
    }

    try {
      if (this.rewardedAd) {
        await this.rewardedAd.show();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error showing rewarded ad:', error);
      return false;
    }
  }

  public async preloadAd() {
    if (Platform.OS === 'web') {
      return; // No-op on web
    }

    try {
      if (this.rewardedAd) {
        await this.rewardedAd.load();
      } else {
        await this.initializeAds();
      }
    } catch (error) {
      console.error('Error preloading ad:', error);
      this.isAdLoaded = false;
    }
  }
}

export default AdService; 