import { Platform } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import OnboarderService, { OnboarderCredentials } from './OnboarderService';
import PinService from './PinService';
import QualityPointsService from './QualityPointsService';
import AWSCredentialsService from './AWSCredentialsService';

export interface OAuthUser {
  id: string;
  provider: 'google' | 'discord' | 'unity' | 'twitch' | 'facebook' | 'snapchat' | 'claude' | 'outlook' | 'shopify' | 'github' | 'gitbook' | 'itch' | 'stripe' | 'recovery_phrase' | 'create_wallet' | 'microsoft' | 'zoom' | 'notion' | 'airtable' | 'yahoo' | 'skype' | 'apple' | 'openai' | 'anthropic' | 'vimeo' | 'slack' | 'medium' | 'pinterest' | 'expo' | 'twilio' | 'instagram' | 'threads' | 'messenger' | 'whatsapp' | 'bing' | 'edge' | 'chrome' | 'firefox' | 'safari' | 'brave' | 'opera' | 'vivaldi' | 'united-airlines' | 'american-airlines' | 'delta' | 'southwest' | 'british-airlines' | 'lufthansa' | 'air-france-klm' | 'emirates' | 'singapore-airlines' | 'qantas' | 'nordvpn' | 'expressvpn' | 'protonvpn' | 'surfshark' | 'mullvad' | 'cyberghost' | 'tesco' | 'sainsburys' | 'asda' | 'morrisons' | 'waitrose' | 'depop' | 'vinted' | 'stockx' | 'iagon' | 'talos_ai' | 'filecoin' | 'huawei' | 'blizzard' | 'kick' | 'amazon' | 'flickr' | 'imgur' | 'toolbit';
  walletAddress: string;
  walletManaged: boolean;
  requiresPin?: boolean;
  onboarderCredentials?: OnboarderCredentials;
  // No personal data stored - OAuth data remains between user and provider
}

export interface OAuthResult {
  success: boolean;
  user?: OAuthUser;
  error?: string;
}

export default class OAuthService {
  private static instance: OAuthService;
  private onboarderService: OnboarderService;
  private pinService: typeof PinService;
  private qpService: QualityPointsService;
  private awsCredentialsService: AWSCredentialsService;

  private constructor() {
    this.initializeGoogleSignin();
    this.onboarderService = OnboarderService.getInstance();
    this.pinService = PinService;
    this.awsCredentialsService = AWSCredentialsService.getInstance();
    this.qpService = QualityPointsService.getInstance();
  }

  /**
   * Award Quality Points for OAuth provider connection
   */
  private async awardQPForOAuthConnection(userId: string, provider: OAuthUser['provider']): Promise<void> {
    try {
      const action = `oauth_connected_${provider}`;
      await this.qpService.recordManualInteraction({
        userId,
        action,
        words: 0, // OAuth connections don't have word counts
        qualityTier: 'I', // Will be determined by determineQualityTier
      });
    } catch (error) {
      // Silently fail - QP tracking shouldn't break OAuth flow
      console.error('Error awarding QP for OAuth connection:', error);
    }
  }

  /**
   * Track OAuth button click (1 QP + 20% green bonus)
   * End user clicking the OAuth button = 1 QP + 20% green bonus
   */
  async trackOAuthButtonClick(userId: string, provider: string): Promise<{ success: boolean; qpEarned: number }> {
    try {
      const result = await this.qpService.recordManualInteraction({
        userId,
        action: 'oauth_button_clicked',
        words: 0,
        qualityTier: 'I', // 1 QP base
        metadata: {
          provider,
          greenBonus: true, // +20% green bonus
        },
      });

      return {
        success: true,
        qpEarned: result.qpEarned, // 1 QP + 20% = 1.2 QP
      };
    } catch (error) {
      console.error('Error tracking OAuth button click:', error);
      return {
        success: false,
        qpEarned: 0,
      };
    }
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
        // Generate or retrieve Onboarder Wallet
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('google', userInfo.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.id,
          // No personal data stored - OAuth data remains between user and provider
          provider: 'google',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
            requiresPin: true,
                onboarderCredentials: walletResult.credentials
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
        // Generate or retrieve Onboarder Wallet
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('google', userInfo.data.user.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.data.user.id,
          // No personal data stored - OAuth data remains between user and provider
          provider: 'google',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
          requiresPin: true,
                onboarderCredentials: walletResult.credentials
        };

        // Track referral for OAuth login (if new wallet was created)
        try {
          await this.trackOAuthReferral('google', userInfo.data.user.id);
        } catch (error) {
          // Non-critical - don't fail OAuth flow
          console.error('Error tracking OAuth referral:', error);
        }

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
      // Use Microsoft Graph API for web authentication
      const clientId = Constants.expoConfig?.extra?.microsoftClientId;
      if (!clientId) {
      return {
        success: false,
          error: 'Microsoft client ID not configured'
        };
      }

      // Microsoft OAuth 2.0 flow for web
      const redirectUri = window.location.origin + '/auth/microsoft/callback';
      const scope = 'openid profile email User.Read Mail.Read Mail.Send Files.ReadWrite';
      const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `response_mode=query&` +
        `state=${Date.now()}`;

      // Open Microsoft OAuth popup
      const popup = window.open(authUrl, 'microsoft-auth', 'width=500,height=600');
      
      return new Promise((resolve) => {
        const checkClosed = setInterval(() => {
          if (popup?.closed) {
            clearInterval(checkClosed);
            resolve({
              success: false,
              error: 'Microsoft authentication was cancelled'
            });
          }
        }, 1000);

        // Listen for auth completion
        window.addEventListener('message', async (event) => {
          if (event.origin !== window.location.origin) return;
          
          if (event.data.type === 'MICROSOFT_AUTH_SUCCESS') {
            clearInterval(checkClosed);
            popup?.close();
            
            try {
              // Exchange code for tokens
              const tokenResponse = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                  client_id: clientId,
                  client_secret: Constants.expoConfig?.extra?.microsoftClientSecret || '',
                  code: event.data.code,
                  grant_type: 'authorization_code',
                  redirect_uri: redirectUri
                })
              });

              const tokens = await tokenResponse.json();
              if (tokens.error) {
                resolve({
                  success: false,
                  error: tokens.error_description || 'Token exchange failed'
                });
                return;
              }

              // Get user info from Microsoft Graph
              const userResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
                headers: { 'Authorization': `Bearer ${tokens.access_token}` }
              });

              const userInfo = await userResponse.json();
              
              // Generate or retrieve Onboarder Wallet
              const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('microsoft', userInfo.id, '0000');
              
              if (!walletResult.success || !walletResult.credentials) {
                resolve({
                  success: false,
                  error: walletResult.error || 'Failed to create wallet'
                });
                return;
              }

              const oauthUser: OAuthUser = {
                id: userInfo.id,
                provider: 'microsoft',
                walletAddress: walletResult.credentials.address,
                walletManaged: true,
                requiresPin: true,
                onboarderCredentials: walletResult.credentials
              };

              // Award Quality Points for OAuth connection
              await this.awardQPForOAuthConnection(userInfo.id, 'microsoft');

              resolve({
                success: true,
                user: oauthUser
              });
            } catch (error: any) {
              resolve({
                success: false,
                error: error.message || 'Microsoft authentication failed'
              });
            }
          }
        });
      });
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
      // For mobile, we'll use Microsoft Graph API with deep linking
      const clientId = Constants.expoConfig?.extra?.microsoftClientId;
      if (!clientId) {
        return {
          success: false,
          error: 'Microsoft client ID not configured'
        };
      }

      // Microsoft OAuth 2.0 flow for mobile
      const redirectUri = 'co.mining.app://auth/microsoft/callback';
      const scope = 'openid profile email User.Read Mail.Read Mail.Send Files.ReadWrite';
      const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `response_mode=query&` +
        `state=${Date.now()}`;

      // Open Microsoft OAuth in browser
      const WebBrowser = await import('expo-web-browser');
      const result = await WebBrowser.default.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (!code) {
          return {
            success: false,
            error: 'No authorization code received'
          };
        }

        try {
          // Exchange code for tokens
          const tokenResponse = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: clientId,
              client_secret: Constants.expoConfig?.extra?.microsoftClientSecret || '',
              code: code,
              grant_type: 'authorization_code',
              redirect_uri: redirectUri
            })
          });

          const tokens = await tokenResponse.json();
          if (tokens.error) {
            return {
              success: false,
              error: tokens.error_description || 'Token exchange failed'
            };
          }

          // Get user info from Microsoft Graph
          const userResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
            headers: { 'Authorization': `Bearer ${tokens.access_token}` }
          });

          const userInfo = await userResponse.json();
          
          // Generate or retrieve Onboarder Wallet
          const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('microsoft', userInfo.id, '0000');
          
          if (!walletResult.success || !walletResult.credentials) {
            return {
              success: false,
              error: walletResult.error || 'Failed to create wallet'
            };
          }

          const oauthUser: OAuthUser = {
            id: userInfo.id,
            provider: 'microsoft',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: true,
            onboarderCredentials: walletResult.credentials
          };

          // Award Quality Points for OAuth connection
          await this.awardQPForOAuthConnection(userInfo.id, 'microsoft');

          return {
            success: true,
            user: oauthUser
          };
        } catch (error: any) {
          return {
            success: false,
            error: error.message || 'Microsoft authentication failed'
          };
        }
      } else {
        return {
          success: false,
          error: 'Microsoft authentication was cancelled'
        };
      }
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
          const walletCredentials = await this.onboarderService.getOrCreateOnboarderWallet('google', userInfo.user.id, '0000');
          
          return {
            id: userInfo.user.id,
            // No personal data stored - OAuth data remains between user and provider
            provider: 'google',
            walletAddress: walletCredentials?.credentials?.address || '',
            walletManaged: true,
            requiresPin: true,
            onboarderCredentials: walletCredentials?.credentials || undefined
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
   * Export Onboarder Wallet seed phrase
   */
  async exportOnboarderWalletSeedPhrase(
    provider: 'google' | 'discord' | 'unity',
    providerId: string,
    pin: string
  ): Promise<{ success: boolean; mnemonic?: string; error?: string }> {
    try {
      return await this.onboarderService.exportOnboarderWalletSeedPhrase(provider, providerId, pin);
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
   * Get or create Onboarder Wallet for OAuth user
   */
  async getOrCreateOnboarderWallet(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'facebook' | 'claude' | 'linkedin' | 'outlook' | 'shopify' | 'github' | 'stripe' | 'recovery_phrase' | 'create_wallet' | 'microsoft' | 'coinbase' | 'binance' | 'kraken' | 'kucoin' | 'gemini' | 'bitget' | 'bitfinex' | 'crypto_com' | 'bybit' | 'okx' | 'huobi' | 'gate_io' | 'vimeo' | 'slack',
    providerId: string,
    pin: string
  ): Promise<{ success: boolean; credentials?: OnboarderCredentials; error?: string }> {
    try {
      return await this.onboarderService.getOrCreateOnboarderWallet(provider, providerId, pin);
    } catch (error) {
      console.error('Error getting/creating Onboarder Wallet:', error);
      return {
        success: false,
        error: 'Failed to access Onboarder Wallet'
      };
    }
  }


  /**
   * Delete Onboarder Wallet
   */
  async deleteOnboarderWallet(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'facebook' | 'claude' | 'linkedin' | 'outlook' | 'shopify' | 'github' | 'stripe' | 'recovery_phrase' | 'create_wallet' | 'microsoft' | 'coinbase' | 'binance' | 'kraken' | 'kucoin' | 'gemini' | 'bitget' | 'bitfinex' | 'crypto_com' | 'bybit' | 'okx' | 'huobi' | 'gate_io' | 'vimeo' | 'slack',
    providerId: string
  ): Promise<boolean> {
    try {
      return await this.onboarderService.deleteWallet(provider, providerId);
    } catch (error) {
      console.error('Error deleting Onboarder Wallet:', error);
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
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('github', userInfo.id, '0000');
        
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
            // No personal data stored - OAuth data remains between user and provider
            provider: 'github',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
                onboarderCredentials: walletResult.credentials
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
   * Sign in with GitBook
   */
  async signInWithGitBook(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithGitBookWeb();
      } else {
        return await this.signInWithGitBookMobile();
      }
    } catch (error: any) {
      console.error('GitBook Signin error:', error);
      return {
        success: false,
        error: error.message || 'GitBook sign in failed'
      };
    }
  }

  private async signInWithGitBookWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.GITBOOK_CLIENT_ID;
      if (!clientId) {
        throw new Error('GitBook Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/gitbook/callback`;
      const scope = 'user:read,space:read';
      const state = this.generateRandomState();
      
      const authUrl = `https://app.gitbook.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}&` +
        `response_type=code`;

      const popup = window.open(authUrl, 'gitbook-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open GitBook authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'gitbook-auth');
      if (!authCode) {
        throw new Error('GitBook authentication was cancelled');
      }

      const userInfo = await this.exchangeGitBookCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('gitbook', userInfo.id, '0000');
        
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
            provider: 'gitbook' as any,
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from GitBook'
        };
      }
    } catch (error: any) {
      console.error('GitBook Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'GitBook sign in failed'
      };
    }
  }

  private async signInWithGitBookMobile(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.GITBOOK_CLIENT_ID;
      if (!clientId) {
        throw new Error('GitBook Client ID not configured');
      }

      const redirectUri = `${Constants.expoConfig?.extra?.REDIRECT_URI || 'exp://localhost:8081'}/auth/gitbook/callback`;
      const scope = 'user:read,space:read';
      const state = this.generateRandomState();
      
      const authUrl = `https://app.gitbook.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}&` +
        `response_type=code`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const authCode = url.searchParams.get('code');
        
        if (!authCode) {
          throw new Error('GitBook authentication was cancelled');
        }

        const userInfo = await this.exchangeGitBookCodeForUserInfo(authCode);
        if (userInfo) {
          const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('gitbook', userInfo.id, '0000');
          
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
              provider: 'gitbook' as any,
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: false,
              onboarderCredentials: walletResult.credentials
            }
          };
        } else {
          return {
            success: false,
            error: 'Failed to get user information from GitBook'
          };
        }
      } else {
        return {
          success: false,
          error: 'GitBook authentication was cancelled'
        };
      }
    } catch (error: any) {
      console.error('GitBook Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'GitBook mobile sign in failed'
      };
    }
  }

  private async exchangeGitBookCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.GITBOOK_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.GITBOOK_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('GitBook credentials not configured');
      }

      const redirectUri = Platform.OS === 'web' 
        ? `${window.location.origin}/auth/gitbook/callback`
        : `${Constants.expoConfig?.extra?.REDIRECT_URI || 'exp://localhost:8081'}/auth/gitbook/callback`;

      const tokenResponse = await fetch('https://app.gitbook.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json'
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange GitBook authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.gitbook.com/v1/user', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get GitBook user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging GitBook code:', error);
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
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('github', userInfo.id, '0000');
        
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
            // No personal data stored - OAuth data remains between user and provider
            provider: 'github',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
                onboarderCredentials: walletResult.credentials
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
   * Sign in with itch.io
   */
  async signInWithItch(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithItchWeb();
      } else {
        return await this.signInWithItchMobile();
      }
    } catch (error: any) {
      console.error('itch.io Signin error:', error);
      return {
        success: false,
        error: error.message || 'itch.io sign in failed'
      };
    }
  }

  private async signInWithItchWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.ITCH_CLIENT_ID;
      if (!clientId) {
        throw new Error('itch.io Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/itch/callback`;
      const scope = 'profile:me';
      const state = this.generateRandomState();
      
      const authUrl = `https://itch.io/user/oauth?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'itch-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open itch.io authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'itch-auth');
      if (!authCode) {
        throw new Error('itch.io authentication was cancelled');
      }

      const userInfo = await this.exchangeItchCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('itch', userInfo.id.toString(), '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        return {
          success: true,
          user: {
            id: userInfo.id.toString(),
            // No personal data stored - OAuth data remains between user and provider
            provider: 'itch',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from itch.io'
        };
      }
    } catch (error: any) {
      console.error('itch.io Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'itch.io sign in failed'
      };
    }
  }

  private async signInWithItchMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'itch.io mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('itch.io Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'itch.io mobile sign in failed'
      };
    }
  }

  private async exchangeItchCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.ITCH_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.ITCH_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('itch.io OAuth credentials not configured');
      }

      const tokenResponse = await fetch('https://itch.io/api/1/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          grant_type: 'authorization_code',
          redirect_uri: `${window.location.origin}/auth/itch/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error(`itch.io token exchange failed: ${tokenResponse.status}`);
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://itch.io/api/1/profile/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error(`itch.io user info fetch failed: ${userResponse.status}`);
      }

      const userData = await userResponse.json();
      return {
        id: userData.user.id,
        username: userData.user.username,
        display_name: userData.user.display_name,
        email: userData.user.email,
        cover_url: userData.user.cover_url,
        avatar_url: userData.user.avatar_url
      };
    } catch (error) {
      console.error('Error exchanging itch.io code:', error);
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
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('twitch', userInfo.data[0].id, '0000');
        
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
            // No personal data stored - OAuth data remains between user and provider
            provider: 'twitch',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
                onboarderCredentials: walletResult.credentials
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
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('stripe', userInfo.id, '0000');
        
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
            // No personal data stored - OAuth data remains between user and provider
            provider: 'stripe',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
                onboarderCredentials: walletResult.credentials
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
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('stripe', userInfo.user_id, '0000');
        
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
            // No personal data stored - OAuth data remains between user and provider
            provider: 'stripe',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
                onboarderCredentials: walletResult.credentials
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
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithShopifyWeb();
      } else {
        return await this.signInWithShopifyMobile();
      }
    } catch (error: any) {
      console.error('Shopify Signin error:', error);
      return {
        success: false,
        error: error.message || 'Shopify sign in failed'
      };
    }
  }

  private async signInWithShopifyWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.SHOPIFY_CLIENT_ID;
      if (!clientId) {
        throw new Error('Shopify Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/shopify/callback`;
      const scope = 'read_products,write_products,read_orders,write_orders,read_customers,write_customers,read_inventory,write_inventory';
      const state = this.generateRandomState();
      
      const authUrl = `https://${Constants.expoConfig?.extra?.SHOPIFY_SHOP_DOMAIN || 'your-shop'}.myshopify.com/admin/oauth/authorize?` +
        `client_id=${clientId}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'shopify-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Shopify authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'shopify-auth');
      if (!authCode) {
        throw new Error('Shopify authentication was cancelled');
      }

      const userInfo = await this.exchangeShopifyCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('shopify', userInfo.shop.id.toString(), '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        return {
          success: true,
          user: {
            id: userInfo.shop.id.toString(),
            // No personal data stored - OAuth data remains between user and provider
            provider: 'shopify',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
                onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Shopify'
        };
      }
    } catch (error: any) {
      console.error('Shopify Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Shopify sign in failed'
      };
    }
  }

  private async signInWithShopifyMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Shopify mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Shopify Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Shopify mobile sign in failed'
      };
    }
  }

  private async exchangeShopifyCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.SHOPIFY_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.SHOPIFY_CLIENT_SECRET;
      const shopDomain = Constants.expoConfig?.extra?.SHOPIFY_SHOP_DOMAIN;
      
      if (!clientId || !clientSecret || !shopDomain) {
        throw new Error('Shopify credentials not configured');
      }

      const tokenResponse = await fetch(`https://${shopDomain}.myshopify.com/admin/oauth/access_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Shopify authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const shopResponse = await fetch(`https://${shopDomain}.myshopify.com/admin/api/2023-10/shop.json`, {
        headers: {
          'X-Shopify-Access-Token': accessToken
        }
      });

      if (!shopResponse.ok) {
        throw new Error('Failed to get Shopify shop info');
      }

      const shopData = await shopResponse.json();
      
      return {
        shop: shopData.shop,
        access_token: accessToken
      };
    } catch (error) {
      console.error('Error exchanging Shopify code:', error);
      throw error;
    }
  }

  async signInWithSquare(): Promise<OAuthResult> {
    return { success: false, error: 'Square integration coming soon' };
  }

  // 👕 CLOTHING & FASHION MARKETPLACES
  /**
   * Sign in with Depop
   */
  async signInWithDepop(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithDepopWeb();
      } else {
        return await this.signInWithDepopMobile();
      }
    } catch (error: any) {
      console.error('Depop Signin error:', error);
      return {
        success: false,
        error: error.message || 'Depop sign in failed'
      };
    }
  }

  private async signInWithDepopWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.DEPOP_CLIENT_ID;
      if (!clientId) {
        throw new Error('Depop Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/depop/callback`;
      const scopes = ['read', 'write'].join(' ');
      
      const authUrl = `https://depop.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scopes)}`;

      const popup = window.open(authUrl, 'depop-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Depop authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'depop-auth');
      if (!authCode) {
        throw new Error('Depop authentication was cancelled');
      }

      const userInfo = await this.exchangeDepopCodeForUserInfo(authCode);
      
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('depop', userInfo.id.toString(), '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.id.toString(),
          provider: 'depop',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
          requiresPin: true,
          onboarderCredentials: walletResult.credentials
        };

        await this.awardQPForOAuthConnection(oauthUser.id, 'depop');

        return {
          success: true,
          user: oauthUser
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Depop'
        };
      }
    } catch (error: any) {
      console.error('Depop Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Depop web sign in failed'
      };
    }
  }

  private async signInWithDepopMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Depop mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Depop Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Depop mobile sign in failed'
      };
    }
  }

  private async exchangeDepopCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.DEPOP_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.DEPOP_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Depop credentials not configured');
      }

      const tokenResponse = await fetch('https://depop.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/depop/callback`,
        }),
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Depop authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      // Get user info
      const userResponse = await fetch('https://api.depop.com/v1/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Depop user info');
      }

      return await userResponse.json();
    } catch (error: any) {
      console.error('Error exchanging Depop code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Vinted
   */
  async signInWithVinted(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithVintedWeb();
      } else {
        return await this.signInWithVintedMobile();
      }
    } catch (error: any) {
      console.error('Vinted Signin error:', error);
      return {
        success: false,
        error: error.message || 'Vinted sign in failed'
      };
    }
  }

  private async signInWithVintedWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.VINTED_CLIENT_ID;
      if (!clientId) {
        throw new Error('Vinted Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/vinted/callback`;
      const scopes = ['read', 'write'].join(' ');
      
      const authUrl = `https://www.vinted.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scopes)}`;

      const popup = window.open(authUrl, 'vinted-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Vinted authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'vinted-auth');
      if (!authCode) {
        throw new Error('Vinted authentication was cancelled');
      }

      const userInfo = await this.exchangeVintedCodeForUserInfo(authCode);
      
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('vinted', userInfo.id.toString(), '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.id.toString(),
          provider: 'vinted',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
          requiresPin: true,
          onboarderCredentials: walletResult.credentials
        };

        await this.awardQPForOAuthConnection(oauthUser.id, 'vinted');

        return {
          success: true,
          user: oauthUser
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Vinted'
        };
      }
    } catch (error: any) {
      console.error('Vinted Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Vinted web sign in failed'
      };
    }
  }

  private async signInWithVintedMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Vinted mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Vinted Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Vinted mobile sign in failed'
      };
    }
  }

  private async exchangeVintedCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.VINTED_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.VINTED_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Vinted credentials not configured');
      }

      const tokenResponse = await fetch('https://www.vinted.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/vinted/callback`,
        }),
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Vinted authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      // Get user info
      const userResponse = await fetch('https://www.vinted.com/api/v2/users/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Vinted user info');
      }

      return await userResponse.json();
    } catch (error: any) {
      console.error('Error exchanging Vinted code:', error);
      throw error;
    }
  }

  /**
   * Sign in with StockX
   */
  async signInWithStockX(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithStockXWeb();
      } else {
        return await this.signInWithStockXMobile();
      }
    } catch (error: any) {
      console.error('StockX Signin error:', error);
      return {
        success: false,
        error: error.message || 'StockX sign in failed'
      };
    }
  }

  private async signInWithStockXWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.STOCKX_CLIENT_ID;
      if (!clientId) {
        throw new Error('StockX Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/stockx/callback`;
      const scopes = ['read', 'write'].join(' ');
      
      const authUrl = `https://stockx.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scopes)}`;

      const popup = window.open(authUrl, 'stockx-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open StockX authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'stockx-auth');
      if (!authCode) {
        throw new Error('StockX authentication was cancelled');
      }

      const userInfo = await this.exchangeStockXCodeForUserInfo(authCode);
      
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('stockx', userInfo.id.toString(), '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.id.toString(),
          provider: 'stockx',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
          requiresPin: true,
          onboarderCredentials: walletResult.credentials
        };

        await this.awardQPForOAuthConnection(oauthUser.id, 'stockx');

        return {
          success: true,
          user: oauthUser
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from StockX'
        };
      }
    } catch (error: any) {
      console.error('StockX Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'StockX web sign in failed'
      };
    }
  }

  private async signInWithStockXMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'StockX mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('StockX Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'StockX mobile sign in failed'
      };
    }
  }

  private async exchangeStockXCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.STOCKX_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.STOCKX_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('StockX credentials not configured');
      }

      const tokenResponse = await fetch('https://stockx.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/stockx/callback`,
        }),
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange StockX authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      // Get user info
      const userResponse = await fetch('https://stockx.com/api/v1/users/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get StockX user info');
      }

      return await userResponse.json();
    } catch (error: any) {
      console.error('Error exchanging StockX code:', error);
      throw error;
    }
  }

  // 🎵 MUSIC STREAMING PLATFORMS
  async signInWithSpotify(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithSpotifyWeb();
      } else {
        return await this.signInWithSpotifyMobile();
      }
    } catch (error) {
      console.error('Spotify sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Spotify sign in failed'
      };
    }
  }

  async signInWithAmazonMusic(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithAmazonMusicWeb();
      } else {
        return await this.signInWithAmazonMusicMobile();
      }
    } catch (error) {
      console.error('Amazon Music sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Amazon Music sign in failed'
      };
    }
  }

  async signInWithPandora(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithPandoraWeb();
      } else {
        return await this.signInWithPandoraMobile();
      }
    } catch (error) {
      console.error('Pandora sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Pandora sign in failed'
      };
    }
  }

  async signInWithTidal(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithTidalWeb();
      } else {
        return await this.signInWithTidalMobile();
      }
    } catch (error) {
      console.error('Tidal sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Tidal sign in failed'
      };
    }
  }

  async signInWithDeezer(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithDeezerWeb();
      } else {
        return await this.signInWithDeezerMobile();
      }
    } catch (error) {
      console.error('Deezer sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Deezer sign in failed'
      };
    }
  }

  // 🎤 MUSIC CREATION & SHARING PLATFORMS
  async signInWithBandcamp(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithBandcampWeb();
      } else {
        return await this.signInWithBandcampMobile();
      }
    } catch (error) {
      console.error('Bandcamp sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Bandcamp sign in failed'
      };
    }
  }

  async signInWithSoundCloud(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithSoundCloudWeb();
      } else {
        return await this.signInWithSoundCloudMobile();
      }
    } catch (error) {
      console.error('SoundCloud sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'SoundCloud sign in failed'
      };
    }
  }

  async signInWithMixcloud(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithMixcloudWeb();
      } else {
        return await this.signInWithMixcloudMobile();
      }
    } catch (error) {
      console.error('Mixcloud sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Mixcloud sign in failed'
      };
    }
  }


  // 🎙️ PODCAST & AUDIO CONTENT PLATFORMS
  async signInWithAnchor(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithAnchorWeb();
      } else {
        return await this.signInWithAnchorMobile();
      }
    } catch (error) {
      console.error('Anchor sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Anchor sign in failed'
      };
    }
  }

  async signInWithPodbean(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithPodbeanWeb();
      } else {
        return await this.signInWithPodbeanMobile();
      }
    } catch (error) {
      console.error('Podbean sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Podbean sign in failed'
      };
    }
  }

  async signInWithBuzzsprout(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithBuzzsproutWeb();
      } else {
        return await this.signInWithBuzzsproutMobile();
      }
    } catch (error) {
      console.error('Buzzsprout sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Buzzsprout sign in failed'
      };
    }
  }

  // 🔍 MUSIC DISCOVERY & SOCIAL PLATFORMS
  async signInWithLastfm(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithLastfmWeb();
      } else {
        return await this.signInWithLastfmMobile();
      }
    } catch (error) {
      console.error('Last.fm sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Last.fm sign in failed'
      };
    }
  }


  async signInWithYouTube(): Promise<OAuthResult> {
    return { success: false, error: 'YouTube integration coming soon' };
  }

  // 🎵 MUSIC PLATFORM WEB/MOBILE IMPLEMENTATIONS
  private async signInWithSpotifyWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Spotify web integration coming soon' };
  }

  private async signInWithSpotifyMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Spotify mobile integration coming soon' };
  }

  private async signInWithAmazonMusicWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Amazon Music web integration coming soon' };
  }

  private async signInWithAmazonMusicMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Amazon Music mobile integration coming soon' };
  }

  private async signInWithPandoraWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Pandora web integration coming soon' };
  }

  private async signInWithPandoraMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Pandora mobile integration coming soon' };
  }

  private async signInWithTidalWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Tidal web integration coming soon' };
  }

  private async signInWithTidalMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Tidal mobile integration coming soon' };
  }

  private async signInWithDeezerWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Deezer web integration coming soon' };
  }

  private async signInWithDeezerMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Deezer mobile integration coming soon' };
  }

  private async signInWithBandcampWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Bandcamp web integration coming soon' };
  }

  private async signInWithBandcampMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Bandcamp mobile integration coming soon' };
  }

  private async signInWithSoundCloudWeb(): Promise<OAuthResult> {
    return { success: false, error: 'SoundCloud web integration coming soon' };
  }

  private async signInWithSoundCloudMobile(): Promise<OAuthResult> {
    return { success: false, error: 'SoundCloud mobile integration coming soon' };
  }

  private async signInWithMixcloudWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Mixcloud web integration coming soon' };
  }

  private async signInWithMixcloudMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Mixcloud mobile integration coming soon' };
  }

  // 🎮 GAMING PLATFORMS
  async signInWithBlizzard(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithBlizzardWeb();
      } else {
        return await this.signInWithBlizzardMobile();
      }
    } catch (error) {
      console.error('Blizzard sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Blizzard sign in failed'
      };
    }
  }

  async signInWithKick(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithKickWeb();
      } else {
        return await this.signInWithKickMobile();
      }
    } catch (error) {
      console.error('Kick sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Kick sign in failed'
      };
    }
  }

  // 🛒 E-COMMERCE & MARKETPLACE
  async signInWithAmazon(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithAmazonWeb();
      } else {
        return await this.signInWithAmazonMobile();
      }
    } catch (error) {
      console.error('Amazon sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Amazon sign in failed'
      };
    }
  }

  // 📷 IMAGE SHARING PLATFORMS
  async signInWithFlickr(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithFlickrWeb();
      } else {
        return await this.signInWithFlickrMobile();
      }
    } catch (error) {
      console.error('Flickr sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Flickr sign in failed'
      };
    }
  }

  async signInWithImgur(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithImgurWeb();
      } else {
        return await this.signInWithImgurMobile();
      }
    } catch (error) {
      console.error('Imgur sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Imgur sign in failed'
      };
    }
  }

  // 💱 CRYPTO EXCHANGES
  async signInWithToolbit(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithToolbitWeb();
      } else {
        return await this.signInWithToolbitMobile();
      }
    } catch (error) {
      console.error('Toolbit sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Toolbit sign in failed'
      };
    }
  }

  private async signInWithAnchorWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Anchor web integration coming soon' };
  }

  private async signInWithAnchorMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Anchor mobile integration coming soon' };
  }

  private async signInWithPodbeanWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Podbean web integration coming soon' };
  }

  private async signInWithPodbeanMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Podbean mobile integration coming soon' };
  }

  private async signInWithBuzzsproutWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Buzzsprout web integration coming soon' };
  }

  private async signInWithBuzzsproutMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Buzzsprout mobile integration coming soon' };
  }

  private async signInWithLastfmWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Last.fm web integration coming soon' };
  }

  private async signInWithLastfmMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Last.fm mobile integration coming soon' };
  }

  // 🎮 GAMING PLATFORMS - Private methods
  private async signInWithBlizzardWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Blizzard web integration coming soon' };
  }

  private async signInWithBlizzardMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Blizzard mobile integration coming soon' };
  }

  private async signInWithKickWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Kick web integration coming soon' };
  }

  private async signInWithKickMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Kick mobile integration coming soon' };
  }

  // 🛒 E-COMMERCE & MARKETPLACE - Private methods
  private async signInWithAmazonWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Amazon web integration coming soon' };
  }

  private async signInWithAmazonMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Amazon mobile integration coming soon' };
  }

  // 📷 IMAGE SHARING PLATFORMS - Private methods
  private async signInWithFlickrWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Flickr web integration coming soon' };
  }

  private async signInWithFlickrMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Flickr mobile integration coming soon' };
  }

  private async signInWithImgurWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Imgur web integration coming soon' };
  }

  private async signInWithImgurMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Imgur mobile integration coming soon' };
  }

  // 💱 CRYPTO EXCHANGES - Private methods
  private async signInWithToolbitWeb(): Promise<OAuthResult> {
    return { success: false, error: 'Toolbit web integration coming soon' };
  }

  private async signInWithToolbitMobile(): Promise<OAuthResult> {
    return { success: false, error: 'Toolbit mobile integration coming soon' };
  }

  async signInWithVimeo(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithVimeoWeb();
      } else {
        return await this.signInWithVimeoMobile();
      }
    } catch (error) {
      console.error('Vimeo sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Vimeo sign in failed'
      };
    }
  }

  async signInWithSlack(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithSlackWeb();
      } else {
        return await this.signInWithSlackMobile();
      }
    } catch (error: any) {
      console.error('Slack Signin error:', error);
      return {
        success: false,
        error: error.message || 'Slack sign in failed'
      };
    }
  }

  private async signInWithSlackWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.SLACK_CLIENT_ID;
      if (!clientId) {
        throw new Error('Slack Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/slack/callback`;
      const scope = 'users:read,users.profile:read,users.email:read'; // OAuth-only scopes, no bot permissions
      const state = this.generateRandomState();
      
      const authUrl = `https://slack.com/oauth/v2/authorize?` +
        `client_id=${clientId}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'slack-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Slack authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'slack-auth');
      if (!authCode) {
        throw new Error('Slack authentication was cancelled');
      }

      const userInfo = await this.exchangeSlackCodeForUserInfo(authCode);
      if (userInfo) {
        // Note: Slack OAuth is now user-only, no bot functionality
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('slack', userInfo.user.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        return {
          success: true,
          user: {
            id: userInfo.user.id,
            // No personal data stored - OAuth data remains between user and provider
            provider: 'slack',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
                onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Slack'
        };
      }
    } catch (error: any) {
      console.error('Slack Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Slack sign in failed'
      };
    }
  }

  private async signInWithSlackMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Slack mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Slack Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Slack mobile sign in failed'
      };
    }
  }

  private async exchangeSlackCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.SLACK_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.SLACK_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Slack credentials not configured');
      }

      const tokenResponse = await fetch('https://slack.com/api/oauth.v2.access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/slack/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Slack authorization code');
      }

      const tokenData = await tokenResponse.json();
      
      if (!tokenData.ok) {
        throw new Error(tokenData.error || 'Failed to exchange Slack authorization code');
      }

      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://slack.com/api/users.identity', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Slack user info');
      }

      const userData = await userResponse.json();
      
      if (!userData.ok) {
        throw new Error(userData.error || 'Failed to get Slack user info');
      }

      return userData;
    } catch (error) {
      console.error('Error exchanging Slack code:', error);
      throw error;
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
        // Generate or retrieve Onboarder Wallet
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('discord', userInfo.id, '0000');
        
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
            // No personal data stored - OAuth data remains between user and provider
            provider: 'discord',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
                onboarderCredentials: walletResult.credentials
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

  // ========================================
  // ADDITIONAL PROVIDERS FROM CORRECTED LAYOUT
  // ========================================


  /**
   * Sign in with Facebook
   */
  async signInWithFacebook(): Promise<OAuthResult> {
    try {
      // Facebook OAuth 2.0 implementation - Full production scopes
      // Fetch credentials from AWS via API Key Name/Value pairs
      const [clientId, redirectUri, clientSecret] = await Promise.all([
        this.awsCredentialsService.getCredential('FACEBOOK_APP_ID'),
        this.awsCredentialsService.getCredential('FACEBOOK_REDIRECT_URI'),
        this.awsCredentialsService.getCredential('FACEBOOK_APP_SECRET')
      ]);

      const facebookConfig = {
        clientId: clientId || 'your_facebook_app_id',
        redirectUri: redirectUri || 'your_redirect_uri',
        clientSecret: clientSecret || 'your_facebook_app_secret',
        scopes: [
          // Basic
          'email',
          'public_profile',
          // Pages & Feed
          'pages_manage_posts',
          'pages_read_engagement',
          'pages_show_list',
          'pages_read_user_content',
          'pages_manage_metadata',
          // Videos & Watch
          'pages_read_video_views',
          'pages_manage_videos',
          // Live Streaming
          'pages_manage_live_videos',
          'pages_read_live_videos',
          // Shop
          'pages_manage_instant_articles',
          'pages_manage_metadata',
          'business_management',
          // Messenger
          'pages_messaging',
          'pages_messaging_subscriptions',
          // Analytics/Ads
          'ads_read',
          'ads_management',
          'business_management',
          // Instagram (where available)
          'instagram_basic',
          'instagram_manage_comments',
          'instagram_manage_insights',
          // Gaming (where available)
          'pages_read_gaming_user_activity'
        ]
      };

      const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
        `client_id=${facebookConfig.clientId}&` +
        `redirect_uri=${encodeURIComponent(facebookConfig.redirectUri)}&` +
        `scope=${facebookConfig.scopes.join(',')}&` +
        `response_type=code&` +
        `state=${Date.now()}`;

      // Open Facebook OAuth in browser
      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        facebookConfig.redirectUri
      );

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (code) {
          // Exchange code for access token
          const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: facebookConfig.clientId,
              client_secret: facebookConfig.clientSecret,
              redirect_uri: facebookConfig.redirectUri,
              code: code
            })
          });

          const tokenData = await tokenResponse.json();
          
          if (tokenData.access_token) {
            // Get user profile
            const profileResponse = await fetch(`https://graph.facebook.com/v18.0/me?fields=id,name,email,picture&access_token=${tokenData.access_token}`);
            const profile = await profileResponse.json();

            // Generate or retrieve Onboarder Wallet
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('facebook', profile.id, '0000');
            
            if (!walletResult.success || !walletResult.credentials) {
              return {
                success: false,
                error: walletResult.error || 'Failed to create wallet'
              };
            }

            const oauthUser: OAuthUser = {
              id: profile.id,
              // No personal data stored - OAuth data remains between user and provider
              provider: 'facebook',
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: true,
              onboarderCredentials: walletResult.credentials
            };

            return {
              success: true,
              user: oauthUser
            };
          }
        }
      }

      return { success: false, error: 'Facebook authentication failed' };
    } catch (error) {
      console.error('Facebook OAuth error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Facebook authentication failed' 
      };
    }
  }

  /**
   * Sign in with Snapchat
   */
  async signInWithSnapchat(): Promise<OAuthResult> {
    try {
      // Snapchat OAuth 2.0 implementation
      const snapchatConfig = {
        clientId: Constants.expoConfig?.extra?.SNAPCHAT_CLIENT_ID || 'your_snapchat_client_id',
        redirectUri: Constants.expoConfig?.extra?.SNAPCHAT_REDIRECT_URI || 'your_redirect_uri',
        scopes: [
          'user.display_name',
          'user.bitmoji.avatar',
          'user.external_id',
          'user.phone_number',
          'friends',
          'games',
          'camera',
          'messaging',
        ]
      };

      const authUrl = `https://accounts.snapchat.com/accounts/oauth2/authorize?` +
        `client_id=${snapchatConfig.clientId}&` +
        `redirect_uri=${encodeURIComponent(snapchatConfig.redirectUri)}&` +
        `scope=${snapchatConfig.scopes.join('+')}&` +
        `response_type=code&` +
        `state=${Date.now()}`;

      // Open Snapchat OAuth in browser
      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        snapchatConfig.redirectUri
      );

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (code) {
          // Exchange code for access token
          const tokenResponse = await fetch('https://accounts.snapchat.com/login/oauth2/access_token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: snapchatConfig.clientId,
              client_secret: Constants.expoConfig?.extra?.SNAPCHAT_CLIENT_SECRET || 'your_snapchat_client_secret',
              redirect_uri: snapchatConfig.redirectUri,
              code: code,
              grant_type: 'authorization_code'
            })
          });

          const tokenData = await tokenResponse.json();
          
          if (tokenData.access_token) {
            // Get user profile
            const profileResponse = await fetch(`https://kit.snapchat.com/v1/me?access_token=${tokenData.access_token}`);
            const profile = await profileResponse.json();

            // Generate or retrieve Onboarder Wallet
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('snapchat', profile.external_id || profile.id, '0000');
            
            if (!walletResult.success || !walletResult.credentials) {
              return {
                success: false,
                error: walletResult.error || 'Failed to create wallet'
              };
            }

            // Connect Snapchat service
            const snapchatService = (await import('./SnapchatService')).default.getInstance();
            await snapchatService.connectSnapchat(tokenData.access_token, profile);

            const oauthUser: OAuthUser = {
              id: profile.external_id || profile.id,
              provider: 'snapchat',
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: true,
              onboarderCredentials: walletResult.credentials
            };

            // Award Quality Points for OAuth connection
            await this.awardQPForOAuthConnection(profile.external_id || profile.id, 'snapchat');

            return {
              success: true,
              user: oauthUser
            };
          }
        }
      }

      return { success: false, error: 'Snapchat authentication failed' };
    } catch (error) {
      console.error('Snapchat OAuth error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Snapchat authentication failed' 
      };
    }
  }

  /**
   * Sign in with Claude
   */
  async signInWithClaude(): Promise<OAuthResult> {
    return { success: false, error: 'Claude integration coming soon' };
  }

  /**
   * Sign in with Expo
   */
  async signInWithExpo(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithExpoWeb();
      } else {
        return await this.signInWithExpoMobile();
      }
    } catch (error: any) {
      console.error('Expo Signin error:', error);
      return {
        success: false,
        error: error.message || 'Expo sign in failed'
      };
    }
  }

  /**
   * Sign in with Expo on Web
   */
  private async signInWithExpoWeb(): Promise<OAuthResult> {
    try {
      const authUrl = `https://expo.dev/oauth/authorize?client_id=${Constants.expoConfig?.extra?.EXPO_CLIENT_ID}&redirect_uri=${encodeURIComponent('co.mining.app://redirect')}&response_type=code&scope=openid profile email`;
      
      const result = await WebBrowser.openAuthSessionAsync(authUrl, 'co.mining.app://redirect');
      
      if (result.type === 'success' && result.url) {
        const urlParams = new URL(result.url).searchParams;
        const code = urlParams.get('code');
        
        if (code) {
          // Exchange code for token
          const userInfo = await this.exchangeExpoCodeForUserInfo(code);
          
          if (userInfo) {
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('expo', userInfo.id, '0000');
            
            if (!walletResult.success || !walletResult.credentials) {
              return {
                success: false,
                error: walletResult.error || 'Failed to create wallet'
              };
            }

            const oauthUser: OAuthUser = {
              id: userInfo.id,
              provider: 'expo',
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: true,
              onboarderCredentials: walletResult.credentials
            };

            return { success: true, user: oauthUser };
          }
        }
      }
      
      return { success: false, error: 'Expo authentication cancelled or failed' };
    } catch (error: any) {
      return { success: false, error: error.message || 'Expo web sign in failed' };
    }
  }

  /**
   * Sign in with Expo on Mobile
   */
  private async signInWithExpoMobile(): Promise<OAuthResult> {
    try {
      const authUrl = `https://expo.dev/oauth/authorize?client_id=${Constants.expoConfig?.extra?.EXPO_CLIENT_ID}&redirect_uri=${encodeURIComponent('co.mining.app://redirect')}&response_type=code&scope=openid profile email`;
      
      const result = await WebBrowser.openAuthSessionAsync(authUrl, 'co.mining.app://redirect');
      
      if (result.type === 'success' && result.url) {
        const urlParams = new URL(result.url).searchParams;
        const code = urlParams.get('code');
        
        if (code) {
          const userInfo = await this.exchangeExpoCodeForUserInfo(code);
          
          if (userInfo) {
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('expo', userInfo.id, '0000');
            
            if (!walletResult.success || !walletResult.credentials) {
              return { success: false, error: walletResult.error || 'Failed to create wallet' };
            }

            const oauthUser: OAuthUser = {
              id: userInfo.id,
              provider: 'expo',
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: true,
              onboarderCredentials: walletResult.credentials
            };

            return { success: true, user: oauthUser };
          }
        }
      }
      
      return { success: false, error: 'Expo authentication cancelled' };
    } catch (error: any) {
      return { success: false, error: error.message || 'Expo mobile sign in failed' };
    }
  }

  /**
   * Exchange Expo OAuth code for user info
   */
  private async exchangeExpoCodeForUserInfo(code: string): Promise<any> {
    try {
      // TODO: Implement backend call to exchange code for token and user info
      // For now, return mock user
      return {
        id: 'expo_' + Date.now(),
        username: 'Expo User'
      };
    } catch (error) {
      console.error('Error exchanging Expo code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Twilio
   */
  async signInWithTwilio(): Promise<OAuthResult> {
    try {
      // Twilio uses API keys, but we can use OAuth for Twilio Console access
      const authUrl = `https://www.twilio.com/oauth/authorize?client_id=${Constants.expoConfig?.extra?.TWILIO_CLIENT_ID}&redirect_uri=${encodeURIComponent('co.mining.app://redirect')}&response_type=code&scope=read write`;
      
      const result = await WebBrowser.openAuthSessionAsync(authUrl, 'co.mining.app://redirect');
      
      if (result.type === 'success' && result.url) {
        const urlParams = new URL(result.url).searchParams;
        const code = urlParams.get('code');
        
        if (code) {
          const userInfo = await this.exchangeTwilioCodeForUserInfo(code);
          
          if (userInfo) {
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('twilio', userInfo.id, '0000');
            
            if (!walletResult.success || !walletResult.credentials) {
              return { success: false, error: walletResult.error || 'Failed to create wallet' };
            }

            const oauthUser: OAuthUser = {
              id: userInfo.id,
              provider: 'twilio',
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: true,
              onboarderCredentials: walletResult.credentials
            };

            return { success: true, user: oauthUser };
          }
        }
      }
      
      return { success: false, error: 'Twilio authentication cancelled or failed' };
    } catch (error: any) {
      return { success: false, error: error.message || 'Twilio sign in failed' };
    }
  }

  /**
   * Exchange Twilio OAuth code for user info
   */
  private async exchangeTwilioCodeForUserInfo(code: string): Promise<any> {
    try {
      // TODO: Implement backend call to exchange code for token
      return {
        id: 'twilio_' + Date.now(),
        username: 'Twilio User'
      };
    } catch (error) {
      console.error('Error exchanging Twilio code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Outlook (Microsoft)
   */
  async signInWithOutlook(): Promise<OAuthResult> {
    return await this.signInWithMicrosoft();
  }


  // Removed phone number and email authentication for security
  // Only OAuth and wallet-based authentication are supported

  /**
   * Sign in with Recovery Phrase
   */
  async signInWithRecoveryPhrase(): Promise<OAuthResult> {
    return { success: false, error: 'Recovery phrase integration coming soon' };
  }

  /**
   * Sign in with Create Wallet
   */
  async signInWithCreateWallet(): Promise<OAuthResult> {
    return { success: false, error: 'Create wallet integration coming soon' };
  }

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<any> {
    try {
      // This would integrate with your authentication system
      // For now, returning a placeholder
      return {
        id: 'current_user',
        email: 'user@example.com',
        name: 'Current User'
      };
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  /**
   * CEX OAuth Methods - Exchange Account Verification
   */

  // CEX OAuth methods removed - CEXs don't support OAuth for user login
  // They only provide API keys for trading, not OAuth for authentication

  // ========================================
  // CALENDAR INTEGRATION PROVIDERS
  // ========================================

  /**
   * Sign in with Zoom
   */
  async signInWithZoom(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithZoomWeb();
      } else {
        return await this.signInWithZoomMobile();
      }
    } catch (error: any) {
      console.error('Zoom Signin error:', error);
      return {
        success: false,
        error: error.message || 'Zoom sign in failed'
      };
    }
  }

  private async signInWithZoomWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.ZOOM_CLIENT_ID;
      if (!clientId) {
        throw new Error('Zoom Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/zoom/callback`;
      const scope = 'user:read,meeting:read,meeting:write,recording:read';
      const state = this.generateRandomState();
      
      const authUrl = `https://zoom.us/oauth/authorize?` +
        `response_type=code&` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'zoom-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Zoom authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'zoom-auth');
      if (!authCode) {
        throw new Error('Zoom authentication was cancelled');
      }

      const userInfo = await this.exchangeZoomCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('google', userInfo.id, '0000');
        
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
            provider: 'zoom',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Zoom'
        };
      }
    } catch (error: any) {
      console.error('Zoom Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Zoom sign in failed'
      };
    }
  }


  private async signInWithZoomMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Zoom mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Zoom Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Zoom mobile sign in failed'
      };
    }
  }

  private async exchangeZoomCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.ZOOM_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.ZOOM_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Zoom credentials not configured');
      }

      const tokenResponse = await fetch('https://zoom.us/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/zoom/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Zoom authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.zoom.us/v2/users/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Zoom user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Zoom code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Notion
   */
  async signInWithNotion(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithNotionWeb();
      } else {
        return await this.signInWithNotionMobile();
      }
    } catch (error: any) {
      console.error('Notion Signin error:', error);
      return {
        success: false,
        error: error.message || 'Notion sign in failed'
      };
    }
  }

  private async signInWithNotionWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.NOTION_CLIENT_ID;
      if (!clientId) {
        throw new Error('Notion Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/notion/callback`;
      const scope = 'read,write';
      const state = this.generateRandomState();
      
      const authUrl = `https://api.notion.com/v1/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'notion-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Notion authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'notion-auth');
      if (!authCode) {
        throw new Error('Notion authentication was cancelled');
      }

      const userInfo = await this.exchangeNotionCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('google', userInfo.id, '0000');
        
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
            provider: 'notion',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Notion'
        };
      }
    } catch (error: any) {
      console.error('Notion Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Notion sign in failed'
      };
    }
  }

  private async signInWithNotionMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Notion mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Notion Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Notion mobile sign in failed'
      };
    }
  }

  private async exchangeNotionCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.NOTION_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.NOTION_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Notion credentials not configured');
      }

      const tokenResponse = await fetch('https://api.notion.com/v1/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          grant_type: 'authorization_code',
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/notion/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Notion authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.notion.com/v1/users/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Notion-Version': '2022-06-28'
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Notion user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Notion code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Airtable
   */
  async signInWithAirtable(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithAirtableWeb();
      } else {
        return await this.signInWithAirtableMobile();
      }
    } catch (error: any) {
      console.error('Airtable Signin error:', error);
      return {
        success: false,
        error: error.message || 'Airtable sign in failed'
      };
    }
  }

  private async signInWithAirtableWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.AIRTABLE_CLIENT_ID;
      if (!clientId) {
        throw new Error('Airtable Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/airtable/callback`;
      const scope = 'data.records:read,data.records:write,schema.bases:read';
      const state = this.generateRandomState();
      
      const authUrl = `https://airtable.com/oauth2/v1/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'airtable-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Airtable authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'airtable-auth');
      if (!authCode) {
        throw new Error('Airtable authentication was cancelled');
      }

        const userInfo = await this.exchangeAirtableCodeForUserInfo(authCode);
        if (userInfo) {
          const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('airtable', userInfo.id, '0000');
        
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
            provider: 'airtable',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Airtable'
        };
      }
    } catch (error: any) {
      console.error('Airtable Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Airtable sign in failed'
      };
    }
  }

  private async signInWithAirtableMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Airtable mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Airtable Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Airtable mobile sign in failed'
      };
    }
  }

  private async exchangeAirtableCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.AIRTABLE_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.AIRTABLE_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Airtable credentials not configured');
      }

      const tokenResponse = await fetch('https://airtable.com/oauth2/v1/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/airtable/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Airtable authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.airtable.com/v0/meta/whoami', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Airtable user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Airtable code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Yahoo
   */
  async signInWithYahoo(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithYahooWeb();
      } else {
        return await this.signInWithYahooMobile();
      }
    } catch (error: any) {
      console.error('Yahoo Signin error:', error);
      return {
        success: false,
        error: error.message || 'Yahoo sign in failed'
      };
    }
  }

  private async signInWithYahooWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.YAHOO_CLIENT_ID;
      if (!clientId) {
        throw new Error('Yahoo Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/yahoo/callback`;
      const scope = 'openid profile email';
      const state = this.generateRandomState();
      
      const authUrl = `https://api.login.yahoo.com/oauth2/request_auth?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'yahoo-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Yahoo authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'yahoo-auth');
      if (!authCode) {
        throw new Error('Yahoo authentication was cancelled');
      }

      const userInfo = await this.exchangeYahooCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('google', userInfo.sub, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        return {
          success: true,
          user: {
            id: userInfo.sub,
            provider: 'yahoo',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Yahoo'
        };
      }
    } catch (error: any) {
      console.error('Yahoo Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Yahoo sign in failed'
      };
    }
  }

  private async signInWithYahooMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Yahoo mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Yahoo Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Yahoo mobile sign in failed'
      };
    }
  }

  private async exchangeYahooCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.YAHOO_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.YAHOO_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Yahoo credentials not configured');
      }

      const tokenResponse = await fetch('https://api.login.yahoo.com/oauth2/get_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/yahoo/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Yahoo authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.login.yahoo.com/openid/v1/userinfo', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Yahoo user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Yahoo code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Skype (via Microsoft Graph)
   */
  async signInWithSkype(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithSkypeWeb();
      } else {
        return await this.signInWithSkypeMobile();
      }
    } catch (error: any) {
      console.error('Skype Signin error:', error);
      return {
        success: false,
        error: error.message || 'Skype sign in failed'
      };
    }
  }

  private async signInWithSkypeWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.MICROSOFT_CLIENT_ID;
      if (!clientId) {
        throw new Error('Microsoft Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/skype/callback`;
      const scope = 'https://graph.microsoft.com/Chat.Read https://graph.microsoft.com/Chat.ReadWrite https://graph.microsoft.com/User.Read';
      const state = this.generateRandomState();
      
      const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'skype-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Skype authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'skype-auth');
      if (!authCode) {
        throw new Error('Skype authentication was cancelled');
      }

      const userInfo = await this.exchangeSkypeCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('microsoft', userInfo.id, '0000');
        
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
            provider: 'skype',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: false,
            onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        return {
          success: false,
          error: 'Failed to get user information from Skype'
        };
      }
    } catch (error: any) {
      console.error('Skype Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Skype sign in failed'
      };
    }
  }

  private async signInWithSkypeMobile(): Promise<OAuthResult> {
    try {
      return {
        success: false,
        error: 'Skype mobile sign-in not yet implemented. Please use web version.'
      };
    } catch (error: any) {
      console.error('Skype Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'Skype mobile sign in failed'
      };
    }
  }

  private async exchangeSkypeCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.MICROSOFT_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.MICROSOFT_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Microsoft credentials not configured');
      }

      const tokenResponse = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/skype/callback`,
          grant_type: 'authorization_code',
          scope: 'https://graph.microsoft.com/Chat.Read https://graph.microsoft.com/Chat.ReadWrite https://graph.microsoft.com/User.Read'
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Skype authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Skype user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Skype code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Apple
   */
  public async signInWithApple(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithAppleWeb();
      } else {
        return await this.signInWithAppleMobile();
      }
    } catch (error) {
      console.error('Apple sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Apple sign in failed'
      };
    }
  }

  /**
   * Sign in with Apple on Web
   */
  private async signInWithAppleWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.APPLE_CLIENT_ID;
      if (!clientId) {
        throw new Error('Apple Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/apple/callback`;
      const state = this.generateRandomState();
      
      const authUrl = `https://appleid.apple.com/auth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `response_mode=form_post&` +
        `scope=name email&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'apple-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Apple authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'apple-auth');
      if (!authCode) {
        throw new Error('Apple authentication was cancelled');
      }

      const userInfo = await this.exchangeAppleCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
          userInfo.id,
          'apple',
          userInfo.email || userInfo.id
        );

        if (walletResult.success) {
          return {
            success: true,
            user: {
              id: userInfo.id,
              provider: 'apple',
              walletAddress: walletResult.walletAddress!,
              walletManaged: true,
              requiresPin: !walletResult.hasPin
            }
          };
        } else {
          throw new Error('Failed to create wallet for Apple user');
        }
      } else {
        throw new Error('Failed to get Apple user information');
      }
    } catch (error) {
      console.error('Apple web sign in error:', error);
      throw error;
    }
  }

  /**
   * Sign in with Apple on Mobile using expo-apple-authentication
   */
  private async signInWithAppleMobile(): Promise<OAuthResult> {
    try {
      // Check if Apple Authentication is available on this device
      const isAvailable = await AppleAuthentication.isAvailableAsync();
      if (!isAvailable) {
        throw new Error('Apple Authentication is not available on this device');
      }

      // Request Apple authentication credentials
      const credential = await AppleAuthentication.AppleAuthenticationRequestAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential) {
        throw new Error('Apple authentication was cancelled');
      }

      // Extract user information
      const userInfo = {
        id: credential.user,
        email: credential.email || undefined,
        name: credential.fullName
          ? `${credential.fullName.givenName || ''} ${credential.fullName.familyName || ''}`.trim()
          : undefined,
        identityToken: credential.identityToken,
        authorizationCode: credential.authorizationCode,
      };

      // Create or get onboarder wallet for Apple user
      const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
        userInfo.id,
        'apple',
        userInfo.email || userInfo.id
      );

      if (!walletResult.success) {
        throw new Error('Failed to create wallet for Apple user');
      }

      return {
        success: true,
        user: {
          id: userInfo.id,
          provider: 'apple',
          walletAddress: walletResult.walletAddress!,
          walletManaged: true,
          requiresPin: !walletResult.hasPin,
          onboarderCredentials: walletResult.credentials
        }
      };
    } catch (error) {
      console.error('Apple mobile sign in error:', error);
      // Handle user cancellation gracefully
      if (error instanceof Error && error.message.includes('cancelled')) {
        return {
          success: false,
          error: 'Apple authentication was cancelled'
        };
      }
      throw error;
    }
  }

  /**
   * Sign in with Huawei (Parent Provider - Key and OAuth)
   * Provides access to: Email, Watches, Wearables, Gadgets, Cloud
   */
  public async signInWithHuawei(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithHuaweiWeb();
      } else {
        return await this.signInWithHuaweiMobile();
      }
    } catch (error) {
      console.error('Huawei sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Huawei sign in failed'
      };
    }
  }

  /**
   * Sign in with Huawei on Web
   */
  private async signInWithHuaweiWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.HUAWEI_CLIENT_ID;
      if (!clientId) {
        throw new Error('Huawei Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/huawei/callback`;
      const state = this.generateRandomState();
      
      const authUrl = `https://oauth-login.cloud.huawei.com/oauth2/v3/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=openid profile email&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'huawei-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Huawei authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'huawei-auth');
      if (!authCode) {
        throw new Error('Huawei authentication was cancelled');
      }

      const userInfo = await this.exchangeHuaweiCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
          'huawei',
          userInfo.id,
          '0000'
        );

        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        await this.awardQPForOAuthConnection(userInfo.id, 'huawei');

        return {
          success: true,
          user: {
            id: userInfo.id,
            provider: 'huawei',
            walletAddress: walletResult.walletAddress!,
            walletManaged: true,
            requiresPin: !walletResult.hasPin,
            onboarderCredentials: walletResult.credentials
          }
        };
      } else {
        throw new Error('Failed to get Huawei user information');
      }
    } catch (error) {
      console.error('Huawei web sign in error:', error);
      throw error;
    }
  }

  /**
   * Sign in with Huawei on Mobile
   */
  private async signInWithHuaweiMobile(): Promise<OAuthResult> {
    try {
      // Huawei Mobile Services (HMS) OAuth
      const clientId = Constants.expoConfig?.extra?.HUAWEI_CLIENT_ID;
      if (!clientId) {
        throw new Error('Huawei Client ID not configured');
      }

      // Use WebBrowser for mobile OAuth flow
      const redirectUri = `${Constants.expoConfig?.scheme}://auth/huawei/callback`;
      const state = this.generateRandomState();
      
      const authUrl = `https://oauth-login.cloud.huawei.com/oauth2/v3/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=openid profile email&` +
        `state=${state}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'cancel') {
        return {
          success: false,
          error: 'Huawei authentication was cancelled'
        };
      }

      if (result.type === 'success' && result.url) {
        const urlParams = new URLSearchParams(result.url.split('?')[1]);
        const authCode = urlParams.get('code');
        
        if (!authCode) {
          throw new Error('No authorization code received');
        }

        const userInfo = await this.exchangeHuaweiCodeForUserInfo(authCode);
        if (userInfo) {
          const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
            'huawei',
            userInfo.id,
            '0000'
          );

          if (!walletResult.success) {
            throw new Error('Failed to create wallet for Huawei user');
          }

          await this.awardQPForOAuthConnection(userInfo.id, 'huawei');

          return {
            success: true,
            user: {
              id: userInfo.id,
              provider: 'huawei',
              walletAddress: walletResult.walletAddress!,
              walletManaged: true,
              requiresPin: !walletResult.hasPin,
              onboarderCredentials: walletResult.credentials
            }
          };
        } else {
          throw new Error('Failed to get Huawei user information');
        }
      } else {
        throw new Error('Huawei authentication failed');
      }
    } catch (error) {
      console.error('Huawei mobile sign in error:', error);
      if (error instanceof Error && error.message.includes('cancelled')) {
        return {
          success: false,
          error: 'Huawei authentication was cancelled'
        };
      }
      throw error;
    }
  }

  /**
   * Exchange Huawei authorization code for user info
   */
  private async exchangeHuaweiCodeForUserInfo(code: string): Promise<{ id: string; email?: string; name?: string } | null> {
    try {
      const clientId = Constants.expoConfig?.extra?.HUAWEI_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.HUAWEI_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Huawei credentials not configured');
      }

      const tokenResponse = await fetch('https://oauth-login.cloud.huawei.com/oauth2/v3/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          client_id: clientId,
          client_secret: clientSecret,
        }),
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange code for token');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      // Get user info
      const userInfoResponse = await fetch('https://account.cloud.huawei.com/rest.php', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!userInfoResponse.ok) {
        throw new Error('Failed to get user info');
      }

      const userInfo = await userInfoResponse.json();
      return {
        id: userInfo.openid || userInfo.user_id || userInfo.id,
        email: userInfo.email,
        name: userInfo.display_name || userInfo.name,
      };
    } catch (error) {
      console.error('Error exchanging Huawei code:', error);
      return null;
    }
  }

  // Huawei Service Methods (via Huawei OAuth)
  async signInWithHuaweiEmail(): Promise<OAuthResult> {
    return await this.signInWithHuawei();
  }

  async signInWithHuaweiCloud(): Promise<OAuthResult> {
    return await this.signInWithHuawei();
  }

  async signInWithHuaweiWatch(): Promise<OAuthResult> {
    return await this.signInWithHuawei();
  }

  async signInWithHuaweiWearable(): Promise<OAuthResult> {
    return await this.signInWithHuawei();
  }

  async signInWithHuaweiGadget(): Promise<OAuthResult> {
    return await this.signInWithHuawei();
  }

  /**
   * Sign in with OpenAI
   */
  public async signInWithOpenAI(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithOpenAIWeb();
      } else {
        throw new Error('OpenAI mobile authentication not implemented');
      }
    } catch (error) {
      console.error('OpenAI sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'OpenAI sign in failed'
      };
    }
  }

  /**
   * Sign in with OpenAI on Web
   */
  private async signInWithOpenAIWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.OPENAI_CLIENT_ID;
      if (!clientId) {
        throw new Error('OpenAI Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/openai/callback`;
      const state = this.generateRandomState();
      
      const authUrl = `https://auth0.openai.com/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=openid profile email&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'openai-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open OpenAI authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'openai-auth');
      if (!authCode) {
        throw new Error('OpenAI authentication was cancelled');
      }

      const userInfo = await this.exchangeOpenAICodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
          userInfo.id,
          'openai',
          userInfo.email || userInfo.id
        );

        if (walletResult.success) {
          return {
            success: true,
            user: {
              id: userInfo.id,
              provider: 'openai',
              walletAddress: walletResult.walletAddress!,
              walletManaged: true,
              requiresPin: !walletResult.hasPin
            }
          };
        } else {
          throw new Error('Failed to create wallet for OpenAI user');
        }
      } else {
        throw new Error('Failed to get OpenAI user information');
      }
    } catch (error) {
      console.error('OpenAI web sign in error:', error);
      throw error;
    }
  }

  /**
   * Sign in with Anthropic
   */
  public async signInWithAnthropic(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithAnthropicWeb();
      } else {
        throw new Error('Anthropic mobile authentication not implemented');
      }
    } catch (error) {
      console.error('Anthropic sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Anthropic sign in failed'
      };
    }
  }

  /**
   * Sign in with Anthropic on Web
   */
  private async signInWithAnthropicWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.ANTHROPIC_CLIENT_ID;
      if (!clientId) {
        throw new Error('Anthropic Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/anthropic/callback`;
      const state = this.generateRandomState();
      
      const authUrl = `https://auth.anthropic.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=openid profile email&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'anthropic-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Anthropic authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'anthropic-auth');
      if (!authCode) {
        throw new Error('Anthropic authentication was cancelled');
      }

      const userInfo = await this.exchangeAnthropicCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
          userInfo.id,
          'anthropic',
          userInfo.email || userInfo.id
        );

        if (walletResult.success) {
          return {
            success: true,
            user: {
              id: userInfo.id,
              provider: 'anthropic',
              walletAddress: walletResult.walletAddress!,
              walletManaged: true,
              requiresPin: !walletResult.hasPin
            }
          };
        } else {
          throw new Error('Failed to create wallet for Anthropic user');
        }
      } else {
        throw new Error('Failed to get Anthropic user information');
      }
    } catch (error) {
      console.error('Anthropic web sign in error:', error);
      throw error;
    }
  }

  /**
   * Exchange Apple authorization code for user info
   */
  private async exchangeAppleCodeForUserInfo(code: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.APPLE_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.APPLE_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Apple credentials not configured');
      }

      const tokenResponse = await fetch('https://appleid.apple.com/auth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: code,
          grant_type: 'authorization_code',
          redirect_uri: `${window.location.origin}/auth/apple/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Apple authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      // Apple doesn't provide user info endpoint, so we use the ID token
      const idToken = tokenData.id_token;
      if (idToken) {
        // Decode JWT token (in production, use a proper JWT library)
        const payload = JSON.parse(atob(idToken.split('.')[1]));
        return {
          id: payload.sub,
          email: payload.email,
          name: payload.name
        };
      }

      return null;
    } catch (error) {
      console.error('Error exchanging Apple code:', error);
      throw error;
    }
  }

  /**
   * Exchange OpenAI authorization code for user info
   */
  private async exchangeOpenAICodeForUserInfo(code: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.OPENAI_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.OPENAI_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('OpenAI credentials not configured');
      }

      const tokenResponse = await fetch('https://auth0.openai.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: code,
          grant_type: 'authorization_code',
          redirect_uri: `${window.location.origin}/auth/openai/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange OpenAI authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.openai.com/v1/user', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get OpenAI user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging OpenAI code:', error);
      throw error;
    }
  }

  /**
   * Exchange Anthropic authorization code for user info
   */
  private async exchangeAnthropicCodeForUserInfo(code: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.ANTHROPIC_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.ANTHROPIC_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Anthropic credentials not configured');
      }

      const tokenResponse = await fetch('https://auth.anthropic.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: code,
          grant_type: 'authorization_code',
          redirect_uri: `${window.location.origin}/auth/anthropic/callback`
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Anthropic authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.anthropic.com/v1/user', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Anthropic user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Anthropic code:', error);
      throw error;
    }
  }

  /**
   * Sign in with Vimeo (Web)
   */
  private async signInWithVimeoWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.VIMEO_CLIENT_ID;
      if (!clientId) {
        throw new Error('Vimeo Client ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/vimeo/callback`;
      const scope = 'public private edit upload delete';
      const state = this.generateRandomState();
      
      const authUrl = `https://api.vimeo.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const popup = window.open(authUrl, 'vimeo-auth', 'width=500,height=600,scrollbars=yes,resizable=yes');
      if (!popup) {
        throw new Error('Failed to open Vimeo authentication window');
      }

      const authCode = await this.waitForPopupResult(popup, 'vimeo-auth');
      if (!authCode) {
        throw new Error('Vimeo authentication was cancelled');
      }

      const userInfo = await this.exchangeVimeoCodeForUserInfo(authCode);
      if (userInfo) {
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
          'vimeo',
          userInfo.uri,
          '1234' // Default PIN
        );

        return {
          success: true,
          user: {
            id: userInfo.uri,
            provider: 'vimeo',
            walletAddress: walletResult.credentials?.address || '',
            walletManaged: true,
            requiresPin: false
          }
        };
      } else {
        throw new Error('Failed to get Vimeo user information');
      }
    } catch (error) {
      console.error('Vimeo web sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Vimeo web sign in failed'
      };
    }
  }

  /**
   * Sign in with Vimeo (Mobile)
   */
  private async signInWithVimeoMobile(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.VIMEO_CLIENT_ID;
      if (!clientId) {
        throw new Error('Vimeo Client ID not configured');
      }

      const redirectUri = 'co.mining.app://redirect';
      const scope = 'public private edit upload delete';
      const state = this.generateRandomState();
      
      const authUrl = `https://api.vimeo.com/oauth/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const returnedState = url.searchParams.get('state');

        if (code && returnedState === state) {
          const userInfo = await this.exchangeVimeoCodeForUserInfo(code);
          if (userInfo) {
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
              'vimeo',
              userInfo.uri,
              '1234' // Default PIN
            );

            return {
              success: true,
              user: {
                id: userInfo.uri,
                provider: 'vimeo',
                walletAddress: walletResult.credentials?.address || '',
                walletManaged: true,
                requiresPin: false
              }
            };
          } else {
            throw new Error('Failed to get Vimeo user information');
          }
        } else {
          throw new Error('Invalid Vimeo authentication response');
        }
      } else {
        throw new Error('Vimeo authentication was cancelled');
      }
    } catch (error) {
      console.error('Vimeo mobile sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Vimeo mobile sign in failed'
      };
    }
  }

  /**
   * Exchange Vimeo authorization code for user info
   */
  private async exchangeVimeoCodeForUserInfo(code: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.VIMEO_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.VIMEO_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Vimeo credentials not configured');
      }

      const tokenResponse = await fetch('https://api.vimeo.com/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: Platform.OS === 'web' 
            ? `${window.location.origin}/auth/vimeo/callback`
            : 'co.mining.app://redirect'
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Vimeo authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.vimeo.com/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Vimeo user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Vimeo code:', error);
      throw error;
    }
  }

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
      const scope = 'basicProfile,publishPost';
      const state = this.generateRandomState();
      
      const authUrl = `https://medium.com/m/oauth/authorize?` +
        `client_id=${clientId}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}&` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const returnedState = url.searchParams.get('state');

        if (code && returnedState === state) {
          const userInfo = await this.exchangeMediumCodeForUserInfo(code);
          if (userInfo) {
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
              'medium',
              userInfo.data.id,
              '1234'
            );

            return {
              success: true,
              user: {
                id: userInfo.data.id,
                provider: 'medium',
                walletAddress: walletResult.credentials?.address || '',
                walletManaged: true,
                requiresPin: false,
                onboarderCredentials: walletResult.credentials
              }
            };
          } else {
            throw new Error('Failed to get Medium user information');
          }
        } else {
          throw new Error('Invalid Medium authentication response');
        }
      } else {
        throw new Error('Medium authentication was cancelled');
      }
    } catch (error) {
      console.error('Medium Web sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Medium web sign in failed'
      };
    }
  }

  private async signInWithMediumMobile(): Promise<OAuthResult> {
    try {
      // For mobile, use WebBrowser which works for both iOS and Android
      const redirectUri = 'co.mining.app://redirect';
      const clientId = Constants.expoConfig?.extra?.MEDIUM_CLIENT_ID;
      if (!clientId) {
        throw new Error('Medium Client ID not configured');
      }

      const scope = 'basicProfile,publishPost';
      const state = this.generateRandomState();
      
      const authUrl = `https://medium.com/m/oauth/authorize?` +
        `client_id=${clientId}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}&` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const returnedState = url.searchParams.get('state');

        if (code && returnedState === state) {
          const userInfo = await this.exchangeMediumCodeForUserInfo(code);
          if (userInfo) {
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
              'medium',
              userInfo.data.id,
              '1234'
            );

            return {
              success: true,
              user: {
                id: userInfo.data.id,
                provider: 'medium',
                walletAddress: walletResult.credentials?.address || '',
                walletManaged: true,
                requiresPin: false,
                onboarderCredentials: walletResult.credentials
              }
            };
          } else {
            throw new Error('Failed to get Medium user information');
          }
        } else {
          throw new Error('Invalid Medium authentication response');
        }
      } else {
        throw new Error('Medium authentication was cancelled');
      }
    } catch (error) {
      console.error('Medium mobile sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Medium mobile sign in failed'
      };
    }
  }

  private async exchangeMediumCodeForUserInfo(code: string): Promise<any> {
    try {
      const clientId = Constants.expoConfig?.extra?.MEDIUM_CLIENT_ID;
      const clientSecret = Constants.expoConfig?.extra?.MEDIUM_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        throw new Error('Medium credentials not configured');
      }

      const redirectUri = Platform.OS === 'web' 
        ? `${window.location.origin}/auth/medium/callback`
        : 'co.mining.app://redirect';

      const tokenResponse = await fetch('https://api.medium.com/v1/tokens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code: code,
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri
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
   * Sign in with Pinterest
   */
  async signInWithPinterest(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithPinterestWeb();
      } else {
        return await this.signInWithPinterestMobile();
      }
    } catch (error: any) {
      console.error('Pinterest Signin error:', error);
      return {
        success: false,
        error: error.message || 'Pinterest sign in failed'
      };
    }
  }

  private async signInWithPinterestWeb(): Promise<OAuthResult> {
    try {
      const clientId = Constants.expoConfig?.extra?.PINTEREST_APP_ID;
      if (!clientId) {
        throw new Error('Pinterest App ID not configured');
      }

      const redirectUri = `${window.location.origin}/auth/pinterest/callback`;
      const scope = 'boards:read,pins:read,pins:write';
      const state = this.generateRandomState();
      
      const authUrl = `https://www.pinterest.com/oauth/?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const returnedState = url.searchParams.get('state');

        if (code && returnedState === state) {
          const userInfo = await this.exchangePinterestCodeForUserInfo(code);
          if (userInfo) {
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
              'pinterest',
              userInfo.id,
              '1234'
            );

            return {
              success: true,
              user: {
                id: userInfo.id,
                provider: 'pinterest',
                walletAddress: walletResult.credentials?.address || '',
                walletManaged: true,
                requiresPin: false,
                onboarderCredentials: walletResult.credentials
              }
            };
          } else {
            throw new Error('Failed to get Pinterest user information');
          }
        } else {
          throw new Error('Invalid Pinterest authentication response');
        }
      } else {
        throw new Error('Pinterest authentication was cancelled');
      }
    } catch (error) {
      console.error('Pinterest Web sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Pinterest web sign in failed'
      };
    }
  }

  private async signInWithPinterestMobile(): Promise<OAuthResult> {
    try {
      const redirectUri = 'co.mining.app://redirect';
      const clientId = Constants.expoConfig?.extra?.PINTEREST_APP_ID;
      if (!clientId) {
        throw new Error('Pinterest App ID not configured');
      }

      const scope = 'boards:read,pins:read,pins:write';
      const state = this.generateRandomState();
      
      const authUrl = `https://www.pinterest.com/oauth/?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const returnedState = url.searchParams.get('state');

        if (code && returnedState === state) {
          const userInfo = await this.exchangePinterestCodeForUserInfo(code);
          if (userInfo) {
            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet(
              'pinterest',
              userInfo.id,
              '1234'
            );

            return {
              success: true,
              user: {
                id: userInfo.id,
                provider: 'pinterest',
                walletAddress: walletResult.credentials?.address || '',
                walletManaged: true,
                requiresPin: false,
                onboarderCredentials: walletResult.credentials
              }
            };
          } else {
            throw new Error('Failed to get Pinterest user information');
          }
        } else {
          throw new Error('Invalid Pinterest authentication response');
        }
      } else {
        throw new Error('Pinterest authentication was cancelled');
      }
    } catch (error) {
      console.error('Pinterest mobile sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Pinterest mobile sign in failed'
      };
    }
  }

  private async exchangePinterestCodeForUserInfo(code: string): Promise<any> {
    try {
      const appId = Constants.expoConfig?.extra?.PINTEREST_APP_ID;
      const appSecret = Constants.expoConfig?.extra?.PINTEREST_APP_SECRET;
      
      if (!appId || !appSecret) {
        throw new Error('Pinterest credentials not configured');
      }

      const redirectUri = Platform.OS === 'web' 
        ? `${window.location.origin}/auth/pinterest/callback`
        : 'co.mining.app://redirect';

      const tokenResponse = await fetch('https://api.pinterest.com/v5/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code: code,
          client_id: appId,
          client_secret: appSecret,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange Pinterest authorization code');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch('https://api.pinterest.com/v5/user_account', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get Pinterest user info');
      }

      return await userResponse.json();
    } catch (error) {
      console.error('Error exchanging Pinterest code:', error);
      throw error;
    }
  }

  /**
   * Meta Ecosystem - All use Facebook OAuth with different scopes
   */
  
  /**
   * Sign in with Instagram (via Facebook OAuth)
   */
  async signInWithInstagram(): Promise<OAuthResult> {
    try {
      // Instagram uses Facebook OAuth with Instagram-specific scopes
      // Fetch credentials from AWS via API Key Name/Value pairs
      const [clientId, redirectUri, clientSecret] = await Promise.all([
        this.awsCredentialsService.getCredential('FACEBOOK_APP_ID'),
        this.awsCredentialsService.getCredential('FACEBOOK_REDIRECT_URI'),
        this.awsCredentialsService.getCredential('FACEBOOK_APP_SECRET')
      ]);

      const facebookConfig = {
        clientId: clientId || 'your_facebook_app_id',
        redirectUri: redirectUri || 'your_redirect_uri',
        clientSecret: clientSecret || 'your_facebook_app_secret',
        scopes: [
          'email',
          'public_profile',
          'instagram_basic',
          'instagram_manage_comments',
          'instagram_manage_insights',
          'instagram_content_publish',
          'pages_show_list',
        ]
      };

      const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
        `client_id=${facebookConfig.clientId}&` +
        `redirect_uri=${encodeURIComponent(facebookConfig.redirectUri)}&` +
        `scope=${facebookConfig.scopes.join(',')}&` +
        `response_type=code&` +
        `state=${Date.now()}_instagram`;

      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        facebookConfig.redirectUri
      );

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (code) {
          const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: facebookConfig.clientId,
              client_secret: facebookConfig.clientSecret,
              redirect_uri: facebookConfig.redirectUri,
              code: code
            })
          });

          const tokenData = await tokenResponse.json();
          
          if (tokenData.access_token) {
            const profileResponse = await fetch(`https://graph.facebook.com/v18.0/me?fields=id,name,email,picture&access_token=${tokenData.access_token}`);
            const profile = await profileResponse.json();

            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('instagram', profile.id, '0000');
            
            if (!walletResult.success || !walletResult.credentials) {
              return {
                success: false,
                error: walletResult.error || 'Failed to create wallet'
              };
            }

            const oauthUser: OAuthUser = {
              id: profile.id,
              provider: 'instagram',
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: true,
              onboarderCredentials: walletResult.credentials
            };

            // Award Quality Points for OAuth connection
            await this.awardQPForOAuthConnection(profile.id, 'instagram');

            return {
              success: true,
              user: oauthUser
            };
          }
        }
      }

      return { success: false, error: 'Instagram authentication failed' };
    } catch (error) {
      console.error('Instagram OAuth error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Instagram authentication failed' 
      };
    }
  }

  /**
   * Sign in with Threads (via Facebook OAuth)
   */
  async signInWithThreads(): Promise<OAuthResult> {
    // Threads uses same Facebook OAuth as Instagram
    return await this.signInWithInstagram();
  }

  /**
   * Sign in with Messenger (via Facebook OAuth)
   */
  async signInWithMessenger(): Promise<OAuthResult> {
    try {
      // Fetch credentials from AWS via API Key Name/Value pairs
      const [clientId, redirectUri, clientSecret] = await Promise.all([
        this.awsCredentialsService.getCredential('FACEBOOK_APP_ID'),
        this.awsCredentialsService.getCredential('FACEBOOK_REDIRECT_URI'),
        this.awsCredentialsService.getCredential('FACEBOOK_APP_SECRET')
      ]);

      const facebookConfig = {
        clientId: clientId || 'your_facebook_app_id',
        redirectUri: redirectUri || 'your_redirect_uri',
        clientSecret: clientSecret || 'your_facebook_app_secret',
        scopes: [
          'email',
          'public_profile',
          'pages_messaging',
          'pages_messaging_subscriptions',
          'pages_show_list',
        ]
      };

      const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
        `client_id=${facebookConfig.clientId}&` +
        `redirect_uri=${encodeURIComponent(facebookConfig.redirectUri)}&` +
        `scope=${facebookConfig.scopes.join(',')}&` +
        `response_type=code&` +
        `state=${Date.now()}_messenger`;

      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        facebookConfig.redirectUri
      );

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (code) {
          const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: facebookConfig.clientId,
              client_secret: facebookConfig.clientSecret,
              redirect_uri: facebookConfig.redirectUri,
              code: code
            })
          });

          const tokenData = await tokenResponse.json();
          
          if (tokenData.access_token) {
            const profileResponse = await fetch(`https://graph.facebook.com/v18.0/me?fields=id,name,email,picture&access_token=${tokenData.access_token}`);
            const profile = await profileResponse.json();

            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('messenger', profile.id, '0000');
            
            if (!walletResult.success || !walletResult.credentials) {
              return {
                success: false,
                error: walletResult.error || 'Failed to create wallet'
              };
            }

            const oauthUser: OAuthUser = {
              id: profile.id,
              provider: 'messenger',
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: true,
              onboarderCredentials: walletResult.credentials
            };

            // Award Quality Points for OAuth connection
            await this.awardQPForOAuthConnection(profile.id, 'messenger');

            return {
              success: true,
              user: oauthUser
            };
          }
        }
      }

      return { success: false, error: 'Messenger authentication failed' };
    } catch (error) {
      console.error('Messenger OAuth error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Messenger authentication failed' 
      };
    }
  }

  /**
   * Sign in with WhatsApp (via Facebook OAuth + Business API)
   */
  async signInWithWhatsApp(): Promise<OAuthResult> {
    try {
      // WhatsApp uses Facebook OAuth for account linking, but Business API for messaging
      // Fetch credentials from AWS via API Key Name/Value pairs
      const [clientId, redirectUri, clientSecret] = await Promise.all([
        this.awsCredentialsService.getCredential('FACEBOOK_APP_ID'),
        this.awsCredentialsService.getCredential('FACEBOOK_REDIRECT_URI'),
        this.awsCredentialsService.getCredential('FACEBOOK_APP_SECRET')
      ]);

      const facebookConfig = {
        clientId: clientId || 'your_facebook_app_id',
        redirectUri: redirectUri || 'your_redirect_uri',
        clientSecret: clientSecret || 'your_facebook_app_secret',
        scopes: [
          'email',
          'public_profile',
          'whatsapp_business_management',
          'whatsapp_business_messaging',
          'business_management',
        ]
      };

      const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
        `client_id=${facebookConfig.clientId}&` +
        `redirect_uri=${encodeURIComponent(facebookConfig.redirectUri)}&` +
        `scope=${facebookConfig.scopes.join(',')}&` +
        `response_type=code&` +
        `state=${Date.now()}_whatsapp`;

      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        facebookConfig.redirectUri
      );

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (code) {
          const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: facebookConfig.clientId,
              client_secret: facebookConfig.clientSecret,
              redirect_uri: facebookConfig.redirectUri,
              code: code
            })
          });

          const tokenData = await tokenResponse.json();
          
          if (tokenData.access_token) {
            const profileResponse = await fetch(`https://graph.facebook.com/v18.0/me?fields=id,name,email,picture&access_token=${tokenData.access_token}`);
            const profile = await profileResponse.json();

            const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('whatsapp', profile.id, '0000');
            
            if (!walletResult.success || !walletResult.credentials) {
              return {
                success: false,
                error: walletResult.error || 'Failed to create wallet'
              };
            }

            const oauthUser: OAuthUser = {
              id: profile.id,
              provider: 'whatsapp',
              walletAddress: walletResult.credentials.address,
              walletManaged: true,
              requiresPin: true,
              onboarderCredentials: walletResult.credentials
            };

            // Award Quality Points for OAuth connection
            await this.awardQPForOAuthConnection(profile.id, 'whatsapp');

            return {
              success: true,
              user: oauthUser
            };
          }
        }
      }

      return { success: false, error: 'WhatsApp authentication failed' };
    } catch (error) {
      console.error('WhatsApp OAuth error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'WhatsApp authentication failed' 
      };
    }
  }

  /**
   * Browser OAuth Methods - Route to parent providers
   */
  
  /**
   * Sign in with Bing (uses Microsoft OAuth)
   */
  async signInWithBing(): Promise<OAuthResult> {
    // Bing uses Microsoft OAuth
    return await this.signInWithMicrosoft();
  }

  /**
   * Sign in with Edge (uses Microsoft OAuth)
   */
  async signInWithEdge(): Promise<OAuthResult> {
    // Edge uses Microsoft OAuth
    return await this.signInWithMicrosoft();
  }

  /**
   * Sign in with Chrome (uses Google OAuth)
   */
  async signInWithChrome(): Promise<OAuthResult> {
    // Chrome uses Google OAuth
    return await this.signInWithGoogle();
  }

  /**
   * Sign in with Safari (uses Apple OAuth, Apple devices only)
   */
  async signInWithSafari(): Promise<OAuthResult> {
    // Safari uses Apple OAuth (or create wallet if no Apple OAuth available)
    try {
      if (Platform.OS === 'ios' || Platform.OS === 'macos') {
        // Use Apple Sign In if available
        return await this.signInWithApple();
      } else {
        // On non-Apple devices, just create wallet (Safari not available)
        return await this.signInWithCreateWallet();
      }
    } catch (error) {
      // Fallback to create wallet
      return await this.signInWithCreateWallet();
    }
  }

  /**
   * Sign in with Firefox (preference-only, no OAuth needed)
   */
  async signInWithFirefox(): Promise<OAuthResult> {
    // Firefox doesn't require OAuth - just create wallet
    return await this.signInWithCreateWallet();
  }

  /**
   * Sign in with Brave (preference-only, no OAuth needed)
   */
  async signInWithBrave(): Promise<OAuthResult> {
    // Brave doesn't require OAuth - just create wallet
    return await this.signInWithCreateWallet();
  }

  /**
   * Sign in with Opera (preference-only, no OAuth needed)
   */
  async signInWithOpera(): Promise<OAuthResult> {
    // Opera doesn't require OAuth - just create wallet
    return await this.signInWithCreateWallet();
  }

  /**
   * Sign in with Vivaldi (preference-only, no OAuth needed)
   */
  async signInWithVivaldi(): Promise<OAuthResult> {
    // Vivaldi doesn't require OAuth - just create wallet
    return await this.signInWithCreateWallet();
  }

  /**
   * Google Ecosystem Brands - Route to Google OAuth
   */
  
  async signInWithGmail(): Promise<OAuthResult> {
    return await this.signInWithGoogle();
  }

  async signInWithGoogleDrive(): Promise<OAuthResult> {
    return await this.signInWithGoogle();
  }

  async signInWithYouTube(): Promise<OAuthResult> {
    return await this.signInWithGoogle();
  }

  async signInWithGoogleMaps(): Promise<OAuthResult> {
    return await this.signInWithGoogle();
  }

  async signInWithGoogleHome(): Promise<OAuthResult> {
    return await this.signInWithGoogle();
  }

  async signInWithGoogleCalendar(): Promise<OAuthResult> {
    return await this.signInWithGoogle();
  }

  async signInWithGemini(): Promise<OAuthResult> {
    return await this.signInWithGoogle();
  }

  /**
   * Microsoft Ecosystem Brands - Route to Microsoft OAuth
   */
  
  async signInWithOutlook(): Promise<OAuthResult> {
    return await this.signInWithMicrosoft();
  }

  async signInWithOneDrive(): Promise<OAuthResult> {
    return await this.signInWithMicrosoft();
  }

  async signInWithCopilot(): Promise<OAuthResult> {
    return await this.signInWithMicrosoft();
  }

  async signInWithAzureOpenAI(): Promise<OAuthResult> {
    return await this.signInWithMicrosoft();
  }

  async signInWithBingAI(): Promise<OAuthResult> {
    return await this.signInWithMicrosoft();
  }

  /**
   * Apple Ecosystem Brands - Route to Apple OAuth
   */
  
  async signInWithAppleMail(): Promise<OAuthResult> {
    return await this.signInWithApple();
  }

  async signInWithiCloud(): Promise<OAuthResult> {
    return await this.signInWithApple();
  }

  async signInWithAppleMaps(): Promise<OAuthResult> {
    return await this.signInWithApple();
  }

  async signInWithAppleCalendar(): Promise<OAuthResult> {
    return await this.signInWithApple();
  }

  async signInWithHomeKit(): Promise<OAuthResult> {
    return await this.signInWithApple();
  }

  /**
   * Trading Platforms - Most use API keys, but some support OAuth
   */
  
  async signInWithEToro(): Promise<OAuthResult> {
    // eToro uses API keys, but can create wallet
    return await this.signInWithCreateWallet();
  }

  async signInWithPlus500(): Promise<OAuthResult> {
    // Plus500 uses API keys
    return await this.signInWithCreateWallet();
  }

  async signInWithIG(): Promise<OAuthResult> {
    // IG uses API keys
    return await this.signInWithCreateWallet();
  }

  async signInWithInteractiveBrokers(): Promise<OAuthResult> {
    // Interactive Brokers uses API keys
    return await this.signInWithCreateWallet();
  }

  async signInWithTDAmeritrade(): Promise<OAuthResult> {
    // TD Ameritrade (now Charles Schwab) - can use OAuth if available
    return await this.signInWithCreateWallet();
  }

  async signInWithCharlesSchwab(): Promise<OAuthResult> {
    // Charles Schwab - can use OAuth if available
    return await this.signInWithCreateWallet();
  }

  async signInWithFidelity(): Promise<OAuthResult> {
    // Fidelity - can use OAuth if available
    return await this.signInWithCreateWallet();
  }

  async signInWithETrade(): Promise<OAuthResult> {
    // E*TRADE - can use OAuth if available
    return await this.signInWithCreateWallet();
  }

  /**
   * Sign in with Cursor (AI-powered code editor - routes to Google OAuth)
   */
  async signInWithCursor(): Promise<OAuthResult> {
    // Cursor uses Google OAuth for authentication
    return await this.signInWithGoogle();
  }

  /**
   * Airlines - Most use referrals, not OAuth (like Tesla)
   */
  async signInWithUnitedAirlines(): Promise<OAuthResult> {
    // United - referral only, create wallet
    return await this.signInWithCreateWallet();
  }

  async signInWithAmericanAirlines(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  async signInWithDelta(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  async signInWithSouthwest(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  async signInWithBritishAirways(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  async signInWithLufthansa(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  async signInWithAirFranceKLM(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  async signInWithEmirates(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  async signInWithSingaporeAirlines(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  async signInWithQantas(): Promise<OAuthResult> {
    return await this.signInWithCreateWallet();
  }

  /**
   * VPN Providers - Trophy Burn System
   */
  async signInWithNordVPN(): Promise<OAuthResult> {
    // NordVPN - referral system, trophy burn
    return await this.signInWithCreateWallet();
  }

  async signInWithExpressVPN(): Promise<OAuthResult> {
    // ExpressVPN - referral system, trophy burn
    return await this.signInWithCreateWallet();
  }

  async signInWithProtonVPN(): Promise<OAuthResult> {
    // ProtonVPN - OAuth flow (no email storage)
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithProtonVPNWeb();
      } else {
        return await this.signInWithProtonVPNMobile();
      }
    } catch (error: any) {
      console.error('ProtonVPN Signin error:', error);
      return {
        success: false,
        error: error.message || 'ProtonVPN sign in failed'
      };
    }
  }

  /**
   * Sign in with ProtonVPN on Web platform
   */
  private async signInWithProtonVPNWeb(): Promise<OAuthResult> {
    try {
      const clientId = await this.awsCredentialsService.getCredential('PROTON_CLIENT_ID') || 
                     Constants.expoConfig?.extra?.PROTON_CLIENT_ID;
      
      if (!clientId) {
        return {
          success: false,
          error: 'ProtonVPN Client ID not configured'
        };
      }

      // Proton OAuth 2.0 flow
      const redirectUri = `${window.location.origin}/auth/protonvpn/callback`;
      const scope = 'vpn:read';
      const state = this.generateRandomState();
      
      const authUrl = `https://account.proton.me/oauth/authorize?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${state}`;

      // Open popup window
      const popup = window.open(
        authUrl,
        'protonvpn-auth',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      if (!popup) {
        throw new Error('Failed to open ProtonVPN authentication window');
      }

      // Wait for popup to close or return authorization code
      const authCode = await this.waitForPopupResult(popup, 'protonvpn-auth');
      
      if (!authCode) {
        throw new Error('ProtonVPN authentication was cancelled');
      }

      // Exchange authorization code for user info
      const userInfo = await this.exchangeProtonVPNCodeForUserInfo(authCode);

      if (userInfo) {
        // Generate or retrieve Onboarder Wallet
        const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('protonvpn', userInfo.id, '0000');
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.id,
          provider: 'protonvpn',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
          requiresPin: true,
          onboarderCredentials: walletResult.credentials
        };

        // Award Quality Points for OAuth connection
        await this.awardQPForOAuthConnection(userInfo.id, 'protonvpn');

        return {
          success: true,
          user: oauthUser
        };
      }

      return {
        success: false,
        error: 'Failed to get user information from ProtonVPN'
      };
    } catch (error: any) {
      console.error('ProtonVPN Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'ProtonVPN web sign in failed'
      };
    }
  }

  /**
   * Sign in with ProtonVPN on Mobile platform
   */
  private async signInWithProtonVPNMobile(): Promise<OAuthResult> {
    try {
      const clientId = await this.awsCredentialsService.getCredential('PROTON_CLIENT_ID') || 
                     Constants.expoConfig?.extra?.PROTON_CLIENT_ID;
      
      if (!clientId) {
        return {
          success: false,
          error: 'ProtonVPN Client ID not configured'
        };
      }

      // Proton OAuth 2.0 flow for mobile
      const redirectUri = 'co.mining.app://auth/protonvpn/callback';
      const scope = 'vpn:read';
      const authUrl = `https://account.proton.me/oauth/authorize?` +
        `client_id=${clientId}&` +
        `response_type=code&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${Date.now()}`;

      // Open Proton OAuth in browser
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (!code) {
          return {
            success: false,
            error: 'No authorization code received'
          };
        }

        try {
          // Exchange code for user info
          const userInfo = await this.exchangeProtonVPNCodeForUserInfo(code);

          if (!userInfo) {
            return {
              success: false,
              error: 'Failed to get user information from ProtonVPN'
            };
          }

          // Generate or retrieve Onboarder Wallet
          const walletResult = await this.onboarderService.getOrCreateOnboarderWallet('protonvpn', userInfo.id, '0000');
          
          if (!walletResult.success || !walletResult.credentials) {
            return {
              success: false,
              error: walletResult.error || 'Failed to create wallet'
            };
          }

          const oauthUser: OAuthUser = {
            id: userInfo.id,
            provider: 'protonvpn',
            walletAddress: walletResult.credentials.address,
            walletManaged: true,
            requiresPin: true,
            onboarderCredentials: walletResult.credentials
          };

          // Award Quality Points for OAuth connection
          await this.awardQPForOAuthConnection(userInfo.id, 'protonvpn');

          return {
            success: true,
            user: oauthUser
          };
        } catch (error: any) {
          return {
            success: false,
            error: error.message || 'Token exchange failed'
          };
        }
      }

      return {
        success: false,
        error: 'ProtonVPN authentication was cancelled'
      };
    } catch (error: any) {
      console.error('ProtonVPN Mobile Signin error:', error);
      return {
        success: false,
        error: error.message || 'ProtonVPN mobile sign in failed'
      };
    }
  }

  /**
   * Exchange ProtonVPN authorization code for user info
   */
  private async exchangeProtonVPNCodeForUserInfo(authCode: string): Promise<any> {
    try {
      const clientId = await this.awsCredentialsService.getCredential('PROTON_CLIENT_ID') || 
                     Constants.expoConfig?.extra?.PROTON_CLIENT_ID;
      const clientSecret = await this.awsCredentialsService.getCredential('PROTON_CLIENT_SECRET') || 
                          Constants.expoConfig?.extra?.PROTON_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        throw new Error('ProtonVPN credentials not configured');
      }

      // Exchange code for access token
      const tokenResponse = await fetch('https://account.proton.me/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          code: authCode,
          redirect_uri: Platform.OS === 'web' 
            ? `${window.location.origin}/auth/protonvpn/callback`
            : 'co.mining.app://auth/protonvpn/callback'
        })
      });

      const tokenData = await tokenResponse.json();
      
      if (tokenData.error) {
        throw new Error(tokenData.error_description || 'Token exchange failed');
      }

      if (!tokenData.access_token) {
        throw new Error('No access token received');
      }

      // Get user info from Proton API
      const userResponse = await fetch('https://account.proton.me/api/users', {
        headers: { 
          'Authorization': `Bearer ${tokenData.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!userResponse.ok) {
        throw new Error('Failed to get user information');
      }

      const userData = await userResponse.json();
      
      // Proton returns user data in a specific format
      // Extract user ID (Proton uses User ID, not email - we don't store email)
      return {
        id: userData.User?.ID || userData.UserID || `proton_${Date.now()}`,
        // No email stored - OAuth only
      };
    } catch (error: any) {
      console.error('Error exchanging ProtonVPN code:', error);
      throw error;
    }
  }

  async signInWithSurfshark(): Promise<OAuthResult> {
    // Surfshark - referral system, trophy burn (API key based)
    return await this.signInWithCreateWallet();
  }

  async signInWithMullvad(): Promise<OAuthResult> {
    // Mullvad - API key based (not OAuth)
    return await this.signInWithCreateWallet();
  }

  async signInWithCyberghost(): Promise<OAuthResult> {
    // Cyberghost - API key based (not OAuth)
    return await this.signInWithCreateWallet();
  }

  /**
   * Supermarkets - Track Points (Not Mint, Like Bank Balances)
   */
  async signInWithTesco(): Promise<OAuthResult> {
    // Tesco Clubcard - track points in app (not mint)
    return await this.signInWithCreateWallet();
  }

  async signInWithSainsburys(): Promise<OAuthResult> {
    // Nectar points - track points in app (not mint)
    return await this.signInWithCreateWallet();
  }

  async signInWithASDA(): Promise<OAuthResult> {
    // ASDA Rewards - track points in app (not mint)
    return await this.signInWithCreateWallet();
  }

  async signInWithMorrisons(): Promise<OAuthResult> {
    // Morrisons uses Apple OAuth - check if user has Apple connected
    try {
      const appleUser = await this.getOAuthUser('apple');
      
      if (appleUser) {
        // Use existing Apple OAuth to connect Morrisons
        // Morrisons can access user's email via Apple OAuth
        return await this.signInWithApple();
      } else {
        // Prompt user to connect Apple first
        return {
          success: false,
          error: 'Please connect Apple first to use Morrisons. Morrisons uses Apple OAuth for authentication.',
          requiresApple: true,
        };
      }
    } catch (error) {
      return await this.signInWithCreateWallet();
    }
  }

  async signInWithWaitrose(): Promise<OAuthResult> {
    // myWaitrose - track points in app (not mint)
    return await this.signInWithCreateWallet();
  }

  /**
   * Track referral for OAuth login/signup
   */
  private async trackOAuthReferral(provider: string, userId: string): Promise<void> {
    try {
      const ReferralRedirectService = require('./ReferralRedirectService').default;
      const referralService = ReferralRedirectService.getInstance();
      const referralLink = referralService.getReferralLink(provider);
      
      if (referralLink && referralLink.affiliateCode) {
        // Track referral in database
        try {
          const { generateClient } = require('aws-amplify/data');
          const type = require('../../amplify/data/resource').type;
          const client = generateClient({ data: type });
          
          await client.models.ProviderReferral.create({
            userId,
            providerId: provider,
            referralCode: referralLink.affiliateCode,
            signedUpAt: new Date().toISOString(),
          });
        } catch (dbError) {
          // ProviderReferral model might not exist yet - log but don't fail
          console.log('Referral tracking (OAuth login):', {
            provider,
            userId,
            referralCode: referralLink.affiliateCode
          });
        }
      }
    } catch (error) {
      // Non-critical - referral tracking shouldn't break OAuth flow
      console.error('Error in trackOAuthReferral:', error);
    }
  }
}
