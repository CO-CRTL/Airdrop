import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { client } from '../aws-config';

export interface RobinhoodUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: string;
  isConnected: boolean;
}

export interface RobinhoodAuthResult {
  success: boolean;
  user?: RobinhoodUser;
  error?: string;
}

export interface RobinhoodTokenData {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

export default class RobinhoodAuthService {
  private static instance: RobinhoodAuthService;
  // IMPORTANT: This is a demo implementation. For production use:
  // 1. Register with Robinhood for official API access
  // 2. Implement proper OAuth 2.0 flow with official endpoints
  // 3. Add proper error handling and rate limiting
  // 4. Ensure compliance with Robinhood's Terms of Service
  private readonly CLIENT_ID = 'demo_client_id'; // Demo only - not for production
  private readonly CLIENT_SECRET = 'demo_client_secret'; // Demo only - not for production
  private readonly REDIRECT_URI = 'your_app_scheme://robinhood-callback';
  private readonly BASE_URL = 'https://api.robinhood.com';
  private readonly AUTH_URL = 'https://api.robinhood.com/oauth2/authorize';
  private readonly TOKEN_URL = 'https://api.robinhood.com/oauth2/token';

  private constructor() {}

  public static getInstance(): RobinhoodAuthService {
    if (!RobinhoodAuthService.instance) {
      RobinhoodAuthService.instance = new RobinhoodAuthService();
    }
    return RobinhoodAuthService.instance;
  }

  /**
   * Generate OAuth authorization URL
   */
  public getAuthorizationUrl(): string {
    const params = new URLSearchParams({
      client_id: this.CLIENT_ID,
      response_type: 'code',
      redirect_uri: this.REDIRECT_URI,
      scope: 'read',
      state: this.generateState()
    });

    return `${this.AUTH_URL}?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  public async exchangeCodeForToken(code: string, state: string): Promise<RobinhoodAuthResult> {
    try {
      // Verify state parameter for security
      if (!this.verifyState(state)) {
        return {
          success: false,
          error: 'Invalid state parameter'
        };
      }

      const tokenResponse = await fetch(this.TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
          code: code,
          redirect_uri: this.REDIRECT_URI,
        }),
      });

      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.json();
        return {
          success: false,
          error: errorData.error_description || 'Failed to exchange code for token'
        };
      }

      const tokenData: RobinhoodTokenData = await tokenResponse.json();
      
      // Get user profile information
      const userResponse = await fetch(`${this.BASE_URL}/user/`, {
        headers: {
          'Authorization': `Bearer ${tokenData.access_token}`,
        },
      });

      if (!userResponse.ok) {
        return {
          success: false,
          error: 'Failed to fetch user profile'
        };
      }

      const userData = await userResponse.json();
      
      const robinhoodUser: RobinhoodUser = {
        id: userData.id,
        username: userData.username,
        email: userData.email,
        firstName: userData.first_name,
        lastName: userData.last_name,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        tokenExpiresAt: new Date(Date.now() + tokenData.expires_in * 1000).toISOString(),
        isConnected: true
      };

      // Store tokens securely
      await this.storeTokens(robinhoodUser);
      
      // Store user data in database
      await this.storeUserInDatabase(robinhoodUser);

      return {
        success: true,
        user: robinhoodUser
      };

    } catch (error) {
      console.error('Error exchanging code for token:', error);
      return {
        success: false,
        error: 'Network error during authentication'
      };
    }
  }

  /**
   * Refresh access token using refresh token
   */
  public async refreshAccessToken(): Promise<RobinhoodAuthResult> {
    try {
      const storedUser = await this.getStoredUser();
      if (!storedUser || !storedUser.refreshToken) {
        return {
          success: false,
          error: 'No refresh token available'
        };
      }

      const tokenResponse = await fetch(this.TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
          refresh_token: storedUser.refreshToken,
        }),
      });

      if (!tokenResponse.ok) {
        return {
          success: false,
          error: 'Failed to refresh token'
        };
      }

      const tokenData: RobinhoodTokenData = await tokenResponse.json();
      
      const updatedUser: RobinhoodUser = {
        ...storedUser,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        tokenExpiresAt: new Date(Date.now() + tokenData.expires_in * 1000).toISOString(),
      };

      await this.storeTokens(updatedUser);
      await this.updateUserInDatabase(updatedUser);

      return {
        success: true,
        user: updatedUser
      };

    } catch (error) {
      console.error('Error refreshing token:', error);
      return {
        success: false,
        error: 'Network error during token refresh'
      };
    }
  }

  /**
   * Get stored user data
   */
  public async getStoredUser(): Promise<RobinhoodUser | null> {
    try {
      const userData = await AsyncStorage.getItem('robinhood_user');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting stored user:', error);
      return null;
    }
  }

  /**
   * Check if user is connected and token is valid
   */
  public async isConnected(): Promise<boolean> {
    try {
      const user = await this.getStoredUser();
      if (!user || !user.isConnected) {
        return false;
      }

      // Check if token is expired
      const now = new Date();
      const expiresAt = new Date(user.tokenExpiresAt);
      
      if (now >= expiresAt) {
        // Try to refresh token
        const refreshResult = await this.refreshAccessToken();
        return refreshResult.success;
      }

      return true;
    } catch (error) {
      console.error('Error checking connection status:', error);
      return false;
    }
  }

  /**
   * Disconnect user and clear stored data
   */
  public async disconnect(): Promise<void> {
    try {
      await AsyncStorage.removeItem('robinhood_user');
      await AsyncStorage.removeItem('robinhood_tokens');
      
      // Update database to mark user as disconnected
      const user = await this.getStoredUser();
      if (user) {
        await this.updateUserInDatabase({
          ...user,
          isConnected: false
        });
      }
    } catch (error) {
      console.error('Error disconnecting user:', error);
    }
  }

  /**
   * Get valid access token (refresh if needed)
   */
  public async getValidAccessToken(): Promise<string | null> {
    try {
      const isConnected = await this.isConnected();
      if (!isConnected) {
        return null;
      }

      const user = await this.getStoredUser();
      return user?.accessToken || null;
    } catch (error) {
      console.error('Error getting valid access token:', error);
      return null;
    }
  }

  /**
   * Store tokens securely
   */
  private async storeTokens(user: RobinhoodUser): Promise<void> {
    try {
      await AsyncStorage.setItem('robinhood_user', JSON.stringify(user));
      await AsyncStorage.setItem('robinhood_tokens', JSON.stringify({
        accessToken: user.accessToken,
        refreshToken: user.refreshToken,
        expiresAt: user.tokenExpiresAt
      }));
    } catch (error) {
      console.error('Error storing tokens:', error);
    }
  }

  /**
   * Store user data in database
   */
  private async storeUserInDatabase(user: RobinhoodUser): Promise<void> {
    try {
      // TODO: Implement database storage
      // This would store the user data in your backend database
      console.log('Storing Robinhood user in database:', user.id);
    } catch (error) {
      console.error('Error storing user in database:', error);
    }
  }

  /**
   * Update user data in database
   */
  private async updateUserInDatabase(user: RobinhoodUser): Promise<void> {
    try {
      // TODO: Implement database update
      console.log('Updating Robinhood user in database:', user.id);
    } catch (error) {
      console.error('Error updating user in database:', error);
    }
  }

  /**
   * Generate random state parameter for OAuth security
   */
  private generateState(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Verify state parameter
   */
  private verifyState(state: string): boolean {
    // TODO: Implement proper state verification
    // For now, just check if it's not empty
    return state && state.length > 0;
  }
}

export default RobinhoodAuthService.getInstance();
