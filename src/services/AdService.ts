import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Extend Window interface for AdSense
declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

// Conditional import for native platforms only
let RewardedAd: any = null;
let RewardedAdEventType: any = null;
let AdEventType: any = null;

const { extra } = Constants.expoConfig || {};

// Test ad IDs for development
const TEST_AD_IDS = {
  ios: 'ca-app-pub-3940256099942544/1712485313',      // TEST_IOS_MINING_FUNCTION
  android: 'ca-app-pub-3940256099942544/5224354917',  // TEST_ANDROID_MINING_FUNCTION
  web: '1234567890'                                   // YOUR_ADSENSE_VIDEO_AD_UNIT_ID (replace with real ID)
};

const REWARDED_AD_UNIT_ID = Platform.select({
  ios: TEST_AD_IDS.ios,
  android: TEST_AD_IDS.android,
  web: TEST_AD_IDS.web
});

class AdService {
  private static instance: AdService;
  private rewardedAd: any = null;
  private isAdLoaded: boolean = false;
  private adsImported: boolean = false;
  private adCompletionPromise: Promise<boolean> | null = null;
  private adCompletionResolve: ((value: boolean) => void) | null = null;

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
    if (this.adsImported) {
      return;
    }

    try {
      if (Platform.OS === 'web') {
        // For web, we'll use AdSense directly
        console.log('Web platform detected - using AdSense');
        this.adsImported = true;
        return;
      } else {
        // For mobile platforms, use react-native-google-mobile-ads
        const googleAds = await import('react-native-google-mobile-ads');
        RewardedAd = googleAds.RewardedAd;
        RewardedAdEventType = googleAds.RewardedAdEventType;
        AdEventType = googleAds.AdEventType;
        this.adsImported = true;
      }
    } catch (error) {
      console.error('Error importing ads:', error);
    }
  }

  private async initializeAds() {
    try {
      await this.importAds();
      
      if (Platform.OS === 'web') {
        // For web, initialize AdSense
        await this.initializeAdSense();
        return;
      }
      
      if (!RewardedAd || !REWARDED_AD_UNIT_ID) {
        console.warn('Google Mobile Ads not available or no ad unit ID configured');
        return;
      }

      this.rewardedAd = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID);
      
      // Set up event listeners
      this.rewardedAd.addAdEventListener(RewardedAdEventType.LOADED, () => {
        console.log('Rewarded ad loaded successfully');
        this.isAdLoaded = true;
      });

      this.rewardedAd.addAdEventListener(RewardedAdEventType.OPENED, () => {
        console.log('Rewarded ad opened');
      });

      this.rewardedAd.addAdEventListener(RewardedAdEventType.CLOSED, () => {
        console.log('Rewarded ad closed');
        this.isAdLoaded = false;
        
        // Resolve the completion promise if it exists
        if (this.adCompletionResolve) {
          this.adCompletionResolve(true);
          this.adCompletionResolve = null;
          this.adCompletionPromise = null;
        }
        
        // Reload ad for next use
        this.rewardedAd?.load();
      });

      this.rewardedAd.addAdEventListener(RewardedAdEventType.EARNED_REWARD, (reward: any) => {
        console.log('User earned reward:', reward);
        // Ad was completed successfully
        if (this.adCompletionResolve) {
          this.adCompletionResolve(true);
          this.adCompletionResolve = null;
          this.adCompletionPromise = null;
        }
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
    try {
      if (Platform.OS === 'web') {
        // For web, use AdSense video ad
        console.log('Showing web AdSense video ad...');
        return await this.showWebAd();
      }
      
      // Mobile ad logic
      // Ensure ad is loaded
      if (!this.isAdLoaded || !this.rewardedAd) {
        console.log('Ad not loaded, initializing...');
        await this.initializeAds();
        
        // Wait a bit for ad to load
        if (!this.isAdLoaded) {
          console.log('Waiting for ad to load...');
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      if (this.rewardedAd && this.isAdLoaded) {
        console.log('Showing rewarded ad...');
        
        // Create a promise that resolves when the ad is completed
        this.adCompletionPromise = new Promise<boolean>((resolve) => {
          this.adCompletionResolve = resolve;
        });
        
        // Show the ad
        await this.rewardedAd.show();
        
        // Wait for ad completion (user watches full ad or closes it)
        const completionResult = await this.adCompletionPromise;
        console.log('Ad completion result:', completionResult);
        
        return completionResult;
      } else {
        console.warn('Ad not ready to show');
        return false;
      }
    } catch (error) {
      console.error('Error showing rewarded ad:', error);
      return false;
    }
  }

  public async preloadAd() {
    try {
      if (Platform.OS === 'web') {
        // For web, AdSense ads are loaded on demand
        this.isAdLoaded = true;
        return;
      }
      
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

  // Web-specific AdSense methods
  private async initializeAdSense() {
    try {
      if (Platform.OS !== 'web') return;
      
      // Load AdSense script if not already loaded
      if (!window.adsbygoogle) {
        await this.loadAdSenseScript();
      }
      
      this.isAdLoaded = true;
      console.log('AdSense initialized for web');
    } catch (error) {
      console.error('Error initializing AdSense:', error);
      this.isAdLoaded = false;
    }
  }

  private async loadAdSenseScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined') {
        reject(new Error('Window not available'));
        return;
      }

      // Check if script already exists
      if (document.querySelector('script[src*="adsbygoogle.js"]')) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
      script.crossOrigin = 'anonymous';
      
      script.onload = () => {
        console.log('AdSense script loaded');
        resolve();
      };
      
      script.onerror = () => {
        console.error('Failed to load AdSense script');
        reject(new Error('Failed to load AdSense script'));
      };
      
      document.head.appendChild(script);
    });
  }

  private async showWebAd(): Promise<boolean> {
    try {
      if (Platform.OS !== 'web') return false;
      
      // Create a modal-like overlay for the AdSense display ad
      const adContainer = document.createElement('div');
      adContainer.id = 'mining-ad-container';
      adContainer.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-direction: column;
      `;
      
      // Create ad content
      const adContent = document.createElement('div');
      adContent.style.cssText = `
        background: white;
        border-radius: 12px;
        padding: 20px;
        max-width: 90%;
        max-height: 90%;
        text-align: center;
        position: relative;
      `;
      
      // Add close button
      const closeButton = document.createElement('button');
      closeButton.innerHTML = '✕';
      closeButton.style.cssText = `
        position: absolute;
        top: 10px;
        right: 10px;
        background: none;
        border: none;
        font-size: 24px;
        cursor: pointer;
        color: #666;
      `;
      
      // Add AdSense display ad (this can show video ads automatically)
      const adSenseAd = document.createElement('div');
      adSenseAd.innerHTML = `
        <div style="margin: 20px 0;">
          <ins class="adsbygoogle"
               style="display:block"
               data-ad-client="ca-pub-3940256099942544"
               data-ad-slot="${TEST_AD_IDS.web}"
               data-ad-format="auto"
               data-full-width-responsive="true"></ins>
        </div>
        <div style="margin: 20px 0; padding: 16px; background: #f0f0f0; border-radius: 8px;">
          <div style="font-size: 14px; color: #666; margin-bottom: 8px;">
            💡 AdSense will automatically show video ads when available
          </div>
          <button id="complete-ad-btn" style="
            background: #3154A5;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
          ">Complete Ad (Test)</button>
        </div>
      `;
      
      adContent.appendChild(closeButton);
      adContent.appendChild(adSenseAd);
      adContainer.appendChild(adContent);
      document.body.appendChild(adContainer);
      
      // Load the AdSense ad
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        console.log('AdSense display ad loaded (may show video ads automatically)');
      } catch (error) {
        console.error('Error loading AdSense ad:', error);
      }
      
      // Return a promise that resolves when ad is completed
      return new Promise((resolve) => {
        const completeAd = () => {
          document.body.removeChild(adContainer);
          resolve(true);
        };
        
        const cancelAd = () => {
          document.body.removeChild(adContainer);
          resolve(false);
        };
        
        // Set up event listeners
        closeButton.onclick = cancelAd;
        document.getElementById('complete-ad-btn')?.addEventListener('click', completeAd);
        
        // Auto-complete after 8 seconds for testing (give time for ad to load)
        setTimeout(completeAd, 8000);
      });
      
    } catch (error) {
      console.error('Error showing web ad:', error);
      return false;
    }
  }
}

export default AdService; 