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

// Ad IDs for production
const AD_IDS = {
  ios: 'ca-app-pub-3940256099942544/1712485313',      // TEST_IOS_MINING_FUNCTION (keep test for iOS)
  android: 'ca-app-pub-3940256099942544/5224354917',  // TEST_ANDROID_MINING_FUNCTION (keep test for Android)
  web: '1629515434'                                   // REAL_ADSENSE_AD_SLOT_ID for web mining
};

// Real AdSense client ID for production
const ADSENSE_CLIENT_ID = 'ca-pub-1060451078694263';

const REWARDED_AD_UNIT_ID = Platform.select({
  ios: AD_IDS.ios,
  android: AD_IDS.android,
  web: AD_IDS.web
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
        console.log('Mobile platform detected - importing AdMob...');
        const googleAds = await import('react-native-google-mobile-ads');
        RewardedAd = googleAds.RewardedAd;
        RewardedAdEventType = googleAds.RewardedAdEventType;
        AdEventType = googleAds.AdEventType;
        this.adsImported = true;
        console.log('AdMob imported successfully for mobile');
      }
    } catch (error) {
      console.error('Error importing ads:', error);
      if (Platform.OS !== 'web') {
        console.error('AdMob import failed - check if react-native-google-mobile-ads is installed');
      }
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
        // For web, use AdSense
        console.log('Showing web AdSense ad...');
        return await this.showWebAd();
      }
      
      // Mobile platform - use AdMob
      console.log('Showing mobile AdMob rewarded ad...');
      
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
      
      console.log('Initializing AdSense...');
      console.log('Window adsbygoogle exists:', !!window.adsbygoogle);
      console.log('Document ready state:', document.readyState);
      
      // Load AdSense script if not already loaded
      if (!window.adsbygoogle) {
        console.log('AdSense script not loaded, loading now...');
        await this.loadAdSenseScript();
        console.log('AdSense script loaded successfully');
      } else {
        console.log('AdSense script already loaded');
      }
      
      // Wait a bit for AdSense to initialize
      await new Promise(resolve => setTimeout(resolve, 1000));
      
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

      console.log('Checking for existing AdSense script...');

      // Check if script already exists
      const existingScript = document.querySelector('script[src*="adsbygoogle.js"]');
      if (existingScript) {
        console.log('AdSense script already exists in DOM');
        resolve();
        return;
      }

      console.log('Creating new AdSense script element...');
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;
      script.crossOrigin = 'anonymous';
      
      console.log('AdSense script URL:', script.src);
      
      script.onload = () => {
        console.log('AdSense script loaded successfully');
        // Wait a bit more for AdSense to initialize
        setTimeout(() => {
          console.log('AdSense initialization complete');
        resolve();
        }, 500);
      };
      
      script.onerror = (error) => {
        console.error('Failed to load AdSense script:', error);
        reject(new Error('Failed to load AdSense script'));
      };
      
      console.log('Appending AdSense script to document head...');
      document.head.appendChild(script);
    });
  }

  private async showWebAd(): Promise<boolean> {
    try {
      if (Platform.OS !== 'web') return false;
      
      // Ensure AdSense is initialized
      if (!window.adsbygoogle) {
        console.log('AdSense not initialized, initializing now...');
        await this.initializeAdSense();
      }
      
      // Create a simple overlay that doesn't interfere with AdSense
      const adContainer = document.createElement('div');
      adContainer.id = 'mining-ad-container';
      adContainer.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
      `;
      
      // Create a simple ad wrapper that lets AdSense render naturally
      const adWrapper = document.createElement('div');
      adWrapper.style.cssText = `
        background: white;
        border-radius: 16px;
        padding: 24px;
        max-width: 600px;
        width: 90%;
        text-align: center;
        position: relative;
      `;
      
      // Add close button
      const closeButton = document.createElement('button');
      closeButton.innerHTML = '✕';
      closeButton.style.cssText = `
        position: absolute;
        top: 12px;
        right: 12px;
        background: none;
        border: none;
        font-size: 20px;
        cursor: pointer;
        color: #666;
        padding: 4px;
        border-radius: 4px;
      `;
      
      // Add title
      const title = document.createElement('h3');
      title.textContent = 'Mining Verification';
      title.style.cssText = `
        margin: 0 0 16px 0;
        color: #333;
        font-size: 18px;
        font-weight: 600;
      `;
      
      // Add AdSense ad container - let it render naturally
      const adSenseContainer = document.createElement('div');
      adSenseContainer.style.cssText = `
        margin: 16px 0;
        min-height: 250px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #f9fafb;
        border: 2px dashed #d1d5db;
            border-radius: 8px;
      `;
      
      // Add loading message
      const loadingMessage = document.createElement('div');
      loadingMessage.innerHTML = `
        <div style="color: #6b7280; font-size: 14px;">
          Loading advertisement...
        </div>
      `;
      
      adSenseContainer.appendChild(loadingMessage);
      
      // Assemble the modal
      adWrapper.appendChild(closeButton);
      adWrapper.appendChild(title);
      adWrapper.appendChild(adSenseContainer);
      adContainer.appendChild(adWrapper);
      document.body.appendChild(adContainer);
      
      // Load the AdSense ad
      try {
        // Create the AdSense ad element
        const adSenseAd = document.createElement('ins');
        adSenseAd.className = 'adsbygoogle';
        adSenseAd.style.cssText = 'display:block';
        adSenseAd.setAttribute('data-ad-client', ADSENSE_CLIENT_ID);
        adSenseAd.setAttribute('data-ad-slot', AD_IDS.web);
        adSenseAd.setAttribute('data-ad-format', 'auto');
        adSenseAd.setAttribute('data-full-width-responsive', 'true');
        
        // Add the ad to the container
        adSenseContainer.appendChild(adSenseAd);
        
        // Push the ad to AdSense
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        console.log('AdSense ad loading...');
        
        // Check if ad loaded successfully
        setTimeout(() => {
          if (loadingMessage.parentNode) {
            loadingMessage.remove();
          }
          
          // Check if ad content is visible
          const adElement = adSenseContainer.querySelector('ins.adsbygoogle');
          if (adElement && adElement.innerHTML.trim() !== '') {
            console.log('AdSense ad loaded successfully');
          } else {
            console.log('AdSense ad may not have loaded - showing fallback');
            // Show fallback message
            const fallbackMessage = document.createElement('div');
            fallbackMessage.innerHTML = `
              <div style="color: #dc2626; font-size: 14px; margin-bottom: 8px;">
                Ad loading failed
              </div>
              <div style="color: #6b7280; font-size: 12px;">
                This may be due to ad blocker or network issues
              </div>
            `;
            adSenseContainer.appendChild(fallbackMessage);
          }
        }, 3000);
        
      } catch (error) {
        console.error('Error loading AdSense ad:', error);
        // Show error message
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = `
          <div style="color: #dc2626; font-size: 14px; margin-bottom: 8px;">
            Error loading ad
          </div>
          <div style="color: #6b7280; font-size: 12px;">
            ${error.message}
          </div>
        `;
        adSenseContainer.appendChild(errorMessage);
      }
      
      // Return a promise that resolves when ad is completed
      return new Promise((resolve) => {
        const completeAd = () => {
          if (document.body.contains(adContainer)) {
          document.body.removeChild(adContainer);
          }
          resolve(true);
        };
        
        const cancelAd = () => {
          if (document.body.contains(adContainer)) {
          document.body.removeChild(adContainer);
          }
          resolve(false);
        };
        
        closeButton.onclick = cancelAd;
        
        // Add a manual complete button for testing
        const manualCompleteButton = document.createElement('button');
        manualCompleteButton.textContent = 'Complete Mining (Test)';
        manualCompleteButton.style.cssText = `
          background: #3154A5;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 8px;
          font-size: 14px;
          cursor: pointer;
          margin-top: 16px;
        `;
        manualCompleteButton.onclick = completeAd;
        adWrapper.appendChild(manualCompleteButton);
        
        // Auto-complete after 30 seconds as fallback
        setTimeout(completeAd, 30000);
      });
      
    } catch (error) {
      console.error('Error showing web ad:', error);
      return false;
    }
  }
}

export default AdService; 