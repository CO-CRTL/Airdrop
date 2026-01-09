/**
 * Two Factor Authentication Service
 * 
 * 6-digit PIN authentication for:
 * - Creative channels
 * - Transactions with value
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

export interface TwoFactorConfig {
  userId: string;
  enabled: boolean;
  pinHash: string; // Hashed PIN
  salt: string;
  createdAt: Date;
  lastChanged?: Date;
  requiredFor: {
    creativeChannels: boolean;
    transactions: boolean;
    transactionMinValue?: number; // Minimum value requiring PIN
  };
}

export interface TwoFactorChallenge {
  id: string;
  userId: string;
  context: 'creative_channel' | 'transaction' | 'other';
  contextId?: string; // ID of the channel/transaction
  transactionValue?: number;
  createdAt: Date;
  expiresAt: Date;
  verified: boolean;
  attempts: number;
  maxAttempts: number;
}

class TwoFactorService {
  private static instance: TwoFactorService;
  private readonly CONFIG_KEY = 'two_factor_config';
  private readonly CHALLENGES_KEY = 'two_factor_challenges';
  private readonly PIN_LENGTH = 6;
  private readonly MAX_ATTEMPTS = 3;
  private readonly CHALLENGE_EXPIRY_MINUTES = 10;
  private configs: Map<string, TwoFactorConfig> = new Map();
  private challenges: Map<string, TwoFactorChallenge> = new Map();

  private constructor() {
    this.loadConfigs();
    this.loadChallenges();
    this.cleanupExpiredChallenges();
  }

  public static getInstance(): TwoFactorService {
    if (!TwoFactorService.instance) {
      TwoFactorService.instance = new TwoFactorService();
    }
    return TwoFactorService.instance;
  }

  /**
   * Setup 2FA with PIN
   */
  async setup2FA(
    userId: string,
    pin: string,
    requiredFor: {
      creativeChannels?: boolean;
      transactions?: boolean;
      transactionMinValue?: number;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (pin.length !== this.PIN_LENGTH || !/^\d+$/.test(pin)) {
        return { success: false, error: `PIN must be ${this.PIN_LENGTH} digits` };
      }

      // Generate salt
      const salt = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        `${Date.now()}_${Math.random()}`
      );

      // Hash PIN with salt
      const pinHash = await this.hashPin(pin, salt);

      const config: TwoFactorConfig = {
        userId,
        enabled: true,
        pinHash,
        salt,
        createdAt: new Date(),
        requiredFor: {
          creativeChannels: requiredFor.creativeChannels ?? false,
          transactions: requiredFor.transactions ?? false,
          transactionMinValue: requiredFor.transactionMinValue,
        },
      };

      this.configs.set(userId, config);
      await this.saveConfigs();

      return { success: true };
    } catch (error) {
      console.error('Error setting up 2FA:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to setup 2FA',
      };
    }
  }

  /**
   * Change PIN
   */
  async changePin(
    userId: string,
    currentPin: string,
    newPin: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const config = this.configs.get(userId);
      if (!config || !config.enabled) {
        return { success: false, error: '2FA not enabled' };
      }

      // Verify current PIN
      const isValid = await this.verifyPin(userId, currentPin);
      if (!isValid) {
        return { success: false, error: 'Current PIN is incorrect' };
      }

      if (newPin.length !== this.PIN_LENGTH || !/^\d+$/.test(newPin)) {
        return { success: false, error: `PIN must be ${this.PIN_LENGTH} digits` };
      }

      // Generate new salt and hash
      const salt = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        `${Date.now()}_${Math.random()}`
      );
      const pinHash = await this.hashPin(newPin, salt);

      config.pinHash = pinHash;
      config.salt = salt;
      config.lastChanged = new Date();

      this.configs.set(userId, config);
      await this.saveConfigs();

      return { success: true };
    } catch (error) {
      console.error('Error changing PIN:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to change PIN',
      };
    }
  }

  /**
   * Create challenge for creative channel or transaction
   */
  async createChallenge(params: {
    userId: string;
    context: 'creative_channel' | 'transaction';
    contextId?: string;
    transactionValue?: number;
  }): Promise<{ success: boolean; challengeId?: string; required?: boolean; error?: string }> {
    try {
      const config = this.configs.get(params.userId);
      if (!config || !config.enabled) {
        return { success: true, required: false };
      }

      // Check if 2FA is required for this context
      let required = false;
      
      if (params.context === 'creative_channel' && config.requiredFor.creativeChannels) {
        required = true;
      } else if (params.context === 'transaction' && config.requiredFor.transactions) {
        if (config.requiredFor.transactionMinValue) {
          required = (params.transactionValue || 0) >= config.requiredFor.transactionMinValue;
        } else {
          required = true;
        }
      }

      if (!required) {
        return { success: true, required: false };
      }

      const challengeId = `challenge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + this.CHALLENGE_EXPIRY_MINUTES);

      const challenge: TwoFactorChallenge = {
        id: challengeId,
        userId: params.userId,
        context: params.context,
        contextId: params.contextId,
        transactionValue: params.transactionValue,
        createdAt: new Date(),
        expiresAt,
        verified: false,
        attempts: 0,
        maxAttempts: this.MAX_ATTEMPTS,
      };

      this.challenges.set(challengeId, challenge);
      await this.saveChallenges();

      return { success: true, challengeId, required: true };
    } catch (error) {
      console.error('Error creating challenge:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create challenge',
      };
    }
  }

  /**
   * Verify PIN for challenge
   */
  async verifyChallenge(
    challengeId: string,
    pin: string
  ): Promise<{ success: boolean; verified: boolean; error?: string }> {
    try {
      const challenge = this.challenges.get(challengeId);
      if (!challenge) {
        return { success: false, verified: false, error: 'Challenge not found' };
      }

      // Check if expired
      if (new Date() > challenge.expiresAt) {
        this.challenges.delete(challengeId);
        await this.saveChallenges();
        return { success: false, verified: false, error: 'Challenge expired' };
      }

      // Check attempts
      if (challenge.attempts >= challenge.maxAttempts) {
        this.challenges.delete(challengeId);
        await this.saveChallenges();
        return { success: false, verified: false, error: 'Maximum attempts exceeded' };
      }

      // Verify PIN
      const isValid = await this.verifyPin(challenge.userId, pin);
      
      challenge.attempts += 1;

      if (isValid) {
        challenge.verified = true;
        this.challenges.set(challengeId, challenge);
        await this.saveChallenges();
        return { success: true, verified: true };
      } else {
        this.challenges.set(challengeId, challenge);
        await this.saveChallenges();
        return { success: true, verified: false, error: 'Invalid PIN' };
      }
    } catch (error) {
      console.error('Error verifying challenge:', error);
      return {
        success: false,
        verified: false,
        error: error instanceof Error ? error.message : 'Failed to verify challenge',
      };
    }
  }

  /**
   * Check if challenge is verified
   */
  isChallengeVerified(challengeId: string): boolean {
    const challenge = this.challenges.get(challengeId);
    if (!challenge) return false;
    
    if (new Date() > challenge.expiresAt) {
      return false;
    }
    
    return challenge.verified;
  }

  /**
   * Hash PIN with salt
   */
  private async hashPin(pin: string, salt: string): Promise<string> {
    const combined = `${pin}_${salt}`;
    return await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      combined
    );
  }

  /**
   * Verify PIN
   */
  private async verifyPin(userId: string, pin: string): Promise<boolean> {
    const config = this.configs.get(userId);
    if (!config || !config.enabled) {
      return false;
    }

    const hash = await this.hashPin(pin, config.salt);
    return hash === config.pinHash;
  }

  /**
   * Get 2FA config for user
   */
  getConfig(userId: string): TwoFactorConfig | null {
    return this.configs.get(userId) || null;
  }

  /**
   * Disable 2FA
   */
  async disable2FA(userId: string, pin: string): Promise<{ success: boolean; error?: string }> {
    try {
      const isValid = await this.verifyPin(userId, pin);
      if (!isValid) {
        return { success: false, error: 'PIN is incorrect' };
      }

      const config = this.configs.get(userId);
      if (config) {
        config.enabled = false;
        this.configs.set(userId, config);
        await this.saveConfigs();
      }

      return { success: true };
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disable 2FA',
      };
    }
  }

  /**
   * Update 2FA requirements
   */
  async updateRequirements(
    userId: string,
    requirements: Partial<TwoFactorConfig['requiredFor']>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const config = this.configs.get(userId);
      if (!config || !config.enabled) {
        return { success: false, error: '2FA not enabled' };
      }

      config.requiredFor = {
        ...config.requiredFor,
        ...requirements,
      };

      this.configs.set(userId, config);
      await this.saveConfigs();

      return { success: true };
    } catch (error) {
      console.error('Error updating requirements:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update requirements',
      };
    }
  }

  /**
   * Cleanup expired challenges
   */
  private cleanupExpiredChallenges(): void {
    const now = new Date();
    for (const [challengeId, challenge] of this.challenges.entries()) {
      if (now > challenge.expiresAt) {
        this.challenges.delete(challengeId);
      }
    }
    this.saveChallenges();
  }

  // Storage methods
  private async loadConfigs(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.CONFIG_KEY);
      if (stored) {
        const configs = JSON.parse(stored);
        configs.forEach((c: any) => {
          this.configs.set(c.userId, {
            ...c,
            createdAt: new Date(c.createdAt),
            lastChanged: c.lastChanged ? new Date(c.lastChanged) : undefined,
          });
        });
      }
    } catch (error) {
      console.error('Error loading configs:', error);
    }
  }

  private async saveConfigs(): Promise<void> {
    try {
      const configs = Array.from(this.configs.values());
      await AsyncStorage.setItem(this.CONFIG_KEY, JSON.stringify(configs));
    } catch (error) {
      console.error('Error saving configs:', error);
    }
  }

  private async loadChallenges(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.CHALLENGES_KEY);
      if (stored) {
        const challenges = JSON.parse(stored);
        challenges.forEach((c: any) => {
          this.challenges.set(c.id, {
            ...c,
            createdAt: new Date(c.createdAt),
            expiresAt: new Date(c.expiresAt),
          });
        });
      }
    } catch (error) {
      console.error('Error loading challenges:', error);
    }
  }

  private async saveChallenges(): Promise<void> {
    try {
      const challenges = Array.from(this.challenges.values());
      await AsyncStorage.setItem(this.CHALLENGES_KEY, JSON.stringify(challenges));
    } catch (error) {
      console.error('Error saving challenges:', error);
    }
  }
}

export default TwoFactorService.getInstance();

