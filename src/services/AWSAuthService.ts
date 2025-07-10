import AsyncStorage from '@react-native-async-storage/async-storage';

// Import Auth conditionally to prevent crashes
let Auth: any = null;
try {
  const amplify = require('aws-amplify');
  Auth = amplify.Auth;
} catch (error) {
  console.warn('AWS Amplify not available:', error);
}

export interface UserInfo {
  id: string;
  email: string;
  username?: string;
  profileIcon?: string | null;
  socialAccounts?: {
    twitter?: string;
    telegram?: string;
    discord?: string;
  };
}

class AWSAuthService {
  private user: UserInfo | null = null;
  private isInitialized: boolean = false;
  private isAmplifyAvailable: boolean = false;

  constructor() {
    this.isAmplifyAvailable = Auth !== null;
    this.initializeAuth();
  }

  private async initializeAuth() {
    try {
      await this.loadFromStorage();
      if (this.isAmplifyAvailable) {
        await this.setupAuthStateListener();
      } else {
        console.warn('AWS Amplify not available - authentication features will be limited');
      }
    } catch (error) {
      console.error('Failed to initialize auth service:', error);
    }
  }

  private async setupAuthStateListener() {
    if (!this.isAmplifyAvailable) return;
    
    try {
      // Check current authenticated user
      const user = await Auth.currentAuthenticatedUser();
      if (user) {
        await this.updateUserInfo(user);
      }
    } catch (error) {
      console.log('No authenticated user found:', error);
      this.user = null;
    }
  }

  private async loadFromStorage() {
    try {
      const userInfo = await AsyncStorage.getItem('user_info');
      if (userInfo) {
        this.user = JSON.parse(userInfo);
      }
    } catch (error) {
      console.error('Failed to load auth state from storage:', error);
    }
  }

  private async saveToStorage() {
    try {
      if (this.user) {
        await AsyncStorage.setItem('user_info', JSON.stringify(this.user));
      } else {
        await AsyncStorage.removeItem('user_info');
      }
    } catch (error) {
      console.error('Failed to save auth state to storage:', error);
    }
  }

  private async updateUserInfo(user: any) {
    try {
      if (user) {
        this.user = {
          id: user.username || user.sub || 'unknown',
          email: user.attributes?.email || user.email || 'unknown@example.com',
          username: user.attributes?.name || user.username || 'Unknown User',
          profileIcon: user.attributes?.picture || null,
          socialAccounts: {
            twitter: user.attributes?.['custom:twitter'] || undefined,
            telegram: user.attributes?.['custom:telegram'] || undefined,
            discord: user.attributes?.['custom:discord'] || undefined,
          },
        };
        await this.saveToStorage();
      }
    } catch (error) {
      console.error('Failed to update user info:', error);
    }
  }

  async initialize(): Promise<boolean> {
    try {
      if (!this.isAmplifyAvailable) {
        console.warn('AWS Amplify not available - skipping authentication initialization');
        this.isInitialized = true;
        return false;
      }

      const currentUser = await Auth.currentAuthenticatedUser();
      if (currentUser) {
        await this.updateUserInfo(currentUser);
        this.isInitialized = true;
        return true;
      }
      this.isInitialized = true;
      return false;
    } catch (error) {
      console.error('Failed to initialize auth:', error);
      this.isInitialized = true;
      return false;
    }
  }

  async login(email: string, password: string): Promise<boolean> {
    try {
      if (!this.isAmplifyAvailable) {
        throw new Error('AWS Amplify not configured. Cannot perform login.');
      }

      const user = await Auth.signIn(email, password);
      await this.updateUserInfo(user);
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  }

  async register(email: string, password: string, username?: string): Promise<boolean> {
    try {
      if (!this.isAmplifyAvailable) {
        throw new Error('AWS Amplify not configured. Cannot perform registration.');
      }

      const { user } = await Auth.signUp({
        username: email,
        password,
        attributes: {
          email,
          name: username || email,
          picture: null,
          'custom:twitter': '',
          'custom:telegram': '',
          'custom:discord': '',
        },
      });
      
      await this.updateUserInfo(user);
      return true;
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  }

  async confirmSignUp(email: string, code: string): Promise<boolean> {
    try {
      if (!this.isAmplifyAvailable) {
        throw new Error('AWS Amplify not configured. Cannot confirm sign up.');
      }

      await Auth.confirmSignUp(email, code);
      return true;
    } catch (error) {
      console.error('Email confirmation failed:', error);
      throw error;
    }
  }

  async updateProfile(updates: Partial<UserInfo>): Promise<boolean> {
    try {
      if (!this.isAmplifyAvailable) {
        console.warn('AWS Amplify not configured - updating local profile only');
        if (this.user) {
          this.user = { ...this.user, ...updates };
          await this.saveToStorage();
          return true;
        }
        return false;
      }

      const user = await Auth.currentAuthenticatedUser();
      if (!user) return false;

      const attributes: any = {};
      
      if (updates.username) {
        attributes.name = updates.username;
      }
      if (updates.profileIcon) {
        attributes.picture = updates.profileIcon;
      }
      if (updates.socialAccounts) {
        if (updates.socialAccounts.twitter) {
          attributes['custom:twitter'] = updates.socialAccounts.twitter;
        }
        if (updates.socialAccounts.telegram) {
          attributes['custom:telegram'] = updates.socialAccounts.telegram;
        }
        if (updates.socialAccounts.discord) {
          attributes['custom:discord'] = updates.socialAccounts.discord;
        }
      }

      await Auth.updateUserAttributes(user, attributes);
      
      // Refresh user info
      const updatedUser = await Auth.currentAuthenticatedUser();
      await this.updateUserInfo(updatedUser);
      return true;
    } catch (error) {
      console.error('Profile update failed:', error);
      throw error;
    }
  }

  async forgotPassword(email: string): Promise<boolean> {
    try {
      if (!this.isAmplifyAvailable) {
        throw new Error('AWS Amplify not configured. Cannot reset password.');
      }

      await Auth.forgotPassword(email);
      return true;
    } catch (error) {
      console.error('Forgot password failed:', error);
      throw error;
    }
  }

  async confirmForgotPassword(email: string, code: string, newPassword: string): Promise<boolean> {
    try {
      if (!this.isAmplifyAvailable) {
        throw new Error('AWS Amplify not configured. Cannot confirm password reset.');
      }

      await Auth.forgotPasswordSubmit(email, code, newPassword);
      return true;
    } catch (error) {
      console.error('Password reset confirmation failed:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      if (this.isAmplifyAvailable) {
        await Auth.signOut();
      }
      this.user = null;
      await this.saveToStorage();
    } catch (error) {
      console.error('Logout failed:', error);
      // Clear local state even if AWS logout fails
      this.user = null;
      await this.saveToStorage();
    }
  }

  getUser(): UserInfo | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return this.user !== null;
  }

  getIsInitialized(): boolean {
    return this.isInitialized;
  }

  getIsAmplifyAvailable(): boolean {
    return this.isAmplifyAvailable;
  }
}

export default new AWSAuthService(); 