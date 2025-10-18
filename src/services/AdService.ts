import { Platform } from 'react-native';
import Constants from 'expo-constants';
import CardanoBlockchainService from './CardanoBlockchainService';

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

// Determine environment
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const IS_TESTING = !IS_PRODUCTION || __DEV__;

// Official Google AdMob test unit IDs (Rewarded)
const TEST_ADMOB_IDS = {
  ios: 'ca-app-pub-3940256099942544/1712485313',
  android: 'ca-app-pub-3940256099942544/5224354917',
  web: 'ca-app-pub-3940256099942544/6300978111',
};

// Select ad unit IDs: force test IDs in testing; use configured IDs only in production
const AD_IDS = IS_TESTING
  ? TEST_ADMOB_IDS
  : {
      ios: process.env.ADMOB_REWARDED_AD_UNIT_IOS || extra?.admobRewardedAdUnitIOS || TEST_ADMOB_IDS.ios,
      android: process.env.ADMOB_REWARDED_AD_UNIT_ANDROID || extra?.admobRewardedAdUnitAndroid || TEST_ADMOB_IDS.android,
      web: process.env.ADSDISPLAY_AD_UNIT_ID || extra?.adsDisplayAdUnitId || TEST_ADMOB_IDS.web,
    };

// Get AdSense client ID; in testing add adtest flag rather than using live client
const ADSCLIENT_ID = (process.env.ADSCLIENT_ID || extra?.adsClientId || 'ca-pub-3940256099942544');
const WEB_ADTEST_ENABLED = IS_TESTING;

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
      // Check if user has ad-free status
      const DonationAdFreeService = (await import('./DonationAdFreeService')).default as any;
      const donationService = DonationAdFreeService.getInstance();
      
      // For now, we'll assume userId is available from context
      // In a real implementation, you'd get this from your auth context
      const userId = 'current_user'; // This should come from your auth context
      const isAdFree = await donationService.isUserAdFree(userId);
      
      if (isAdFree) {
        console.log('User has ad-free status, skipping ad');
        return true; // Return true to indicate "ad completed" without showing ad
      }

      // By default, don't show ads - encourage donations instead
      console.log('Ads disabled by default. Encourage users to donate to support content creators.');
      return true; // Return true to indicate "ad completed" without showing ad
      
      // The following code is kept for reference but disabled by default
      /*
      if (Platform.OS === 'web') {
        // For web, use Cardano wallet signing
        console.log('Showing web Cardano wallet signing verification...');
        return await this.showWebWalletSigning();
      }
      
      // Mobile platform - use AdMob rewarded ad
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
      */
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
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSCLIENT_ID}${WEB_ADTEST_ENABLED ? '&adsense_mode=developer&tag=adtest' : ''}`;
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
      
      return new Promise((resolve) => {
        // Create a popup window for the ad
        const popupWidth = 800;
        const popupHeight = 600;
        const left = (screen.width / 2) - (popupWidth / 2);
        const top = (screen.height / 2) - (popupHeight / 2);
        
        const popup = window.open(
          '',
          'miningAd',
          `width=${popupWidth},height=${popupHeight},left=${left},top=${top},scrollbars=yes,resizable=yes,toolbar=no,menubar=no,location=no,status=no`
        );
        
        if (!popup) {
          console.error('Popup blocked by browser');
          resolve(false);
          return;
        }
        
        // Create the HTML content for the popup
        const popupHTML = `
          <!DOCTYPE html>
          <html>
          <head>
            <title>Mining Verification</title>
            <style>
              body {
                margin: 0;
                padding: 20px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: #f3f4f6;
        display: flex;
                flex-direction: column;
        align-items: center;
        justify-content: center;
                min-height: 100vh;
              }
              .container {
        background: white;
        border-radius: 16px;
        padding: 24px;
        max-width: 600px;
                width: 100%;
        text-align: center;
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
              }
              .title {
        font-size: 18px;
        font-weight: 600;
                color: #333;
                margin-bottom: 16px;
              }
              .ad-container {
        margin: 16px 0;
        min-height: 250px;
                width: 100%;
                background: #f9fafb;
                border: 2px dashed #d1d5db;
                border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
                position: relative;
              }
              .loading {
                color: #6b7280;
                font-size: 14px;
              }
              .error {
                color: #dc2626;
                font-size: 14px;
                margin-bottom: 8px;
              }
              .error-sub {
                color: #6b7280;
                font-size: 12px;
              }
              .close-button {
                background: #3154A5;
                color: white;
                border: none;
                padding: 12px 24px;
            border-radius: 8px;
                font-size: 14px;
                cursor: pointer;
                margin-top: 16px;
              }
              .close-button:hover {
                background: #1e40af;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="title">Mining Verification</div>
              <div class="ad-container" id="adContainer">
                <div class="loading">Loading advertisement...</div>
              </div>
              <button class="close-button" onclick="window.close()" style="display: none;" id="closeButton">
                Complete Mining
              </button>
            </div>
            
            <script>
              // Load AdSense script if not already loaded
              if (typeof adsbygoogle === 'undefined') {
                const script = document.createElement('script');
                script.async = true;
                script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSCLIENT_ID}';
                document.head.appendChild(script);
                
                script.onload = function() {
                  loadAd();
                };
              } else {
                loadAd();
              }
              
              function loadAd() {
                const adContainer = document.getElementById('adContainer');
                const closeButton = document.getElementById('closeButton');
                
                try {
                  // Create AdSense ad element
                  const adElement = document.createElement('ins');
                  adElement.className = 'adsbygoogle';
                  adElement.style.display = 'block';
                  adElement.style.width = '100%';
                  adElement.style.minHeight = '250px';
                  adElement.setAttribute('data-ad-client', '${ADSCLIENT_ID}');
                  adElement.setAttribute('data-ad-slot', '${AD_IDS.web}');
                  adElement.setAttribute('data-ad-format', 'auto');
                  adElement.setAttribute('data-full-width-responsive', 'true');
                  if (${WEB_ADTEST_ENABLED}) {
                    adElement.setAttribute('data-adtest', 'on');
                  }
                  
                  adContainer.innerHTML = '';
                  adContainer.appendChild(adElement);
                  
                  // Push ad to AdSense
                  (adsbygoogle = adsbygoogle || []).push({});
        
        // Check if ad loaded successfully
        setTimeout(() => {
                    if (adElement.innerHTML.trim() !== '') {
                      console.log('AdSense ad loaded successfully');
                      // Show close button after ad loads
                      closeButton.style.display = 'block';
                      
                      // Auto-close after 10 seconds
                      setTimeout(() => {
                        window.close();
                      }, 10000);
          } else {
                      console.log('AdSense ad failed to load');
                      adContainer.innerHTML = '<div class="error">Ad loading failed</div><div class="error-sub">This may be due to ad blocker or network issues</div>';
                      closeButton.style.display = 'block';
          }
        }, 3000);
        
      } catch (error) {
        console.error('Error loading AdSense ad:', error);
                  adContainer.innerHTML = '<div class="error">Error loading ad</div><div class="error-sub">' + error.message + '</div>';
                  closeButton.style.display = 'block';
                }
              }
              
              // Handle popup close
              window.addEventListener('beforeunload', function() {
                // Notify parent window that ad was completed
                if (window.opener) {
                  window.opener.postMessage({ type: 'adCompleted', success: true }, '*');
                }
              });
            </script>
          </body>
          </html>
        `;
        
        // Write content to popup
        popup.document.write(popupHTML);
        popup.document.close();
        
        // Listen for popup close
        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            resolve(true); // Assume ad was completed if popup was closed
          }
        }, 1000);
        
        // Listen for messages from popup
        const messageHandler = (event: MessageEvent) => {
          if (event.data.type === 'adCompleted') {
            clearInterval(checkClosed);
            window.removeEventListener('message', messageHandler);
            resolve(event.data.success);
          }
        };
        
        window.addEventListener('message', messageHandler);
        
        // Cleanup after 60 seconds (fallback)
        setTimeout(() => {
          clearInterval(checkClosed);
          window.removeEventListener('message', messageHandler);
          if (!popup.closed) {
            popup.close();
          }
          resolve(false);
        }, 60000);
      });
      
    } catch (error) {
      console.error('Error showing web ad:', error);
      return false;
    }
  }

  private async showWebWalletSigning(): Promise<boolean> {
    try {
      if (Platform.OS !== 'web') return false;
      
      return new Promise((resolve) => {
        // Create a popup window for wallet signing
        const popupWidth = 500;
        const popupHeight = 400;
        const left = (screen.width / 2) - (popupWidth / 2);
        const top = (screen.height / 2) - (popupHeight / 2);
        
        const popup = window.open(
          '',
          'walletSigning',
          `width=${popupWidth},height=${popupHeight},left=${left},top=${top},scrollbars=no,resizable=no,toolbar=no,menubar=no,location=no,status=no`
        );
        
        if (!popup) {
          console.error('Popup blocked by browser');
          resolve(false);
          return;
        }
        
        // Create the HTML content for the popup
        const popupHTML = `
          <!DOCTYPE html>
          <html>
          <head>
            <title>Mining Verification</title>
            <style>
              body {
                margin: 0;
                padding: 20px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: #f3f4f6;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
              }
              .container {
                background: white;
                border-radius: 16px;
                padding: 24px;
                max-width: 400px;
                width: 100%;
                text-align: center;
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
              }
              .title {
                font-size: 18px;
                font-weight: 600;
                color: #333;
                margin-bottom: 16px;
              }
              .description {
                font-size: 14px;
                color: #6b7280;
                margin-bottom: 24px;
                line-height: 1.5;
              }
              .wallet-button {
          background: #3154A5;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 8px;
          font-size: 14px;
          cursor: pointer;
                margin: 8px;
                width: 100%;
              }
              .wallet-button:hover {
                background: #1e40af;
              }
              .wallet-button:disabled {
                background: #9ca3af;
                cursor: not-allowed;
              }
              .status {
          margin-top: 16px;
                padding: 12px;
                border-radius: 8px;
                font-size: 14px;
              }
              .status.success {
                background: #d1fae5;
                color: #065f46;
                border: 1px solid #a7f3d0;
              }
              .status.error {
                background: #fee2e2;
                color: #991b1b;
                border: 1px solid #fca5a5;
              }
              .status.loading {
                background: #dbeafe;
                color: #1e40af;
                border: 1px solid #93c5fd;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="title">Mining Verification</div>
              <div class="description">
                Sign a message with your Cardano wallet to verify your mining session and earn CO rewards.
              </div>
              <button class="wallet-button" id="signButton" onclick="signMessage()">
                Connect Wallet & Sign
              </button>
              <div id="status"></div>
            </div>
            
            <script>
              async function signMessage() {
                const signButton = document.getElementById('signButton');
                const status = document.getElementById('status');
                
                try {
                  signButton.disabled = true;
                  signButton.textContent = 'Connecting...';
                  status.innerHTML = '<div class="status loading">Connecting to wallet...</div>';
                  
                  // Check if Cardano wallet is available
                  if (typeof window.cardano === 'undefined') {
                    throw new Error('No Cardano wallet detected. Please install Nami, Eternl, or another Cardano wallet extension.');
                  }
                  
                  // Try to connect to wallet
                  let wallet = null;
                  if (window.cardano.nami) {
                    wallet = window.cardano.nami;
                  } else if (window.cardano.eternl) {
                    wallet = window.cardano.eternl;
                  } else if (window.cardano.flint) {
                    wallet = window.cardano.flint;
                  } else {
                    throw new Error('No supported Cardano wallet found. Please install Nami, Eternl, or Flint.');
                  }
                  
                  const api = await wallet.enable();
                  const addresses = await api.getUsedAddresses();
                  const address = addresses[0];
                  
                  status.innerHTML = '<div class="status loading">Signing message...</div>';
                  
                  // Create verification message
                  const message = 'Cardano Online Mining Verification - ' + new Date().toISOString();
                  
                  // Sign the message
                  const signature = await api.signData(address, message);
                  
                  status.innerHTML = '<div class="status success">✓ Verification successful! Mining session verified.</div>';
                  signButton.textContent = 'Verification Complete';
                  
                  // Notify parent window of success
                  if (window.opener) {
                    window.opener.postMessage({ 
                      type: 'walletSigningCompleted', 
                      success: true,
                      signature: signature,
                      address: address,
                      message: message
                    }, '*');
                  }
                  
                  // Close popup after 2 seconds
                  setTimeout(() => {
                    window.close();
                  }, 2000);
                  
                } catch (error) {
                  console.error('Wallet signing error:', error);
                  status.innerHTML = '<div class="status error">✗ Error: ' + error.message + '</div>';
                  signButton.disabled = false;
                  signButton.textContent = 'Retry';
                  
                  // Notify parent window of failure
                  if (window.opener) {
                    window.opener.postMessage({ 
                      type: 'walletSigningCompleted', 
                      success: false,
                      error: error.message
                    }, '*');
                  }
                }
              }
              
              // Handle popup close
              window.addEventListener('beforeunload', function() {
                if (window.opener) {
                  window.opener.postMessage({ 
                    type: 'walletSigningCompleted', 
                    success: false,
                    error: 'Popup closed without signing'
                  }, '*');
                }
              });
            </script>
          </body>
          </html>
        `;
        
        // Write content to popup
        popup.document.write(popupHTML);
        popup.document.close();
        
        // Listen for popup close
        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            resolve(false); // Assume failure if popup was closed without completion
          }
        }, 1000);
        
        // Listen for messages from popup
        const messageHandler = (event: MessageEvent) => {
          if (event.data.type === 'walletSigningCompleted') {
            clearInterval(checkClosed);
            window.removeEventListener('message', messageHandler);
            resolve(event.data.success);
          }
        };
        
        window.addEventListener('message', messageHandler);
        
        // Cleanup after 60 seconds (fallback)
        setTimeout(() => {
          clearInterval(checkClosed);
          window.removeEventListener('message', messageHandler);
          if (!popup.closed) {
            popup.close();
          }
          resolve(false);
        }, 60000);
      });
      
    } catch (error) {
      console.error('Error showing web wallet signing:', error);
      return false;
    }
  }
}

export default AdService; 