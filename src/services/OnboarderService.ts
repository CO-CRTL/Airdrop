import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { entropyToMnemonic, mnemonicToSeedSync, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { uploadData, downloadData, remove } from 'aws-amplify/storage';
import KeyEncryptionService from './KeyEncryptionService';

export interface OnboarderCredentials {
  mnemonic: string; // Encrypted seed phrase
  privateKey: string; // Encrypted private key
  publicKey: string;
  address: string;
  provider: 'google' | 'discord' | 'unity' | 'twitch' | 'facebook' | 'claude' | 'linkedin' | 'outlook' | 'shopify' | 'github' | 'itch' | 'slack' | 'stripe' | 'recovery_phrase' | 'create_wallet' | 'microsoft' | 'medium' | 'pinterest' | 'expo' | 'twilio' | 'depop' | 'vinted' | 'stockx' | 'theta' | 'asi' | 'arweave' | 'talos' | 'render' | 'nunet' | 'agix';
  providerId: string;
  createdAt: string;
  lastAccessed: string;
  deviceId: string;
}

export interface OnboarderResult {
  success: boolean;
  credentials?: OnboarderCredentials;
  error?: string;
  requiresPin?: boolean;
  walletAddress?: string;
  hasPin?: boolean;
}

export default class OnboarderService {
  private static instance: OnboarderService;
  private static readonly STORAGE_KEY = 'onboarder_credentials';
  private static readonly CLOUD_STORAGE_PREFIX = 'onboarder-wallets/';
  private keyEncryption: KeyEncryptionService;

  private constructor() {
    this.keyEncryption = KeyEncryptionService.getInstance();
  }

  public static getInstance(): OnboarderService {
    if (!OnboarderService.instance) {
      OnboarderService.instance = new OnboarderService();
    }
    return OnboarderService.instance;
  }

  /**
   * Create or retrieve Onboarder Wallet for OAuth user
   */
  async getOrCreateOnboarderWallet(
    provider: 'google' | 'discord' | 'unity' | 'twitch' | 'facebook' | 'snapchat' | 'claude' | 'linkedin' | 'outlook' | 'shopify' | 'github' | 'itch' | 'slack' | 'stripe' | 'recovery_phrase' | 'create_wallet' | 'microsoft' | 'coinbase' | 'binance' | 'kraken' | 'kucoin' | 'gemini' | 'bitget' | 'bitfinex' | 'crypto_com' | 'bybit' | 'okx' | 'huobi' | 'gate_io' | 'vimeo' | 'medium' | 'pinterest' | 'instagram' | 'threads' | 'messenger' | 'whatsapp' | 'bing' | 'edge' | 'chrome' | 'firefox' | 'safari' | 'brave' | 'opera' | 'vivaldi' | 'airtable' | 'united-airlines' | 'american-airlines' | 'delta' | 'southwest' | 'british-airlines' | 'lufthansa' | 'air-france-klm' | 'emirates' | 'singapore-airlines' | 'qantas' | 'nordvpn' | 'expressvpn' | 'protonvpn' | 'surfshark' | 'mullvad' | 'cyberghost' | 'tesco' | 'sainsburys' | 'asda' | 'morrisons' | 'waitrose' | 'depop' | 'vinted' | 'stockx' | 'theta' | 'asi' | 'arweave' | 'talos' | 'render' | 'nunet' | 'agix' | 'blizzard' | 'kick' | 'amazon' | 'flickr' | 'imgur' | 'toolbit',
    providerId: string,
    pin: string
  ): Promise<OnboarderResult> {
    try {
      // Check if wallet exists locally
      const localWallet = await this.getLocalWallet(provider, providerId);
      if (localWallet) {
        // Verify PIN
        const isValidPin = await this.verifyPin(provider, providerId, pin);
        if (isValidPin) {
          // Update last accessed
          await this.updateLastAccessed(provider, providerId);
          return { success: true, credentials: localWallet };
        } else {
          return { success: false, error: 'Invalid PIN' };
        }
      }

      // Check if wallet exists in cloud
      const cloudWallet = await this.getCloudWallet(provider, providerId);
      if (cloudWallet) {
        // Verify PIN
        const isValidPin = await this.verifyPin(provider, providerId, pin);
        if (isValidPin) {
          // Download and store locally
          await this.storeLocalWallet(cloudWallet);
          await this.updateLastAccessed(provider, providerId);
          return { success: true, credentials: cloudWallet };
        } else {
          return { success: false, error: 'Invalid PIN' };
        }
      }

      // Create new wallet
      return await this.createNewWallet(provider, providerId, pin);
    } catch (error: any) {
      console.error('Onboarder Wallet error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create new Onboarder Wallet
   */
  private async createNewWallet(
    provider: string,
    providerId: string,
    pin: string
  ): Promise<OnboarderResult> {
    try {
      // Generate entropy for 24-word mnemonic (256 bits)
      const entropy = await Crypto.getRandomBytesAsync(32);
      
      // Generate mnemonic (should be 24 words)
      const mnemonic = entropyToMnemonic(entropy, wordlist);
      const wordCount = mnemonic.split(' ').length;
      if (wordCount !== 24) {
        throw new Error(`Invalid mnemonic length: expected 24 words, got ${wordCount}`);
      }
      
      // Validate mnemonic
      if (!validateMnemonic(mnemonic, wordlist)) {
        throw new Error('Invalid mnemonic generated');
      }

      // Generate seed
      const seed = mnemonicToSeedSync(mnemonic);
      
      // Generate key pair (simplified - in production use proper key derivation)
      const privateKey = Buffer.from(seed.slice(0, 32)).toString('hex');
      const publicKey = Buffer.from(seed.slice(32, 64)).toString('hex');
      
      // Generate address (simplified - in production use proper address generation)
      const address = 'addr_' + publicKey.slice(0, 40);

      // Encrypt sensitive data with AES-GCM (replacing weak XOR encryption)
      const encryptedMnemonic = await this.encryptDataSecure(mnemonic, pin);
      const encryptedPrivateKey = await this.encryptDataSecure(privateKey, pin);

      // Create credentials
      const credentials: OnboarderCredentials = {
        mnemonic: encryptedMnemonic,
        privateKey: encryptedPrivateKey,
        publicKey: publicKey,
        address: address,
        provider: provider as any,
        providerId: providerId,
        createdAt: new Date().toISOString(),
        lastAccessed: new Date().toISOString(),
        deviceId: await this.getDeviceId()
      };

      // Store locally
      await this.storeLocalWallet(credentials);
      
      // Store in cloud
      await this.storeCloudWallet(credentials);

      // Track referral for wallet creation (if provider supports referrals)
      try {
        await this.trackWalletCreationReferral(provider, providerId);
      } catch (error) {
        // Non-critical - don't fail wallet creation
        console.error('Error tracking wallet creation referral:', error);
      }

      return { success: true, credentials };
    } catch (error: any) {
      console.error('Create Onboarder Wallet error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Track referral for wallet creation
   */
  private async trackWalletCreationReferral(provider: string, providerId: string): Promise<void> {
    try {
      const ReferralRedirectService = require('./ReferralRedirectService').default;
      const referralService = ReferralRedirectService.getInstance();
      const referralLink = referralService.getReferralLink(provider);
      
      if (referralLink && referralLink.affiliateCode) {
        // Get user ID from providerId (if available)
        const userId = providerId || `wallet_${Date.now()}`;
        
        // Track referral in database (if ProviderReferral model exists)
        try {
          const { generateClient } = require('aws-amplify/data');
          const type = require('../../amplify/data/resource').type;
          const client = generateClient({ data: type });
          
          await client.models.ProviderReferral.create({
            userId,
            providerId: provider,
            referralCode: referralLink.affiliateCode,
            signedUpAt: new Date().toISOString(),
          });
        } catch (dbError) {
          // ProviderReferral model might not exist yet - log but don't fail
          console.log('Referral tracking (wallet creation):', {
            provider,
            providerId,
            referralCode: referralLink.affiliateCode
          });
        }
      }
    } catch (error) {
      // Non-critical - referral tracking shouldn't break wallet creation
      console.error('Error in trackWalletCreationReferral:', error);
    }
  }

  /**
   * Get local wallet
   */
  private async getLocalWallet(provider: string, providerId: string): Promise<OnboarderCredentials | null> {
    try {
      const key = `${OnboarderService.STORAGE_KEY}_${provider}_${providerId}`;
      const encryptedData = await SecureStore.getItemAsync(key);
      
      if (!encryptedData) return null;
      
      return JSON.parse(encryptedData);
    } catch (error) {
      console.error('Get local wallet error:', error);
      return null;
    }
  }

  /**
   * Store local wallet
   */
  private async storeLocalWallet(credentials: OnboarderCredentials): Promise<void> {
    try {
      const key = `${OnboarderService.STORAGE_KEY}_${credentials.provider}_${credentials.providerId}`;
      await SecureStore.setItemAsync(key, JSON.stringify(credentials));
    } catch (error) {
      console.error('Store local wallet error:', error);
      throw error;
    }
  }

  /**
   * Get cloud wallet
   */
  private async getCloudWallet(provider: string, providerId: string): Promise<OnboarderCredentials | null> {
    try {
      const key = `${OnboarderService.CLOUD_STORAGE_PREFIX}${provider}_${providerId}.json`;
      const result = await downloadData({ key });
      
      if (!result) return null;
      
      // Convert the result to text
      const data = await result.text();
      return JSON.parse(data);
    } catch (error) {
      console.error('Get cloud wallet error:', error);
      return null;
    }
  }

  /**
   * Store cloud wallet
   */
  private async storeCloudWallet(credentials: OnboarderCredentials): Promise<void> {
    try {
      const key = `${OnboarderService.CLOUD_STORAGE_PREFIX}${credentials.provider}_${credentials.providerId}.json`;
      await uploadData({
        key,
        data: JSON.stringify(credentials),
        options: {
          accessLevel: 'private'
        }
      });
    } catch (error) {
      console.error('Store cloud wallet error:', error);
      throw error;
    }
  }

  /**
   * Update last accessed time
   */
  private async updateLastAccessed(provider: string, providerId: string): Promise<void> {
    try {
      const wallet = await this.getLocalWallet(provider, providerId);
      if (wallet) {
        wallet.lastAccessed = new Date().toISOString();
        await this.storeLocalWallet(wallet);
        await this.storeCloudWallet(wallet);
      }
    } catch (error) {
      console.error('Update last accessed error:', error);
    }
  }

  /**
   * Verify PIN
   */
  private async verifyPin(provider: string, providerId: string, pin: string): Promise<boolean> {
    try {
      const wallet = await this.getLocalWallet(provider, providerId);
      if (!wallet) return false;

      // Try to decrypt with PIN
      try {
        await this.decryptData(wallet.mnemonic, pin);
        return true;
      } catch {
        return false;
      }
    } catch (error) {
      console.error('Verify PIN error:', error);
      return false;
    }
  }

  /**
   * Encrypt data with PIN using AES-GCM (secure replacement for XOR)
   */
  private async encryptDataSecure(data: string, pin: string): Promise<string> {
    try {
      // Use KeyEncryptionService for proper AES-GCM encryption
      // Create a wallet credentials object for encryption
      const credentials = {
        mnemonic: data,
        privateKey: '', // Not used for mnemonic encryption
        publicKey: '',
        address: ''
      };
      
      // Encrypt using passphrase (PIN)
      const encrypted = await this.keyEncryption.encryptWallet(credentials, pin);
      
      // Return as JSON string for storage
      return JSON.stringify(encrypted);
    } catch (error) {
      console.error('Encrypt data error:', error);
      throw error;
    }
  }

  /**
   * Decrypt data with PIN using AES-GCM (XOR legacy removed)
   */
  private async decryptData(encryptedData: string, pin: string): Promise<string> {
    try {
      const encrypted: any = JSON.parse(encryptedData);
      
      // Require AES-GCM format
      if (!(encrypted && encrypted.algorithm && encrypted.salt && encrypted.iv)) {
        throw new Error('Legacy encryption is no longer supported. Please migrate your wallet.');
      }
      
      const decrypted = await this.keyEncryption.decryptWallet(encrypted, pin);
      return decrypted.mnemonic;
    } catch (error) {
      console.error('Decrypt data error:', error);
      throw new Error('Failed to decrypt. Legacy XOR encryption is no longer supported.');
    }
  }

  /**
   * Get device ID
   */
  private async getDeviceId(): Promise<string> {
    try {
      let deviceId = await SecureStore.getItemAsync('device_id');
      if (!deviceId) {
        deviceId = await Crypto.getRandomBytesAsync(16).then(bytes => 
          Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
        );
        await SecureStore.setItemAsync('device_id', deviceId);
      }
      return deviceId;
    } catch (error) {
      console.error('Get device ID error:', error);
      return 'unknown_device';
    }
  }

  /**
   * Delete wallet
   */
  async deleteWallet(provider: string, providerId: string): Promise<boolean> {
    try {
      // Delete local wallet
      const key = `${OnboarderService.STORAGE_KEY}_${provider}_${providerId}`;
      await SecureStore.deleteItemAsync(key);
      
      // Delete cloud wallet
      const cloudKey = `${OnboarderService.CLOUD_STORAGE_PREFIX}${provider}_${providerId}.json`;
      await remove({ key: cloudKey });
      
      return true;
    } catch (error) {
      console.error('Delete wallet error:', error);
      return false;
    }
  }

  /**
   * Get all wallets for provider
   */
  async getWalletsForProvider(provider: string): Promise<OnboarderCredentials[]> {
    try {
      // This would require scanning all stored wallets
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Get wallets for provider error:', error);
      return [];
    }
  }

  /**
   * Export seed phrase for a wallet
   */
  async exportOnboarderWalletSeedPhrase(
    provider: string,
    providerId: string,
    pin: string
  ): Promise<{ success: boolean; mnemonic?: string; error?: string }> {
    try {
      const credentials = await this.getLocalWallet(provider, providerId);
      if (!credentials) {
        return { success: false, error: 'Wallet not found' };
      }

      const isValidPin = await this.verifyPin(provider, providerId, pin);
      if (!isValidPin) {
        return { success: false, error: 'Invalid PIN' };
      }

      const mnemonic = await this.decryptData(credentials.mnemonic, pin);
      return { success: true, mnemonic };
    } catch (error: any) {
      console.error('Export seed phrase error:', error);
      return { success: false, error: error.message || 'Failed to export seed phrase' };
    }
  }
}
