import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

// Platform-specific imports for AWS Amplify v6
let authModule: any;

if (Platform.OS === 'web') {
  authModule = require('aws-amplify/auth');
} else {
  authModule = require('aws-amplify/auth');
}

const {
  signUp: cognitoSignUp,
  signIn: cognitoSignIn,
  signOut: cognitoSignOut,
  confirmSignUp: cognitoConfirmSignUp,
  resetPassword: cognitoResetPassword,
  confirmResetPassword: cognitoConfirmResetPassword,
  resendSignUpCode: cognitoResendSignUpCode,
  getCurrentUser: cognitoGetCurrentUser,
  updatePassword: cognitoUpdatePassword,
  associateSoftwareToken: cognitoAssociateSoftwareToken,
  verifySoftwareToken: cognitoVerifySoftwareToken,
  setPreferredMFA: cognitoSetPreferredMFA,
  getSoftwareTokenMFAChallenge: cognitoGetSoftwareTokenMFAChallenge,
  confirmSoftwareTokenMFA: cognitoConfirmSoftwareTokenMFA,
  respondToAuthChallenge: cognitoRespondToAuthChallenge,
} = authModule;

export interface AuthUser {
  userId: string;
  email: string;
  username: string;
  walletAddress?: string;
  isEmailVerified: boolean;
  hasWallet: boolean;
  authMethod: 'cognito' | 'wallet' | 'email_otp' | 'email_password';
  mfaEnabled?: boolean;
  totpEnabled?: boolean;
}

export interface PasswordPolicy {
  minLength: number;
  requireLowercase: boolean;
  requireUppercase: boolean;
  requireNumbers: boolean;
  requireSymbols: boolean;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  user?: AuthUser;
  requiresMFA?: boolean;
  challengeName?: string;
  session?: string;
}

export interface TOTPSecret {
  secretKey: string;
  qrCodeUrl: string;
  backupCodes: string[];
}

export default class EnhancedAuthService {
  private static instance: EnhancedAuthService;
  private passwordPolicy: PasswordPolicy = {
    minLength: 8,
    requireLowercase: true,
    requireUppercase: true,
    requireNumbers: true,
    requireSymbols: true,
  };

  static getInstance(): EnhancedAuthService {
    if (!EnhancedAuthService.instance) {
      EnhancedAuthService.instance = new EnhancedAuthService();
    }
    return EnhancedAuthService.instance;
  }

  /**
   * Validate password against policy
   */
  validatePassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < this.passwordPolicy.minLength) {
      errors.push(`Password must be at least ${this.passwordPolicy.minLength} characters long`);
    }

    if (this.passwordPolicy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (this.passwordPolicy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (this.passwordPolicy.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (this.passwordPolicy.requireSymbols && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one symbol');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Sign up with email and password
   * @deprecated Email authentication is disabled for security. Use OAuth instead.
   */
  async signUp(email: string, username: string, password: string): Promise<AuthResult> {
    try {
      // Validate password
      const passwordValidation = this.validatePassword(password);
      if (!passwordValidation.valid) {
        return {
          success: false,
          error: passwordValidation.errors.join(', '),
        };
      }

      const result = await cognitoSignUp({
        username: email,
        password,
        options: {
          userAttributes: {
            email,
            preferred_username: username,
          },
        },
      });

      // Removed data tracking - no user data collection
      // All data processing occurs with partner providers

      return {
        success: true,
        user: {
          userId: result.userId,
          email,
          username,
          isEmailVerified: false,
          hasWallet: false,
          authMethod: 'cognito',
        },
      };
    } catch (error: any) {
      console.error('Enhanced Auth: Sign-up failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Sign in with email and password
   * @deprecated Email authentication is disabled for security. Use OAuth instead.
   */
  async signInWithPassword(email: string, password: string): Promise<AuthResult> {
    try {
      const result = await cognitoSignIn({
        username: email,
        password,
      });

      // Check if MFA is required
      if (result.nextStep?.signInStep === 'CONFIRM_SIGN_IN_WITH_TOTP_CODE') {
        return {
          success: true,
          requiresMFA: true,
          challengeName: 'SOFTWARE_TOKEN_MFA',
          session: result.nextStep.additionalInfo?.session,
        };
      }

      const authUser: AuthUser = {
        userId: result.userId,
        email: result.signInDetails?.loginId || email,
        username: result.signInDetails?.loginId || email,
        isEmailVerified: true,
        hasWallet: false,
        authMethod: 'email_password',
        mfaEnabled: false,
        totpEnabled: false,
      };

      return {
        success: true,
        user: authUser,
      };
    } catch (error: any) {
      console.error('Enhanced Auth: Sign-in failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Sign in with email OTP only
   * @deprecated Email authentication is disabled for security. Use OAuth instead.
   */
  async signInWithEmailOTP(email: string): Promise<AuthResult> {
    try {
      // For email-only sign-in, we'll use a custom flow
      // This would typically involve sending an OTP to email
      // For now, we'll simulate this with a mock implementation
      
      // In a real implementation, you would:
      // 1. Send OTP to email via SES/SNS
      // 2. Store the OTP temporarily with expiration
      // 3. Return success to show OTP input screen
      
      const mockOTP = await this.sendEmailOTP(email);
      
      return {
        success: true,
        user: {
          userId: `otp_${Date.now()}`,
          email,
          username: email.split('@')[0],
          isEmailVerified: false,
          hasWallet: false,
          authMethod: 'email_otp',
        },
      };
    } catch (error: any) {
      console.error('Enhanced Auth: Email OTP sign-in failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Verify email OTP
   */
  async verifyEmailOTP(email: string, otp: string): Promise<AuthResult> {
    try {
      // In a real implementation, verify the OTP against stored value
      const isValid = await this.validateEmailOTP(email, otp);
      
      if (!isValid) {
        return {
          success: false,
          error: 'Invalid or expired OTP',
        };
      }

      const authUser: AuthUser = {
        userId: `otp_${email.replace('@', '_').replace('.', '_')}`,
        email,
        username: email.split('@')[0],
        isEmailVerified: true,
        hasWallet: false,
        authMethod: 'email_otp',
      };

      return {
        success: true,
        user: authUser,
      };
    } catch (error: any) {
      console.error('Enhanced Auth: OTP verification failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Confirm TOTP MFA
   */
  async confirmTOTP(code: string, session?: string): Promise<AuthResult> {
    try {
      const result = await cognitoConfirmSoftwareTokenMFA({
        userCode: code,
        session,
      });

      const authUser: AuthUser = {
        userId: result.userId,
        email: result.signInDetails?.loginId || '',
        username: result.signInDetails?.loginId || '',
        isEmailVerified: true,
        hasWallet: false,
        authMethod: 'email_password',
        mfaEnabled: true,
        totpEnabled: true,
      };

      return {
        success: true,
        user: authUser,
      };
    } catch (error: any) {
      console.error('Enhanced Auth: TOTP confirmation failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Set up TOTP for current user
   */
  async setupTOTP(): Promise<{ success: boolean; secret?: TOTPSecret; error?: string }> {
    try {
      const result = await cognitoAssociateSoftwareToken();
      
      const secret: TOTPSecret = {
        secretKey: result.secretCode,
        qrCodeUrl: `otpauth://totp/COHW:${result.userId}?secret=${result.secretCode}&issuer=COHW`,
        backupCodes: this.generateBackupCodes(),
      };

      return {
        success: true,
        secret,
      };
    } catch (error: any) {
      console.error('Enhanced Auth: TOTP setup failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Verify TOTP setup
   */
  async verifyTOTPSetup(code: string): Promise<{ success: boolean; error?: string }> {
    try {
      await cognitoVerifySoftwareToken({
        userCode: code,
        friendlyDeviceName: 'COHW Authenticator',
      });

      await cognitoSetPreferredMFA({
        mfaMethod: 'TOTP',
      });

      // Store TOTP enabled status locally
      const user = await cognitoGetCurrentUser();
      if (user) {
        await AsyncStorage.setItem(`totp_enabled_${user.userId}`, 'true');
      }

      return { success: true };
    } catch (error: any) {
      console.error('Enhanced Auth: TOTP verification failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Reset password with OTP verification
   */
  async resetPasswordWithOTP(email: string): Promise<{ success: boolean; error?: string }> {
    try {
      await cognitoResetPassword({ username: email });
      return { success: true };
    } catch (error: any) {
      console.error('Enhanced Auth: Password reset failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Confirm password reset
   */
  async confirmPasswordReset(email: string, code: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate new password
      const passwordValidation = this.validatePassword(newPassword);
      if (!passwordValidation.valid) {
        return {
          success: false,
          error: passwordValidation.errors.join(', '),
        };
      }

      await cognitoConfirmResetPassword({
        username: email,
        confirmationCode: code,
        newPassword,
      });

      return { success: true };
    } catch (error: any) {
      console.error('Enhanced Auth: Password reset confirmation failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Update password for authenticated user
   */
  async updatePassword(oldPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate new password
      const passwordValidation = this.validatePassword(newPassword);
      if (!passwordValidation.valid) {
        return {
          success: false,
          error: passwordValidation.errors.join(', '),
        };
      }

      await cognitoUpdatePassword({
        oldPassword,
        newPassword,
      });

      return { success: true };
    } catch (error: any) {
      console.error('Enhanced Auth: Password update failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Check if TOTP/MFA is currently enabled for the user
   */
  async checkTOTPStatus(): Promise<{ enabled: boolean; error?: string }> {
    try {
      const user = await cognitoGetCurrentUser();
      if (!user) {
        return { enabled: false, error: 'No user signed in' };
      }

      // Check local storage for TOTP status
      const totpEnabled = await AsyncStorage.getItem(`totp_enabled_${user.userId}`);
      if (totpEnabled === 'true') {
        return { enabled: true };
      }

      // Note: AWS Amplify v6 doesn't have a direct getMFAPreference method
      // We rely on local storage which is set when TOTP is verified
      // In production, you might want to check user attributes or use a custom backend endpoint
      
      return { enabled: false };
    } catch (error: any) {
      console.error('Enhanced Auth: Error checking TOTP status:', error);
      return { enabled: false, error: this.getErrorMessage(error) };
    }
  }

  /**
   * Disable TOTP/MFA for the current user
   */
  async disableTOTP(): Promise<{ success: boolean; error?: string }> {
    try {
      const user = await cognitoGetCurrentUser();
      if (!user) {
        return { success: false, error: 'No user signed in' };
      }

      // Set MFA to NONE to disable TOTP
      await cognitoSetPreferredMFA({
        mfaMethod: 'NONE',
      });

      // Remove TOTP enabled status from local storage
      await AsyncStorage.removeItem(`totp_enabled_${user.userId}`);

      return { success: true };
    } catch (error: any) {
      console.error('Enhanced Auth: TOTP disable failed:', error);
      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  /**
   * Sign out
   */
  async signOut(): Promise<void> {
    try {
      await cognitoSignOut();
      await AsyncStorage.removeItem('wallet_address');
    } catch (error) {
      console.error('Enhanced Auth: Sign-out failed:', error);
    }
  }

  // Private helper methods
  private async sendEmailOTP(email: string): Promise<string> {
    // Mock implementation - in real app, integrate with SES/SNS
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    console.log(`Mock OTP for ${email}: ${otp}`);
    
    // Store OTP temporarily (in real app, use Redis or DynamoDB)
    await AsyncStorage.setItem(`otp_${email}`, JSON.stringify({
      code: otp,
      expires: Date.now() + 5 * 60 * 1000, // 5 minutes
    }));
    
    return otp;
  }

  private async validateEmailOTP(email: string, otp: string): Promise<boolean> {
    try {
      const stored = await AsyncStorage.getItem(`otp_${email}`);
      if (!stored) return false;
      
      const data = JSON.parse(stored);
      if (Date.now() > data.expires) {
        await AsyncStorage.removeItem(`otp_${email}`);
        return false;
      }
      
      return data.code === otp;
    } catch {
      return false;
    }
  }

  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      codes.push(Crypto.getRandomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  private getErrorMessage(error: any): string {
    if (error instanceof Error) {
      switch (error.name) {
        case 'UserNotConfirmedException':
          return 'Please confirm your email address before signing in';
        case 'NotAuthorizedException':
          return 'Invalid email or password';
        case 'UserNotFoundException':
          return 'User not found';
        case 'CodeMismatchException':
          return 'Invalid verification code';
        case 'ExpiredCodeException':
          return 'Verification code has expired';
        case 'InvalidPasswordException':
          return 'Password does not meet requirements';
        case 'LimitExceededException':
          return 'Too many attempts. Please try again later';
        default:
          return error.message;
      }
    }
    return 'An unexpected error occurred';
  }
}

export default EnhancedAuthService.getInstance();

