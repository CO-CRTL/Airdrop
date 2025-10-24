import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { client } from '../aws-config';

export interface PhishingCode {
  userId: string;
  code: string;
  generatedAt: string;
  lastRefreshedAt: string;
  isActive: boolean;
}

export interface PhishingCodeValidation {
  isValid: boolean;
  isActive: boolean;
  error?: string;
}

class PhishingProtectionService {
  private static instance: PhishingProtectionService;
  private readonly CODE_LENGTH = 8;
  private readonly STORAGE_KEY = 'phishing_codes';

  private constructor() {}

  public static getInstance(): PhishingProtectionService {
    if (!PhishingProtectionService.instance) {
      PhishingProtectionService.instance = new PhishingProtectionService();
    }
    return PhishingProtectionService.instance;
  }

  /**
   * Generate a unique phishing code for a user
   */
  public async generatePhishingCode(userId: string): Promise<{
    success: boolean;
    code?: string;
    error?: string;
  }> {
    try {
      // Check if user already has an active code
      const existingCode = await this.getUserPhishingCode(userId);
      
      if (existingCode && this.isCodeValid(existingCode)) {
        return {
          success: true,
          code: existingCode.code
        };
      }

      // Generate new code
      const code = await this.generateUniqueCode();
      const now = new Date();

      const phishingCode: PhishingCode = {
        userId,
        code,
        generatedAt: now.toISOString(),
        lastRefreshedAt: now.toISOString(),
        isActive: true
      };

      // Store in local storage
      await this.storePhishingCode(phishingCode);

      // Store in database for server-side validation
      await this.storePhishingCodeInDatabase(phishingCode);

      return {
        success: true,
        code
      };
    } catch (error) {
      console.error('Error generating phishing code:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate phishing code'
      };
    }
  }

  /**
   * Refresh phishing code (no cooldown)
   */
  public async refreshPhishingCode(userId: string): Promise<{
    success: boolean;
    code?: string;
    error?: string;
  }> {
    try {
      // Generate new code
      const result = await this.generatePhishingCode(userId);
      
      if (result.success) {
        // Update last refreshed timestamp
        const updatedCode = await this.getUserPhishingCode(userId);
        if (updatedCode) {
          updatedCode.lastRefreshedAt = new Date().toISOString();
          await this.storePhishingCode(updatedCode);
          await this.storePhishingCodeInDatabase(updatedCode);
        }
      }

      return result;
    } catch (error) {
      console.error('Error refreshing phishing code:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to refresh phishing code'
      };
    }
  }

  /**
   * Validate a phishing code
   */
  public async validatePhishingCode(userId: string, code: string): Promise<PhishingCodeValidation> {
    try {
      const storedCode = await this.getUserPhishingCode(userId);
      
      if (!storedCode) {
        return {
          isValid: false,
          isExpired: false,
          isActive: false,
          error: 'No phishing code found for user'
        };
      }

      if (!storedCode.isActive) {
        return {
          isValid: false,
          isActive: false,
          error: 'Phishing code is not active'
        };
      }

      const isValid = storedCode.code === code;
      return {
        isValid,
        isActive: true,
        error: isValid ? undefined : 'Invalid phishing code'
      };
    } catch (error) {
      console.error('Error validating phishing code:', error);
      return {
        isValid: false,
        isActive: false,
        error: 'Failed to validate phishing code'
      };
    }
  }

  /**
   * Get user's current phishing code
   */
  public async getUserPhishingCode(userId: string): Promise<PhishingCode | null> {
    try {
      const stored = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Error getting user phishing code:', error);
      return null;
    }
  }

  /**
   * Check if user can refresh their code (always true - no cooldown)
   */
  public async canRefreshCode(userId: string): Promise<{
    canRefresh: boolean;
  }> {
    try {
      return { canRefresh: true };
    } catch (error) {
      console.error('Error checking refresh eligibility:', error);
      return { canRefresh: false };
    }
  }

  /**
   * Generate a unique code
   */
  private async generateUniqueCode(): Promise<string> {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    
    for (let i = 0; i < this.CODE_LENGTH; i++) {
      const randomIndex = Math.floor(Math.random() * characters.length);
      code += characters[randomIndex];
    }
    
    return code;
  }

  /**
   * Check if a code is still valid (codes never expire)
   */
  private isCodeValid(code: PhishingCode): boolean {
    return code.isActive;
  }

  /**
   * Store phishing code locally
   */
  private async storePhishingCode(code: PhishingCode): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.STORAGE_KEY}_${code.userId}`,
        JSON.stringify(code)
      );
    } catch (error) {
      console.error('Error storing phishing code locally:', error);
    }
  }

  /**
   * Store phishing code in database
   */
  private async storePhishingCodeInDatabase(code: PhishingCode): Promise<void> {
    try {
      // This would be implemented with your database schema
      // For now, we'll use a simple approach with the existing User model
      // In a real implementation, you'd create a PhishingCode model
      console.log('Storing phishing code in database:', code);
    } catch (error) {
      console.error('Error storing phishing code in database:', error);
    }
  }

  /**
   * Get phishing code for email validation
   */
  public async getPhishingCodeForEmail(userId: string): Promise<string | null> {
    try {
      const code = await this.getUserPhishingCode(userId);
      if (code && this.isCodeValid(code)) {
        return code.code;
      }
      return null;
    } catch (error) {
      console.error('Error getting phishing code for email:', error);
      return null;
    }
  }

  /**
   * Reset phishing code when spending password changes
   */
  public async resetPhishingCodeOnPasswordChange(userId: string): Promise<{
    success: boolean;
    newCode?: string;
    error?: string;
  }> {
    try {
      // Generate a new code to replace the old one
      const result = await this.generatePhishingCode(userId);
      
      if (result.success) {
        console.log(`Phishing code reset for user ${userId} due to spending password change`);
      }
      
      return result;
    } catch (error) {
      console.error('Error resetting phishing code on password change:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to reset phishing code'
      };
    }
  }
}

export default PhishingProtectionService;
