/**
 * Stablecoin Redirect Service
 * 
 * Handles web redirects for USDM and DJED when user is not signed up to Moneta
 */

import { Platform, Linking } from 'react-native';
import OAuthService from './OAuthService';

class StablecoinRedirectService {
  private static instance: StablecoinRedirectService;

  private constructor() {}

  public static getInstance(): StablecoinRedirectService {
    if (!StablecoinRedirectService.instance) {
      StablecoinRedirectService.instance = new StablecoinRedirectService();
    }
    return StablecoinRedirectService.instance;
  }

  /**
   * Check if user has Moneta account
   */
  async hasMonetaAccount(): Promise<boolean> {
    try {
      const oauthService = OAuthService.getInstance();
      // Check if user has Moneta OAuth connected
      // In production, this would check the actual OAuth state
      return false; // Default to false - will check actual state in production
    } catch (error) {
      console.error('Error checking Moneta account:', error);
      return false;
    }
  }

  /**
   * Handle USDM redirect - redirects to web if not signed up to Moneta
   */
  async handleUSDMRedirect(action: 'mint' | 'swap' | 'pool' | 'buy' = 'buy'): Promise<void> {
    const hasMoneta = await this.hasMonetaAccount();
    
    if (!hasMoneta) {
      // Redirect to web for USDM operations
      const baseUrl = Platform.OS === 'web' 
        ? window.location.origin 
        : 'https://your-platform-web-url.com';
      
      const redirectUrl = `${baseUrl}/usdm?action=${action}`;
      
      if (Platform.OS === 'web') {
        window.location.href = redirectUrl;
      } else {
        await Linking.openURL(redirectUrl);
      }
    }
  }

  /**
   * Handle DJED redirect - redirects to web if not signed up to Moneta
   */
  async handleDJEDRedirect(action: 'swap' | 'pool' | 'buy' = 'buy'): Promise<void> {
    const hasMoneta = await this.hasMonetaAccount();
    
    if (!hasMoneta) {
      // Redirect to web for DJED operations
      const baseUrl = Platform.OS === 'web' 
        ? window.location.origin 
        : 'https://your-platform-web-url.com';
      
      const redirectUrl = `${baseUrl}/djed?action=${action}`;
      
      if (Platform.OS === 'web') {
        window.location.href = redirectUrl;
      } else {
        await Linking.openURL(redirectUrl);
      }
    }
  }

  /**
   * Check if action requires redirect
   */
  async requiresRedirect(token: 'USDM' | 'DJED'): Promise<boolean> {
    if (token === 'USDM' || token === 'DJED') {
      return !(await this.hasMonetaAccount());
    }
    return false;
  }
}

export default StablecoinRedirectService;





