import AsyncStorage from '@react-native-async-storage/async-storage';

interface AgeVerificationData {
  isVerified: boolean;
  birthDate?: Date;
  age?: number;
  verificationMethod?: 'self_declaration' | 'parental_consent' | 'document_upload' | 'teacher_verified' | 'id_verified';
  parentId?: string;
  teacherId?: string;
  canClaimRewards: boolean;
  canSpendCoins: boolean;
  canAccessTrading: boolean;
  canWithdrawFunds: boolean;
  restrictions: string[];
  suspiciousFlags?: string[];
  accountCreatedAt?: Date;
  lastActivityAt?: Date;
}

interface RiskAssessmentResult {
  passed: boolean;
  score: number;
  maxScore: number;
  completedAt: Date;
  topics: {
    volatility: boolean;
    regulations: boolean;
    security: boolean;
    taxes: boolean;
    scams: boolean;
  };
}

interface SuspiciousAgeDetection {
  isSuspicious: boolean;
  flags: string[];
  confidence: number;
  recommendation: 'allow' | 'verify' | 'ban';
}

class AgeVerificationService {
  private static instance: AgeVerificationService;
  private readonly STORAGE_KEY = 'age_verification_data';
  private readonly RISK_ASSESSMENT_KEY = 'risk_assessment_result';

  private constructor() {}

  public static getInstance(): AgeVerificationService {
    if (!AgeVerificationService.instance) {
      AgeVerificationService.instance = new AgeVerificationService();
    }
    return AgeVerificationService.instance;
  }

  /**
   * Detect suspicious age patterns (both underage and suspiciously old ages)
   */
  public async detectSuspiciousAge(
    declaredAge: number,
    accountCreatedAt: Date,
    lastActivityAt: Date,
    accountHistory?: any,
    locationData?: any
  ): Promise<SuspiciousAgeDetection> {
    const flags: string[] = [];
    let confidence = 0;

    // Check for suspiciously old ages (99+)
    if (declaredAge >= 99) {
      flags.push('Suspiciously old age (99+)');
      confidence += 0.8;
    }

    // Check for long-term usage patterns that don't match declared age
    const accountAge = Date.now() - accountCreatedAt.getTime();
    const accountAgeYears = accountAge / (365 * 24 * 60 * 60 * 1000);
    
    // If account is older than declared age, that's suspicious
    if (accountAgeYears > declaredAge) {
      flags.push('Account older than declared age');
      confidence += 0.9;
    }

    // Check for very old ages with recent activity (likely fake)
    if (declaredAge >= 80 && accountHistory?.recentActivity) {
      flags.push('Very old age with recent high activity');
      confidence += 0.6;
    }

    // Check for ages that don't match typical user patterns
    if (declaredAge >= 70 && accountHistory?.socialBehaviorScore > 0.7) {
      flags.push('Old age with social media behavior patterns');
      confidence += 0.5;
    }

    // Check for suspicious age ranges
    const suspiciousAges = [99, 100, 101, 102, 103, 104, 105];
    if (suspiciousAges.includes(declaredAge)) {
      flags.push('Common fake age for elderly users');
      confidence += 0.4;
    }

    // For under-18 users, check if they're claiming to be 18+
    if (declaredAge < 18) {
      return {
        isSuspicious: false,
        flags: ['Under 18 - legitimate'],
        confidence: 0,
        recommendation: 'allow',
      };
    }

    // Check for suspicious patterns that suggest underage user claiming 18+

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

    // Determine recommendation
    let recommendation: 'allow' | 'verify' | 'ban' = 'allow';
    if (confidence >= 0.7) {
      recommendation = 'ban';
    } else if (confidence >= 0.4) {
      recommendation = 'verify';
    }

    return {
      isSuspicious: confidence > 0.3,
      flags,
      confidence,
      recommendation,
    };
  }

  /**
   * Verify user age and set appropriate restrictions
   */
  public async verifyAge(
    birthDate: Date, 
    verificationMethod: 'self_declaration' | 'parental_consent' | 'document_upload' | 'teacher_verified' | 'id_verified' = 'self_declaration', 
    parentId?: string,
    teacherId?: string
  ): Promise<AgeVerificationData> {
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    // Adjust age if birthday hasn't occurred this year
    const actualAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate()) ? age - 1 : age;

    const verificationData: AgeVerificationData = {
      isVerified: true,
      birthDate,
      age: actualAge,
      verificationMethod,
      parentId,
      teacherId,
      canClaimRewards: actualAge >= 18,
      canSpendCoins: actualAge >= 18,
      canAccessTrading: actualAge >= 18,
      canWithdrawFunds: actualAge >= 18,
      restrictions: this.getRestrictions(actualAge),
      accountCreatedAt: new Date(),
      lastActivityAt: new Date(),
    };

    // Special case for 16-17 year olds with parental consent
    if (actualAge >= 16 && actualAge < 18 && verificationMethod === 'parental_consent' && parentId) {
      verificationData.canClaimRewards = false; // Can earn but not claim
      verificationData.canSpendCoins = false;
      verificationData.canAccessTrading = false;
      verificationData.canWithdrawFunds = false;
    }

    // Teacher verification - cannot withdraw until 21 unless parent also verifies
    if (verificationMethod === 'teacher_verified' && teacherId && !parentId) {
      verificationData.canWithdrawFunds = actualAge >= 21;
    }

    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(verificationData));
    return verificationData;
  }

  /**
   * Get current age verification status
   */
  public async getAgeVerification(): Promise<AgeVerificationData | null> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) {
        return null;
      }

      const verificationData: AgeVerificationData = JSON.parse(data);
      return {
        ...verificationData,
        birthDate: verificationData.birthDate ? new Date(verificationData.birthDate) : undefined,
      };
    } catch (error) {
      console.error('Error getting age verification:', error);
      return null;
    }
  }

  /**
   * Check if user can perform a specific action
   */
  public async canPerformAction(action: 'claim_rewards' | 'spend_coins' | 'access_trading' | 'withdraw_funds'): Promise<boolean> {
    const verification = await this.getAgeVerification();
    if (!verification || !verification.isVerified) {
      return false;
    }

    switch (action) {
      case 'claim_rewards':
        return verification.canClaimRewards;
      case 'spend_coins':
        return verification.canSpendCoins;
      case 'access_trading':
        return verification.canAccessTrading;
      case 'withdraw_funds':
        return verification.canWithdrawFunds;
      default:
        return false;
    }
  }

  /**
   * Complete risk assessment for 18+ users
   */
  public async completeRiskAssessment(answers: {
    volatility: boolean;
    regulations: boolean;
    security: boolean;
    taxes: boolean;
    scams: boolean;
  }): Promise<RiskAssessmentResult> {
    const score = Object.values(answers).filter(Boolean).length;
    const maxScore = Object.keys(answers).length;
    const passed = score >= Math.ceil(maxScore * 0.8); // 80% pass rate

    const result: RiskAssessmentResult = {
      passed,
      score,
      maxScore,
      completedAt: new Date(),
      topics: answers,
    };

    await AsyncStorage.setItem(this.RISK_ASSESSMENT_KEY, JSON.stringify(result));
    return result;
  }

  /**
   * Get risk assessment result
   */
  public async getRiskAssessment(): Promise<RiskAssessmentResult | null> {
    try {
      const data = await AsyncStorage.getItem(this.RISK_ASSESSMENT_KEY);
      if (!data) {
        return null;
      }

      const result: RiskAssessmentResult = JSON.parse(data);
      return {
        ...result,
        completedAt: new Date(result.completedAt),
      };
    } catch (error) {
      console.error('Error getting risk assessment:', error);
      return null;
    }
  }

  /**
   * Check if user has completed risk assessment
   */
  public async hasCompletedRiskAssessment(): Promise<boolean> {
    const assessment = await this.getRiskAssessment();
    return assessment !== null && assessment.passed;
  }

  /**
   * Update parental consent for child account
   */
  public async updateParentalConsent(childUserId: string, consent: boolean): Promise<void> {
    // This would typically involve updating the child's account in the backend
    // For now, we'll store it locally
    const verification = await this.getAgeVerification();
    if (verification && verification.parentId) {
      const updatedVerification = {
        ...verification,
        canClaimRewards: consent && verification.age! >= 16,
      };
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedVerification));
    }
  }

  /**
   * Get age-appropriate restrictions
   */
  private getRestrictions(age: number): string[] {
    const restrictions: string[] = [];

    if (age < 16) {
      restrictions.push('No live streaming');
      restrictions.push('Limited social features');
    }

    if (age < 18) {
      restrictions.push('Cannot spend coins');
      restrictions.push('Cannot claim rewards');
      restrictions.push('Cannot access trading');
      restrictions.push('Cannot withdraw funds');
    }

    if (age < 21) {
      restrictions.push('Parental consent required for withdrawals');
    }

    return restrictions;
  }

  /**
   * Reset age verification (for testing)
   */
  public async resetAgeVerification(): Promise<void> {
    await AsyncStorage.removeItem(this.STORAGE_KEY);
    await AsyncStorage.removeItem(this.RISK_ASSESSMENT_KEY);
  }

  /**
   * Get age verification requirements for display
   */
  public getAgeRequirements(): {
    minimumAge: number;
    claimAge: number;
    independentAge: number;
    streamingAge: number;
  } {
    return {
      minimumAge: 13, // Minimum age to use the platform
      claimAge: 18,   // Age to claim rewards with parental consent
      independentAge: 21, // Age to claim rewards independently
      streamingAge: 16,  // Age to participate in live streaming
    };
  }
}

export default AgeVerificationService;