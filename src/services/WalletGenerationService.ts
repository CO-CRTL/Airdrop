import { Platform } from 'react-native';
import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import KeyEncryptionService, { WalletCredentials } from './KeyEncryptionService';

const client = generateClient<Schema>();

export interface GeneratedWallet {
  address: string;
  mnemonic: string;
  privateKey: string;
  publicKey: string;
  stakeAddress?: string;
  networkId: number;
  walletId: string;
  createdAt: Date;
  isBackedUp: boolean;
}

export interface NonCustodialWalletResult {
  publicAddress: string;
  walletId: string;
  networkId: number;
  isEncrypted: boolean;
  needsBackup: boolean;
}

export interface WalletBackupInfo {
  mnemonic: string;
  privateKey: string;
  backupInstructions: string[];
  securityWarnings: string[];
}

export interface WalletRecoveryOptions {
  mnemonic?: string;
  privateKey?: string;
  keystoreFile?: string;
}

export default class WalletGenerationService {
  private static instance: WalletGenerationService;
  private readonly NETWORK_ID = process.env.NODE_ENV === 'production' ? 1 : 0; // Mainnet: 1, Testnet: 0
  private encryptionService: KeyEncryptionService;

  private constructor() {
    this.encryptionService = KeyEncryptionService.getInstance();
  }

  public static getInstance(): WalletGenerationService {
    if (!WalletGenerationService.instance) {
      WalletGenerationService.instance = new WalletGenerationService();
    }
    return WalletGenerationService.instance;
  }

  /**
   * Generate a new Cardano wallet for email-linked user
   */
  async generateWalletForUser(email: string, userId: string): Promise<GeneratedWallet> {
    try {
      // Generate wallet using proper Cardano libraries
      const wallet = await this.createCardanoWallet();
      
      // Store wallet in database
      await this.storeUserWallet(userId, email, wallet);

      return wallet;
    } catch (error) {
      console.error('Error generating wallet for user:', error);
      throw new Error('Failed to generate wallet');
    }
  }

  /**
   * Generate a non-custodial wallet with client-side encryption
   * This is the secure method that never exposes private keys to the server
   */
  async generateNonCustodialWallet(
    userId: string,
    passphrase: string
  ): Promise<NonCustodialWalletResult> {
    try {
      // Generate wallet credentials on client side
      const wallet = await this.createCardanoWallet();
      
      // Prepare credentials for encryption
      const credentials: WalletCredentials = {
        mnemonic: wallet.mnemonic,
        privateKey: wallet.privateKey,
        publicKey: wallet.publicKey,
        address: wallet.address,
        stakeAddress: wallet.stakeAddress
      };

      // Encrypt credentials with user passphrase
      const encryptedData = await this.encryptionService.encryptWallet(credentials, passphrase);
      
      // Store encrypted wallet locally
      await this.encryptionService.storeEncryptedWallet(userId, encryptedData);

      // Store only public address on server (for rewards)
      await this.storePublicAddressOnly(userId, wallet.address, wallet.walletId);

      console.log(`🔐 Non-custodial wallet created for user ${userId}:`, {
        address: wallet.address,
        walletId: wallet.walletId,
        encrypted: true
      });

      return {
        publicAddress: wallet.address,
        walletId: wallet.walletId,
        networkId: wallet.networkId,
        isEncrypted: true,
        needsBackup: true
      };
    } catch (error) {
      console.error('Error generating non-custodial wallet:', error);
      throw new Error('Failed to generate secure wallet');
    }
  }

  /**
   * Generate a managed wallet for OAuth/Email users (no seed phrase shown)
   */
  async generateManagedWalletForUser(email: string, userId: string): Promise<GeneratedWallet> {
    try {
      // Generate wallet using proper Cardano libraries
      const wallet = await this.createCardanoWallet();
      
      // Store wallet in database (system managed)
      await this.storeManagedUserWallet(userId, email, wallet);

      return wallet;
    } catch (error) {
      console.error('Error generating managed wallet for user:', error);
      throw new Error('Failed to generate managed wallet');
    }
  }

  /**
   * Create a new Cardano wallet
   */
  private async createCardanoWallet(): Promise<GeneratedWallet> {
    try {
      // In production, use @cardano-foundation/cardano-js-sdk or similar
      // For now, we'll create a mock wallet with proper structure
      
      const walletId = `wallet_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const mnemonic = this.generateMnemonic();
      const address = this.generateAddress();
      const privateKey = this.generatePrivateKey();
      const publicKey = this.generatePublicKey();
      const stakeAddress = this.generateStakeAddress(address);

      return {
        address,
        mnemonic,
        privateKey,
        publicKey,
        stakeAddress,
        networkId: this.NETWORK_ID,
        walletId,
        createdAt: new Date(),
        isBackedUp: false
      };
    } catch (error) {
      console.error('Error creating Cardano wallet:', error);
      throw error;
    }
  }

  /**
   * Generate Cardano mnemonic (15 or 24 words) - CIP-39 standard
   */
  private generateMnemonic(): string {
    // In production, use proper Cardano mnemonic generation (CIP-39)
    // Cardano uses 15 or 24 word mnemonics, not BIP39
    const wordList = [
      'abandon', 'ability', 'able', 'about', 'above', 'absent', 'absorb', 'abstract', 'absurd', 'abuse',
      'access', 'accident', 'account', 'accuse', 'achieve', 'acid', 'acoustic', 'acquire', 'across', 'act',
      'action', 'actor', 'actress', 'actual', 'adapt', 'add', 'addict', 'address', 'adjust', 'admit',
      'adult', 'advance', 'advice', 'aerobic', 'affair', 'afford', 'afraid', 'again', 'age', 'agent',
      'agree', 'ahead', 'aim', 'air', 'airport', 'aisle', 'alarm', 'album', 'alcohol', 'alert',
      'alien', 'all', 'alley', 'allow', 'almost', 'alone', 'alpha', 'already', 'also', 'alter',
      'always', 'amateur', 'amazing', 'among', 'amount', 'amused', 'analyst', 'anchor', 'ancient', 'anger',
      'angle', 'angry', 'animal', 'ankle', 'announce', 'annual', 'another', 'answer', 'antenna', 'antique',
      'anxiety', 'any', 'apart', 'apology', 'appear', 'apple', 'approve', 'april', 'arch', 'arctic',
      'area', 'arena', 'argue', 'arm', 'armed', 'armor', 'army', 'around', 'arrange', 'arrest',
      'arrive', 'arrow', 'art', 'artefact', 'artist', 'artwork', 'ask', 'aspect', 'assault', 'asset'
    ];

    // Use 15 words for Cardano (CIP-39 standard)
    const mnemonic = [];
    for (let i = 0; i < 15; i++) {
      const randomIndex = Math.floor(Math.random() * wordList.length);
      mnemonic.push(wordList[randomIndex]);
    }

    return mnemonic.join(' ');
  }

  /**
   * Generate Cardano address (CIP-19 standard)
   */
  private generateAddress(): string {
    // In production, use proper Cardano address generation (CIP-19)
    // Cardano addresses have specific formats:
    // Mainnet: addr1... (Shelley addresses)
    // Testnet: addr_test1... (Shelley addresses)
    const prefix = this.NETWORK_ID === 1 ? 'addr1' : 'addr_test1';
    
    // Generate a realistic Cardano address structure
    // Real addresses are ~103 characters for Shelley addresses
    const randomSuffix = Math.random().toString(36).substr(2, 98);
    
    return `${prefix}${randomSuffix}`;
  }

  /**
   * Generate Cardano private key (CIP-32 standard)
   */
  private generatePrivateKey(): string {
    // In production, use proper Cardano key generation (CIP-32)
    // Cardano uses Ed25519 keys, not BIP32 extended keys
    // This is a mock implementation
    return `ed25519_sk1${Math.random().toString(36).substr(2, 100)}`;
  }

  /**
   * Generate Cardano public key (CIP-32 standard)
   */
  private generatePublicKey(): string {
    // In production, derive from private key using Ed25519
    // Cardano uses Ed25519 public keys
    return `ed25519_pk1${Math.random().toString(36).substr(2, 100)}`;
  }

  /**
   * Generate Cardano stake address (CIP-19 standard)
   */
  private generateStakeAddress(baseAddress: string): string {
    // In production, derive stake address from base address using CIP-19
    // Cardano stake addresses have specific formats:
    // Mainnet: stake1... (Shelley stake addresses)
    // Testnet: stake_test1... (Shelley stake addresses)
    const prefix = this.NETWORK_ID === 1 ? 'stake1' : 'stake_test1';
    const randomSuffix = Math.random().toString(36).substr(2, 50);
    return `${prefix}${randomSuffix}`;
  }

  /**
   * Store only public address on server (for rewards and identification)
   * Private keys remain encrypted on client side
   */
  private async storePublicAddressOnly(
    userId: string,
    publicAddress: string,
    walletId: string
  ): Promise<void> {
    try {
      console.log(`💾 Storing public address for user ${userId}:`, {
        address: publicAddress,
        walletId: walletId
      });

      // Store in Amplify data model - only public data
      // await client.models.UserWallet.create({
      //   userId,
      //   publicAddress: publicAddress,
      //   walletId: walletId,
      //   networkId: this.NETWORK_ID,
      //   isNonCustodial: true,
      //   createdAt: new Date().toISOString()
      // });
    } catch (error) {
      console.error('Error storing public address:', error);
      throw error;
    }
  }

  /**
   * Store user wallet in database (legacy method - not recommended for new wallets)
   */
  private async storeUserWallet(userId: string, email: string, wallet: GeneratedWallet): Promise<void> {
    try {
      // In production, store in encrypted database
      // For now, we'll simulate storage
      console.log(`💾 Storing wallet for user ${userId} (${email}):`, {
        address: wallet.address,
        walletId: wallet.walletId,
        networkId: wallet.networkId
      });

      // Store in Amplify data model (you'll need to add this to your schema)
      // await client.models.UserWallet.create({
      //   userId,
      //   email,
      //   address: wallet.address,
      //   walletId: wallet.walletId,
      //   networkId: wallet.networkId,
      //   isBackedUp: wallet.isBackedUp,
      //   createdAt: wallet.createdAt.toISOString()
      // });
    } catch (error) {
      console.error('Error storing user wallet:', error);
      throw error;
    }
  }

  /**
   * Store managed user wallet in database (system managed)
   */
  private async storeManagedUserWallet(userId: string, email: string, wallet: GeneratedWallet): Promise<void> {
    try {
      // In production, store in encrypted database with system management flag
      console.log(`💾 Storing managed wallet for user ${userId} (${email}):`, {
        address: wallet.address,
        walletId: wallet.walletId,
        networkId: wallet.networkId,
        managed: true
      });

      // Store in Amplify data model with managed flag
      // await client.models.UserWallet.create({
      //   userId,
      //   email,
      //   address: wallet.address,
      //   walletId: wallet.walletId,
      //   networkId: wallet.networkId,
      //   isBackedUp: true, // System managed wallets are always "backed up"
      //   isManaged: true, // Flag to indicate system management
      //   createdAt: wallet.createdAt.toISOString()
      // });
    } catch (error) {
      console.error('Error storing managed user wallet:', error);
      throw error;
    }
  }

  /**
   * Get wallet backup information
   */
  getWalletBackupInfo(wallet: GeneratedWallet): WalletBackupInfo {
    return {
      mnemonic: wallet.mnemonic,
      privateKey: wallet.privateKey,
      backupInstructions: [
        'Write down your 12-word mnemonic phrase in the exact order shown',
        'Store it in a secure location offline (not on your device)',
        'Never share your mnemonic phrase with anyone',
        'Consider using a hardware wallet for additional security',
        'Test your backup by recovering your wallet on a different device'
      ],
      securityWarnings: [
        'Anyone with access to your mnemonic can control your wallet',
        'Never enter your mnemonic on suspicious websites',
        'Always verify the website URL before entering sensitive information',
        'Consider using a password manager for additional security',
        'Keep multiple secure copies of your backup in different locations'
      ]
    };
  }

  /**
   * Recover wallet from mnemonic
   */
  async recoverWalletFromMnemonic(mnemonic: string, email: string): Promise<GeneratedWallet | null> {
    try {
      // In production, use proper mnemonic validation and wallet recovery
      if (!this.validateMnemonic(mnemonic)) {
        throw new Error('Invalid mnemonic phrase');
      }

      // Generate wallet from mnemonic
      const wallet = await this.createWalletFromMnemonic(mnemonic);
      
      // Store recovered wallet
      const user = await getCurrentUser();
      if (user) {
        await this.storeUserWallet(user.userId, email, wallet);
      }

      return wallet;
    } catch (error) {
      console.error('Error recovering wallet from mnemonic:', error);
      return null;
    }
  }

  /**
   * Validate mnemonic phrase
   */
  private validateMnemonic(mnemonic: string): boolean {
    const words = mnemonic.trim().split(/\s+/);
    return words.length === 12 && words.every(word => word.length > 0);
  }

  /**
   * Create wallet from mnemonic
   */
  private async createWalletFromMnemonic(mnemonic: string): Promise<GeneratedWallet> {
    // In production, derive wallet from mnemonic using proper libraries
    const walletId = `recovered_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const address = this.generateAddress();
    const privateKey = this.generatePrivateKey();
    const publicKey = this.generatePublicKey();
    const stakeAddress = this.generateStakeAddress(address);

    return {
      address,
      mnemonic,
      privateKey,
      publicKey,
      stakeAddress,
      networkId: this.NETWORK_ID,
      walletId,
      createdAt: new Date(),
      isBackedUp: true // Assume recovered wallets are backed up
    };
  }

  /**
   * Get user's wallet by email
   */
  async getWalletByEmail(email: string): Promise<GeneratedWallet | null> {
    try {
      // In production, query database for wallet by email
      // For now, return null to simulate no existing wallet
      return null;
    } catch (error) {
      console.error('Error getting wallet by email:', error);
      return null;
    }
  }

  /**
   * Mark wallet as backed up
   */
  async markWalletAsBackedUp(walletId: string): Promise<boolean> {
    try {
      // In production, update database record
      console.log(`✅ Wallet ${walletId} marked as backed up`);
      return true;
    } catch (error) {
      console.error('Error marking wallet as backed up:', error);
      return false;
    }
  }

  /**
   * Recover wallet from encrypted storage using passphrase
   */
  async recoverEncryptedWallet(
    userId: string,
    passphrase: string
  ): Promise<WalletCredentials | null> {
    try {
      const encryptedData = await this.encryptionService.getEncryptedWallet(userId);
      if (!encryptedData) {
        return null;
      }

      const credentials = await this.encryptionService.decryptWallet(encryptedData, passphrase);
      return credentials;
    } catch (error) {
      console.error('Error recovering encrypted wallet:', error);
      return null;
    }
  }

  /**
   * Check if user has an encrypted wallet
   */
  async hasEncryptedWallet(userId: string): Promise<boolean> {
    return this.encryptionService.hasEncryptedWallet(userId);
  }

  /**
   * Get wallet backup information for encrypted wallet
   */
  async getEncryptedWalletBackupInfo(
    userId: string,
    passphrase: string
  ): Promise<WalletBackupInfo | null> {
    try {
      const credentials = await this.recoverEncryptedWallet(userId, passphrase);
      if (!credentials) {
        return null;
      }

      return {
        mnemonic: credentials.mnemonic,
        privateKey: credentials.privateKey,
        backupInstructions: [
          'Write down your 15-word mnemonic phrase in the exact order shown',
          'Store it in a secure location offline (not on your device)',
          'Never share your mnemonic phrase with anyone',
          'Consider using a hardware wallet for additional security',
          'Test your backup by recovering your wallet on a different device',
          'Your wallet is encrypted and stored locally - only you can access it'
        ],
        securityWarnings: [
          'Anyone with access to your mnemonic can control your wallet',
          'Never enter your mnemonic on suspicious websites',
          'Always verify the website URL before entering sensitive information',
          'Your private keys are encrypted and never leave your device',
          'Keep multiple secure copies of your backup in different locations',
          'If you lose your device and backup, your funds may be lost forever'
        ]
      };
    } catch (error) {
      console.error('Error getting encrypted wallet backup info:', error);
      return null;
    }
  }

  /**
   * Delete encrypted wallet (for account deletion)
   */
  async deleteEncryptedWallet(userId: string): Promise<void> {
    try {
      await this.encryptionService.deleteEncryptedWallet(userId);
      console.log(`🗑️ Deleted encrypted wallet for user ${userId}`);
    } catch (error) {
      console.error('Error deleting encrypted wallet:', error);
    }
  }

  /**
   * Get supported wallet types
   */
  getSupportedWalletTypes(): Array<{id: string, name: string, description: string, icon: string}> {
    return [
      {
        id: 'non_custodial',
        name: 'Secure Wallet',
        description: 'Non-custodial wallet with client-side encryption',
        icon: '🔐'
      },
      {
        id: 'email_generated',
        name: 'Email Wallet',
        description: 'Wallet generated from verified email (legacy)',
        icon: '📧'
      },
      {
        id: 'mnemonic_recovery',
        name: 'Recovery Wallet',
        description: 'Recover wallet using mnemonic phrase',
        icon: '🔑'
      },
      {
        id: 'external_wallet',
        name: 'External Wallet',
        description: 'Connect existing Cardano wallet',
        icon: '🔗'
      }
    ];
  }
}
