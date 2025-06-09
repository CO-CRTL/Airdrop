import { Auth } from 'aws-amplify';
import { Platform } from 'react-native';

// Platform-specific storage
const storage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      // Use localStorage for web
      try {
        return localStorage.getItem(key);
      } catch (error) {
        console.warn('localStorage not available, using memory storage:', error);
        return null;
      }
    } else {
      // Use AsyncStorage for mobile
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      return await AsyncStorage.getItem(key);
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      // Use localStorage for web
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        console.warn('localStorage not available, cannot persist data:', error);
      }
    } else {
      // Use AsyncStorage for mobile
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(key, value);
    }
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      // Use localStorage for web
      try {
        localStorage.removeItem(key);
      } catch (error) {
        console.warn('localStorage not available:', error);
      }
    } else {
      // Use AsyncStorage for mobile
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.removeItem(key);
    }
  }
};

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

  constructor() {
    this.initializeAuth();
  }

  private async initializeAuth() {
    await this.loadFromStorage();
    await this.setupAuthStateListener();
  }

  private async setupAuthStateListener() {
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
      const userInfo = await storage.getItem('user_info');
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
        await storage.setItem('user_info', JSON.stringify(this.user));
      } else {
        await storage.removeItem('user_info');
      }
    } catch (error) {
      console.error('Failed to save auth state to storage:', error);
    }
  }

  private async updateUserInfo(user: any) {
    if (user) {
      this.user = {
        id: user.username,
        email: user.attributes.email,
        username: user.attributes.name || user.username,
        profileIcon: user.attributes.picture || null,
        socialAccounts: {
          twitter: user.attributes['custom:twitter'] || undefined,
          telegram: user.attributes['custom:telegram'] || undefined,
          discord: user.attributes['custom:discord'] || undefined,
        },
      };
      await this.saveToStorage();
    }
  }

  async initialize(): Promise<boolean> {
    try {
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
      await Auth.confirmSignUp(email, code);
      return true;
    } catch (error) {
      console.error('Email confirmation failed:', error);
      throw error;
    }
  }

  async updateProfile(updates: Partial<UserInfo>): Promise<boolean> {
    try {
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
      await Auth.forgotPassword(email);
      return true;
    } catch (error) {
      console.error('Forgot password failed:', error);
      throw error;
    }
  }

  async confirmForgotPassword(email: string, code: string, newPassword: string): Promise<boolean> {
    try {
      await Auth.forgotPasswordSubmit(email, code, newPassword);
      return true;
    } catch (error) {
      console.error('Password reset confirmation failed:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await Auth.signOut();
      this.user = null;
      await this.saveToStorage();
    } catch (error) {
      console.error('Logout failed:', error);
      throw error;
    }
  }

  getUser(): UserInfo | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return !!this.user;
  }

  getIsInitialized(): boolean {
    return this.isInitialized;
  }
}

export default new AWSAuthService(); 