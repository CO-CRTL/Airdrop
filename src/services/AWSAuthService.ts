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

// Check if we're in a build environment
const isBuildTime = process.env.EAS_BUILD_RUNNER || 
                   process.env.EXPO_BUILD_RUNNER || 
                   process.env.EAS_BUILD || 
                   process.env.CI;

class AWSAuthService {
  private user: UserInfo | null = null;
  private isInitialized: boolean = false;
  private Auth: any = null;

  constructor() {
    // Don't initialize during build time
    if (!isBuildTime) {
      this.initializeAuth();
    }
  }

  private async getAuth() {
    if (!this.Auth) {
      const { Auth } = await import('aws-amplify');
      this.Auth = Auth;
    }
    return this.Auth;
  }

  private checkBuildTime() {
    if (isBuildTime) {
      console.log('🚫 AWSAuthService: Skipping AWS call during build');
      throw new Error('AWS Auth calls disabled during build time');
    }
  }

  private async initializeAuth() {
    this.checkBuildTime();
    await this.loadFromStorage();
    await this.setupAuthStateListener();
  }

  private async setupAuthStateListener() {
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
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
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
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
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
      const user = await Auth.signIn(email, password);
      await this.updateUserInfo(user);
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  }

  async register(email: string, password: string, username?: string): Promise<boolean> {
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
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
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
      await Auth.confirmSignUp(email, code);
      return true;
    } catch (error) {
      console.error('Email confirmation failed:', error);
      throw error;
    }
  }

  async updateProfile(updates: Partial<UserInfo>): Promise<boolean> {
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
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
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
      await Auth.forgotPassword(email);
      return true;
    } catch (error) {
      console.error('Forgot password failed:', error);
      throw error;
    }
  }

  async confirmForgotPassword(email: string, code: string, newPassword: string): Promise<boolean> {
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
      await Auth.forgotPasswordSubmit(email, code, newPassword);
      return true;
    } catch (error) {
      console.error('Password reset confirmation failed:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    this.checkBuildTime();
    try {
      const Auth = await this.getAuth();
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
    return this.user !== null;
  }

  getIsInitialized(): boolean {
    return this.isInitialized;
  }
}

export default new AWSAuthService(); 