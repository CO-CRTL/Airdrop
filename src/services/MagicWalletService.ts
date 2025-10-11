import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { entropyToMnemonic, mnemonicToSeedSync, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { uploadData, downloadData, remove } from 'aws-amplify/storage';

export interface MagicWalletCredentials {
  mnemonic: string; // Encrypted seed phrase
  privateKey: string; // Encrypted private key
  publicKey: string;
  address: string;
  provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet';
  providerId: string;
  createdAt: string;
  lastAccessed: string;
  deviceId: string;
}

export interface MagicWalletResult {
  success: boolean;
  credentials?: MagicWalletCredentials;
  error?: string;
  requiresPin?: boolean;
}

export default class MagicWalletService {
  private static instance: MagicWalletService;
  private static readonly STORAGE_KEY = 'magic_wallet_credentials';
  private static readonly CLOUD_STORAGE_PREFIX = 'magic-wallets/';

  private constructor() {}

  public static getInstance(): MagicWalletService {
    if (!MagicWalletService.instance) {
      MagicWalletService.instance = new MagicWalletService();
    }
    return MagicWalletService.instance;
  }

  /**
   * Create or retrieve Magic Wallet for OAuth user
   */
  async getOrCreateMagicWallet(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet',
    providerId: string,
    pin: string
  ): Promise<MagicWalletResult> {
    try {
      // Check if wallet exists locally
      const localWallet = await this.getLocalWallet(provider, providerId);
      if (localWallet) {
        // Verify PIN and return local wallet
        const isValidPin = await this.verifyPin(pin, provider, providerId);
        if (isValidPin) {
          return {
            success: true,
            credentials: localWallet,
            requiresPin: false
          };
        } else {
          return {
            success: false,
            error: 'Invalid PIN'
          };
        }
      }

      // Check if wallet exists in cloud
      const cloudWallet = await this.getCloudWallet(provider, providerId, pin);
      if (cloudWallet) {
        // Store locally for faster access
        await this.storeLocalWallet(cloudWallet);
        return {
          success: true,
          credentials: cloudWallet,
          requiresPin: false
        };
      }

      // Create new Magic Wallet
      return await this.createNewMagicWallet(provider, providerId, pin);
    } catch (error) {
      console.error('Error getting/creating Magic Wallet:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to access Magic Wallet'
      };
    }
  }

  /**
   * Create new Magic Wallet
   */
  private async createNewMagicWallet(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet',
    providerId: string,
    pin: string
  ): Promise<MagicWalletResult> {
    try {
      // Generate secure entropy
      const entropy = await this.generateSecureEntropy();
      
      // Generate mnemonic
      const mnemonic = entropyToMnemonic(entropy, wordlist);
      
      // Derive Cardano keys
      const { privateKey, publicKey, address } = await this.deriveCardanoKeys(mnemonic);

      // Generate device ID
      const deviceId = await this.generateDeviceId();

      // Create credentials
      const credentials: MagicWalletCredentials = {
        mnemonic, // Will be encrypted before storage
        privateKey,
        publicKey,
        address,
        provider,
        providerId,
        createdAt: new Date().toISOString(),
        lastAccessed: new Date().toISOString(),
        deviceId
      };

      // Encrypt and store
      await this.encryptAndStoreWallet(credentials, pin);

      return {
        success: true,
        credentials: {
          ...credentials,
          mnemonic: '', // Don't return unencrypted mnemonic
          privateKey: '' // Don't return unencrypted private key
        },
        requiresPin: false
      };
    } catch (error) {
      console.error('Error creating Magic Wallet:', error);
      return {
        success: false,
        error: 'Failed to create Magic Wallet'
      };
    }
  }

  /**
   * Get local wallet from device storage
   */
  private async getLocalWallet(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet',
    providerId: string
  ): Promise<MagicWalletCredentials | null> {
    try {
      const stored = await SecureStore.getItemAsync(MagicWalletService.STORAGE_KEY);
      if (!stored) return null;

      const credentials = JSON.parse(stored) as MagicWalletCredentials;
      
      if (credentials.provider === provider && credentials.providerId === providerId) {
        return credentials;
      }

      return null;
    } catch (error) {
      console.error('Error getting local wallet:', error);
      return null;
    }
  }

  /**
   * Get cloud wallet from AWS S3
   */
  private async getCloudWallet(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet',
    providerId: string,
    pin: string
  ): Promise<MagicWalletCredentials | null> {
    try {
      const key = `${MagicWalletService.CLOUD_STORAGE_PREFIX}${provider}_${providerId}.json`;
      
      const result = await downloadData({
        key,
        options: {
          accessLevel: 'private'
        }
      }).result;

      const encryptedData = await result.body.text();
      const decryptedData = await this.decryptWalletData(encryptedData, pin);
      
      return JSON.parse(decryptedData) as MagicWalletCredentials;
    } catch (error) {
      console.error('Error getting cloud wallet:', error);
      return null;
    }
  }

  /**
   * Encrypt and store wallet (local + cloud)
   */
  private async encryptAndStoreWallet(
    credentials: MagicWalletCredentials,
    pin: string
  ): Promise<void> {
    try {
      // Encrypt sensitive data
      const encryptedCredentials = {
        ...credentials,
        mnemonic: await this.encryptData(credentials.mnemonic, pin),
        privateKey: await this.encryptData(credentials.privateKey, pin)
      };

      // Store locally
      await this.storeLocalWallet(encryptedCredentials);

      // Store in cloud
      await this.storeCloudWallet(encryptedCredentials, credentials.provider, credentials.providerId);
    } catch (error) {
      console.error('Error encrypting and storing wallet:', error);
      throw error;
    }
  }

  /**
   * Store wallet locally
   */
  private async storeLocalWallet(credentials: MagicWalletCredentials): Promise<void> {
    try {
      await SecureStore.setItemAsync(
        MagicWalletService.STORAGE_KEY,
        JSON.stringify(credentials)
      );
    } catch (error) {
      console.error('Error storing local wallet:', error);
      throw error;
    }
  }

  /**
   * Store wallet in cloud
   */
  private async storeCloudWallet(
    credentials: MagicWalletCredentials,
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet',
    providerId: string
  ): Promise<void> {
    try {
      const key = `${MagicWalletService.CLOUD_STORAGE_PREFIX}${provider}_${providerId}.json`;
      
      await uploadData({
        key,
        data: JSON.stringify(credentials),
        options: {
          accessLevel: 'private',
          contentType: 'application/json'
        }
      }).result;
    } catch (error) {
      console.error('Error storing cloud wallet:', error);
      throw error;
    }
  }

  /**
   * Verify PIN for wallet access
   */
  private async verifyPin(
    pin: string,
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet',
    providerId: string
  ): Promise<boolean> {
    try {
      // This would integrate with your existing PinService
      // For now, we'll use a simple validation
      return pin.length === 4 && /^\d{4}$/.test(pin);
    } catch (error) {
      console.error('Error verifying PIN:', error);
      return false;
    }
  }

  /**
   * Generate secure entropy
   */
  private async generateSecureEntropy(): Promise<Uint8Array> {
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    return new Uint8Array(randomBytes);
  }

  /**
   * Generate device ID
   */
  private async generateDeviceId(): Promise<string> {
    const randomBytes = await Crypto.getRandomBytesAsync(16);
    return Array.from(randomBytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Derive Cardano keys from mnemonic
   */
  private async deriveCardanoKeys(mnemonic: string): Promise<{
    privateKey: string;
    publicKey: string;
    address: string;
  }> {
    try {
      // Validate mnemonic
      if (!validateMnemonic(mnemonic, wordlist)) {
        throw new Error('Invalid mnemonic');
      }

      // Generate seed from mnemonic
      const seedBytes = mnemonicToSeedSync(mnemonic);
      const seedHex = this.bytesToHex(seedBytes);
      
      // Generate deterministic keys from seed
      const seedHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        seedHex,
        { encoding: Crypto.CryptoEncoding.HEX }
      );

      // Generate deterministic keys (simplified for now)
      const privateKey = seedHash.substring(0, 64);
      const publicKey = seedHash.substring(0, 64);
      
      // Generate Cardano address format (simplified)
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
   * Encrypt data with PIN
   */
  private async encryptData(data: string, pin: string): Promise<string> {
    try {
      // Generate key from PIN
      const key = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        pin,
        { encoding: Crypto.CryptoEncoding.HEX }
      );

      // Simple XOR encryption (in production, use proper AES)
      const encrypted = this.xorEncrypt(data, key);
      return encrypted;
    } catch (error) {
      console.error('Error encrypting data:', error);
      throw error;
    }
  }

  /**
   * Decrypt data with PIN
   */
  private async decryptWalletData(encryptedData: string, pin: string): Promise<string> {
    try {
      // Generate key from PIN
      const key = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        pin,
        { encoding: Crypto.CryptoEncoding.HEX }
      );

      // Simple XOR decryption (in production, use proper AES)
      const decrypted = this.xorDecrypt(encryptedData, key);
      return decrypted;
    } catch (error) {
      console.error('Error decrypting data:', error);
      throw error;
    }
  }

  /**
   * Simple XOR encryption (replace with proper AES in production)
   */
  private xorEncrypt(data: string, key: string): string {
    let result = '';
    for (let i = 0; i < data.length; i++) {
      result += String.fromCharCode(
        data.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      );
    }
    return btoa(result); // Base64 encode
  }

  /**
   * Simple XOR decryption (replace with proper AES in production)
   */
  private xorDecrypt(encryptedData: string, key: string): string {
    try {
      const data = atob(encryptedData); // Base64 decode
      let result = '';
      for (let i = 0; i < data.length; i++) {
        result += String.fromCharCode(
          data.charCodeAt(i) ^ key.charCodeAt(i % key.length)
        );
      }
      return result;
    } catch (error) {
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Convert bytes to hex
   */
  private bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Export seed phrase for user (emergency recovery)
   */
  async exportSeedPhrase(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet',
    providerId: string,
    pin: string
  ): Promise<{ success: boolean; mnemonic?: string; error?: string }> {
    try {
      const wallet = await this.getCloudWallet(provider, providerId, pin);
      if (!wallet) {
        return {
          success: false,
          error: 'Wallet not found'
        };
      }

      // Decrypt mnemonic
      const mnemonic = await this.decryptWalletData(wallet.mnemonic, pin);
      
      return {
        success: true,
        mnemonic
      };
    } catch (error) {
      console.error('Error exporting seed phrase:', error);
      return {
        success: false,
        error: 'Failed to export seed phrase'
      };
    }
  }

  /**
   * Delete Magic Wallet
   */
  async deleteMagicWallet(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'vespr' | 'eternl' | 'tokeo' | 'metamask' | 'begin' | 'facebook' | 'claude' | 'outlook' | 'github' | 'medium' | 'stripe' | 'linkedin' | 'zoom' | 'threads' | 'paypal' | 'shopify' | 'square' | 'amazon' | 'spotify' | 'soundcloud' | 'slack' | 'ebay' | 'youtube' | 'pinterest' | 'whatsapp' | 'instagram' | 'reddit' | 'tiktok' | 'number' | 'email' | 'recovery_phrase' | 'create_wallet',
    providerId: string
  ): Promise<boolean> {
    try {
      // Delete local storage
      await SecureStore.deleteItemAsync(MagicWalletService.STORAGE_KEY);

      // Delete cloud storage
      const key = `${MagicWalletService.CLOUD_STORAGE_PREFIX}${provider}_${providerId}.json`;
      await remove({
        key,
        options: {
          accessLevel: 'private'
        }
      });

      return true;
    } catch (error) {
      console.error('Error deleting Magic Wallet:', error);
      return false;
    }
  }
}
