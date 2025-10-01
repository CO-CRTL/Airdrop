import { Platform } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { AppleAuthentication, AppleAuthenticationCredential } from 'expo-apple-authentication';
import Constants from 'expo-constants';

export interface OAuthUser {
  id: string;
  email: string;
  name: string;
  provider: 'google' | 'apple';
  walletAddress: string;
  walletManaged: boolean;
}

export interface OAuthResult {
  success: boolean;
  user?: OAuthUser;
  error?: string;
}

export default class OAuthService {
  private static instance: OAuthService;

  private constructor() {
    this.initializeGoogleSignin();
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
      // Check if Google Play Services are available
      await GoogleSignin.hasPlayServices();
      
      // Sign in
      const userInfo = await GoogleSignin.signIn();
      
      if (userInfo.user) {
        // Generate magic wallet address
        const walletAddress = this.generateMagicWalletAddress();
        
        const oauthUser: OAuthUser = {
          id: userInfo.user.id,
          email: userInfo.user.email,
          name: userInfo.user.name || userInfo.user.email,
          provider: 'google',
          walletAddress,
          walletManaged: true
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
      console.error('Google Signin error:', error);
      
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
          error: error.message || 'Google sign in failed'
        };
      }
    }
  }

  /**
   * Sign in with Apple
   */
  async signInWithApple(): Promise<OAuthResult> {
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
        // Generate magic wallet address
        const walletAddress = this.generateMagicWalletAddress();
        
        const oauthUser: OAuthUser = {
          id: credential.user,
          email: credential.email || `${credential.user}@privaterelay.appleid.com`,
          name: credential.fullName ? 
            `${credential.fullName.givenName || ''} ${credential.fullName.familyName || ''}`.trim() :
            credential.email || credential.user,
          provider: 'apple',
          walletAddress,
          walletManaged: true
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
      console.error('Apple Signin error:', error);
      
      if (error.code === 'ERR_CANCELED') {
        return {
          success: false,
          error: 'Sign in was cancelled'
        };
      } else {
        return {
          success: false,
          error: error.message || 'Apple sign in failed'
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
   * Generate a magic wallet address for OAuth users
   */
  private generateMagicWalletAddress(): string {
    // Generate a Cardano address format
    const prefix = 'addr1';
    const randomPart = Math.random().toString(36).substr(2, 50);
    return `${prefix}${randomPart}`;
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
          return {
            id: userInfo.user.id,
            email: userInfo.user.email,
            name: userInfo.user.name || userInfo.user.email,
            provider: 'google',
            walletAddress: this.generateMagicWalletAddress(),
            walletManaged: true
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
}

export default OAuthService;
