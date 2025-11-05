import { getCurrentUser, signUp, signOut } from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import WalletStatsService from './WalletStatsService';

const client = generateClient<Schema>();

export interface AuthUser {
  userId: string;
  email: string;
  username?: string;
  walletAddress?: string;
  isEmailVerified: boolean;
  hasWallet: boolean;
  authMethod: 'wallet';
}

export interface WalletConnectResult {
  success: boolean;
  message: string;
  user?: AuthUser;
  walletAddress?: string;
  requiresAccountCreation: boolean;
}

export default class AuthenticationService {
  private static instance: AuthenticationService;

  private constructor() {}

  public static getInstance(): AuthenticationService {
    if (!AuthenticationService.instance) {
      AuthenticationService.instance = new AuthenticationService();
    }
    return AuthenticationService.instance;
  }

  /**
   * Connect wallet: sign in or create account
   */
  async connectWallet(walletAddress: string): Promise<WalletConnectResult> {
    try {
      // Check if wallet exists
      const exists = await this.findWalletByAddress(walletAddress);
      
      if (exists) {
        // Sign in existing user
        const currentUser = await getCurrentUser();
        const user: AuthUser = {
          userId: currentUser.userId,
          email: currentUser.signInDetails?.loginId || '',
          username: currentUser.username,
          walletAddress,
          isEmailVerified: true,
          hasWallet: true,
          authMethod: 'wallet'
        };
        
        // Log wallet connection for stats
        WalletStatsService.getInstance().logWalletConnection(walletAddress, 'cardano').catch(() => {
          // Silently fail - stats logging shouldn't break auth flow
        });
        
        return {
          success: true,
          message: 'Wallet connected',
          user,
          walletAddress,
          requiresAccountCreation: false
        };
      } else {
        // Create new account
        await this.createAccountWithWallet(walletAddress);
        const currentUser = await getCurrentUser();
        const user: AuthUser = {
          userId: currentUser.userId,
          email: `user_${walletAddress.slice(-8)}@wallet.cardano.local`,
          username: `user_${walletAddress.slice(-8)}`,
          walletAddress,
          isEmailVerified: true,
          hasWallet: true,
          authMethod: 'wallet'
        };
        
        // Log wallet connection for stats (new wallet)
        WalletStatsService.getInstance().logWalletConnection(walletAddress, 'cardano').catch(() => {
          // Silently fail - stats logging shouldn't break auth flow
        });
        
        return {
          success: true,
          message: 'Account created and wallet connected',
          user,
          walletAddress,
          requiresAccountCreation: true
        };
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      return {
        success: false,
        message: 'Failed to connect wallet',
        requiresAccountCreation: false
      };
    }
  }

  /**
   * Create account with wallet address
   * Also initializes default cloud providers (AWS + Supabase)
   */
  private async createAccountWithWallet(walletAddress: string): Promise<void> {
    try {
      const syntheticEmail = `user_${walletAddress.slice(-8)}@wallet.cardano.local`;
      const password = this.generateSecurePassword();
      
      await signUp({
        username: syntheticEmail,
        password,
        options: {
          userAttributes: {
            email: syntheticEmail
          },
          autoSignIn: true
        }
      });

      // Initialize default cloud providers after account creation
      try {
        const { getCurrentUser } = require('aws-amplify/auth');
        const currentUser = await getCurrentUser();
        
        if (currentUser?.userId) {
          const MultiProviderService = require('./MultiProviderService').default;
          const providerService = MultiProviderService.getInstance();
          
          // Initialize AWS (Primary) + Supabase (Backup)
          await providerService.initializeUserProviders(currentUser.userId);
          
          // Sync empty data structure to prevent corruption
          const MultiProviderSyncService = require('./MultiProviderSyncService').default;
          const syncService = MultiProviderSyncService.getInstance();
          await syncService.syncUserData(currentUser.userId);
        }
      } catch (providerError) {
        // Non-critical - log but don't fail wallet creation
        console.error('Error initializing providers:', providerError);
      }
    } catch (error) {
      console.error('Error creating account with wallet:', error);
      throw error;
    }
  }

  /**
   * Generate secure password for Cognito
   */
  private generateSecurePassword(): string {
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const digits = '0123456789';
    const symbols = '!@#$%^&*';
    const all = upper + lower + digits + symbols;
    
    let password = '';
    password += upper[Math.floor(Math.random() * upper.length)];
    password += lower[Math.floor(Math.random() * lower.length)];
    password += digits[Math.floor(Math.random() * digits.length)];
    password += symbols[Math.floor(Math.random() * symbols.length)];
    
    for (let i = 0; i < 12; i++) {
      password += all[Math.floor(Math.random() * all.length)];
    }
    
    // Shuffle
    const chars = password.split('');
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  }

  /**
   * Find wallet by address
   */
  private async findWalletByAddress(address: string): Promise<boolean> {
    try {
      // Query user profile by wallet address
      // For now, return false (implement DB lookup)
      return false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get current authenticated user
   */
  async getCurrentAuthUser(): Promise<AuthUser | null> {
    try {
      const currentUser = await getCurrentUser();
      return {
        userId: currentUser.userId,
        email: currentUser.signInDetails?.loginId || '',
        username: currentUser.username,
        walletAddress: undefined, // Fetch from DB
        isEmailVerified: true,
        hasWallet: false,
        authMethod: 'wallet'
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Sign out
   */
  async signOut(): Promise<void> {
      await signOut();
  }

  /**
   * Get available auth methods (wallet only)
   */
  getAvailableAuthMethods(): Array<{ id: string; name: string; icon: string }> {
    return [
      { id: 'eternl', name: 'Eternl', icon: 'wallet' },
      { id: 'nami', name: 'Nami', icon: 'wallet' },
      { id: 'vespr', name: 'Vespr', icon: 'wallet' },
      { id: 'yoroi', name: 'Yoroi', icon: 'wallet' },
      { id: 'flint', name: 'Flint', icon: 'wallet' },
      { id: 'typhon', name: 'Typhon', icon: 'wallet' },
      { id: 'gerowallet', name: 'GeroWallet', icon: 'wallet' },
      { id: 'cardwallet', name: 'CardWallet', icon: 'wallet' },
      { id: 'nufi', name: 'NuFi', icon: 'wallet' }
    ];
  }

  /**
   * Update user provider information for OAuth users
   */
  async updateUserProvider(provider: 'google' | 'apple', walletAddress: string): Promise<void> {
    try {
      const currentUser = await getCurrentUser();
      
      // In a real implementation, this would update the user's provider info in the database
      // For now, we'll just log the information
      console.log('User provider updated:', {
        userId: currentUser.userId,
        provider,
        walletAddress,
        walletManaged: true // OAuth users have magic wallets managed by the system
      });
      
      // Store provider info locally
      const { AsyncStorage } = require('@react-native-async-storage/async-storage');
      await AsyncStorage.setItem(`user_provider_${currentUser.userId}`, JSON.stringify({
        provider,
        walletAddress,
        walletManaged: true,
        timestamp: new Date().toISOString()
      }));
    } catch (error) {
      console.error('Error updating user provider:', error);
      throw error;
    }
  }
}