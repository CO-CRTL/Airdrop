import { Auth } from 'aws-amplify';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
    this.setupAuthStateListener();
  }

  private async setupAuthStateListener() {
    try {
      // Check if AWS is configured
      if (!Auth.configure) {
        console.warn('AWS Amplify not configured yet');
        return;
      }

      Auth.currentAuthenticatedUser()
        .then(user => {
          if (user) {
            this.updateUserInfo(user);
          }
        })
        .catch(error => {
          console.log('No authenticated user:', error);
        });

      // Listen for auth state changes
      Auth.currentAuthenticatedUser()
        .then(user => {
          if (user) {
            this.updateUserInfo(user);
          }
        })
        .catch(() => {
          this.user = null;
        });
    } catch (error) {
      console.error('Error setting up auth state listener:', error);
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
      await AsyncStorage.setItem('user_info', JSON.stringify(this.user));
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
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to initialize auth:', error);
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
      return false;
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
      return false;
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
      await this.updateUserInfo(user);
      return true;
    } catch (error) {
      console.error('Profile update failed:', error);
      return false;
    }
  }

  async forgotPassword(email: string): Promise<boolean> {
    try {
      await Auth.forgotPassword(email);
      return true;
    } catch (error) {
      console.error('Forgot password failed:', error);
      return false;
    }
  }

  async confirmForgotPassword(email: string, code: string, newPassword: string): Promise<boolean> {
    try {
      await Auth.forgotPasswordSubmit(email, code, newPassword);
      return true;
    } catch (error) {
      console.error('Password reset confirmation failed:', error);
      return false;
    }
  }

  async logout(): Promise<void> {
    try {
      await Auth.signOut();
      this.user = null;
      await AsyncStorage.removeItem('user_info');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }

  getUser(): UserInfo | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return !!this.user;
  }
}

export default new AWSAuthService(); 