import { Auth } from 'aws-amplify';
import { CardanoBlockchainService } from './CardanoBlockchainService';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface WalletAuthResult {
  success: boolean;
  user?: {
    id: string;
    walletAddress: string;
    email?: string;
    username: string;
  };
  error?: string;
}

class HybridAuthService {
  private static instance: HybridAuthService;
  private cardanoService = CardanoBlockchainService.getInstance();

  public static getInstance(): HybridAuthService {
    if (!HybridAuthService.instance) {
      HybridAuthService.instance = new HybridAuthService();
    }
    return HybridAuthService.instance;
  }

  /**
   * Authenticate using Cardano wallet seed phrase
   * Creates or links AWS Cognito account with wallet address
   */
  public async authenticateWithWallet(seedPhrase: string): Promise<WalletAuthResult> {
    try {
      console.log('🔐 Starting wallet authentication...');
      
      // 1. Validate and derive wallet from seed phrase
      const walletInfo = await this.deriveWalletFromSeed(seedPhrase);
      if (!walletInfo) {
        return { success: false, error: 'Invalid seed phrase' };
      }

      // 2. Generate deterministic user credentials from wallet
      const userCredentials = await this.generateUserCredentials(walletInfo.address);
      
      // 3. Try to sign in with existing AWS account
      let cognitoUser;
      try {
        cognitoUser = await Auth.signIn(userCredentials.username, userCredentials.password);
        console.log('✅ Existing AWS user found');
      } catch (signInError) {
        console.log('👤 Creating new AWS user for wallet');
        
        // 4. Create new AWS Cognito user for this wallet
        try {
          await Auth.signUp({
            username: userCredentials.username,
            password: userCredentials.password,
            attributes: {
              email: userCredentials.email,
              'custom:walletAddress': walletInfo.address,
              'custom:authMethod': 'wallet'
            }
          });
          
          // Auto-confirm user (since wallet ownership is verification)
          await this.autoConfirmUser(userCredentials.username);
          
          // Sign in with new account
          cognitoUser = await Auth.signIn(userCredentials.username, userCredentials.password);
          console.log('✅ New AWS user created and signed in');
        } catch (signUpError) {
          console.error('Failed to create AWS user:', signUpError);
          return { success: false, error: 'Failed to create user account' };
        }
      }

      // 5. Store wallet info locally for quick access
      await this.storeWalletInfo(walletInfo);

      return {
        success: true,
        user: {
          id: cognitoUser.attributes.sub,
          walletAddress: walletInfo.address,
          email: userCredentials.email,
          username: this.generateDisplayName(walletInfo.address)
        }
      };

    } catch (error) {
      console.error('Wallet authentication failed:', error);
      return { success: false, error: 'Authentication failed' };
    }
  }

  /**
   * Traditional email/password authentication with optional wallet linking
   */
  public async authenticateWithEmail(email: string, password: string): Promise<WalletAuthResult> {
    try {
      console.log('📧 Starting email authentication...');
      
      const cognitoUser = await Auth.signIn(email, password);
      
      // Check if user has linked wallet
      const walletAddress = cognitoUser.attributes['custom:walletAddress'];
      
      return {
        success: true,
        user: {
          id: cognitoUser.attributes.sub,
          walletAddress: walletAddress || '',
          email: cognitoUser.attributes.email,
          username: cognitoUser.username
        }
      };
    } catch (error) {
      console.error('Email authentication failed:', error);
      return { success: false, error: 'Invalid email or password' };
    }
  }

  /**
   * Link Cardano wallet to existing AWS Cognito account
   */
  public async linkWalletToAccount(walletAddress: string): Promise<boolean> {
    try {
      const user = await Auth.currentAuthenticatedUser();
      
      await Auth.updateUserAttributes(user, {
        'custom:walletAddress': walletAddress,
        'custom:walletLinked': 'true'
      });
      
      console.log('✅ Wallet linked to AWS account');
      return true;
    } catch (error) {
      console.error('Failed to link wallet:', error);
      return false;
    }
  }

  /**
   * Get current user's wallet information
   */
  public async getCurrentWallet(): Promise<{ address: string; balance: number } | null> {
    try {
      const user = await Auth.currentAuthenticatedUser();
      const walletAddress = user.attributes['custom:walletAddress'];
      
      if (!walletAddress) {
        return null;
      }

      // Get wallet balance from blockchain
      const balance = await this.cardanoService.getWalletBalance(walletAddress);
      
      return {
        address: walletAddress,
        balance: balance || 0
      };
    } catch (error) {
      console.error('Failed to get wallet info:', error);
      return null;
    }
  }

  // Private helper methods

  private async deriveWalletFromSeed(seedPhrase: string): Promise<{ address: string } | null> {
    try {
      // Validate seed phrase format
      const words = seedPhrase.trim().split(/\s+/);
      if (![12, 15, 18, 21, 24].includes(words.length)) {
        throw new Error('Invalid seed phrase length');
      }

      // For now, generate a deterministic address from seed
      // In production, use proper Cardano cryptography libraries
      const seedHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        seedPhrase.toLowerCase().trim()
      );
      
      const address = `addr1${seedHash.substring(0, 50)}`;
      
      return { address };
    } catch (error) {
      console.error('Failed to derive wallet:', error);
      return null;
    }
  }

  private async generateUserCredentials(walletAddress: string) {
    // Generate deterministic credentials from wallet address
    const addressHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      walletAddress
    );
    
    return {
      username: `wallet_${addressHash.substring(0, 16)}`,
      password: `${addressHash}CO2024!`, // Strong deterministic password
      email: `${addressHash.substring(0, 16)}@cardano-online.temp` // Temporary email
    };
  }

  private generateDisplayName(walletAddress: string): string {
    return `User_${walletAddress.substring(0, 8)}`;
  }

  private async autoConfirmUser(username: string): Promise<void> {
    // This would typically require admin privileges
    // For now, we'll assume manual confirmation or auto-confirmation is enabled
    console.log('📋 User auto-confirmation (implement with AWS Admin SDK)');
  }

  private async storeWalletInfo(walletInfo: { address: string }): Promise<void> {
    try {
      await AsyncStorage.setItem('@wallet_info', JSON.stringify(walletInfo));
    } catch (error) {
      console.error('Failed to store wallet info:', error);
    }
  }
}

export default HybridAuthService;
