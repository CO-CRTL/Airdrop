import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export interface EncryptedWalletData {
  encryptedData: string;
  salt: string;
  iv: string;
  algorithm: string;
  iterations: number;
}

export interface WalletCredentials {
  mnemonic: string;
  privateKey: string;
  publicKey: string;
  address: string;
  stakeAddress?: string;
}

export default class KeyEncryptionService {
  private static instance: KeyEncryptionService;
  private readonly ALGORITHM = 'AES-GCM';
  private readonly KEY_LENGTH = 256;
  private readonly ITERATIONS = 100000; // PBKDF2 iterations
  private readonly SALT_LENGTH = 32;
  private readonly IV_LENGTH = 12;

  private constructor() {}

  public static getInstance(): KeyEncryptionService {
    if (!KeyEncryptionService.instance) {
      KeyEncryptionService.instance = new KeyEncryptionService();
    }
    return KeyEncryptionService.instance;
  }

  /**
   * Encrypt wallet credentials with user passphrase
   */
  async encryptWallet(
    credentials: WalletCredentials,
    passphrase: string
  ): Promise<EncryptedWalletData> {
    try {
      // Generate random salt and IV
      const salt = await this.generateRandomBytes(this.SALT_LENGTH);
      const iv = await this.generateRandomBytes(this.IV_LENGTH);

      // Derive encryption key from passphrase using PBKDF2
      const key = await this.deriveKey(passphrase, salt);

      // Prepare data for encryption
      const dataToEncrypt = JSON.stringify(credentials);
      const dataBuffer = new TextEncoder().encode(dataToEncrypt);

      // Encrypt using Web Crypto API (AES-GCM)
      const encryptedData = await this.encryptData(dataBuffer, key, iv);

      return {
        encryptedData: this.arrayBufferToBase64(encryptedData),
        salt: this.arrayBufferToBase64(salt),
        iv: this.arrayBufferToBase64(iv),
        algorithm: this.ALGORITHM,
        iterations: this.ITERATIONS
      };
    } catch (error) {
      console.error('Error encrypting wallet:', error);
      throw new Error('Failed to encrypt wallet data');
    }
  }

  /**
   * Decrypt wallet credentials with user passphrase
   */
  async decryptWallet(
    encryptedData: EncryptedWalletData,
    passphrase: string
  ): Promise<WalletCredentials> {
    try {
      // Convert base64 back to ArrayBuffer
      const salt = this.base64ToArrayBuffer(encryptedData.salt);
      const iv = this.base64ToArrayBuffer(encryptedData.iv);
      const encryptedBuffer = this.base64ToArrayBuffer(encryptedData.encryptedData);

      // Derive the same key from passphrase
      const key = await this.deriveKey(passphrase, salt);

      // Decrypt the data
      const decryptedData = await this.decryptData(encryptedBuffer, key, iv);
      const decryptedString = new TextDecoder().decode(decryptedData);

      return JSON.parse(decryptedString);
    } catch (error) {
      console.error('Error decrypting wallet:', error);
      throw new Error('Invalid passphrase or corrupted wallet data');
    }
  }

  /**
   * Store encrypted wallet locally
   */
  async storeEncryptedWallet(
    userId: string,
    encryptedData: EncryptedWalletData
  ): Promise<void> {
    try {
      const key = `encrypted_wallet_${userId}`;
      const data = JSON.stringify(encryptedData);
      
      await SecureStore.setItemAsync(key, data, {
        requireAuthentication: true,
        authenticationPrompt: 'Authenticate to access your wallet'
      });
    } catch (error) {
      console.error('Error storing encrypted wallet:', error);
      throw new Error('Failed to store wallet securely');
    }
  }

  /**
   * Retrieve encrypted wallet from local storage
   */
  async getEncryptedWallet(userId: string): Promise<EncryptedWalletData | null> {
    try {
      const key = `encrypted_wallet_${userId}`;
      const data = await SecureStore.getItemAsync(key, {
        requireAuthentication: true,
        authenticationPrompt: 'Authenticate to access your wallet'
      });

      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error retrieving encrypted wallet:', error);
      return null;
    }
  }

  /**
   * Delete encrypted wallet from local storage
   */
  async deleteEncryptedWallet(userId: string): Promise<void> {
    try {
      const key = `encrypted_wallet_${userId}`;
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error('Error deleting encrypted wallet:', error);
    }
  }

  /**
   * Check if user has an encrypted wallet stored
   */
  async hasEncryptedWallet(userId: string): Promise<boolean> {
    try {
      const wallet = await this.getEncryptedWallet(userId);
      return wallet !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate random bytes using expo-crypto
   */
  private async generateRandomBytes(length: number): Promise<ArrayBuffer> {
    const randomBytes = await Crypto.getRandomBytesAsync(length);
    return randomBytes.buffer;
  }

  /**
   * Derive encryption key from passphrase using PBKDF2
   */
  private async deriveKey(passphrase: string, salt: ArrayBuffer): Promise<CryptoKey> {
    const passphraseBuffer = new TextEncoder().encode(passphrase);
    
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      passphraseBuffer,
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: this.ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: this.ALGORITHM, length: this.KEY_LENGTH },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypt data using AES-GCM
   */
  private async encryptData(
    data: ArrayBuffer,
    key: CryptoKey,
    iv: ArrayBuffer
  ): Promise<ArrayBuffer> {
    return crypto.subtle.encrypt(
      {
        name: this.ALGORITHM,
        iv: iv
      },
      key,
      data
    );
  }

  /**
   * Decrypt data using AES-GCM
   */
  private async decryptData(
    encryptedData: ArrayBuffer,
    key: CryptoKey,
    iv: ArrayBuffer
  ): Promise<ArrayBuffer> {
    return crypto.subtle.decrypt(
      {
        name: this.ALGORITHM,
        iv: iv
      },
      key,
      encryptedData
    );
  }

  /**
   * Convert ArrayBuffer to base64 string
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Convert base64 string to ArrayBuffer
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  /**
   * Validate passphrase strength
   */
  validatePassphraseStrength(passphrase: string): {
    isValid: boolean;
    score: number;
    feedback: string[];
  } {
    const feedback: string[] = [];
    let score = 0;

    if (passphrase.length < 8) {
      feedback.push('Passphrase must be at least 8 characters long');
    } else {
      score += 1;
    }

    if (passphrase.length >= 12) {
      score += 1;
    }

    if (!/[a-z]/.test(passphrase)) {
      feedback.push('Include lowercase letters');
    } else {
      score += 1;
    }

    if (!/[A-Z]/.test(passphrase)) {
      feedback.push('Include uppercase letters');
    } else {
      score += 1;
    }

    if (!/[0-9]/.test(passphrase)) {
      feedback.push('Include numbers');
    } else {
      score += 1;
    }

    if (!/[^a-zA-Z0-9]/.test(passphrase)) {
      feedback.push('Include special characters');
    } else {
      score += 1;
    }

    return {
      isValid: score >= 4,
      score,
      feedback
    };
  }
}
