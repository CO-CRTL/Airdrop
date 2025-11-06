import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';
import ComprehensiveSettingsService from './ComprehensiveSettingsService';

export type PasswordType = 'pin' | 'password';

interface SpendingPasswordConfig {
  type: PasswordType;
  isSet: boolean;
  lastUpdated: string;
  // Note: We don't store the actual password, only metadata
}

interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
}

class SpendingPasswordService {
  private static instance: SpendingPasswordService;
  private config: SpendingPasswordConfig;
  private readonly STORAGE_KEY = 'spending_password_config';
  private readonly SALT = 'cardano_wallet_salt_2024'; // In production, use a more secure salt

  // Password requirements
  private readonly PIN_LENGTH = 6;
  private readonly PASSWORD_MIN_LENGTH = 8;
  private readonly PASSWORD_REQUIREMENTS = {
    minLength: 8,
    requireUppercase: true,
    requireSpecialChar: true,
    requireNumber: false // Optional
  };

  static getInstance(): SpendingPasswordService {
    if (!SpendingPasswordService.instance) {
      SpendingPasswordService.instance = new SpendingPasswordService();
    }
    return SpendingPasswordService.instance;
  }

  private settingsService: ComprehensiveSettingsService;

  private constructor() {
    this.config = this.getDefaultConfig();
    this.loadConfig();
    this.settingsService = ComprehensiveSettingsService.getInstance();
  }

  private getDefaultConfig(): SpendingPasswordConfig {
    return {
      type: 'pin',
      isSet: false,
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Load configuration from storage
   */
  private async loadConfig(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.config = { ...this.config, ...parsed };
      }
    } catch (error) {
      console.error('Error loading spending password config:', error);
    }
  }

  /**
   * Save configuration to storage
   */
  private async saveConfig(): Promise<void> {
    try {
      this.config.lastUpdated = new Date().toISOString();
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.config));
    } catch (error) {
      console.error('Error saving spending password config:', error);
    }
  }

  /**
   * Hash a password for storage
   */
  private hashPassword(password: string): string {
    return CryptoJS.PBKDF2(password, this.SALT, {
      keySize: 256 / 32,
      iterations: 10000
    }).toString();
  }

  /**
   * Validate PIN format
   */
  private validatePIN(pin: string): PasswordValidationResult {
    const errors: string[] = [];

    if (!pin) {
      errors.push('PIN is required');
    } else if (pin.length !== this.PIN_LENGTH) {
      errors.push(`PIN must be exactly ${this.PIN_LENGTH} digits`);
    } else if (!/^\d+$/.test(pin)) {
      errors.push('PIN must contain only digits');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate password format
   */
  private validatePassword(password: string): PasswordValidationResult {
    const errors: string[] = [];

    if (!password) {
      errors.push('Password is required');
    } else {
      if (password.length < this.PASSWORD_REQUIREMENTS.minLength) {
        errors.push(`Password must be at least ${this.PASSWORD_REQUIREMENTS.minLength} characters long`);
      }

      if (this.PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter');
      }

      if (this.PASSWORD_REQUIREMENTS.requireSpecialChar && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        errors.push('Password must contain at least one special character');
      }

      if (this.PASSWORD_REQUIREMENTS.requireNumber && !/\d/.test(password)) {
        errors.push('Password must contain at least one number');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Set spending password
   */
  async setSpendingPassword(type: PasswordType, password: string): Promise<PasswordValidationResult> {
    // Validate password based on type
    const validation = type === 'pin' 
      ? this.validatePIN(password) 
      : this.validatePassword(password);

    if (!validation.isValid) {
      return validation;
    }

    try {
      // Hash and store the password
      const hashedPassword = this.hashPassword(password);
      await AsyncStorage.setItem(`spending_password_${type}`, hashedPassword);

      // Update config
      this.config.type = type;
      this.config.isSet = true;
      this.config.lastUpdated = new Date().toISOString();
      await this.saveConfig();

      // Track password change in settings
      await this.trackPasswordChange('initial_setup');

      console.log(`Spending password set successfully (${type})`);
      return { isValid: true, errors: [] };
    } catch (error) {
      console.error('Error setting spending password:', error);
      return {
        isValid: false,
        errors: ['Failed to set spending password. Please try again.']
      };
    }
  }

  /**
   * Verify spending password
   */
  async verifySpendingPassword(password: string): Promise<boolean> {
    if (!this.config.isSet) {
      return false;
    }

    try {
      const storedHash = await AsyncStorage.getItem(`spending_password_${this.config.type}`);
      if (!storedHash) {
        return false;
      }

      const inputHash = this.hashPassword(password);
      return storedHash === inputHash;
    } catch (error) {
      console.error('Error verifying spending password:', error);
      return false;
    }
  }

  /**
   * Change spending password
   */
  async changeSpendingPassword(
    currentPassword: string, 
    newType: PasswordType, 
    newPassword: string
  ): Promise<PasswordValidationResult> {
    // Verify current password
    const isCurrentValid = await this.verifySpendingPassword(currentPassword);
    if (!isCurrentValid) {
      return {
        isValid: false,
        errors: ['Current password is incorrect']
      };
    }

    // Validate new password
    const validation = newType === 'pin' 
      ? this.validatePIN(newPassword) 
      : this.validatePassword(newPassword);

    if (!validation.isValid) {
      return validation;
    }

    try {
      // Remove old password
      await AsyncStorage.removeItem(`spending_password_${this.config.type}`);

      // Set new password
      const hashedPassword = this.hashPassword(newPassword);
      await AsyncStorage.setItem(`spending_password_${newType}`, hashedPassword);

      // Update config
      this.config.type = newType;
      this.config.isSet = true;
      this.config.lastUpdated = new Date().toISOString();
      await this.saveConfig();

      // Track password change in settings
      await this.trackPasswordChange('password');

      console.log(`Spending password changed successfully (${newType})`);
      return { isValid: true, errors: [] };
    } catch (error) {
      console.error('Error changing spending password:', error);
      return {
        isValid: false,
        errors: ['Failed to change spending password. Please try again.']
      };
    }
  }

  /**
   * Remove spending password
   */
  async removeSpendingPassword(currentPassword: string): Promise<boolean> {
    // Verify current password
    const isCurrentValid = await this.verifySpendingPassword(currentPassword);
    if (!isCurrentValid) {
      return false;
    }

    try {
      // Remove password
      await AsyncStorage.removeItem(`spending_password_${this.config.type}`);

      // Update config
      this.config.isSet = false;
      await this.saveConfig();

      console.log('Spending password removed successfully');
      return true;
    } catch (error) {
      console.error('Error removing spending password:', error);
      return false;
    }
  }

  /**
   * Check if spending password is set
   */
  isSpendingPasswordSet(): boolean {
    return this.config.isSet;
  }

  /**
   * Get current password type
   */
  getPasswordType(): PasswordType | null {
    return this.config.isSet ? this.config.type : null;
  }

  /**
   * Get password requirements for display
   */
  getPasswordRequirements(type: PasswordType): string[] {
    if (type === 'pin') {
      return [
        `Must be exactly ${this.PIN_LENGTH} digits`,
        'Only numbers allowed'
      ];
    } else {
      const requirements = [
        `At least ${this.PASSWORD_REQUIREMENTS.minLength} characters`
      ];

      if (this.PASSWORD_REQUIREMENTS.requireUppercase) {
        requirements.push('At least one uppercase letter');
      }

      if (this.PASSWORD_REQUIREMENTS.requireSpecialChar) {
        requirements.push('At least one special character');
      }

      if (this.PASSWORD_REQUIREMENTS.requireNumber) {
        requirements.push('At least one number');
      }

      return requirements;
    }
  }

  /**
   * Get spending password statistics
   */
  getStats(): {
    isSet: boolean;
    type: PasswordType | null;
    lastUpdated: string;
  } {
    return {
      isSet: this.config.isSet,
      type: this.config.isSet ? this.config.type : null,
      lastUpdated: this.config.lastUpdated
    };
  }

  /**
   * Reset to default configuration
   */
  async resetToDefaults(): Promise<void> {
    try {
      // Remove stored passwords
      await AsyncStorage.removeItem(`spending_password_pin`);
      await AsyncStorage.removeItem(`spending_password_password`);

      // Reset config
      this.config = this.getDefaultConfig();
      await this.saveConfig();

      console.log('Spending password configuration reset');
    } catch (error) {
      console.error('Error resetting spending password configuration:', error);
    }
  }

  /**
   * Track password changes in settings
   */
  private async trackPasswordChange(method: string): Promise<void> {
    try {
      // Get current user ID (you'll need to pass this or get from auth)
      // For now, using a placeholder - integrate with your auth system
      const userId = 'current_user'; // Replace with actual user ID

      const settings = await this.settingsService.getUserSettings(userId);
      
      if (!settings.security.passwordChangeTracking) {
        settings.security.passwordChangeTracking = {
          changeHistory: []
        };
      }

      // Update last changed timestamp
      settings.security.passwordChangeTracking.lastChanged = new Date().toISOString();

      // Add to history
      if (!settings.security.passwordChangeTracking.changeHistory) {
        settings.security.passwordChangeTracking.changeHistory = [];
      }

      settings.security.passwordChangeTracking.changeHistory.push({
        changedAt: new Date().toISOString(),
        method: method
      });

      // Keep only last 10 changes
      if (settings.security.passwordChangeTracking.changeHistory.length > 10) {
        settings.security.passwordChangeTracking.changeHistory = 
          settings.security.passwordChangeTracking.changeHistory.slice(-10);
      }

      await this.settingsService.updateSettings(userId, {
        security: settings.security
      });
    } catch (error) {
      console.error('Error tracking password change:', error);
      // Don't throw - password change still succeeded
    }
  }

  /**
   * Get password change history
   */
  async getPasswordChangeHistory(userId: string): Promise<Array<{
    changedAt: string;
    method: string;
  }>> {
    try {
      const settings = await this.settingsService.getUserSettings(userId);
      return settings.security.passwordChangeTracking?.changeHistory || [];
    } catch (error) {
      console.error('Error getting password change history:', error);
      return [];
    }
  }

  /**
   * Get last password change timestamp
   */
  async getLastPasswordChange(userId: string): Promise<string | null> {
    try {
      const settings = await this.settingsService.getUserSettings(userId);
      return settings.security.passwordChangeTracking?.lastChanged || null;
    } catch (error) {
      console.error('Error getting last password change:', error);
      return null;
    }
  }
}

export default SpendingPasswordService;
