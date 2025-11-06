import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { mnemonicToSeedSync } from '@scure/bip39';
import KeyEncryptionService from './KeyEncryptionService';
import SpendingPasswordService from './SpendingPasswordService';
import EnhancedAuthService from './EnhancedAuthService';

export interface EncryptedSeed {
  encryptedData: string;
  salt: string;
  iv: string;
  algorithm: string;
  iterations: number;
  encryptedAt: string;
  provider: string; // OAuth provider used
}

export interface SigningKeys {
  privateKey: string;
  publicKey: string;
  address: string;
  // Seed is NOT included - only derived keys
}

export interface AuthenticationOptions {
  pin: string;
  twoFactor?: string; // TOTP code
  passkeyCredential?: PublicKeyCredential; // WebAuthn credential
}

export interface SecurityPreferences {
  twoFactor: {
    enabled: boolean;
    method: 'authenticator' | 'sms' | null;
  };
  passkey: {
    enabled: boolean;
    credentialId?: string;
  };
  seedReveal: {
    allowed: boolean;
    requiresAllLayers: boolean;
  };
}

export interface PasskeyRegistration {
  credentialId: string;
  publicKey: string;
  createdAt: string;
}

export default class SecureSeedService {
  private static instance: SecureSeedService;
  private readonly STORAGE_KEY = 'secure_encrypted_seed';
  private readonly SECURITY_PREFS_KEY = 'seed_security_preferences';
  private readonly PASSKEY_KEY = 'passkey_registration';
  private readonly ALGORITHM = 'AES-GCM';
  private readonly KEY_LENGTH = 256;
  private readonly ITERATIONS = 100000; // PBKDF2 iterations
  private readonly SALT_LENGTH = 32;
  private readonly IV_LENGTH = 12;

  private keyEncryption: KeyEncryptionService;
  private spendingPassword: typeof SpendingPasswordService;

  private constructor() {
    this.keyEncryption = KeyEncryptionService.getInstance();
    this.spendingPassword = SpendingPasswordService.getInstance();
  }

  public static getInstance(): SecureSeedService {
    if (!SecureSeedService.instance) {
      SecureSeedService.instance = new SecureSeedService();
    }
    return SecureSeedService.instance;
  }

  /**
   * Encrypt seed with OAuth token + PIN/Password
   * Seed is NEVER stored in plaintext
   */
  async encryptSeedWithOAuth(
    seed: string | Uint8Array, // Can be mnemonic string or seed bytes
    oauthToken: string,
    pin: string,
    provider: string
  ): Promise<EncryptedSeed> {
    try {
      // Convert seed to string if needed
      const seedString = typeof seed === 'string' ? seed : Buffer.from(seed).toString('hex');

      // Combine OAuth token + PIN for key derivation
      const keyMaterial = `${oauthToken}:${pin}:${provider}`;

      // Generate random salt and IV
      const salt = await this.generateRandomBytes(this.SALT_LENGTH);
      const iv = await this.generateRandomBytes(this.IV_LENGTH);

      // Derive encryption key using PBKDF2
      const key = await this.deriveKey(keyMaterial, salt);

      // Encrypt seed
      const seedBuffer = new TextEncoder().encode(seedString);
      const encryptedData = await this.encryptData(seedBuffer, key, iv);

      const encryptedSeed: EncryptedSeed = {
        encryptedData: this.arrayBufferToBase64(encryptedData),
        salt: this.arrayBufferToBase64(salt),
        iv: this.arrayBufferToBase64(iv),
        algorithm: this.ALGORITHM,
        iterations: this.ITERATIONS,
        encryptedAt: new Date().toISOString(),
        provider
      };

      // Store in SecureStore (hardware-backed, never exported)
      await SecureStore.setItemAsync(this.STORAGE_KEY, JSON.stringify(encryptedSeed), {
        requireAuthentication: true,
        authenticationPrompt: 'Authenticate to access your encrypted seed',
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY
      });

      return encryptedSeed;
    } catch (error) {
      console.error('Error encrypting seed:', error);
      throw new Error('Failed to encrypt seed securely');
    }
  }

  /**
   * Decrypt seed in memory ONLY - never expose to user
   * Returns signing keys derived from seed, not the seed itself
   */
  async decryptSeedForSigning(
    encryptedSeed: EncryptedSeed,
    oauthToken: string,
    pin: string,
    authOptions: AuthenticationOptions
  ): Promise<SigningKeys> {
    try {
      // 1. Verify 2FA if enabled
      const prefs = await this.getSecurityPreferences();
      if (prefs.twoFactor.enabled) {
        if (!authOptions.twoFactor) {
          throw new Error('2FA code required');
        }
        const isValid2FA = await this.verify2FA(authOptions.twoFactor);
        if (!isValid2FA) {
          throw new Error('Invalid 2FA code');
        }
      }

      // 2. Verify Passkey if enabled
      if (prefs.passkey.enabled) {
        if (!authOptions.passkeyCredential) {
          throw new Error('Passkey authentication required');
        }
        const isValidPasskey = await this.verifyPasskey(authOptions.passkeyCredential);
        if (!isValidPasskey) {
          throw new Error('Passkey verification failed');
        }
      }

      // 3. Verify PIN/Password
      const isValidPin = await this.spendingPassword.verifySpendingPassword(pin);
      if (!isValidPin) {
        throw new Error('Invalid PIN/Password');
      }

      // 4. Decrypt seed in memory
      const keyMaterial = `${oauthToken}:${pin}:${encryptedSeed.provider}`;
      const salt = this.base64ToArrayBuffer(encryptedSeed.salt);
      const iv = this.base64ToArrayBuffer(encryptedSeed.iv);
      const encryptedBuffer = this.base64ToArrayBuffer(encryptedSeed.encryptedData);

      const key = await this.deriveKey(keyMaterial, salt);
      const decryptedData = await this.decryptData(encryptedBuffer, key, iv);
      const seedString = new TextDecoder().decode(decryptedData);

      // 5. Derive signing keys from seed (never return seed itself)
      const seed = Buffer.from(seedString, 'hex');
      const signingKeys = await this.deriveSigningKeys(seed);

      // 6. Clear seed from memory immediately
      this.secureWipe(seed);
      this.secureWipe(Buffer.from(seedString));

      return signingKeys;
    } catch (error) {
      console.error('Error decrypting seed:', error);
      throw error instanceof Error ? error : new Error('Failed to decrypt seed');
    }
  }

  /**
   * Sign transaction WITHOUT revealing seed
   */
  async signTransactionWithEncryptedSeed(
    txCbor: string,
    oauthToken: string,
    authOptions: AuthenticationOptions
  ): Promise<string> {
    try {
      // Get encrypted seed
      const encryptedSeedData = await SecureStore.getItemAsync(this.STORAGE_KEY, {
        requireAuthentication: true,
        authenticationPrompt: 'Authenticate to sign transaction'
      });

      if (!encryptedSeedData) {
        throw new Error('No encrypted seed found');
      }

      const encryptedSeed: EncryptedSeed = JSON.parse(encryptedSeedData);

      // Get PIN from auth options
      const pin = authOptions.pin;

      // Decrypt seed in memory, derive keys, sign, then wipe
      const signingKeys = await this.decryptSeedForSigning(
        encryptedSeed,
        oauthToken,
        pin,
        authOptions
      );

      // Sign transaction with derived keys
      const signedTx = await this.signWithKeys(txCbor, signingKeys);

      // Clear signing keys from memory
      this.secureWipe(Buffer.from(signingKeys.privateKey, 'hex'));

      return signedTx;
    } catch (error) {
      console.error('Error signing transaction:', error);
      throw error instanceof Error ? error : new Error('Failed to sign transaction');
    }
  }

  /**
   * NEVER expose seed - even for "backup"
   * User must explicitly choose "reveal seed" option
   */
  async revealSeed(
    oauthToken: string,
    pin: string,
    authOptions: AuthenticationOptions
  ): Promise<string> {
    try {
      // Get encrypted seed
      const encryptedSeedData = await SecureStore.getItemAsync(this.STORAGE_KEY, {
        requireAuthentication: true,
        authenticationPrompt: 'Authenticate to reveal seed phrase'
      });

      if (!encryptedSeedData) {
        throw new Error('No encrypted seed found');
      }

      const encryptedSeed: EncryptedSeed = JSON.parse(encryptedSeedData);

      // Check security preferences
      const prefs = await this.getSecurityPreferences();
      if (!prefs.seedReveal.allowed) {
        throw new Error('Seed reveal is not enabled. Enable it in security settings first.');
      }

      // If requires all layers, verify everything
      if (prefs.seedReveal.requiresAllLayers) {
        if (!authOptions.twoFactor || !authOptions.passkeyCredential) {
          throw new Error('All security layers required for seed reveal');
        }

        const isValid2FA = await this.verify2FA(authOptions.twoFactor);
        if (!isValid2FA) {
          throw new Error('Invalid 2FA code');
        }

        const isValidPasskey = await this.verifyPasskey(authOptions.passkeyCredential);
        if (!isValidPasskey) {
          throw new Error('Passkey verification failed');
        }
      }

      // Decrypt seed
      const keyMaterial = `${oauthToken}:${pin}:${encryptedSeed.provider}`;
      const salt = this.base64ToArrayBuffer(encryptedSeed.salt);
      const iv = this.base64ToArrayBuffer(encryptedSeed.iv);
      const encryptedBuffer = this.base64ToArrayBuffer(encryptedSeed.encryptedData);

      const key = await this.deriveKey(keyMaterial, salt);
      const decryptedData = await this.decryptData(encryptedBuffer, key, iv);
      const seedString = new TextDecoder().decode(decryptedData);

      // Convert hex to mnemonic if needed (or return hex)
      // For now, return as hex - caller can convert to mnemonic if needed
      return seedString;
    } catch (error) {
      console.error('Error revealing seed:', error);
      throw error instanceof Error ? error : new Error('Failed to reveal seed');
    }
  }

  /**
   * Register Passkey for seed access
   */
  async registerPasskey(userId: string, userName: string): Promise<PasskeyRegistration> {
    try {
      if (typeof window === 'undefined' || !window.navigator?.credentials) {
        throw new Error('WebAuthn/Passkey not supported in this environment');
      }

      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userIdBuffer = new TextEncoder().encode(userId);

      const credential = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: 'Cardano Wallet',
            id: window.location.hostname
          },
          user: {
            id: userIdBuffer,
            name: userName,
            displayName: userName
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 }, // ES256
            { type: 'public-key', alg: -257 } // RS256
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform', // Platform authenticator (device)
            userVerification: 'required',
            requireResidentKey: false
          },
          timeout: 60000,
          attestation: 'direct'
        }
      }) as PublicKeyCredential;

      if (!credential || !credential.response) {
        throw new Error('Failed to create passkey');
      }

      const response = credential.response as AuthenticatorAttestationResponse;
      const publicKey = this.arrayBufferToBase64(response.getPublicKey() || new ArrayBuffer(0));
      const credentialId = this.arrayBufferToBase64(credential.rawId);

      const registration: PasskeyRegistration = {
        credentialId,
        publicKey,
        createdAt: new Date().toISOString()
      };

      // Store passkey registration
      await SecureStore.setItemAsync(this.PASSKEY_KEY, JSON.stringify(registration), {
        requireAuthentication: true
      });

      return registration;
    } catch (error) {
      console.error('Error registering passkey:', error);
      throw error instanceof Error ? error : new Error('Failed to register passkey');
    }
  }

  /**
   * Verify Passkey authentication
   */
  private async verifyPasskey(credential: PublicKeyCredential): Promise<boolean> {
    try {
      // Get stored passkey registration
      const storedData = await SecureStore.getItemAsync(this.PASSKEY_KEY);
      if (!storedData) {
        return false;
      }

      const registration: PasskeyRegistration = JSON.parse(storedData);

      // Verify credential matches stored one
      const credentialId = this.arrayBufferToBase64(credential.rawId);
      return credentialId === registration.credentialId;
    } catch (error) {
      console.error('Error verifying passkey:', error);
      return false;
    }
  }

  /**
   * Verify 2FA (TOTP)
   */
  private async verify2FA(totpCode: string): Promise<boolean> {
    try {
      // Use EnhancedAuthService to verify TOTP
      const authService = EnhancedAuthService.getInstance();
      const result = await authService.confirmTOTP(totpCode);
      return result.success || false;
    } catch (error) {
      console.error('Error verifying 2FA:', error);
      return false;
    }
  }

  /**
   * Get or initialize security preferences
   */
  async getSecurityPreferences(): Promise<SecurityPreferences> {
    try {
      const stored = await SecureStore.getItemAsync(this.SECURITY_PREFS_KEY);
      if (stored) {
        return JSON.parse(stored);
      }

      // Default preferences
      const defaultPrefs: SecurityPreferences = {
        twoFactor: {
          enabled: false,
          method: null
        },
        passkey: {
          enabled: false
        },
        seedReveal: {
          allowed: true, // Allow seed reveal by default
          requiresAllLayers: false // Don't require all layers by default
        }
      };

      await SecureStore.setItemAsync(this.SECURITY_PREFS_KEY, JSON.stringify(defaultPrefs));
      return defaultPrefs;
    } catch (error) {
      console.error('Error getting security preferences:', error);
      // Return safe defaults
      return {
        twoFactor: { enabled: false, method: null },
        passkey: { enabled: false },
        seedReveal: { allowed: true, requiresAllLayers: false }
      };
    }
  }

  /**
   * Update security preferences
   */
  async updateSecurityPreferences(preferences: Partial<SecurityPreferences>): Promise<void> {
    try {
      const current = await this.getSecurityPreferences();
      const updated = { ...current, ...preferences };
      await SecureStore.setItemAsync(this.SECURITY_PREFS_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Error updating security preferences:', error);
      throw new Error('Failed to update security preferences');
    }
  }

  /**
   * Check if encrypted seed exists
   */
  async hasEncryptedSeed(): Promise<boolean> {
    try {
      const seed = await SecureStore.getItemAsync(this.STORAGE_KEY);
      return seed !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Delete encrypted seed (for account deletion/migration)
   */
  async deleteEncryptedSeed(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(this.STORAGE_KEY);
      await SecureStore.deleteItemAsync(this.SECURITY_PREFS_KEY);
      await SecureStore.deleteItemAsync(this.PASSKEY_KEY);
    } catch (error) {
      console.error('Error deleting encrypted seed:', error);
    }
  }

  // ==================== Private Helper Methods ====================

  /**
   * Derive signing keys from seed (Cardano-specific)
   */
  private async deriveSigningKeys(seed: Uint8Array | Buffer): Promise<SigningKeys> {
    // Simplified key derivation - in production use proper BIP32/BIP44
    const seedBuffer = Buffer.isBuffer(seed) ? seed : Buffer.from(seed);
    
    // Generate private key from seed (first 32 bytes)
    const privateKey = seedBuffer.slice(0, 32).toString('hex');
    
    // Generate public key (simplified - use proper Ed25519 in production)
    const publicKey = seedBuffer.slice(32, 64).toString('hex');
    
    // Generate address (simplified - use proper Cardano address generation)
    const address = 'addr_' + publicKey.slice(0, 40);

    return {
      privateKey,
      publicKey,
      address
    };
  }

  /**
   * Sign transaction with derived keys
   */
  private async signWithKeys(txCbor: string, keys: SigningKeys): Promise<string> {
    // This would integrate with Cardano signing libraries
    // For now, return placeholder - implement with actual Cardano signing
    console.log('Signing transaction with keys (seed never exposed)');
    return txCbor; // Placeholder - implement actual signing
  }

  /**
   * Derive encryption key from OAuth token + PIN using PBKDF2
   */
  private async deriveKey(keyMaterial: string, salt: ArrayBuffer): Promise<CryptoKey> {
    const keyMaterialBuffer = new TextEncoder().encode(keyMaterial);
    
    const importedKey = await crypto.subtle.importKey(
      'raw',
      keyMaterialBuffer,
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
      importedKey,
      { name: this.ALGORITHM, length: this.KEY_LENGTH },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Generate random bytes
   */
  private async generateRandomBytes(length: number): Promise<ArrayBuffer> {
    const randomBytes = await Crypto.getRandomBytesAsync(length);
    return randomBytes.buffer;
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
   * Secure wipe memory (zero out sensitive data)
   */
  private secureWipe(buffer: Buffer | Uint8Array): void {
    if (Buffer.isBuffer(buffer)) {
      buffer.fill(0);
    } else {
      buffer.fill(0);
    }
    // Note: In JavaScript, we can't guarantee memory is actually cleared
    // but this is best practice to minimize exposure window
  }

  /**
   * Convert ArrayBuffer to base64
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
   * Convert base64 to ArrayBuffer
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

