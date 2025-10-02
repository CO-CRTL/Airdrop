import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import * as bip39 from 'bip39';

export interface OAuthWalletCredentials {
  mnemonic: string;
  privateKey: string;
  publicKey: string;
  address: string;
  provider: 'google' | 'apple';
  providerId: string;
  createdAt: string;
  backedUp: boolean;
}

export interface OAuthWalletResult {
  success: boolean;
  credentials?: OAuthWalletCredentials;
  error?: string;
  requiresBackup?: boolean;
}

export default class OAuthWalletService {
  private static instance: OAuthWalletService;
  private static readonly STORAGE_KEY = 'oauth_wallet_credentials';

  private constructor() {}

  public static getInstance(): OAuthWalletService {
    if (!OAuthWalletService.instance) {
      OAuthWalletService.instance = new OAuthWalletService();
    }
    return OAuthWalletService.instance;
  }

  /**
   * Generate a new OAuth wallet for a user
   */
  async generateOAuthWallet(
    provider: 'google' | 'apple',
    providerId: string
  ): Promise<OAuthWalletResult> {
    try {
      // Check if wallet already exists for this OAuth account
      const existingWallet = await this.getOAuthWallet(provider, providerId);
      if (existingWallet) {
        return {
          success: true,
          credentials: existingWallet,
          requiresBackup: !existingWallet.backedUp
        };
      }

      // Generate secure entropy
      const entropy = await this.generateSecureEntropy();
      
      // Generate mnemonic (we'll implement this with a proper BIP39 library)
      const mnemonic = await this.generateMnemonic(entropy);
      
      // Derive Cardano keys from mnemonic
      const { privateKey, publicKey, address } = await this.deriveCardanoKeys(mnemonic);

      const credentials: OAuthWalletCredentials = {
        mnemonic,
        privateKey,
        publicKey,
        address,
        provider,
        providerId,
        createdAt: new Date().toISOString(),
        backedUp: false
      };

      // Store encrypted credentials
      await this.storeCredentials(credentials);

      return {
        success: true,
        credentials,
        requiresBackup: true
      };
    } catch (error) {
      console.error('Error generating OAuth wallet:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate wallet'
      };
    }
  }

  /**
   * Get existing OAuth wallet
   */
  async getOAuthWallet(
    provider: 'google' | 'apple',
    providerId: string
  ): Promise<OAuthWalletCredentials | null> {
    try {
      const stored = await SecureStore.getItemAsync(OAuthWalletService.STORAGE_KEY);
      if (!stored) return null;

      const credentials = JSON.parse(stored) as OAuthWalletCredentials;
      
      // Verify this is the correct wallet for this OAuth account
      if (credentials.provider === provider && credentials.providerId === providerId) {
        return credentials;
      }

      return null;
    } catch (error) {
      console.error('Error retrieving OAuth wallet:', error);
      return null;
    }
  }

  /**
   * Mark wallet as backed up (remove mnemonic from storage)
   */
  async markWalletAsBackedUp(provider: 'google' | 'apple', providerId: string): Promise<boolean> {
    try {
      const credentials = await this.getOAuthWallet(provider, providerId);
      if (!credentials) return false;

      // Create backup record without mnemonic
      const backupRecord = {
        ...credentials,
        mnemonic: '', // Remove mnemonic from storage
        backedUp: true,
        backedUpAt: new Date().toISOString()
      };

      await SecureStore.setItemAsync(
        OAuthWalletService.STORAGE_KEY,
        JSON.stringify(backupRecord)
      );

      return true;
    } catch (error) {
      console.error('Error marking wallet as backed up:', error);
      return false;
    }
  }

  /**
   * Generate secure entropy using Expo Crypto
   */
  private async generateSecureEntropy(): Promise<Uint8Array> {
    // Generate 256 bits (32 bytes) of entropy
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    return new Uint8Array(randomBytes);
  }

  /**
   * Generate BIP39 mnemonic from entropy
   */
  private async generateMnemonic(entropy: Uint8Array): Promise<string> {
    try {
      // Convert Uint8Array to Buffer for bip39
      const entropyBuffer = Buffer.from(entropy);
      return bip39.entropyToMnemonic(entropyBuffer);
    } catch (error) {
      console.error('Error generating mnemonic:', error);
      throw new Error('Failed to generate mnemonic');
    }
  }

  /**
   * Derive Cardano keys from mnemonic using BIP44
   */
  private async deriveCardanoKeys(mnemonic: string): Promise<{
    privateKey: string;
    publicKey: string;
    address: string;
  }> {
    try {
      // Validate mnemonic
      if (!bip39.validateMnemonic(mnemonic)) {
        throw new Error('Invalid mnemonic');
      }

      // Generate seed from mnemonic
      const seed = await bip39.mnemonicToSeed(mnemonic);
      
      // For now, we'll use a simplified approach for Cardano key derivation
      // In production, you'd use proper BIP44 derivation with Cardano-specific paths
      // m/1852'/1815'/0'/0/0 for Cardano (Shelley addresses)
      
      // Generate deterministic keys from seed
      const seedHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        seed.toString('hex'),
        { encoding: Crypto.CryptoEncoding.HEX }
      );

      // Generate deterministic keys (simplified for now)
      const privateKey = seedHash.substring(0, 64);
      const publicKey = seedHash.substring(0, 64);
      
      // Generate Cardano address format (simplified)
      // In production, use proper Cardano address generation
      const address = `addr1${seedHash.substring(0, 50)}`;

      return {
        privateKey,
        publicKey,
        address
      };
    } catch (error) {
      console.error('Error deriving Cardano keys:', error);
      throw new Error('Failed to derive Cardano keys');
    }
  }

  /**
   * Store encrypted credentials
   */
  private async storeCredentials(credentials: OAuthWalletCredentials): Promise<void> {
    try {
      // For now, store as JSON (in production, encrypt with user passphrase)
      await SecureStore.setItemAsync(
        OAuthWalletService.STORAGE_KEY,
        JSON.stringify(credentials)
      );
    } catch (error) {
      console.error('Error storing credentials:', error);
      throw error;
    }
  }

  /**
   * Delete OAuth wallet (for account deletion)
   */
  async deleteOAuthWallet(provider: 'google' | 'apple', providerId: string): Promise<boolean> {
    try {
      const credentials = await this.getOAuthWallet(provider, providerId);
      if (!credentials) return false;

      await SecureStore.deleteItemAsync(OAuthWalletService.STORAGE_KEY);
      return true;
    } catch (error) {
      console.error('Error deleting OAuth wallet:', error);
      return false;
    }
  }

  /**
   * Check if user has backed up their wallet
   */
  async hasBackedUpWallet(provider: 'google' | 'apple', providerId: string): Promise<boolean> {
    try {
      const credentials = await this.getOAuthWallet(provider, providerId);
      return credentials?.backedUp || false;
    } catch (error) {
      console.error('Error checking backup status:', error);
      return false;
    }
  }
}
