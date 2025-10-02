import { Platform } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { AppleAuthentication, AppleAuthenticationCredential } from 'expo-apple-authentication';
import Constants from 'expo-constants';
import OAuthWalletService, { OAuthWalletCredentials } from './OAuthWalletService';

export interface OAuthUser {
  id: string;
  email: string;
  name: string;
  provider: 'google' | 'apple';
  walletAddress: string;
  walletManaged: boolean;
  requiresBackup?: boolean;
  walletCredentials?: OAuthWalletCredentials;
}

export interface OAuthResult {
  success: boolean;
  user?: OAuthUser;
  error?: string;
}

export default class OAuthService {
  private static instance: OAuthService;
  private walletService: OAuthWalletService;

  private constructor() {
    this.initializeGoogleSignin();
    this.walletService = OAuthWalletService.getInstance();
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
        androidClientId: Constants.expoConfig?.extra?.GOOGLE_CLIENT_ID,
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
   * Sign in with Google on Web platform
   */
  private async signInWithGoogleWeb(): Promise<OAuthResult> {
    try {
      // For web, we'll use a mock implementation for now
      // In a real app, you would integrate with Google Identity Services
      const mockUser = {
        id: 'web_user_' + Date.now(),
        email: 'user@example.com',
        name: 'Web User'
      };

      // Generate or retrieve OAuth wallet
      const walletResult = await this.walletService.generateOAuthWallet('google', mockUser.id);
      
      if (!walletResult.success || !walletResult.credentials) {
        return {
          success: false,
          error: walletResult.error || 'Failed to create wallet'
        };
      }

      const oauthUser: OAuthUser = {
        id: mockUser.id,
        email: mockUser.email,
        name: mockUser.name,
        provider: 'google',
        walletAddress: walletResult.credentials.address,
        walletManaged: true,
        requiresBackup: walletResult.requiresBackup || false,
        walletCredentials: walletResult.credentials
      };

      return {
        success: true,
        user: oauthUser
      };
    } catch (error: any) {
      console.error('Google Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Google web sign in failed'
      };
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
      
      if (userInfo.user) {
        // Generate or retrieve OAuth wallet
        const walletResult = await this.walletService.generateOAuthWallet('google', userInfo.user.id);
        
        if (!walletResult.success || !walletResult.credentials) {
          return {
            success: false,
            error: walletResult.error || 'Failed to create wallet'
          };
        }

        const oauthUser: OAuthUser = {
          id: userInfo.user.id,
          email: userInfo.user.email,
          name: userInfo.user.name || userInfo.user.email,
          provider: 'google',
          walletAddress: walletResult.credentials.address,
          walletManaged: true,
          requiresBackup: walletResult.requiresBackup || false,
          walletCredentials: walletResult.credentials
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
   * Sign in with Apple
   */
  async signInWithApple(): Promise<OAuthResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.signInWithAppleWeb();
      } else {
        return await this.signInWithAppleMobile();
      }
    } catch (error: any) {
      console.error('Apple Signin error:', error);
      return {
        success: false,
        error: error.message || 'Apple sign in failed'
      };
    }
  }

  /**
   * Sign in with Apple on Web platform
   */
  private async signInWithAppleWeb(): Promise<OAuthResult> {
    try {
      // For web, we'll use a mock implementation for now
      // In a real app, you would integrate with Apple's web authentication
      const mockUser = {
        id: 'web_apple_user_' + Date.now(),
        email: 'user@privaterelay.appleid.com',
        name: 'Apple Web User'
      };

      // Generate or retrieve OAuth wallet
      const walletResult = await this.walletService.generateOAuthWallet('apple', mockUser.id);
      
      if (!walletResult.success || !walletResult.credentials) {
        return {
          success: false,
          error: walletResult.error || 'Failed to create wallet'
        };
      }

      const oauthUser: OAuthUser = {
        id: mockUser.id,
        email: mockUser.email,
        name: mockUser.name,
        provider: 'apple',
        walletAddress: walletResult.credentials.address,
        walletManaged: true,
        requiresBackup: walletResult.requiresBackup || false,
        walletCredentials: walletResult.credentials
      };

      return {
        success: true,
        user: oauthUser
      };
    } catch (error: any) {
      console.error('Apple Web Signin error:', error);
      return {
        success: false,
        error: error.message || 'Apple web sign in failed'
      };
    }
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
        // Generate or retrieve OAuth wallet
        const walletResult = await this.walletService.generateOAuthWallet('apple', credential.user);
        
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
          requiresBackup: walletResult.requiresBackup || false,
          walletCredentials: walletResult.credentials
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
      const isSignedIn = await GoogleSignin.isSignedIn();
      if (isSignedIn) {
        const userInfo = await GoogleSignin.getCurrentUser();
        if (userInfo?.user) {
          // Get existing wallet credentials
          const walletCredentials = await this.walletService.getOAuthWallet('google', userInfo.user.id);
          
          return {
            id: userInfo.user.id,
            email: userInfo.user.email,
            name: userInfo.user.name || userInfo.user.email,
            provider: 'google',
            walletAddress: walletCredentials?.address || '',
            walletManaged: true,
            requiresBackup: walletCredentials ? !walletCredentials.backedUp : false,
            walletCredentials: walletCredentials || undefined
          };
        }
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
   * Mark OAuth wallet as backed up
   */
  async markWalletAsBackedUp(provider: 'google' | 'apple', providerId: string): Promise<boolean> {
    try {
      return await this.walletService.markWalletAsBackedUp(provider, providerId);
    } catch (error) {
      console.error('Error marking wallet as backed up:', error);
      return false;
    }
  }
}
