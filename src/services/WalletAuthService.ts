import { Auth } from 'aws-amplify';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateMnemonic, validateMnemonic } from 'bip39';

export interface WalletUser {
  id: string;
  walletAddress: string;
  username: string;
  publicKey?: string;
}

export interface WalletAuthResult {
  success: boolean;
  user?: WalletUser;
  error?: string;
}

class WalletAuthService {
  private static instance: WalletAuthService;
  private currentUser: WalletUser | null = null;

  public static getInstance(): WalletAuthService {
    if (!WalletAuthService.instance) {
      WalletAuthService.instance = new WalletAuthService();
    }
    return WalletAuthService.instance;
  }

  /**
   * Create new wallet and AWS account
   */
  public async createNewWallet(): Promise<{ seedPhrase: string; user: WalletUser } | null> {
    try {
      console.log('🆕 Creating new wallet...');
      
      // Generate new BIP39 seed phrase
      const seedPhrase = generateMnemonic(128); // 12 words
      
      // Derive wallet from seed
      const walletInfo = await this.deriveWalletFromSeed(seedPhrase);
      if (!walletInfo) {
        throw new Error('Failed to derive wallet');
      }

      // Create AWS account for this wallet
      const user = await this.createAWSAccount(walletInfo.address);
      if (!user) {
        throw new Error('Failed to create AWS account');
      }

      console.log('✅ New wallet created successfully');
      return { seedPhrase, user };
    } catch (error) {
      console.error('Failed to create wallet:', error);
      return null;
    }
  }

  /**
   * Sign in with existing seed phrase
   */
  public async signInWithSeedPhrase(seedPhrase: string): Promise<WalletAuthResult> {
    try {
      console.log('🔐 Signing in with wallet...');
      
      // Validate seed phrase
      if (!validateMnemonic(seedPhrase.trim())) {
        return { success: false, error: 'Invalid seed phrase' };
      }

      // Derive wallet from seed
      const walletInfo = await this.deriveWalletFromSeed(seedPhrase);
      if (!walletInfo) {
        return { success: false, error: 'Failed to derive wallet' };
      }

      // Generate deterministic AWS credentials
      const credentials = await this.generateAWSCredentials(walletInfo.address);
      
      // Try to sign in to existing AWS account
      try {
        const cognitoUser = await Auth.signIn(credentials.username, credentials.password);
        
        const user: WalletUser = {
          id: cognitoUser.attributes.sub,
          walletAddress: walletInfo.address,
          username: this.generateDisplayName(walletInfo.address)
        };
        
        this.currentUser = user;
        await this.storeWalletLocally(user);
        
        console.log('✅ Wallet sign-in successful');
        return { success: true, user };
      } catch (signInError) {
        // Account doesn't exist, create it
        console.log('👤 Creating AWS account for existing wallet');
        const user = await this.createAWSAccount(walletInfo.address);
        if (user) {
          return { success: true, user };
        } else {
          return { success: false, error: 'Failed to create account' };
        }
      }
    } catch (error) {
      console.error('Wallet sign-in failed:', error);
      return { success: false, error: 'Authentication failed' };
    }
  }

  /**
   * Get current authenticated user
   */
  public getCurrentUser(): WalletUser | null {
    return this.currentUser;
  }

  /**
   * Check if user is authenticated
   */
  public async isAuthenticated(): Promise<boolean> {
    try {
      const cognitoUser = await Auth.currentAuthenticatedUser();
      if (cognitoUser && this.currentUser) {
        return true;
      }
      
      // Try to restore from local storage
      const storedUser = await this.getStoredWallet();
      if (storedUser) {
        this.currentUser = storedUser;
        return true;
      }
      
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Sign out
   */
  public async signOut(): Promise<void> {
    try {
      await Auth.signOut();
      this.currentUser = null;
      await AsyncStorage.removeItem('@wallet_user');
      console.log('✅ Signed out successfully');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  }

  /**
   * Get wallet balance (placeholder - implement with actual Cardano API)
   */
  public async getWalletBalance(address: string): Promise<number> {
    try {
      // TODO: Implement actual Cardano blockchain balance check
      // For now, return mock data
      console.log('💰 Getting balance for:', address.substring(0, 10) + '...');
      return Math.random() * 100; // Mock balance
    } catch (error) {
      console.error('Failed to get balance:', error);
      return 0;
    }
  }

  // Private helper methods

  private async deriveWalletFromSeed(seedPhrase: string): Promise<{ address: string } | null> {
    try {
      // In production, use proper Cardano cryptography
      // For now, generate deterministic address from seed
      const normalizedSeed = seedPhrase.toLowerCase().trim();
      const seedHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        normalizedSeed
      );
      
      // Generate Cardano-like address
      const address = `addr1q${seedHash.substring(0, 58)}`;
      
      return { address };
    } catch (error) {
      console.error('Failed to derive wallet:', error);
      return null;
    }
  }

  private async generateAWSCredentials(walletAddress: string) {
    const addressHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      walletAddress
    );
    
    return {
      username: `co_${addressHash.substring(0, 20)}`,
      password: `${addressHash.substring(0, 16)}CO2024!Secure`,
      tempEmail: `${addressHash.substring(0, 16)}@co.temp`
    };
  }

  private async createAWSAccount(walletAddress: string): Promise<WalletUser | null> {
    try {
      const credentials = await this.generateAWSCredentials(walletAddress);
      
      // Create Cognito user
      const signUpResult = await Auth.signUp({
        username: credentials.username,
        password: credentials.password,
        attributes: {
          email: credentials.tempEmail,
          'custom:walletAddress': walletAddress,
          'custom:authMethod': 'wallet'
        }
      });
      
      // Auto-confirm the user (wallet ownership = verification)
      // In production, you'd use AWS Admin SDK for this
      console.log('📧 Auto-confirming wallet user (implement admin confirmation)');
      
      // Sign in with new account
      const cognitoUser = await Auth.signIn(credentials.username, credentials.password);
      
      const user: WalletUser = {
        id: cognitoUser.attributes.sub,
        walletAddress,
        username: this.generateDisplayName(walletAddress)
      };
      
      this.currentUser = user;
      await this.storeWalletLocally(user);
      
      console.log('✅ AWS account created for wallet');
      return user;
    } catch (error) {
      console.error('Failed to create AWS account:', error);
      return null;
    }
  }

  private generateDisplayName(walletAddress: string): string {
    return `Miner_${walletAddress.substring(5, 13)}`;
  }

  private async storeWalletLocally(user: WalletUser): Promise<void> {
    try {
      await AsyncStorage.setItem('@wallet_user', JSON.stringify(user));
    } catch (error) {
      console.error('Failed to store wallet locally:', error);
    }
  }

  private async getStoredWallet(): Promise<WalletUser | null> {
    try {
      const stored = await AsyncStorage.getItem('@wallet_user');
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Failed to get stored wallet:', error);
      return null;
    }
  }
}

export default WalletAuthService;
