import { Platform, Linking } from 'react-native';
import Constants from 'expo-constants';

export type WalletId = 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin';

interface WalletFallbackConfig {
  deepLink: string;
  fallbackUrl: string;
  appStoreUrl?: string;
  playStoreUrl?: string;
}

class WalletFallbackService {
  private static instance: WalletFallbackService;
  private walletConfigs: Record<WalletId, WalletFallbackConfig>;

  private constructor() {
    this.walletConfigs = {
      vespr: {
        deepLink: 'vespr://',
        fallbackUrl: 'https://vespr.xyz',
        appStoreUrl: 'https://apps.apple.com/app/vespr-wallet/id1644924527',
        playStoreUrl: 'https://play.google.com/store/apps/details?id=com.vespr.wallet'
      },
      eternl: {
        deepLink: 'eternl://',
        fallbackUrl: 'https://eternl.io',
        appStoreUrl: 'https://apps.apple.com/app/eternl/id1603608063',
        playStoreUrl: 'https://play.google.com/store/apps/details?id=io.eternl'
      },
      tokeo: {
        deepLink: 'tokeo://',
        fallbackUrl: 'https://tokeo.io',
        appStoreUrl: 'https://apps.apple.com/app/tokeo-wallet/id1234567890',
        playStoreUrl: 'https://play.google.com/store/apps/details?id=io.tokeo.wallet'
      },
      metamask: {
        deepLink: 'metamask://',
        fallbackUrl: 'https://metamask.io',
        appStoreUrl: 'https://apps.apple.com/app/metamask/id1438144202',
        playStoreUrl: 'https://play.google.com/store/apps/details?id=io.metamask'
      },
      begin: {
        deepLink: 'begin://',
        fallbackUrl: 'https://begin.is',
        appStoreUrl: 'https://apps.apple.com/app/begin-wallet/id1234567890',
        playStoreUrl: 'https://play.google.com/store/apps/details?id=is.begin.wallet'
      }
    };
  }

  public static getInstance(): WalletFallbackService {
    if (!WalletFallbackService.instance) {
      WalletFallbackService.instance = new WalletFallbackService();
    }
    return WalletFallbackService.instance;
  }

  /**
   * Try to open wallet app for signing, fallback to store or website
   */
  public async openWalletForSigning(walletId: WalletId, message?: string): Promise<boolean> {
    try {
      const config = this.walletConfigs[walletId];
      
      // Build deep link with callback URL
      const callbackUrl = 'co.mining.app://wallet/callback';
      const deepLinkUrl = this.buildSigningDeepLink(walletId, message, callbackUrl);
      
      // Check if wallet app can be opened
      const canOpen = await Linking.canOpenURL(deepLinkUrl);
      
      if (canOpen) {
        console.log(`Opening ${walletId} wallet for signing:`, deepLinkUrl);
        await Linking.openURL(deepLinkUrl);
        return true;
      }
      
      // If deep link fails, try to open app store
      if (Platform.OS === 'ios' && config.appStoreUrl) {
        console.log(`Opening App Store for ${walletId}`);
        await Linking.openURL(config.appStoreUrl);
        return true;
      } else if (Platform.OS === 'android' && config.playStoreUrl) {
        console.log(`Opening Play Store for ${walletId}`);
        await Linking.openURL(config.playStoreUrl);
        return true;
      }
      
      // Final fallback to website
      console.log(`Opening website for ${walletId}`);
      await Linking.openURL(config.fallbackUrl);
      return true;
      
    } catch (error) {
      console.error(`Error opening wallet ${walletId}:`, error);
      return false;
    }
  }

  /**
   * Try to open wallet app, fallback to store or website
   */
  public async openWallet(walletId: WalletId, action: 'sign' | 'stake' | 'general' = 'general'): Promise<boolean> {
    if (action === 'sign') {
      return this.openWalletForSigning(walletId);
    }
    
    try {
      const config = this.walletConfigs[walletId];
      
      // First try deep link
      const deepLinkUrl = this.buildDeepLinkUrl(walletId, action);
      const canOpen = await Linking.canOpenURL(deepLinkUrl);
      
      if (canOpen) {
        await Linking.openURL(deepLinkUrl);
        return true;
      }
      
      // If deep link fails, try to open app store
      if (Platform.OS === 'ios' && config.appStoreUrl) {
        await Linking.openURL(config.appStoreUrl);
        return true;
      } else if (Platform.OS === 'android' && config.playStoreUrl) {
        await Linking.openURL(config.playStoreUrl);
        return true;
      }
      
      // Final fallback to website
      await Linking.openURL(config.fallbackUrl);
      return true;
      
    } catch (error) {
      console.error(`Error opening wallet ${walletId}:`, error);
      return false;
    }
  }

  /**
   * Build deep link URL for specific wallet action
   */
  private buildDeepLinkUrl(walletId: WalletId, action: string): string {
    const config = this.walletConfigs[walletId];
    
    switch (action) {
      case 'sign':
        return `${config.deepLink}sign`;
      case 'stake':
        return `${config.deepLink}stake`;
      default:
        return config.deepLink;
    }
  }

  /**
   * Build deep link URL for signing with callback
   */
  private buildSigningDeepLink(walletId: WalletId, message?: string, callbackUrl?: string): string {
    const config = this.walletConfigs[walletId];
    const encodedMessage = message ? encodeURIComponent(message) : '';
    const encodedCallback = callbackUrl ? encodeURIComponent(callbackUrl) : '';
    
    // Different wallets have different deep link formats
    switch (walletId) {
      case 'vespr':
        return `${config.deepLink}sign?msg=${encodedMessage}&cb=${encodedCallback}`;
      case 'eternl':
        return `${config.deepLink}sign?msg=${encodedMessage}&cb=${encodedCallback}`;
      case 'tokeo':
        return `${config.deepLink}sign?msg=${encodedMessage}&cb=${encodedCallback}`;
      case 'metamask':
        return `${config.deepLink}dapp/co?msg=${encodedMessage}&cb=${encodedCallback}`;
      case 'begin':
        return `${config.deepLink}sign?msg=${encodedMessage}&cb=${encodedCallback}`;
      default:
        return `${config.deepLink}sign?msg=${encodedMessage}&cb=${encodedCallback}`;
    }
  }

  /**
   * Get wallet configuration
   */
  public getWalletConfig(walletId: WalletId): WalletFallbackConfig {
    return this.walletConfigs[walletId];
  }

  /**
   * Check if wallet app is installed (approximate check)
   */
  public async isWalletInstalled(walletId: WalletId): Promise<boolean> {
    try {
      const config = this.walletConfigs[walletId];
      const canOpen = await Linking.canOpenURL(config.deepLink);
      return canOpen;
    } catch (error) {
      console.error(`Error checking wallet installation ${walletId}:`, error);
      return false;
    }
  }

  /**
   * Get all available wallets
   */
  public getAvailableWallets(): WalletId[] {
    return Object.keys(this.walletConfigs) as WalletId[];
  }
}

export default WalletFallbackService.getInstance();
