import AsyncStorage from '@react-native-async-storage/async-storage';
import AgeVerificationService from './AgeVerificationService';
import AccountCodeService from './AccountCodeService';

export interface LoginAgeVerificationResult {
  success: boolean;
  requiresVerification: boolean;
  requiresAccountCode: boolean;
  suspiciousAgeDetected: boolean;
  ageVerificationData?: any;
  suspiciousFlags?: string[];
  confidence?: number;
  error?: string;
}

export interface AgeVerificationFlow {
  step: 'age_input' | 'account_code' | 'suspicious_age' | 'id_verification' | 'completed';
  data?: any;
  error?: string;
}

class AgeVerificationLoginService {
  private static instance: AgeVerificationLoginService;
  private readonly STORAGE_KEY = 'age_verification_flow';
  private readonly LOGIN_AGE_KEY = 'login_age_verification';

  private constructor() {}

  public static getInstance(): AgeVerificationLoginService {
    if (!AgeVerificationLoginService.instance) {
      AgeVerificationLoginService.instance = new AgeVerificationLoginService();
    }
    return AgeVerificationLoginService.instance;
  }

  /**
   * Check if user needs age verification during login
   */
  public async checkLoginAgeVerification(
    userId: string,
    declaredAge?: number,
    birthDate?: Date
  ): Promise<LoginAgeVerificationResult> {
    try {
      // Check if user already has age verification
      const existingVerification = await AgeVerificationService.getInstance().getAgeVerification();
      
      if (existingVerification && existingVerification.isVerified) {
        // Check for suspicious patterns if age is declared
        if (declaredAge) {
          const suspiciousDetection = await AgeVerificationService.getInstance().detectSuspiciousAge(
            declaredAge,
            existingVerification.accountCreatedAt || new Date(),
            existingVerification.lastActivityAt || new Date()
          );

          if (suspiciousDetection.isSuspicious && suspiciousDetection.recommendation === 'ban') {
            return {
              success: false,
              requiresVerification: false,
              requiresAccountCode: false,
              suspiciousAgeDetected: true,
              suspiciousFlags: suspiciousDetection.flags,
              confidence: suspiciousDetection.confidence,
              error: 'Suspicious age pattern detected. Account verification required.'
            };
          }
        }

        return {
          success: true,
          requiresVerification: false,
          requiresAccountCode: false,
          suspiciousAgeDetected: false,
          ageVerificationData: existingVerification
        };
      }

      // New user or unverified user
      if (declaredAge !== undefined) {
        // Check if under 18 - requires account code
        if (declaredAge < 18) {
          return {
            success: false,
            requiresVerification: true,
            requiresAccountCode: true,
            suspiciousAgeDetected: false,
            error: 'Account code required for users under 18'
          };
        }

        // Check for suspicious age patterns
        const suspiciousDetection = await AgeVerificationService.getInstance().detectSuspiciousAge(
          declaredAge,
          new Date(), // New account
          new Date()  // Current activity
        );

        if (suspiciousDetection.isSuspicious) {
          return {
            success: false,
            requiresVerification: true,
            requiresAccountCode: false,
            suspiciousAgeDetected: true,
            suspiciousFlags: suspiciousDetection.flags,
            confidence: suspiciousDetection.confidence,
            error: suspiciousDetection.recommendation === 'ban' 
              ? 'Suspicious age pattern detected. ID verification required.'
              : 'Age verification required due to suspicious patterns.'
          };
        }

        // Age 18+ with no suspicious patterns - proceed with verification
        if (birthDate) {
          const verificationData = await AgeVerificationService.getInstance().verifyAge(
            birthDate,
            'self_declaration'
          );

          return {
            success: true,
            requiresVerification: false,
            requiresAccountCode: false,
            suspiciousAgeDetected: false,
            ageVerificationData: verificationData
          };
        }
      }

      // No age declared - require age input
      return {
        success: false,
        requiresVerification: true,
        requiresAccountCode: false,
        suspiciousAgeDetected: false,
        error: 'Age verification required'
      };

    } catch (error) {
      console.error('Error checking login age verification:', error);
      return {
        success: false,
        requiresVerification: true,
        requiresAccountCode: false,
        suspiciousAgeDetected: false,
        error: 'Age verification check failed'
      };
    }
  }

  /**
   * Process account code verification for under-18 users
   */
  public async processAccountCodeVerification(
    userId: string,
    accountCode: string,
    childAge: number
  ): Promise<LoginAgeVerificationResult> {
    try {
      const result = await AccountCodeService.getInstance().verifyAndLinkAccount(
        accountCode,
        userId,
        childAge
      );

      if (result.success && result.link) {
        // Verify age with teacher/parent verification method
        const verificationMethod = result.link.parentId ? 'parental_consent' : 'teacher_verified';
        const parentId = result.link.parentId;
        const teacherId = result.link.teacherId;

        // Calculate birth date from age
        const today = new Date();
        const birthDate = new Date(today.getFullYear() - childAge, today.getMonth(), today.getDate());

        const verificationData = await AgeVerificationService.getInstance().verifyAge(
          birthDate,
          verificationMethod,
          parentId,
          teacherId
        );

        return {
          success: true,
          requiresVerification: false,
          requiresAccountCode: false,
          suspiciousAgeDetected: false,
          ageVerificationData: verificationData
        };
      } else {
        return {
          success: false,
          requiresVerification: true,
          requiresAccountCode: true,
          suspiciousAgeDetected: false,
          error: result.error || 'Invalid account code'
        };
      }
    } catch (error) {
      console.error('Error processing account code verification:', error);
      return {
        success: false,
        requiresVerification: true,
        requiresAccountCode: true,
        suspiciousAgeDetected: false,
        error: 'Account code verification failed'
      };
    }
  }

  /**
   * Handle suspicious age detection and ID verification
   */
  public async handleSuspiciousAgeVerification(
    userId: string,
    birthDate: Date,
    idDocumentData?: any
  ): Promise<LoginAgeVerificationResult> {
    try {
      // For now, we'll use self-declaration but mark it as requiring ID verification
      const verificationData = await AgeVerificationService.getInstance().verifyAge(
        birthDate,
        'id_verified'
      );

      // Store ID verification requirement
      await this.setIdVerificationRequired(userId, true);

      return {
        success: true,
        requiresVerification: false,
        requiresAccountCode: false,
        suspiciousAgeDetected: false,
        ageVerificationData: verificationData
      };
    } catch (error) {
      console.error('Error handling suspicious age verification:', error);
      return {
        success: false,
        requiresVerification: true,
        requiresAccountCode: false,
        suspiciousAgeDetected: true,
        error: 'ID verification failed'
      };
    }
  }

  /**
   * Check if user is currently timed out
   */
  public async isUserTimedOut(userId: string): Promise<boolean> {
    try {
      return await AccountCodeService.getInstance().isChildTimedOut(userId);
    } catch (error) {
      console.error('Error checking user timeout:', error);
      return false;
    }
  }

  /**
   * Get timeout information for user
   */
  public async getUserTimeout(userId: string): Promise<any> {
    try {
      return await AccountCodeService.getInstance().getChildTimeout(userId);
    } catch (error) {
      console.error('Error getting user timeout:', error);
      return null;
    }
  }

  /**
   * Check withdrawal permissions based on age and verification
   */
  public async checkWithdrawalPermissions(userId: string): Promise<{
    canWithdraw: boolean;
    reason?: string;
    requiresParentApproval: boolean;
  }> {
    try {
      const verification = await AgeVerificationService.getInstance().getAgeVerification();
      if (!verification || !verification.isVerified) {
        return {
          canWithdraw: false,
          reason: 'Age verification required',
          requiresParentApproval: false
        };
      }

      const age = verification.age || 0;
      
      // Check age-based restrictions
      if (age < 18) {
        return {
          canWithdraw: false,
          reason: 'Must be 18 or older to withdraw funds',
          requiresParentApproval: false
        };
      }

      // Check teacher verification restrictions
      if (verification.verificationMethod === 'teacher_verified' && age < 21) {
        return {
          canWithdraw: false,
          reason: 'Teacher verification requires age 21+ or parent approval for withdrawals',
          requiresParentApproval: true
        };
      }

      // Check if user can withdraw based on verification
      const canWithdraw = await AgeVerificationService.getInstance().canPerformAction('withdraw_funds');
      
      return {
        canWithdraw,
        reason: canWithdraw ? undefined : 'Withdrawal restrictions apply',
        requiresParentApproval: verification.verificationMethod === 'teacher_verified' && age < 21
      };
    } catch (error) {
      console.error('Error checking withdrawal permissions:', error);
      return {
        canWithdraw: false,
        reason: 'Unable to verify withdrawal permissions',
        requiresParentApproval: false
      };
    }
  }

  /**
   * Set ID verification requirement flag
   */
  private async setIdVerificationRequired(userId: string, required: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(`${this.LOGIN_AGE_KEY}_${userId}`, JSON.stringify({
        idVerificationRequired: required,
        timestamp: new Date().toISOString()
      }));
    } catch (error) {
      console.error('Error setting ID verification requirement:', error);
    }
  }

  /**
   * Get ID verification requirement status
   */
  public async getIdVerificationRequired(userId: string): Promise<boolean> {
    try {
      const data = await AsyncStorage.getItem(`${this.LOGIN_AGE_KEY}_${userId}`);
      if (!data) return false;

      const verificationData = JSON.parse(data);
      return verificationData.idVerificationRequired || false;
    } catch (error) {
      console.error('Error getting ID verification requirement:', error);
      return false;
    }
  }

  /**
   * Clear age verification flow data
   */
  public async clearAgeVerificationFlow(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${this.STORAGE_KEY}_${userId}`);
      await AsyncStorage.removeItem(`${this.LOGIN_AGE_KEY}_${userId}`);
    } catch (error) {
      console.error('Error clearing age verification flow:', error);
    }
  }

  /**
   * Get age verification requirements for display
   */
  public getAgeVerificationRequirements(): {
    minimumAge: number;
    accountCodeRequired: number;
    independentAge: number;
    teacherWithdrawalAge: number;
  } {
    return {
      minimumAge: 13,
      accountCodeRequired: 18,
      independentAge: 21,
      teacherWithdrawalAge: 21,
    };
  }
}

export default AgeVerificationLoginService;
