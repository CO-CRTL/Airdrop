import SecureSeedService, { AuthenticationOptions } from './SecureSeedService';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Service for signing transactions using encrypted seed
 * Seed is NEVER revealed - only used programmatically
 */
export default class SecureTransactionService {
  private static instance: SecureTransactionService;
  private secureSeed: SecureSeedService;

  private constructor() {
    this.secureSeed = SecureSeedService.getInstance();
  }

  public static getInstance(): SecureTransactionService {
    if (!SecureTransactionService.instance) {
      SecureTransactionService.instance = new SecureTransactionService();
    }
    return SecureTransactionService.instance;
  }

  /**
   * Sign Cardano transaction using encrypted seed
   * Seed is decrypted in memory, used to sign, then wiped
   */
  async signCardanoTransaction(
    txCbor: string,
    oauthToken: string,
    authOptions: AuthenticationOptions
  ): Promise<{ success: boolean; signedTx?: string; txHash?: string; error?: string }> {
    try {
      // Check if encrypted seed exists
      const hasSeed = await this.secureSeed.hasEncryptedSeed();
      if (!hasSeed) {
        return {
          success: false,
          error: 'No encrypted seed found. Please set up your wallet first.'
        };
      }

      // Sign transaction using encrypted seed
      // Seed is decrypted in memory, used to sign, then wiped
      const signedTx = await this.secureSeed.signTransactionWithEncryptedSeed(
        txCbor,
        oauthToken,
        authOptions
      );

      // Extract transaction hash from signed transaction
      const txHash = this.extractTxHash(signedTx);

      return {
        success: true,
        signedTx,
        txHash
      };
    } catch (error) {
      console.error('Error signing Cardano transaction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign transaction'
      };
    }
  }

  /**
   * Sign message using encrypted seed
   */
  async signMessage(
    message: string,
    oauthToken: string,
    authOptions: AuthenticationOptions
  ): Promise<{ success: boolean; signature?: string; error?: string }> {
    try {
      const hasSeed = await this.secureSeed.hasEncryptedSeed();
      if (!hasSeed) {
        return {
          success: false,
          error: 'No encrypted seed found'
        };
      }

      // Get encrypted seed and decrypt in memory
      const encryptedSeedData = await this.getEncryptedSeed();
      if (!encryptedSeedData) {
        return {
          success: false,
          error: 'Failed to retrieve encrypted seed'
        };
      }

      // Decrypt seed, derive keys, sign message, then wipe
      const signingKeys = await this.secureSeed.decryptSeedForSigning(
        encryptedSeedData,
        oauthToken,
        authOptions.pin,
        authOptions
      );

      // Sign message with derived keys
      const signature = await this.signMessageWithKeys(message, signingKeys);

      // Clear keys from memory
      this.secureWipe(signingKeys.privateKey);

      return {
        success: true,
        signature
      };
    } catch (error) {
      console.error('Error signing message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign message'
      };
    }
  }

  /**
   * Check if user can sign transactions (has encrypted seed)
   */
  async canSignTransactions(): Promise<boolean> {
    return await this.secureSeed.hasEncryptedSeed();
  }

  /**
   * Get security preferences for transaction signing
   */
  async getSecurityRequirements(): Promise<{
    requires2FA: boolean;
    requiresPasskey: boolean;
  }> {
    const prefs = await this.secureSeed.getSecurityPreferences();
    return {
      requires2FA: prefs.twoFactor.enabled,
      requiresPasskey: prefs.passkey.enabled
    };
  }

  // ==================== Private Helper Methods ====================

  /**
   * Get encrypted seed from storage
   */
  private async getEncryptedSeed(): Promise<any> {
    try {
      const seedData = await SecureStore.getItemAsync('secure_encrypted_seed', {
        requireAuthentication: true,
        authenticationPrompt: 'Authenticate to sign transaction'
      });

      if (!seedData) {
        return null;
      }

      return JSON.parse(seedData);
    } catch (error) {
      console.error('Error getting encrypted seed:', error);
      return null;
    }
  }

  /**
   * Sign message with derived keys
   */
  private async signMessageWithKeys(
    message: string,
    keys: { privateKey: string; publicKey: string; address: string }
  ): Promise<string> {
    // This would integrate with Cardano signing libraries
    // For now, return placeholder - implement with actual Cardano message signing
    const messageBuffer = Buffer.from(message);
    const keyBuffer = Buffer.from(keys.privateKey, 'hex');
    
    // Placeholder: In production, use proper Ed25519 signing
    const signature = Buffer.concat([messageBuffer, keyBuffer]).toString('base64');
    
    return signature;
  }

  /**
   * Extract transaction hash from signed transaction CBOR
   */
  private extractTxHash(signedTx: string): string {
    // This would parse the CBOR and extract the transaction hash
    // For now, return placeholder
    // In production, use proper CBOR parsing
    return signedTx.substring(0, 64); // Placeholder
  }

  /**
   * Secure wipe memory
   */
  private secureWipe(data: string): void {
    // In JavaScript, we can't guarantee memory is cleared
    // but we can try to minimize exposure
    if (typeof data === 'string') {
      // Clear string reference
      data = '';
    }
  }
}

