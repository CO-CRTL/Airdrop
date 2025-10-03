import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

export interface PinCredentials {
  pinHash: string;
  salt: string;
  createdAt: string;
  provider: 'google' | 'apple' | 'discord';
  providerId: string;
}

export interface PinVerificationResult {
  success: boolean;
  error?: string;
}

export default class PinService {
  private static instance: PinService;
  private static readonly PIN_STORAGE_KEY = 'oauth_pin_credentials';
  private static readonly PIN_ATTEMPTS_KEY = 'pin_attempts';
  private static readonly MAX_ATTEMPTS = 5;
  private static readonly LOCKOUT_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): PinService {
    if (!PinService.instance) {
      PinService.instance = new PinService();
    }
    return PinService.instance;
  }

  /**
   * Set PIN for OAuth wallet
   */
  async setPin(
    pin: string,
    provider: 'google' | 'apple' | 'discord',
    providerId: string
  ): Promise<PinVerificationResult> {
    try {
      // Validate PIN format
      if (!this.validatePinFormat(pin)) {
        return {
          success: false,
          error: 'PIN must be exactly 4 digits'
        };
      }

      // Generate salt
      const salt = await this.generateSalt();
      
      // Hash PIN with salt
      const pinHash = await this.hashPin(pin, salt);

      // Create credentials object
      const credentials: PinCredentials = {
        pinHash,
        salt,
        createdAt: new Date().toISOString(),
        provider,
        providerId
      };

      // Store encrypted credentials
      await this.storePinCredentials(credentials);

      return { success: true };
    } catch (error) {
      console.error('Error setting PIN:', error);
      return {
        success: false,
        error: 'Failed to set PIN. Please try again.'
      };
    }
  }

  /**
   * Verify PIN for OAuth wallet
   */
  async verifyPin(
    pin: string,
    provider: 'google' | 'apple' | 'discord',
    providerId: string
  ): Promise<PinVerificationResult> {
    try {
      // Check for lockout
      const lockoutStatus = await this.checkLockoutStatus();
      if (lockoutStatus.isLocked) {
        const remainingTime = Math.ceil((lockoutStatus.lockoutEnd - Date.now()) / 1000 / 60);
        return {
          success: false,
          error: `Too many failed attempts. Try again in ${remainingTime} minutes.`
        };
      }

      // Validate PIN format
      if (!this.validatePinFormat(pin)) {
        return {
          success: false,
          error: 'PIN must be exactly 4 digits'
        };
      }

      // Get stored credentials
      const credentials = await this.getPinCredentials(provider, providerId);
      if (!credentials) {
        return {
          success: false,
          error: 'No PIN found for this account. Please set a PIN first.'
        };
      }

      // Verify PIN
      const isValid = await this.verifyPinHash(pin, credentials.salt, credentials.pinHash);
      
      if (isValid) {
        // Reset failed attempts on successful verification
        await this.resetFailedAttempts();
        return { success: true };
      } else {
        // Record failed attempt
        await this.recordFailedAttempt();
        return {
          success: false,
          error: 'Incorrect PIN. Please try again.'
        };
      }
    } catch (error) {
      console.error('Error verifying PIN:', error);
      return {
        success: false,
        error: 'Failed to verify PIN. Please try again.'
      };
    }
  }

  /**
   * Check if PIN exists for OAuth account
   */
  async hasPin(provider: 'google' | 'apple' | 'discord', providerId: string): Promise<boolean> {
    try {
      const credentials = await this.getPinCredentials(provider, providerId);
      return !!credentials;
    } catch (error) {
      console.error('Error checking PIN existence:', error);
      return false;
    }
  }

  /**
   * Delete PIN for OAuth account
   */
  async deletePin(provider: 'google' | 'apple' | 'discord', providerId: string): Promise<boolean> {
    try {
      const stored = await SecureStore.getItemAsync(PinService.PIN_STORAGE_KEY);
      if (!stored) return true;

      const credentials = JSON.parse(stored) as PinCredentials[];
      const updatedCredentials = credentials.filter(
        cred => !(cred.provider === provider && cred.providerId === providerId)
      );

      if (updatedCredentials.length === 0) {
        await SecureStore.deleteItemAsync(PinService.PIN_STORAGE_KEY);
      } else {
        await SecureStore.setItemAsync(
          PinService.PIN_STORAGE_KEY,
          JSON.stringify(updatedCredentials)
        );
      }

      return true;
    } catch (error) {
      console.error('Error deleting PIN:', error);
      return false;
    }
  }

  /**
   * Validate PIN format
   */
  private validatePinFormat(pin: string): boolean {
    return /^\d{4}$/.test(pin);
  }

  /**
   * Generate random salt
   */
  private async generateSalt(): Promise<string> {
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    return Array.from(randomBytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Hash PIN with salt using PBKDF2
   */
  private async hashPin(pin: string, salt: string): Promise<string> {
    const pinBuffer = new TextEncoder().encode(pin);
    const saltBuffer = new Uint8Array(
      salt.match(/.{2}/g)!.map(byte => parseInt(byte, 16))
    );

    // Use Web Crypto API for PBKDF2
    const key = await crypto.subtle.importKey(
      'raw',
      pinBuffer,
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBuffer,
        iterations: 100000,
        hash: 'SHA-256'
      },
      key,
      256
    );

    return Array.from(new Uint8Array(derivedBits), byte => 
      byte.toString(16).padStart(2, '0')
    ).join('');
  }

  /**
   * Verify PIN hash
   */
  private async verifyPinHash(pin: string, salt: string, storedHash: string): Promise<boolean> {
    const computedHash = await this.hashPin(pin, salt);
    return computedHash === storedHash;
  }

  /**
   * Store PIN credentials
   */
  private async storePinCredentials(credentials: PinCredentials): Promise<void> {
    try {
      const stored = await SecureStore.getItemAsync(PinService.PIN_STORAGE_KEY);
      let allCredentials: PinCredentials[] = [];

      if (stored) {
        allCredentials = JSON.parse(stored);
        // Remove existing credentials for this provider/ID
        allCredentials = allCredentials.filter(
          cred => !(cred.provider === credentials.provider && cred.providerId === credentials.providerId)
        );
      }

      allCredentials.push(credentials);
      await SecureStore.setItemAsync(
        PinService.PIN_STORAGE_KEY,
        JSON.stringify(allCredentials)
      );
    } catch (error) {
      console.error('Error storing PIN credentials:', error);
      throw error;
    }
  }

  /**
   * Get PIN credentials for provider
   */
  private async getPinCredentials(
    provider: 'google' | 'apple' | 'discord',
    providerId: string
  ): Promise<PinCredentials | null> {
    try {
      const stored = await SecureStore.getItemAsync(PinService.PIN_STORAGE_KEY);
      if (!stored) return null;

      const credentials = JSON.parse(stored) as PinCredentials[];
      return credentials.find(
        cred => cred.provider === provider && cred.providerId === providerId
      ) || null;
    } catch (error) {
      console.error('Error getting PIN credentials:', error);
      return null;
    }
  }

  /**
   * Record failed PIN attempt
   */
  private async recordFailedAttempt(): Promise<void> {
    try {
      const stored = await SecureStore.getItemAsync(PinService.PIN_ATTEMPTS_KEY);
      const attempts = stored ? JSON.parse(stored) : { count: 0, lastAttempt: 0 };
      
      attempts.count += 1;
      attempts.lastAttempt = Date.now();

      await SecureStore.setItemAsync(
        PinService.PIN_ATTEMPTS_KEY,
        JSON.stringify(attempts)
      );
    } catch (error) {
      console.error('Error recording failed attempt:', error);
    }
  }

  /**
   * Reset failed attempts
   */
  private async resetFailedAttempts(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(PinService.PIN_ATTEMPTS_KEY);
    } catch (error) {
      console.error('Error resetting failed attempts:', error);
    }
  }

  /**
   * Check lockout status
   */
  private async checkLockoutStatus(): Promise<{ isLocked: boolean; lockoutEnd: number }> {
    try {
      const stored = await SecureStore.getItemAsync(PinService.PIN_ATTEMPTS_KEY);
      if (!stored) return { isLocked: false, lockoutEnd: 0 };

      const attempts = JSON.parse(stored);
      const now = Date.now();
      const timeSinceLastAttempt = now - attempts.lastAttempt;

      if (attempts.count >= PinService.MAX_ATTEMPTS && 
          timeSinceLastAttempt < PinService.LOCKOUT_DURATION) {
        return {
          isLocked: true,
          lockoutEnd: attempts.lastAttempt + PinService.LOCKOUT_DURATION
        };
      }

      return { isLocked: false, lockoutEnd: 0 };
    } catch (error) {
      console.error('Error checking lockout status:', error);
      return { isLocked: false, lockoutEnd: 0 };
    }
  }
}
