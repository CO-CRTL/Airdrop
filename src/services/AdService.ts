import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { RewardedAd, RewardedAdEventType, AdEventType } from 'react-native-google-mobile-ads';

const { extra } = Constants.expoConfig || {};

const REWARDED_AD_UNIT_ID = Platform.select({
  ios: extra.IOS_MINING_FUNCTION,
  android: extra.ANDROID_MINING_FUNCTION
});

class AdService {
  private static instance: AdService;
  private rewardedAd: RewardedAd | null = null;
  private isAdLoaded: boolean = false;

  private constructor() {
    this.initializeAds();
  }

  public static getInstance(): AdService {
    if (!AdService.instance) {
      AdService.instance = new AdService();
    }
    return AdService.instance;
  }

  private async initializeAds() {
    if (Platform.OS === 'web') {
      console.log('AdMob not supported on web');
      return;
    }

    try {
      this.rewardedAd = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID);
      
      // Set up event listeners
      this.rewardedAd.addAdEventListener(RewardedAdEventType.LOADED, () => {
        this.isAdLoaded = true;
      });

      this.rewardedAd.addAdEventListener(AdEventType.ERROR, (error) => {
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