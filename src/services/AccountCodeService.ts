import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateSecureRandomString } from '../utils/crypto';

export interface AccountCode {
  id: string;
  code: string;
  type: 'guardian' | 'teacher';
  createdBy: string; // User ID of guardian/teacher
  createdAt: Date;
  expiresAt: Date;
  maxUses: number;
  currentUses: number;
  isActive: boolean;
  description?: string;
}

export interface ChildAccountLink {
  childId: string;
  guardianId?: string;
  teacherId?: string;
  linkedAt: Date;
  accountCode: string;
  childAge: number;
  permissions: {
    canWithdraw: boolean;
    timeoutEnabled: boolean;
    maxTimeoutDays: number;
  };
  // Lifetime binding until age 21
  bindingUntilAge: number; // Always 21
  isPermanentlyBanned: boolean;
  banReason?: string;
  banDate?: Date;
  locationData?: {
    lastKnownLocation: {
      latitude: number;
      longitude: number;
      timestamp: Date;
    };
    locationPattern: 'scattered' | 'consolidated' | 'unknown';
    suspiciousLocations: Array<{
      latitude: number;
      longitude: number;
      timestamp: Date;
      reason: string;
    }>;
  };
}

export interface TimeoutSettings {
  isActive: boolean;
  timeoutType: '24h' | '7d' | 'custom';
  customHours?: number;
  startTime: Date;
  endTime: Date;
  reason?: string;
}

class AccountCodeService {
  private static instance: AccountCodeService;
  private readonly STORAGE_KEY = 'account_codes';
  private readonly CHILD_LINKS_KEY = 'child_account_links';
  private readonly TIMEOUTS_KEY = 'account_timeouts';

  private constructor() {}

  public static getInstance(): AccountCodeService {
    if (!AccountCodeService.instance) {
      AccountCodeService.instance = new AccountCodeService();
    }
    return AccountCodeService.instance;
  }

  /**
   * Generate a new account code for guardian/teacher verification
   */
  public async generateAccountCode(
    createdBy: string,
    type: 'guardian' | 'teacher',
    maxUses?: number,
    expiresInDays: number = 30,
    description?: string
  ): Promise<AccountCode> {
    // Set default max uses based on type
    const defaultMaxUses = type === 'guardian' ? 10 : 30;
    const finalMaxUses = maxUses || defaultMaxUses;
    try {
      const code = await generateSecureRandomString(8).toUpperCase();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + expiresInDays * 24 * 60 * 60 * 1000);

      const accountCode: AccountCode = {
        id: `code_${Date.now()}`,
        code,
        type,
        createdBy,
        createdAt: now,
        expiresAt,
        maxUses: finalMaxUses,
        currentUses: 0,
        isActive: true,
        description,
      };

      // Store the code
      const existingCodes = await this.getAccountCodes(createdBy);
      const updatedCodes = [...existingCodes, accountCode];
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${createdBy}`, JSON.stringify(updatedCodes));

      return accountCode;
    } catch (error) {
      console.error('Error generating account code:', error);
      throw new Error('Failed to generate account code');
    }
  }

  /**
   * Get all account codes for a user
   */
  public async getAccountCodes(userId: string): Promise<AccountCode[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (!data) return [];

      const codes: AccountCode[] = JSON.parse(data);
      return codes.map(code => ({
        ...code,
        createdAt: new Date(code.createdAt),
        expiresAt: new Date(code.expiresAt),
      }));
    } catch (error) {
      console.error('Error getting account codes:', error);
      return [];
    }
  }

  /**
   * Verify an account code and link child account
   */
  public async verifyAndLinkAccount(
    code: string,
    childId: string,
    childAge: number
  ): Promise<{ success: boolean; error?: string; link?: ChildAccountLink }> {
    try {
      // Find the code across all users
      const allCodes = await this.getAllAccountCodes();
      const accountCode = allCodes.find(c => c.code === code && c.isActive);

      if (!accountCode) {
        return { success: false, error: 'Invalid or expired account code' };
      }

      if (accountCode.currentUses >= accountCode.maxUses) {
        return { success: false, error: 'Account code has reached maximum uses' };
      }

      if (new Date() > accountCode.expiresAt) {
        return { success: false, error: 'Account code has expired' };
      }

      // Check if child is already linked
      const existingLinks = await this.getChildLinks(childId);
      const existingLink = existingLinks.find(link => 
        (accountCode.type === 'guardian' && link.guardianId === accountCode.createdBy) ||
        (accountCode.type === 'teacher' && link.teacherId === accountCode.createdBy)
      );

      if (existingLink) {
        return { success: false, error: 'Account already linked to this guardian/teacher' };
      }

      // Check guardian limit (max 2 guardians per child)
      if (accountCode.type === 'guardian') {
        const guardianCount = existingLinks.filter(link => link.guardianId).length;
        if (guardianCount >= 2) {
          return { success: false, error: 'Maximum of 2 guardians allowed per child account' };
        }
      }

      // Create the link with lifetime binding
      const link: ChildAccountLink = {
        childId,
        guardianId: accountCode.type === 'guardian' ? accountCode.createdBy : undefined,
        teacherId: accountCode.type === 'teacher' ? accountCode.createdBy : undefined,
        linkedAt: new Date(),
        accountCode: code,
        childAge,
        permissions: {
          canWithdraw: accountCode.type === 'guardian' || childAge >= 21,
          timeoutEnabled: true,
          maxTimeoutDays: accountCode.type === 'teacher' ? 7 : 30,
        },
        bindingUntilAge: 21, // Always bind until age 21
        isPermanentlyBanned: false,
      };

      // Store the link
      const updatedLinks = [...existingLinks, link];
      await AsyncStorage.setItem(`${this.CHILD_LINKS_KEY}_${childId}`, JSON.stringify(updatedLinks));

      // Update code usage
      await this.updateCodeUsage(accountCode.id, accountCode.createdBy);

      return { success: true, link };
    } catch (error) {
      console.error('Error verifying account code:', error);
      return { success: false, error: 'Failed to verify account code' };
    }
  }

  /**
   * Get all account codes (for verification purposes)
   */
  private async getAllAccountCodes(): Promise<AccountCode[]> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const codeKeys = keys.filter(key => key.startsWith(this.STORAGE_KEY));
      
      const allCodes: AccountCode[] = [];
      for (const key of codeKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const codes: AccountCode[] = JSON.parse(data);
          allCodes.push(...codes.map(code => ({
            ...code,
            createdAt: new Date(code.createdAt),
            expiresAt: new Date(code.expiresAt),
          })));
        }
      }
      
      return allCodes;
    } catch (error) {
      console.error('Error getting all account codes:', error);
      return [];
    }
  }

  /**
   * Get child account links
   */
  public async getChildLinks(childId: string): Promise<ChildAccountLink[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.CHILD_LINKS_KEY}_${childId}`);
      if (!data) return [];

      const links: ChildAccountLink[] = JSON.parse(data);
      return links.map(link => ({
        ...link,
        linkedAt: new Date(link.linkedAt),
      }));
    } catch (error) {
      console.error('Error getting child links:', error);
      return [];
    }
  }

  /**
   * Update code usage count
   */
  private async updateCodeUsage(codeId: string, userId: string): Promise<void> {
    try {
      const codes = await this.getAccountCodes(userId);
      const codeIndex = codes.findIndex(code => code.id === codeId);
      
      if (codeIndex !== -1) {
        codes[codeIndex].currentUses += 1;
        await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(codes));
      }
    } catch (error) {
      console.error('Error updating code usage:', error);
    }
  }

  /**
   * Set timeout for child account
   */
  public async setTimeoutForChild(
    childId: string,
    timeoutType: '24h' | '7d' | 'custom',
    customHours?: number,
    reason?: string
  ): Promise<boolean> {
    try {
      const now = new Date();
      let endTime: Date;

      switch (timeoutType) {
        case '24h':
          endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
          break;
        case '7d':
          endTime = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          break;
        case 'custom':
          if (!customHours) return false;
          endTime = new Date(now.getTime() + customHours * 60 * 60 * 1000);
          break;
        default:
          return false;
      }

      const timeout: TimeoutSettings = {
        isActive: true,
        timeoutType,
        customHours,
        startTime: now,
        endTime,
        reason,
      };

      await AsyncStorage.setItem(`${this.TIMEOUTS_KEY}_${childId}`, JSON.stringify(timeout));
      return true;
    } catch (error) {
      console.error('Error setting timeout:', error);
      return false;
    }
  }

  /**
   * Get timeout status for child account
   */
  public async getChildTimeout(childId: string): Promise<TimeoutSettings | null> {
    try {
      const data = await AsyncStorage.getItem(`${this.TIMEOUTS_KEY}_${childId}`);
      if (!data) return null;

      const timeout: TimeoutSettings = JSON.parse(data);
      return {
        ...timeout,
        startTime: new Date(timeout.startTime),
        endTime: new Date(timeout.endTime),
      };
    } catch (error) {
      console.error('Error getting child timeout:', error);
      return null;
    }
  }

  /**
   * Check if child account is currently timed out
   */
  public async isChildTimedOut(childId: string): Promise<boolean> {
    try {
      const timeout = await this.getChildTimeout(childId);
      if (!timeout || !timeout.isActive) return false;

      return new Date() < timeout.endTime;
    } catch (error) {
      console.error('Error checking timeout status:', error);
      return false;
    }
  }

  /**
   * Remove timeout for child account
   */
  public async removeTimeout(childId: string): Promise<boolean> {
    try {
      await AsyncStorage.removeItem(`${this.TIMEOUTS_KEY}_${childId}`);
      return true;
    } catch (error) {
      console.error('Error removing timeout:', error);
      return false;
    }
  }

  /**
   * Refresh an account code (generate new code, keep same settings)
   */
  public async refreshAccountCode(
    codeId: string,
    userId: string
  ): Promise<AccountCode | null> {
    try {
      const codes = await this.getAccountCodes(userId);
      const codeIndex = codes.findIndex(code => code.id === codeId);
      
      if (codeIndex === -1) return null;

      const oldCode = codes[codeIndex];
      const newCode = await generateSecureRandomString(8).toUpperCase();
      
      codes[codeIndex] = {
        ...oldCode,
        code: newCode,
        currentUses: 0,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      };

      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(codes));
      return codes[codeIndex];
    } catch (error) {
      console.error('Error refreshing account code:', error);
      return null;
    }
  }

  /**
   * Deactivate an account code
   */
  public async deactivateAccountCode(codeId: string, userId: string): Promise<boolean> {
    try {
      const codes = await this.getAccountCodes(userId);
      const codeIndex = codes.findIndex(code => code.id === codeId);
      
      if (codeIndex === -1) return false;

      codes[codeIndex].isActive = false;
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(codes));
      return true;
    } catch (error) {
      console.error('Error deactivating account code:', error);
      return false;
    }
  }

  /**
   * Get linked children for a parent/teacher
   */
  public async getLinkedChildren(userId: string): Promise<ChildAccountLink[]> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const linkKeys = keys.filter(key => key.startsWith(this.CHILD_LINKS_KEY));
      
      const allLinks: ChildAccountLink[] = [];
      for (const key of linkKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const links: ChildAccountLink[] = JSON.parse(data);
          const userLinks = links.filter(link => 
            link.parentId === userId || link.teacherId === userId
          );
          allLinks.push(...userLinks.map(link => ({
            ...link,
            linkedAt: new Date(link.linkedAt),
          })));
        }
      }
      
      return allLinks;
    } catch (error) {
      console.error('Error getting linked children:', error);
      return [];
    }
  }
}

export default AccountCodeService;
