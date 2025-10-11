import { Platform } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
// Apple authentication removed - using Google, Discord, Outlook, Twitch, Reddit only
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import MagicWalletService, { MagicWalletCredentials } from './MagicWalletService';
import WhatsAppService from './WhatsAppService';
import SlackService from './SlackService';
import PinService from './PinService';

export interface OAuthUser {
  id: string;
  name: string;
  provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet';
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
  private pinService: typeof PinService;

  private constructor() {
    this.initializeGoogleSignin();
    this.magicWalletService = MagicWalletService.getInstance();
    this.pinService = PinService;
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
        scope: 'openid profile',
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
          // email removed from OAuthUser interface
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
        // email removed from OAuthUser interface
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
          name: userInfo.data.user.name || userInfo.data.user.givenName,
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

  // Apple sign-in removed - using Google, Discord, Outlook, Twitch, Reddit only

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

  // Apple sign-in methods removed - using Google, Discord, Outlook, Twitch, Reddit only

  /**
   * Sign in with Microsoft/Outlook
   */
  async signInWithMicrosoft(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithMicrosoftWeb();
      } else {
        return await this.signInWithMicrosoftMobile();
      }
    } catch (error: any) {
      console.error('Microsoft Signin error:', error);
      return {
        success: false,
        error: error.message || 'Microsoft sign in failed'
      };
    }
  }

  /**
   * Sign in with Microsoft on Web platform
   */
  private async signInWithMicrosoftWeb(): Promise<OAuthResult> {
    try {
      // For web, we'll use AWS Amplify's built-in Microsoft OAuth
      // This would typically be handled by the auth context
      return {
        success: false,
        error: 'Microsoft web sign-in not yet implemented'
      };
    } catch (error: any) {
      console.error('Microsoft Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Microsoft web sign in failed'
      };
    }
  }

  /**
   * Sign in with Microsoft on Mobile platform
   */
  private async signInWithMicrosoftMobile(): Promise<OAuthResult> {
    try {
      // For mobile, we would use Microsoft Authentication Library (MSAL)
      // This is a placeholder implementation
      return {
        success: false,
        error: 'Microsoft mobile sign-in not yet implemented'
      };
    } catch (error: any) {
      console.error('Microsoft Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Microsoft mobile sign in failed'
      };
    }
  }

  /**
   * Sign out from OAuth provider
   */
  async signOut(provider: 'google' | 'discord' | 'unity' | 'microsoft'): Promise<void> {
    try {
      if (provider === 'google') {
        await GoogleSignin.signOut();
      }
      // Other providers don't require explicit sign out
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
      
      // TODO: Check other providers (Discord, Unity)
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
    provider: 'google' | 'discord' | 'unity',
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
  async setPin(provider: 'google' | 'discord' | 'unity', providerId: string, pin: string): Promise<{ success: boolean; error?: string }> {
    try {
      return await this.pinService.setPin(`${provider}_${providerId}`, pin);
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
  async verifyPin(provider: 'google' | 'discord' | 'unity', providerId: string, pin: string): Promise<{ success: boolean; error?: string }> {
    try {
      const isValid = this.pinService.verifyPin(`${provider}_${providerId}`, pin);
      return {
        success: isValid,
        error: isValid ? undefined : 'Invalid PIN. Please try again.'
      };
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
  async hasPin(provider: 'google' | 'discord' | 'unity', providerId: string): Promise<boolean> {
    try {
      return this.pinService.hasPin(`${provider}_${providerId}`);
    } catch (error) {
      console.error('Error checking PIN existence:', error);
      return false;
    }
  }

  /**
   * Delete PIN for OAuth account
   */
  async deletePin(provider: 'google' | 'discord' | 'unity', providerId: string): Promise<boolean> {
    try {
      // TODO: Implement PIN deletion in PinService
      console.log(`PIN deletion requested for ${provider}:${providerId}`);
      return true;
    } catch (error) {
      console.error('Error deleting PIN:', error);
      return false;
    }
  }

  /**
   * Get or create Magic Wallet for OAuth user
   */
  async getOrCreateMagicWallet(
    provider: 'google' | 'discord' | 'unity',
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
    provider: 'google' | 'discord' | 'unity' | 'github' | 'linkedin' | 'reddit' | 'twitch' | 'slack' | 'zoom' | 'stripe' | 'paypal' | 'square' | 'shopify' | 'spotify' | 'soundcloud' | 'youtube',
    providerId: string
  ): Promise<boolean> {
    try {
      return await this.magicWalletService.deleteMagicWallet(provider, providerId);
    } catch (error) {
      console.error('Error deleting Magic Wallet:', error);
      return false;
    }
  }

  // ========================================
  // LAUNCH PROVIDERS - PHASE 1
  // ========================================

  /**
   * Sign in with GitHub
   */
  async signInWithGitHub(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithGitHubWeb();
      } else {
        return await this.signInWithGitHubMobile();
      }
    } catch (error: any) {
      console.error('GitHub Signin error:', error);
      return {
        success: false,
        error: error.message || 'GitHub sign in failed'
      };
    }
  }

  private async signInWithGitHubWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.GITHUB_CLIENT_ID;
      if (!clientId) {
        throw new Error('GitHub Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/github/callback`;
      const scope = 'user:email,read:user';
      const state = this.generateRandomState();
      
      const authUrl = `https://github.com/login/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'github-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open GitHub authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'github-auth');
      if (!authCode) {
        throw new Error('GitHub authentication was cancelled');
      }

      const userInfo = await this.exchangeGitHubCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('github', userInfo.id, '0000');
        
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
            name: userInfo.name || userInfo.login,
            provider: 'github',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from GitHub'
        };
      }
    } catch (error: any) {
      console.error('GitHub Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'GitHub sign in failed'
      };
    }
  }

  private async signInWithGitHubMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'GitHub mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('GitHub Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'GitHub mobile sign in failed'
      };
    }
  }

  private async exchangeGitHubCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.GITHUB_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.GITHUB_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('GitHub credentials not configured');
      }

      const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json'
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange GitHub authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.github.com/user', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get GitHub user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging GitHub code:', error);
      throw error;
    }
  }

  /**
   * Sign in with LinkedIn
   */
  async signInWithLinkedIn(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithLinkedInWeb();
      } else {
        return await this.signInWithLinkedInMobile();
      }
    } catch (error: any) {
      console.error('LinkedIn Signin error:', error);
      return {
        success: false,
        error: error.message || 'LinkedIn sign in failed'
      };
    }
  }

  private async signInWithLinkedInWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.LINKEDIN_CLIENT_ID;
      if (!clientId) {
        throw new Error('LinkedIn Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/linkedin/callback`;
      const scope = 'r_liteprofile,r_emailaddress';
      const state = this.generateRandomState();
      
      const authUrl = `https://www.linkedin.com/oauth/v2/authorization?` +
        `response_type=code&` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `state=${state}&` +
        `scope=${encodeURIComponent(scope)}`;

      const popup = window.open(authUrl, 'linkedin-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open LinkedIn authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'linkedin-auth');
      if (!authCode) {
        throw new Error('LinkedIn authentication was cancelled');
      }

      const userInfo = await this.exchangeLinkedInCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('linkedin', userInfo.id, '0000');
        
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
            name: `${userInfo.firstName?.localized?.en_US || ''} ${userInfo.lastName?.localized?.en_US || ''}`.trim(),
            provider: 'linkedin',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from LinkedIn'
        };
      }
    } catch (error: any) {
      console.error('LinkedIn Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'LinkedIn sign in failed'
      };
    }
  }

  private async signInWithLinkedInMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'LinkedIn mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('LinkedIn Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'LinkedIn mobile sign in failed'
      };
    }
  }

  private async exchangeLinkedInCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.LINKEDIN_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.LINKEDIN_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('LinkedIn credentials not configured');
      }

      const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/linkedin/callback`,
          client_id: clientId,
          client_secret: clientSecret
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange LinkedIn authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.linkedin.com/v2/people/~:(id,firstName,lastName,emailAddress)', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get LinkedIn user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging LinkedIn code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Reddit
   */
  async signInWithReddit(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithRedditWeb();
      } else {
        return await this.signInWithRedditMobile();
      }
    } catch (error: any) {
      console.error('Reddit Signin error:', error);
      return {
        success: false,
        error: error.message || 'Reddit sign in failed'
      };
    }
  }

  private async signInWithRedditWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.REDDIT_CLIENT_ID;
      if (!clientId) {
        throw new Error('Reddit Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/reddit/callback`;
      const scope = 'identity,read';
      const state = this.generateRandomState();
      
      const authUrl = `https://www.reddit.com/api/v1/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `state=${state}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `duration=permanent&` +
        `scope=${encodeURIComponent(scope)}`;

      const popup = window.open(authUrl, 'reddit-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Reddit authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'reddit-auth');
      if (!authCode) {
        throw new Error('Reddit authentication was cancelled');
      }

      const userInfo = await this.exchangeRedditCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('reddit', userInfo.id, '0000');
        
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
            name: userInfo.name,
            provider: 'reddit',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Reddit'
        };
      }
    } catch (error: any) {
      console.error('Reddit Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Reddit sign in failed'
      };
    }
  }

  private async signInWithRedditMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Reddit mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Reddit Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Reddit mobile sign in failed'
      };
    }
  }

  private async exchangeRedditCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.REDDIT_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.REDDIT_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Reddit credentials not configured');
      }

      const tokenResponse = await fetch('https://www.reddit.com/api/v1/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/reddit/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Reddit authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://oauth.reddit.com/api/v1/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Reddit user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Reddit code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Twitch
   */
  async signInWithTwitch(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithTwitchWeb();
      } else {
        return await this.signInWithTwitchMobile();
      }
    } catch (error: any) {
      console.error('Twitch Signin error:', error);
      return {
        success: false,
        error: error.message || 'Twitch sign in failed'
      };
    }
  }

  private async signInWithTwitchWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.TWITCH_CLIENT_ID;
      if (!clientId) {
        throw new Error('Twitch Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/twitch/callback`;
      const scope = 'user:read:email';
      const state = this.generateRandomState();
      
      const authUrl = `https://id.twitch.tv/oauth2/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'twitch-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Twitch authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'twitch-auth');
      if (!authCode) {
        throw new Error('Twitch authentication was cancelled');
      }

      const userInfo = await this.exchangeTwitchCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('twitch', userInfo.data[0].id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        return {
          success: true,
          user: {
            id: userInfo.data[0].id,
            name: userInfo.data[0].display_name,
            provider: 'twitch',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Twitch'
        };
      }
    } catch (error: any) {
      console.error('Twitch Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Twitch sign in failed'
      };
    }
  }

  private async signInWithTwitchMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Twitch mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Twitch Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Twitch mobile sign in failed'
      };
    }
  }

  private async exchangeTwitchCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.TWITCH_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.TWITCH_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Twitch credentials not configured');
      }

      const tokenResponse = await fetch('https://id.twitch.tv/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          grant_type: 'authorization_code',
          redirect_uri: `${window.location.origin}/auth/twitch/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Twitch authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.twitch.tv/helix/users', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Client-Id': clientId
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Twitch user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Twitch code:', error);
      throw error;
    }
  }

  // ========================================
  // LAUNCH PROVIDERS - PHASE 2 & 3
  // ========================================

  /**
   * Sign in with Stripe
   */
  async signInWithStripe(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithStripeWeb();
      } else {
        return await this.signInWithStripeMobile();
      }
    } catch (error: any) {
      console.error('Stripe Signin error:', error);
      return {
        success: false,
        error: error.message || 'Stripe sign in failed'
      };
    }
  }

  private async signInWithStripeWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.STRIPE_CLIENT_ID;
      if (!clientId) {
        throw new Error('Stripe Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/stripe/callback`;
      const scope = 'read_write';
      const state = this.generateRandomState();
      
      const authUrl = `https://connect.stripe.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'stripe-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Stripe authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'stripe-auth');
      if (!authCode) {
        throw new Error('Stripe authentication was cancelled');
      }

      const userInfo = await this.exchangeStripeCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('stripe', userInfo.id, '0000');
        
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
            name: userInfo.business_profile?.name || userInfo.email || 'Stripe User',
            provider: 'stripe',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Stripe'
        };
      }
    } catch (error: any) {
      console.error('Stripe Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Stripe sign in failed'
      };
    }
  }

  private async signInWithStripeMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Stripe mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Stripe Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Stripe mobile sign in failed'
      };
    }
  }

  private async exchangeStripeCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.STRIPE_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.STRIPE_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Stripe credentials not configured');
      }

      const tokenResponse = await fetch('https://connect.stripe.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Stripe authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.stripe.com/v1/account', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Stripe account info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Stripe code:', error);
      throw error;
    }
  }

  /**
   * Sign in with PayPal
   */
  async signInWithPayPal(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithPayPalWeb();
      } else {
        return await this.signInWithPayPalMobile();
      }
    } catch (error: any) {
      console.error('PayPal Signin error:', error);
      return {
        success: false,
        error: error.message || 'PayPal sign in failed'
      };
    }
  }

  private async signInWithPayPalWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.PAYPAL_CLIENT_ID;
      if (!clientId) {
        throw new Error('PayPal Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/paypal/callback`;
      const scope = 'openid profile email';
      const state = this.generateRandomState();
      
      const authUrl = `https://www.paypal.com/signin/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'paypal-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open PayPal authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'paypal-auth');
      if (!authCode) {
        throw new Error('PayPal authentication was cancelled');
      }

      const userInfo = await this.exchangePayPalCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('paypal', userInfo.user_id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        return {
          success: true,
          user: {
            id: userInfo.user_id,
            name: userInfo.name || userInfo.email || 'PayPal User',
            provider: 'paypal',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from PayPal'
        };
      }
    } catch (error: any) {
      console.error('PayPal Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'PayPal sign in failed'
      };
    }
  }

  private async signInWithPayPalMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'PayPal mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('PayPal Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'PayPal mobile sign in failed'
      };
    }
  }

  private async exchangePayPalCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.PAYPAL_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.PAYPAL_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('PayPal credentials not configured');
      }

      const tokenResponse = await fetch('https://api.paypal.com/v1/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/paypal/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange PayPal authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.paypal.com/v1/identity/oauth2/userinfo', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get PayPal user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging PayPal code:', error);
      throw error;
    }
  }

  // Placeholder methods for other providers
  async signInWithShopify(): Promise<OAuthResult> {
    return { success: false, error: 'Shopify integration coming soon' };
  }

  async signInWithSquare(): Promise<OAuthResult> {
    return { success: false, error: 'Square integration coming soon' };
  }

  async signInWithSpotify(): Promise<OAuthResult> {
    return { success: false, error: 'Spotify integration coming soon' };
  }

  async signInWithSoundCloud(): Promise<OAuthResult> {
    return { success: false, error: 'SoundCloud integration coming soon' };
  }

  async signInWithYouTube(): Promise<OAuthResult> {
    return { success: false, error: 'YouTube integration coming soon' };
  }

  async signInWithSlack(): Promise<OAuthResult> {
    try {
      const slackService = SlackService;
      
      if (slackService.isAuthenticated()) {
        const user = slackService.getCurrentUser();
        if (user) {
          // User is already authenticated, create OAuth user
          const oauthUser: OAuthUser = {
            id: user.id,
            name: user.name,
            provider: 'slack',
            walletAddress: '', // Will be set by Magic Wallet
            walletManaged: true,
            requiresPin: true,
          };

          // Create or get Magic Wallet
          const pin = PinService.getCurrentPin(user.id);
          if (pin) {
            const walletResult = await MagicWalletService.getInstance().getOrCreateMagicWallet(
              'slack',
              user.id,
              pin
            );
            
            if (walletResult.success && walletResult.credentials) {
              oauthUser.walletAddress = walletResult.credentials.address;
              oauthUser.magicWalletCredentials = walletResult.credentials;
            }
          }

          return { success: true, user: oauthUser };
        }
      }

      // Start OAuth flow
      const oauthUrl = slackService.getOAuthUrl();
      
      // Open browser for OAuth
      const result = await WebBrowser.openAuthSessionAsync(
        oauthUrl,
        'YOUR_REDIRECT_URI'
      );

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');

        if (code && state) {
          const success = await slackService.exchangeCodeForToken(code, state);
          
          if (success) {
            const user = slackService.getCurrentUser();
            if (user) {
              const oauthUser: OAuthUser = {
                id: user.id,
                name: user.name,
                provider: 'slack',
                walletAddress: '', // Will be set by Magic Wallet
                walletManaged: true,
                requiresPin: true,
              };

              // Create or get Magic Wallet
              const pin = PinService.getCurrentPin(user.id);
              if (pin) {
                const walletResult = await MagicWalletService.getInstance().getOrCreateMagicWallet(
                  'slack',
                  user.id,
                  pin
                );
                
                if (walletResult.success && walletResult.credentials) {
                  oauthUser.walletAddress = walletResult.credentials.address;
                  oauthUser.magicWalletCredentials = walletResult.credentials;
                }
              }

              return { success: true, user: oauthUser };
            }
          }
        }
      }

      return { success: false, error: 'Slack authentication failed' };
    } catch (error) {
      console.error('Slack sign-in error:', error);
      return { success: false, error: 'Slack authentication failed' };
    }
  }

  async signInWithZoom(): Promise<OAuthResult> {
    return { success: false, error: 'Zoom integration coming soon' };
  }

  // ========================================
  // ADDITIONAL PROVIDERS FROM FINAL LAYOUT
  // ========================================

  /**
   * Sign in with Medium
   */
  async signInWithMedium(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithMediumWeb();
      } else {
        return await this.signInWithMediumMobile();
      }
    } catch (error: any) {
      console.error('Medium Signin error:', error);
      return {
        success: false,
        error: error.message || 'Medium sign in failed'
      };
    }
  }

  private async signInWithMediumWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.MEDIUM_CLIENT_ID;
      if (!clientId) {
        throw new Error('Medium Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/medium/callback`;
      const scope = 'basicProfile';
      const state = this.generateRandomState();
      
      const authUrl = `https://medium.com/m/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'medium-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Medium authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'medium-auth');
      if (!authCode) {
        throw new Error('Medium authentication was cancelled');
      }

      const userInfo = await this.exchangeMediumCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('medium', userInfo.data.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        return {
          success: true,
          user: {
            id: userInfo.data.id,
            name: userInfo.data.name || userInfo.data.username,
            provider: 'medium',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Medium'
        };
      }
    } catch (error: any) {
      console.error('Medium Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Medium sign in failed'
      };
    }
  }

  private async signInWithMediumMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Medium mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Medium Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Medium mobile sign in failed'
      };
    }
  }

  private async exchangeMediumCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.MEDIUM_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.MEDIUM_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Medium credentials not configured');
      }

      const tokenResponse = await fetch('https://api.medium.com/v1/tokens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          code: authCode,
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          redirect_uri: `${window.location.origin}/auth/medium/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Medium authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.medium.com/v1/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Medium user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Medium code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Facebook
   */
  async signInWithFacebook(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithFacebookWeb();
      } else {
        return await this.signInWithFacebookMobile();
      }
    } catch (error: any) {
      console.error('Facebook Signin error:', error);
      return {
        success: false,
        error: error.message || 'Facebook sign in failed'
      };
    }
  }

  private async signInWithFacebookWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.FACEBOOK_CLIENT_ID;
      if (!clientId) {
        throw new Error('Facebook Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/facebook/callback`;
      const scope = 'email,public_profile';
      const state = this.generateRandomState();
      
      const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'facebook-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Facebook authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'facebook-auth');
      if (!authCode) {
        throw new Error('Facebook authentication was cancelled');
      }

      const userInfo = await this.exchangeFacebookCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.magicWalletService.getOrCreateMagicWallet('facebook', userInfo.id, '0000');
        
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
            name: userInfo.name,
            provider: 'facebook',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            magicWalletCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Facebook'
        };
      }
    } catch (error: any) {
      console.error('Facebook Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Facebook sign in failed'
      };
    }
  }

  private async signInWithFacebookMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Facebook mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Facebook Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Facebook mobile sign in failed'
      };
    }
  }

  private async exchangeFacebookCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.FACEBOOK_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.FACEBOOK_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Facebook credentials not configured');
      }

      const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
        // @ts-ignore
        url: `https://graph.facebook.com/v18.0/oauth/access_token?client_id=${clientId}&client_secret=${clientSecret}&redirect_uri=${encodeURIComponent(`${window.location.origin}/auth/facebook/callback`)}&code=${authCode}`
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Facebook authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch(`https://graph.facebook.com/v18.0/me?fields=id,name,email&access_token=${accessToken}`);

      if (!userResponse.ok) {
        throw new Error('Failed to get Facebook user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Facebook code:', error);
      throw error;
    }
  }

  // Placeholder methods for other providers from the layout
  async signInWithVespr(): Promise<OAuthResult> {
    return { success: false, error: 'Vespr integration coming soon' };
  }

  async signInWithEternl(): Promise<OAuthResult> {
    return { success: false, error: 'Eternl integration coming soon' };
  }

  async signInWithTokeo(): Promise<OAuthResult> {
    return { success: false, error: 'Tokeo integration coming soon' };
  }

  async signInWithMetaMask(): Promise<OAuthResult> {
    return { success: false, error: 'MetaMask integration coming soon' };
  }

  async signInWithBegin(): Promise<OAuthResult> {
    return { success: false, error: 'Begin integration coming soon' };
  }

  async signInWithClaude(): Promise<OAuthResult> {
    return { success: false, error: 'Claude integration coming soon' };
  }

  async signInWithThreads(): Promise<OAuthResult> {
    return { success: false, error: 'Threads integration coming soon' };
  }

  async signInWithAmazon(): Promise<OAuthResult> {
    return { success: false, error: 'Amazon integration coming soon' };
  }

  async signInWithEbay(): Promise<OAuthResult> {
    return { success: false, error: 'eBay integration coming soon' };
  }

  async signInWithPinterest(): Promise<OAuthResult> {
    return { success: false, error: 'Pinterest integration coming soon' };
  }

  async signInWithWhatsApp(): Promise<OAuthResult> {
    try {
      const whatsappService = WhatsAppService;
      
      if (whatsappService.isAuthenticated()) {
        const user = whatsappService.getCurrentUser();
        if (user) {
          // User is already authenticated, create OAuth user
          const oauthUser: OAuthUser = {
            id: user.id,
            name: user.name,
            provider: 'whatsapp',
            walletAddress: '', // Will be set by Magic Wallet
            walletManaged: true,
            requiresPin: true,
          };

          // Create or get Magic Wallet
          const pin = PinService.getCurrentPin(user.id);
          if (pin) {
            const walletResult = await MagicWalletService.getInstance().getOrCreateMagicWallet(
              'whatsapp',
              user.id,
              pin
            );
            
            if (walletResult.success && walletResult.credentials) {
              oauthUser.walletAddress = walletResult.credentials.address;
              oauthUser.magicWalletCredentials = walletResult.credentials;
            }
          }

          return { success: true, user: oauthUser };
        }
      }

      // Start OAuth flow
      const oauthUrl = whatsappService.getOAuthUrl();
      
      // Open browser for OAuth
      const result = await WebBrowser.openAuthSessionAsync(
        oauthUrl,
        'YOUR_REDIRECT_URI'
      );

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');

        if (code && state) {
          const success = await whatsappService.exchangeCodeForToken(code, state);
          
          if (success) {
            const user = whatsappService.getCurrentUser();
            if (user) {
              const oauthUser: OAuthUser = {
                id: user.id,
                name: user.name,
                provider: 'whatsapp',
                walletAddress: '', // Will be set by Magic Wallet
                walletManaged: true,
                requiresPin: true,
              };

              // Create or get Magic Wallet
              const pin = PinService.getCurrentPin(user.id);
              if (pin) {
                const walletResult = await MagicWalletService.getInstance().getOrCreateMagicWallet(
                  'whatsapp',
                  user.id,
                  pin
                );
                
                if (walletResult.success && walletResult.credentials) {
                  oauthUser.walletAddress = walletResult.credentials.address;
                  oauthUser.magicWalletCredentials = walletResult.credentials;
                }
              }

              return { success: true, user: oauthUser };
            }
          }
        }
      }

      return { success: false, error: 'WhatsApp authentication failed' };
    } catch (error) {
      console.error('WhatsApp sign-in error:', error);
      return { success: false, error: 'WhatsApp authentication failed' };
    }
  }

  async signInWithInstagram(): Promise<OAuthResult> {
    return { success: false, error: 'Instagram integration coming soon' };
  }

  async signInWithTikTok(): Promise<OAuthResult> {
    return { success: false, error: 'TikTok integration coming soon' };
  }

  async signInWithNumber(): Promise<OAuthResult> {
    return { success: false, error: 'Phone number integration coming soon' };
  }

  async signInWithEmail(): Promise<OAuthResult> {
    return { success: false, error: 'Email integration coming soon' };
  }

  async signInWithRecoveryPhrase(): Promise<OAuthResult> {
    return { success: false, error: 'Recovery phrase integration coming soon' };
  }

  async signInWithCreateWallet(): Promise<OAuthResult> {
    return { success: false, error: 'Create wallet integration coming soon' };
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
      const scope = 'identify';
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
            // email removed from OAuthUser interface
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
