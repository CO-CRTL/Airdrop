import { Platform } from 'react-native';

class AdService {
  private static instance: AdService;

  private constructor() {
    // No initialization needed on web
  }

  public static getInstance(): AdService {
    if (!AdService.instance) {
      AdService.instance = new AdService();
    }
    return AdService.instance;
  }

  public async showRewardedAd(): Promise<boolean> {
    console.log('Ads not supported on web - simulating ad reward');
    // Simulate a small delay like a real ad
    await new Promise(resolve => setTimeout(resolve, 1000));
    return true; // Always simulate successful ad view on web
  }

  public async preloadAd(): Promise<void> {
    // No-op on web
    console.log('Ad preloading not needed on web');
    return Promise.resolve();
  }
}

export default AdService; 