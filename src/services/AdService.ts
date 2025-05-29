import { AdMobRewarded } from 'expo-ads-admob';
import { Platform } from 'react-native';

// Replace these with your actual AdMob IDs
const REWARDED_AD_UNIT_ID = Platform.select({
  ios: 'ca-app-pub-3940256099942544/5224354917', // iOS ad unit ID
  android: 'ca-app-pub-3940256099942544/5224354917', // Android ad unit ID
});

class AdService {
  private static instance: AdService;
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
      await AdMobRewarded.setAdUnitID(REWARDED_AD_UNIT_ID);
      await AdMobRewarded.requestAdAsync();
      this.isAdLoaded = true;
    } catch (error) {
      console.error('Error initializing ads:', error);
      this.isAdLoaded = false;
    }
  }

  public async showRewardedAd(): Promise<boolean> {
    if (!this.isAdLoaded) {
      await this.initializeAds();
    }

    try {
      await AdMobRewarded.showAdAsync();
      return true;
    } catch (error) {
      console.error('Error showing rewarded ad:', error);
      return false;
    }
  }

  public async preloadAd() {
    try {
      await AdMobRewarded.requestAdAsync();
      this.isAdLoaded = true;
    } catch (error) {
      console.error('Error preloading ad:', error);
      this.isAdLoaded = false;
    }
  }
}

export default AdService; 