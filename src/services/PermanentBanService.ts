import AsyncStorage from '@react-native-async-storage/async-storage';
import AccountCodeService from './AccountCodeService';
import LocationDetectionService from './LocationDetectionService';

export interface PermanentBan {
  userId: string;
  bannedAt: Date;
  banReason: string;
  confidence: number;
  flags: string[];
  locationData?: any;
  accountHistory?: any;
  parentUnlockCode?: string;
  isUnlocked: boolean;
  unlockedAt?: Date;
  unlockedBy?: string; // Parent ID who unlocked
}

export interface BanDecision {
  shouldBan: boolean;
  confidence: number;
  reason: string;
  flags: string[];
  requiresParentUnlock: boolean;
}

class PermanentBanService {
  private static instance: PermanentBanService;
  private readonly STORAGE_KEY = 'permanent_bans';
  private readonly BAN_LOGS_KEY = 'ban_logs';

  private constructor() {}

  public static getInstance(): PermanentBanService {
    if (!PermanentBanService.instance) {
      PermanentBanService.instance = new PermanentBanService();
    }
    return PermanentBanService.instance;
  }

  /**
   * Evaluate if a user should be permanently banned
   */
  public async evaluateForBan(
    userId: string,
    declaredAge: number,
    accountCreatedAt: Date,
    lastActivityAt: Date,
    accountHistory?: any
  ): Promise<BanDecision> {
    try {
      // Get location data
      const locationData = await LocationDetectionService.getInstance().analyzeLocationPattern(userId, 'child');
      
      // Get suspicious underage detection
      const suspiciousDetection = await this.detectSuspiciousUnderagePattern(
        userId,
        declaredAge,
        accountCreatedAt,
        lastActivityAt,
        accountHistory,
        locationData
      );

      // Get linked children to check for parent/teacher verification
      const childLinks = await AccountCodeService.getInstance().getChildLinks(userId);
      const hasParentVerification = childLinks.some(link => link.parentId);
      const hasTeacherVerification = childLinks.some(link => link.teacherId);

      // Determine ban decision
      let shouldBan = false;
      let confidence = suspiciousDetection.confidence;
      let reason = '';
      let flags = suspiciousDetection.flags;
      let requiresParentUnlock = false;

      // High confidence ban (70%+)
      if (confidence >= 0.7) {
        shouldBan = true;
        reason = 'High confidence of underage user based on multiple factors';
        requiresParentUnlock = true;
      }
      // Medium confidence ban (50%+) but only if no parent verification
      else if (confidence >= 0.5 && !hasParentVerification) {
        shouldBan = true;
        reason = 'Moderate confidence of underage user, no parent verification found';
        requiresParentUnlock = true;
      }
      // Low confidence but multiple suspicious factors
      else if (confidence >= 0.3 && flags.length >= 3) {
        shouldBan = true;
        reason = 'Multiple suspicious factors detected, requires verification';
        requiresParentUnlock = true;
      }

      // Add location-based flags
      if (locationData.pattern === 'scattered' && locationData.confidence > 0.6) {
        flags.push('Scattered location pattern detected');
      }

      if (locationData.analysis.suspiciousFactors.length > 0) {
        flags.push(...locationData.analysis.suspiciousFactors);
      }

      return {
        shouldBan,
        confidence,
        reason,
        flags,
        requiresParentUnlock,
      };
    } catch (error) {
      console.error('Error evaluating for ban:', error);
      return {
        shouldBan: false,
        confidence: 0,
        reason: 'Evaluation failed',
        flags: ['System error'],
        requiresParentUnlock: false,
      };
    }
  }

  /**
   * Permanently ban a user account
   */
  public async banUser(
    userId: string,
    banReason: string,
    confidence: number,
    flags: string[],
    locationData?: any,
    accountHistory?: any
  ): Promise<PermanentBan> {
    try {
      // Generate parent unlock code
      const parentUnlockCode = await this.generateParentUnlockCode();

      const ban: PermanentBan = {
        userId,
        bannedAt: new Date(),
        banReason,
        confidence,
        flags,
        locationData,
        accountHistory,
        parentUnlockCode,
        isUnlocked: false,
      };

      // Store the ban
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(ban));

      // Log the ban
      await this.logBanAction(userId, 'ban', banReason, confidence);

      return ban;
    } catch (error) {
      console.error('Error banning user:', error);
      throw new Error('Failed to ban user');
    }
  }

  /**
   * Check if a user is permanently banned
   */
  public async isUserBanned(userId: string): Promise<PermanentBan | null> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (!data) return null;

      const ban: PermanentBan = JSON.parse(data);
      return {
        ...ban,
        bannedAt: new Date(ban.bannedAt),
        unlockedAt: ban.unlockedAt ? new Date(ban.unlockedAt) : undefined,
      };
    } catch (error) {
      console.error('Error checking ban status:', error);
      return null;
    }
  }

  /**
   * Unlock a permanently banned account using parent code
   */
  public async unlockAccount(
    userId: string,
    unlockCode: string,
    parentId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const ban = await this.isUserBanned(userId);
      if (!ban) {
        return { success: false, error: 'User is not banned' };
      }

      if (ban.isUnlocked) {
        return { success: false, error: 'Account is already unlocked' };
      }

      if (ban.parentUnlockCode !== unlockCode) {
        return { success: false, error: 'Invalid unlock code' };
      }

      // Verify parent has access to this child
      const childLinks = await AccountCodeService.getInstance().getChildLinks(userId);
      const hasParentAccess = childLinks.some(link => link.parentId === parentId);

      if (!hasParentAccess) {
        return { success: false, error: 'Parent does not have access to this child account' };
      }

      // Unlock the account
      const updatedBan: PermanentBan = {
        ...ban,
        isUnlocked: true,
        unlockedAt: new Date(),
        unlockedBy: parentId,
      };

      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(updatedBan));

      // Log the unlock
      await this.logBanAction(userId, 'unlock', 'Account unlocked by parent', 0);

      return { success: true };
    } catch (error) {
      console.error('Error unlocking account:', error);
      return { success: false, error: 'Failed to unlock account' };
    }
  }

  /**
   * Get parent unlock code for a banned account
   */
  public async getParentUnlockCode(userId: string): Promise<string | null> {
    try {
      const ban = await this.isUserBanned(userId);
      if (!ban || ban.isUnlocked) return null;

      return ban.parentUnlockCode || null;
    } catch (error) {
      console.error('Error getting unlock code:', error);
      return null;
    }
  }

  /**
   * Detect suspicious underage patterns
   */
  private async detectSuspiciousUnderagePattern(
    userId: string,
    declaredAge: number,
    accountCreatedAt: Date,
    lastActivityAt: Date,
    accountHistory?: any,
    locationData?: any
  ): Promise<{ confidence: number; flags: string[] }> {
    const flags: string[] = [];
    let confidence = 0;

    // Only check if declared age is 18+ (kids lying about age)
    if (declaredAge < 18) {
      return { confidence: 0, flags: ['Under 18 - legitimate'] };
    }

    // Check for suspicious patterns that suggest underage user claiming 18+
    const accountAge = Date.now() - accountCreatedAt.getTime();
    const accountAgeYears = accountAge / (365 * 24 * 60 * 60 * 1000);

    // Very new account with high activity (typical of kids)
    if (accountAgeYears < 0.1 && accountHistory?.highActivity) {
      flags.push('Very new account with high activity');
      confidence += 0.4;
    }

    // Activity patterns typical of minors
    const daysSinceActivity = (Date.now() - lastActivityAt.getTime()) / (24 * 60 * 60 * 1000);
    
    // High activity during school hours
    if (accountHistory?.schoolHourActivity > 0.6) {
      flags.push('High activity during school hours');
      confidence += 0.5;
    }

    // Weekend-heavy activity
    if (accountHistory?.weekendActivity > 0.7) {
      flags.push('Heavy weekend activity');
      confidence += 0.3;
    }

    // Late night activity (10 PM - 2 AM)
    if (accountHistory?.lateNightActivity > 0.4) {
      flags.push('High late night activity');
      confidence += 0.4;
    }

    // Location-based detection
    if (locationData) {
      // Scattered locations (typical of kids with multiple devices)
      if (locationData.pattern === 'scattered' && locationData.confidence > 0.6) {
        flags.push('Scattered location pattern');
        confidence += 0.4;
      }

      // Rapid location changes
      if (locationData.rapidChanges > 5) {
        flags.push('Rapid location changes');
        confidence += 0.3;
      }

      // School location during non-school hours
      if (locationData.schoolLocationAfterHours) {
        flags.push('School location detected after hours');
        confidence += 0.5;
      }
    }

    // Common fake ages for 18+ claims
    const commonFakeAges = [18, 19, 20, 21];
    if (commonFakeAges.includes(declaredAge)) {
      flags.push('Common fake age for underage users');
      confidence += 0.2;
    }

    // Account behavior patterns
    if (accountHistory) {
      // High frequency of short sessions (typical of kids)
      if (accountHistory.averageSessionLength < 300) { // Less than 5 minutes
        flags.push('Very short session lengths');
        confidence += 0.3;
      }

      // Multiple device usage
      if (accountHistory.deviceCount > 3) {
        flags.push('Multiple device usage');
        confidence += 0.4;
      }

      // Social media style behavior
      if (accountHistory.socialBehaviorScore > 0.8) {
        flags.push('Social media style behavior patterns');
        confidence += 0.3;
      }
    }

    return { confidence, flags };
  }

  /**
   * Generate a secure parent unlock code
   */
  private async generateParentUnlockCode(): Promise<string> {
    // Generate a 6-digit code for parent unlock
    const chars = '0123456789';
    let result = '';
    
    for (let i = 0; i < 6; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
    
    return result;
  }

  /**
   * Log ban actions for audit trail
   */
  private async logBanAction(
    userId: string,
    action: 'ban' | 'unlock',
    reason: string,
    confidence: number
  ): Promise<void> {
    try {
      const logEntry = {
        userId,
        action,
        reason,
        confidence,
        timestamp: new Date(),
      };

      const existingLogs = await this.getBanLogs();
      const updatedLogs = [...existingLogs, logEntry];
      
      await AsyncStorage.setItem(this.BAN_LOGS_KEY, JSON.stringify(updatedLogs));
    } catch (error) {
      console.error('Error logging ban action:', error);
    }
  }

  /**
   * Get ban logs for audit trail
   */
  public async getBanLogs(): Promise<any[]> {
    try {
      const data = await AsyncStorage.getItem(this.BAN_LOGS_KEY);
      if (!data) return [];

      const logs: any[] = JSON.parse(data);
      return logs.map(log => ({
        ...log,
        timestamp: new Date(log.timestamp),
      }));
    } catch (error) {
      console.error('Error getting ban logs:', error);
      return [];
    }
  }

  /**
   * Clear ban data (for testing)
   */
  public async clearBanData(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${this.STORAGE_KEY}_${userId}`);
    } catch (error) {
      console.error('Error clearing ban data:', error);
    }
  }
}

export default PermanentBanService;
