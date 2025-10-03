import { Platform } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import MagicWalletService, { MagicWalletCredentials } from './MagicWalletService';
import PinService from './PinService';

export interface OAuthUser {
  id: string;
  email: string;
  name: string;
  provider: 'google' | 'apple' | 'discord';
  walletAddress: string;
  walletManaged: boolean;
  requiresPin?: boolean;
  magicWalletCredentials?: MagicWalletCredentials;
}

export interface OAuthResult {
  success: boolean;
  user?: OAuthUser;
  error?: string;
}

export default class OAuthService {
  private static instance: OAuthService;
  private magicWalletService: MagicWalletService;
  private pinService: PinService;

  private constructor() {
    this.initializeGoogleSignin();
    this.magicWalletService = MagicWalletService.getInstance();
    this.pinService = PinService.getInstance();
  }

  public static getInstance(): OAuthService {
    if (!OAuthService.instance) {
      OAuthService.instance = new OAuthService();
    }
    return OAuthService.instance;
  }

  private initializeGoogleSignin() {
    try {
      GoogleSignin.configure({
        webClientId: Constants.expoConfig?.extra?.WEB_CLIENT_ID,
        iosClientId: Constants.expoConfig?.extra?.IOS_CLIENT_ID,
        // androidClientId: Constants.expoConfig?.extra?.GOOGLE_CLIENT_ID, // Not supported in this version
        offlineAccess: true,
        hostedDomain: '',
        forceCodeForRefreshToken: true,
      });
    } catch (error) {
      console.error('Error initializing Google Signin:', error);
    }
  }

  /**
   * Sign in with Google
   */
  async signInWithGoogle(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithGoogleWeb();
      } else {
        return await this.signInWithGoogleMobile();
      }
    } catch (error: any) {
      console.error('Google Signin error:', error);
      return {
        success: false,
        error: error.message || 'Google sign in failed'
      };
    }
  }

  /**
   * Sign in with Google on Web platform using Google Identity Services
   */
  private async signInWithGoogleWeb(): Promise<OAuthResult> {
    try {
      // Check if we're in a browser environment
      if (typeof window === 'undefined') {
        throw new Error('Not in browser environment');
      }

      // Load Google Identity Services if not already loaded
      if (!(window as any).google) {
        await this.loadGoogleIdentityServices();
      }

      // Use Google Identity Services for web OAuth
      const response = await (window as any).google.accounts.oauth2.initCodeClient({
        client_id: Constants.expoConfig?.extra?.WEB_CLIENT_ID || 'your-web-client-id',
        scope: 'openid email profile',
        callback: (response: any) => {
          // This will be handled by the promise
        }
      });

      // Request authorization code
      const authCode = await new Promise((resolve, reject) => {
        response.requestCode();
        
        // Set up callback to handle the response
        (window as any).google.accounts.oauth2.setCallback((response: any) => {
          if (response.code) {
            resolve(response.code);
          } else {
            reject(new Error('No authorization code received'));
          }
        });
      });

      // Exchange authorization code for user info
      const userInfo = await this.exchangeCodeForUserInfo(authCode as string);

      if (userInfo) {
        // Generate or retrieve Magic Wallet
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('google', userInfo.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.id,
          email: userInfo.email,
          name: userInfo.name,
          provider: 'google',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
            requiresPin: true,
            magicWalletCredentials: walletResult.credentials
        };

        return {
          success: true,
          user: oauthUser
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Google'
        };
      }
    } catch (error: any) {
      console.error('Google Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Google web sign in failed'
      };
    }
  }

  /**
   * Load Google Identity Services script
   */
  private async loadGoogleIdentityServices(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).google) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
      document.head.appendChild(script);
    });
  }

  /**
   * Exchange authorization code for user information
   */
  private async exchangeCodeForUserInfo(authCode: string): Promise<any> {
    try {
      // In a real implementation, you would send this to your backend
      // which would exchange the code for an access token and user info
      // For now, we'll simulate this with a mock response
      
      // TODO: Replace with real backend call
      const mockUserInfo = {
        id: 'google_' + Date.now(),
        email: 'user@gmail.com',
        name: 'Google User'
      };

      return mockUserInfo;
    } catch (error) {
      console.error('Error exchanging code for user info:', error);
      throw error;
    }
  }

  /**
   * Sign in with Google on Mobile platform
   */
  private async signInWithGoogleMobile(): Promise<OAuthResult> {
    try {
      // Check if Google Play Services are available
      await GoogleSignin.hasPlayServices();
      
      // Sign in
      const userInfo = await GoogleSignin.signIn();
      
      if (userInfo.data?.user) {
        // Generate or retrieve Magic Wallet
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('google', userInfo.data.user.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.data.user.id,
          email: userInfo.data.user.email,
          name: userInfo.data.user.name || userInfo.data.user.email,
          provider: 'google',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
          requiresPin: true,
          magicWalletCredentials: walletResult.credentials
        };

        return {
          success: true,
          user: oauthUser
        };
      } else {
        return {
          success: false,
          error: 'No user information received from Google'
        };
      }
    } catch (error: any) {
      console.error('Google Mobile Signin error:', error);
      
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        return {
          success: false,
          error: 'Sign in was cancelled'
        };
      } else if (error.code === statusCodes.IN_PROGRESS) {
        return {
          success: false,
          error: 'Sign in is already in progress'
        };
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return {
          success: false,
          error: 'Google Play Services not available'
        };
      } else {
        return {
          success: false,
          error: error.message || 'Google mobile sign in failed'
        };
      }
    }
  }

  /**
   * Sign in with Apple (Currently disabled - will be re-enabled when Apple OAuth is configured)
   */
  async signInWithApple(): Promise<OAuthResult> {
    return {
      success: false,
      error: 'Apple Sign-In is currently disabled. Please use Google Sign-In for now.'
    };
  }

  /**
   * Sign in with Discord
   */
  async signInWithDiscord(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithDiscordWeb();
      } else {
        return await this.signInWithDiscordMobile();
      }
    } catch (error: any) {
      console.error('Discord Signin error:', error);
      return {
        success: false,
        error: error.message || 'Discord sign in failed'
      };
    }
  }

  /**
   * Sign in with Apple on Web platform using Apple's web authentication
   */
  private async signInWithAppleWeb(): Promise<OAuthResult> {
    try {
      // Check if we're in a browser environment
      if (typeof window === 'undefined') {
        throw new Error('Not in browser environment');
      }

      // Apple's web authentication requires a redirect flow
      // For now, we'll use a popup-based approach
      const appleAuthUrl = this.buildAppleAuthUrl();
      
      // Open Apple authentication in a popup
      const userInfo = await this.openAppleAuthPopup(appleAuthUrl);

      if (userInfo) {
        // Generate or retrieve Magic Wallet
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('apple', userInfo.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.id,
          email: userInfo.email,
          name: userInfo.name,
          provider: 'apple',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
            requiresPin: true,
            magicWalletCredentials: walletResult.credentials
        };

        return {
          success: true,
          user: oauthUser
        };
      } else {
        return {
          success: false,
          error: 'Apple authentication was cancelled or failed'
        };
      }
    } catch (error: any) {
      console.error('Apple Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Apple web sign in failed'
      };
    }
  }

  /**
   * Build Apple authentication URL
   */
  private buildAppleAuthUrl(): string {
    const clientId = Constants.expoConfig?.extra?.APPLE_CLIENT_ID || 'com.yourcompany.cohw.web';
    const redirectUri = Constants.expoConfig?.extra?.APPLE_REDIRECT_URI || 
      encodeURIComponent(window.location.origin + '/auth/apple/callback');
    const state = 'apple_' + Date.now();
    
    // Store state for verification
    sessionStorage.setItem('apple_auth_state', state);
    
    return `https://appleid.apple.com/auth/authorize?` +
      `client_id=${clientId}&` +
      `redirect_uri=${redirectUri}&` +
      `response_type=code&` +
      `scope=name email&` +
      `state=${state}&` +
      `response_mode=form_post`;
  }

  /**
   * Open Apple authentication popup
   */
  private async openAppleAuthPopup(authUrl: string): Promise<any> {
    return new Promise((resolve, reject) => {
      const popup = window.open(
        authUrl,
        'apple-auth',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      if (!popup) {
        reject(new Error('Popup blocked'));
        return;
      }

      // Listen for messages from the popup
      const messageListener = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'APPLE_AUTH_SUCCESS') {
          window.removeEventListener('message', messageListener);
          popup.close();
          resolve(event.data.user);
        } else if (event.data.type === 'APPLE_AUTH_ERROR') {
          window.removeEventListener('message', messageListener);
          popup.close();
          reject(new Error(event.data.error));
        }
      };

      window.addEventListener('message', messageListener);

      // Check if popup was closed manually
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed);
          window.removeEventListener('message', messageListener);
          reject(new Error('Authentication cancelled'));
        }
      }, 1000);
    });
  }

  /**
   * Sign in with Apple on Mobile platform
   */
  private async signInWithAppleMobile(): Promise<OAuthResult> {
    try {
      // Check if Apple Authentication is available
      const isAvailable = await AppleAuthentication.isAvailableAsync();
      
      if (!isAvailable) {
        return {
          success: false,
          error: 'Apple Authentication is not available on this device'
        };
      }

      // Request Apple ID credential
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (credential.identityToken) {
        // Generate or retrieve Magic Wallet
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('apple', credential.user, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: credential.user,
          email: credential.email || `${credential.user}@privaterelay.appleid.com`,
          name: credential.fullName ? 
            `${credential.fullName.givenName || ''} ${credential.fullName.familyName || ''}`.trim() :
            credential.email || credential.user,
          provider: 'apple',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
            requiresPin: true,
            magicWalletCredentials: walletResult.credentials
        };

        return {
          success: true,
          user: oauthUser
        };
      } else {
        return {
          success: false,
          error: 'No identity token received from Apple'
        };
      }
    } catch (error: any) {
      console.error('Apple Mobile Signin error:', error);
      
      if (error.code === 'ERR_CANCELED') {
        return {
          success: false,
          error: 'Sign in was cancelled'
        };
      } else {
        return {
          success: false,
          error: error.message || 'Apple mobile sign in failed'
        };
      }
    }
  }

  /**
   * Sign out from OAuth provider
   */
  async signOut(provider: 'google' | 'apple'): Promise<void> {
    try {
      if (provider === 'google') {
        await GoogleSignin.signOut();
      }
      // Apple doesn't require explicit sign out
    } catch (error) {
      console.error(`Error signing out from ${provider}:`, error);
    }
  }


  /**
   * Get current OAuth user
   */
  async getCurrentOAuthUser(): Promise<OAuthUser | null> {
    try {
      // Check if user is signed in with Google
      try {
        const userInfo = await GoogleSignin.getCurrentUser();
        if (userInfo?.user) {
          // Get existing Magic Wallet credentials
          const walletCredentials = await this.magicWalletService.getOrCreateMagicWallet('google', userInfo.user.id, '0000');
          
          return {
            id: userInfo.user.id,
            email: userInfo.user.email,
            name: userInfo.user.name || userInfo.user.email,
            provider: 'google',
            walletAddress: walletCredentials?.credentials?.address || '',
            walletManaged: true,
            requiresPin: true,
            magicWalletCredentials: walletCredentials?.credentials || undefined
          };
        }
      } catch (error) {
        // User not signed in
      }
      
      // For Apple, we'd need to store the user info locally since Apple doesn't provide a way to check current user
      // This would be handled by the authentication context
      
      return null;
    } catch (error) {
      console.error('Error getting current OAuth user:', error);
      return null;
    }
  }

  /**
   * Export Magic Wallet seed phrase
   */
  async exportMagicWalletSeedPhrase(
    provider: 'google' | 'apple' | 'discord',
    providerId: string,
    pin: string
  ): Promise<{ success: boolean; mnemonic?: string; error?: string }> {
    try {
      return await this.magicWalletService.exportSeedPhrase(provider, providerId, pin);
    } catch (error) {
      console.error('Error exporting seed phrase:', error);
      return {
        success: false,
        error: 'Failed to export seed phrase'
      };
    }
  }

  /**
   * Set PIN for OAuth wallet
   */
  async setPin(provider: 'google' | 'apple' | 'discord', providerId: string, pin: string): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.pinService.setPin(pin, provider, providerId);
    } catch (error) {
      console.error('Error setting PIN:', error);
      return {
        success: false,
        error: 'Failed to set PIN. Please try again.'
      };
    }
  }

  /**
   * Verify PIN for OAuth wallet
   */
  async verifyPin(provider: 'google' | 'apple' | 'discord', providerId: string, pin: string): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.pinService.verifyPin(pin, provider, providerId);
    } catch (error) {
      console.error('Error verifying PIN:', error);
      return {
        success: false,
        error: 'Failed to verify PIN. Please try again.'
      };
    }
  }

  /**
   * Check if PIN exists for OAuth account
   */
  async hasPin(provider: 'google' | 'apple' | 'discord', providerId: string): Promise<boolean> {
    try {
      return await this.pinService.hasPin(provider, providerId);
    } catch (error) {
      console.error('Error checking PIN existence:', error);
      return false;
    }
  }

  /**
   * Delete PIN for OAuth account
   */
  async deletePin(provider: 'google' | 'apple' | 'discord', providerId: string): Promise<boolean> {
    try {
      return await this.pinService.deletePin(provider, providerId);
    } catch (error) {
      console.error('Error deleting PIN:', error);
      return false;
    }
  }

  /**
   * Get or create Magic Wallet for OAuth user
   */
  async getOrCreateMagicWallet(
    provider: 'google' | 'apple',
    providerId: string,
    pin: string
  ): Promise<{ success: boolean; credentials?: MagicWalletCredentials; error?: string }> {
    try {
      return await this.magicWalletService.getOrCreateMagicWallet(provider, providerId, pin);
    } catch (error) {
      console.error('Error getting/creating Magic Wallet:', error);
      return {
        success: false,
        error: 'Failed to access Magic Wallet'
      };
    }
  }


  /**
   * Delete Magic Wallet
   */
  async deleteMagicWallet(
    provider: 'google' | 'apple' | 'discord',
    providerId: string
  ): Promise<boolean> {
    try {
      return await this.magicWalletService.deleteMagicWallet(provider, providerId);
    } catch (error) {
      console.error('Error deleting Magic Wallet:', error);
      return false;
    }
  }

  /**
   * Sign in with Discord on Web platform
   */
  private async signInWithDiscordWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.DISCORD_CLIENT_ID;
      if (!clientId) {
        throw new Error('Discord Client ID not configured');
      }

      // Discord OAuth 2.0 flow
      const redirectUri = `${window.location.origin}/auth/discord/callback`;
      const scope = 'identify email';
      const state = this.generateRandomState();
      
      const authUrl = `https://discord.com/api/oauth2/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      // Open popup window
      const popup = window.open(
        authUrl,
        'discord-auth',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      if (!popup) {
        throw new Error('Failed to open Discord authentication window');
      }

      // Wait for popup to close or return authorization code
      const authCode = await this.waitForPopupResult(popup, 'discord-auth');
      
      if (!authCode) {
        throw new Error('Discord authentication was cancelled');
      }

      // Exchange authorization code for user info
      const userInfo = await this.exchangeDiscordCodeForUserInfo(authCode);

      if (userInfo) {
        // Generate or retrieve Magic Wallet
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('discord', userInfo.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        return {
          success: true,
          user: {
            id: userInfo.id,
            email: userInfo.email || '',
            name: userInfo.username || userInfo.global_name,
            provider: 'discord',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Discord'
        };
      }
    } catch (error: any) {
      console.error('Discord Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Discord sign in failed'
      };
    }
  }

  /**
   * Sign in with Discord on Mobile platform
   */
  private async signInWithDiscordMobile(): Promise<OAuthResult> {
    try {
      // For mobile, we'll use a web-based OAuth flow
      // In a real implementation, you'd use a Discord SDK
      return {
        success: false,
        error: 'Discord mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Discord Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Discord mobile sign in failed'
      };
    }
  }

  /**
   * Generate random state for OAuth
   */
  private generateRandomState(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  /**
   * Wait for popup result
   */
  private async waitForPopupResult(popup: Window, popupName: string): Promise<string | null> {
    return new Promise((resolve) => {
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed);
          resolve(null);
        }
      }, 1000);

      // Listen for messages from popup
      const messageListener = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'OAUTH_SUCCESS' && event.data.code) {
          clearInterval(checkClosed);
          window.removeEventListener('message', messageListener);
          popup.close();
          resolve(event.data.code);
        }
      };

      window.addEventListener('message', messageListener);

      // Timeout after 5 minutes
      setTimeout(() => {
        clearInterval(checkClosed);
        window.removeEventListener('message', messageListener);
        popup.close();
        resolve(null);
      }, 300000);
    });
  }

  /**
   * Exchange Discord authorization code for user info
   */
  private async exchangeDiscordCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.DISCORD_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.DISCORD_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Discord credentials not configured');
      }

      // Exchange code for access token
      const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/discord/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Discord authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      // Get user info
      const userResponse = await fetch('https://discord.com/api/users/@me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Discord user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Discord code:', error);
      throw error;
    }
  }
}
