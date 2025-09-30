import { getCurrentUser, signIn, signUp, confirmSignUp, signOut } from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import EmailVerificationService from './EmailVerificationService';
import WalletGenerationService, { NonCustodialWalletResult } from './WalletGenerationService';
import { getEnvironmentRedirectUri } from '../utils/redirectUri';

const client = generateClient<Schema>();

export interface AuthUser {
  userId: string;
  email: string;
  username?: string;
  walletAddress?: string;
  isEmailVerified: boolean;
  hasWallet: boolean;
  authMethod: 'email' | 'wallet' | 'oauth';
  walletManaged?: boolean; // true if system manages wallet, false if user manages
  isNonCustodial?: boolean; // true if wallet is encrypted client-side
}

export interface SignInOptions {
  method: 'email' | 'wallet' | 'oauth';
  email?: string;
  password?: string;
  walletAddress?: string;
  oauthProvider?: 'google' | 'apple' | 'facebook';
}

export interface SignUpOptions {
  method: 'email' | 'oauth';
  email: string;
  password?: string;
  username?: string;
  oauthProvider?: 'google' | 'apple' | 'facebook';
}

export interface EmailSignUpResult {
  success: boolean;
  message: string;
  verificationId?: string;
  requiresVerification: boolean;
}

export interface WalletSignInResult {
  success: boolean;
  message: string;
  user?: AuthUser;
  requiresWalletGeneration: boolean;
}

export interface WalletConnectResult {
  success: boolean;
  message: string;
  user?: AuthUser;
  walletAddress?: string;
  requiresAccountCreation: boolean;
}

export interface WalletCreateResult {
  success: boolean;
  message: string;
  user?: AuthUser;
  mnemonic?: string;
  walletAddress?: string;
}

export default class AuthenticationService {
  private static instance: AuthenticationService;
  private emailVerificationService: EmailVerificationService;
  private walletGenerationService: WalletGenerationService;

  private constructor() {
    this.emailVerificationService = EmailVerificationService.getInstance();
    this.walletGenerationService = WalletGenerationService.getInstance();
  }

  public static getInstance(): AuthenticationService {
    if (!AuthenticationService.instance) {
      AuthenticationService.instance = new AuthenticationService();
    }
    return AuthenticationService.instance;
  }

  /**
   * Sign up with email and generate wallet
   */
  async signUpWithEmail(_options: SignUpOptions): Promise<EmailSignUpResult> {
    return {
      success: false,
      message: 'Email sign-up is disabled',
      requiresVerification: false
    };
  }

  /**
   * Verify email and complete sign up
   */
  async verifyEmailAndCompleteSignUp(
    _verificationId: string,
    _code: string,
    _email: string,
    _password: string,
    _username?: string
  ): Promise<{ success: boolean; message: string; user?: AuthUser }> {
    return { success: false, message: 'Email verification is disabled' };
  }

  /**
   * Sign in with email and password
   */
  async signInWithEmail(_email: string, _password: string): Promise<{ success: boolean; message: string; user?: AuthUser }> {
    return { success: false, message: 'Email sign-in is disabled' };
  }

  /**
   * Sign in with wallet address
   */
  async signInWithWallet(walletAddress: string): Promise<WalletSignInResult> {
    try {
      // Check if wallet exists in system
      const wallet = await this.findWalletByAddress(walletAddress);
      
      if (wallet) {
        // Wallet exists, sign in user
        const currentUser = await getCurrentUser();
        
        const user: AuthUser = {
          userId: currentUser.userId,
          email: wallet.email,
          walletAddress: wallet.address,
          isEmailVerified: true,
          hasWallet: true,
          authMethod: 'wallet',
          walletManaged: false // User manages their own wallet
        };

        return {
          success: true,
          message: 'Signed in with wallet successfully',
          user,
          requiresWalletGeneration: false
        };
      } else {
        // Wallet doesn't exist, offer to create account
        return {
          success: false,
          message: 'Wallet not found. Would you like to create an account?',
          requiresWalletGeneration: true
        };
      }
    } catch (error) {
      console.error('Error signing in with wallet:', error);
      return {
        success: false,
        message: 'Failed to sign in with wallet',
        requiresWalletGeneration: false
      };
    }
  }

  /**
   * OAuth sign in (Google, Apple)
   */
  async signInWithOAuth(_provider: 'google' | 'apple'): Promise<{ success: boolean; message: string; user?: AuthUser }> {
    return { success: false, message: 'OAuth sign-in is disabled' };
  }

  /**
   * Handle successful OAuth authentication
   */
  private async handleOAuthSuccess(
    oauthData: any, 
    provider: string, 
    resolve: (result: any) => void
  ) {
    try {
      console.log(`OAuth success with ${provider}:`, oauthData);
      
      const currentUser = await getCurrentUser();
      const userEmail = currentUser.signInDetails?.loginId || '';
      
      // Check if user has wallet, if not generate one (no seed phrase shown)
      let wallet = await this.walletGenerationService.getWalletByEmail(userEmail);
      
      if (!wallet) {
        console.log('Generating wallet for OAuth user');
        // Generate wallet for OAuth user (managed by system)
        const walletResult = await this.walletGenerationService.generateManagedWalletForUser(
          userEmail,
          currentUser.userId
        );
        wallet = walletResult;
      }

      const user: AuthUser = {
        userId: currentUser.userId,
        email: userEmail,
        username: currentUser.username,
        walletAddress: wallet?.address,
        isEmailVerified: true,
        hasWallet: !!wallet,
        authMethod: 'oauth',
        walletManaged: true // System manages this wallet
      };

      console.log('OAuth user created:', user);

      resolve({
        success: true,
        message: 'Signed in successfully',
        user
      });
    } catch (error) {
      console.error('Error handling OAuth success:', error);
      resolve({
        success: false,
        message: 'Failed to complete OAuth sign-in'
      });
    }
  }

  /**
   * Get current authenticated user
   */
  async getCurrentAuthUser(): Promise<AuthUser | null> {
    try {
      const currentUser = await getCurrentUser();
      
      // Get user's wallet information
      const wallet = await this.getUserWallet(currentUser.userId);
      
      return {
        userId: currentUser.userId,
        email: currentUser.signInDetails?.loginId || '',
        username: currentUser.username,
        walletAddress: wallet?.address,
        isEmailVerified: true, // Assume verified if signed in
        hasWallet: !!wallet,
        authMethod: 'email' // Default for now
      };
    } catch (error) {
      console.error('Error getting current auth user:', error);
      return null;
    }
  }

  /**
   * Sign out
   */
  async signOut(): Promise<{ success: boolean; message: string }> {
    try {
      await signOut();
      return {
        success: true,
        message: 'Signed out successfully'
      };
    } catch (error) {
      console.error('Error signing out:', error);
      return {
        success: false,
        message: 'Failed to sign out'
      };
    }
  }

  /**
   * Find wallet by address
   */
  private async findWalletByAddress(address: string): Promise<{ address: string; email: string } | null> {
    try {
      // In production, query database for wallet by address
      // For now, return null to simulate no existing wallet
      return null;
    } catch (error) {
      console.error('Error finding wallet by address:', error);
      return null;
    }
  }

  /**
   * Get user's wallet
   */
  private async getUserWallet(userId: string): Promise<{ address: string } | null> {
    try {
      // In production, query database for user's wallet
      // For now, return null to simulate no wallet
      return null;
    } catch (error) {
      console.error('Error getting user wallet:', error);
      return null;
    }
  }

  /**
   * Create a non-custodial wallet for authenticated user
   */
  async createNonCustodialWallet(
    userId: string,
    passphrase: string
  ): Promise<{ success: boolean; message: string; wallet?: NonCustodialWalletResult }> {
    try {
      const walletService = WalletGenerationService.getInstance();
      
      // Check if user already has a wallet
      const hasWallet = await walletService.hasEncryptedWallet(userId);
      if (hasWallet) {
        return {
          success: false,
          message: 'User already has a wallet'
        };
      }

      // Generate non-custodial wallet
      const wallet = await walletService.generateNonCustodialWallet(userId, passphrase);

      return {
        success: true,
        message: 'Non-custodial wallet created successfully',
        wallet
      };
    } catch (error) {
      console.error('Error creating non-custodial wallet:', error);
      return {
        success: false,
        message: 'Failed to create secure wallet'
      };
    }
  }

  /**
   * Get available authentication methods
   */
  getAvailableAuthMethods(): Array<{id: string, name: string, description: string, icon: string, enabled: boolean}> {
    return [
      {
        id: 'wallet',
        name: 'Wallet Address',
        description: 'Sign in with existing Cardano wallet',
        icon: '🔗',
        enabled: true
      }
    ];
  }

  /**
   * Check if email is available
   */
  async isEmailAvailable(email: string): Promise<boolean> {
    try {
      // In production, check against user database
      // For now, always return true
      return true;
    } catch (error) {
      console.error('Error checking email availability:', error);
      return false;
    }
  }

  /**
   * Resend verification code
   */
  async resendVerificationCode(email: string): Promise<{ success: boolean; message: string }> {
    try {
      const result = await this.emailVerificationService.sendVerificationCode(email);
      return {
        success: result.success,
        message: result.message
      };
    } catch (error) {
      console.error('Error resending verification code:', error);
      return {
        success: false,
        message: 'Failed to resend verification code'
      };
    }
  }

  /**
   * Connect to an existing Cardano wallet
   */
  async connectWallet(walletId: string): Promise<WalletConnectResult> {
    try {
      console.log(`Connecting to wallet: ${walletId}`);
      
      // Import CardanoBlockchainService dynamically to avoid circular dependencies
      const blockchainService = require('./CardanoBlockchainService').default;
      
      // Connect to the wallet
      const wallet = await blockchainService.connectWallet(walletId);
      
      if (!wallet) {
        return {
          success: false,
          message: 'Failed to connect to wallet',
          requiresAccountCreation: false
        };
      }

      // Check if this wallet address is already registered
      const existingUser = await this.getUserByWalletAddress(wallet.address);
      
      if (existingUser) {
        // User exists, sign them in
        return {
          success: true,
          message: 'Wallet connected successfully',
          user: existingUser,
          walletAddress: wallet.address,
          requiresAccountCreation: false
        };
      } else {
        // New wallet - auto-create Cognito user using wallet address and sign them in
        const displayName = `user_${wallet.address.slice(-8)}`;
        const created = await this.createAccountWithWallet(wallet.address, displayName);
        if (created.success && created.user) {
          return {
            success: true,
            message: 'Wallet connected and account created',
            user: created.user,
            walletAddress: wallet.address,
            requiresAccountCreation: false
          };
        }
        return {
          success: true,
          message: 'Wallet connected. Please create an account.',
          walletAddress: wallet.address,
          requiresAccountCreation: true
        };
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      return {
        success: false,
        message: 'Failed to connect to wallet. Please try again.',
        requiresAccountCreation: false
      };
    }
  }

  /**
   * Create account with connected wallet (non-custodial only)
   */
  async createAccountWithWallet(
    walletAddress: string, 
    displayName: string
  ): Promise<WalletCreateResult> {
    try {
      console.log(`Creating account for wallet: ${walletAddress}`);
      
      // Create a unique username based on wallet address
      const username = `user_${walletAddress.slice(-8)}`;
      const usernameEmail = `${username}@wallet.cardano.local`;
      
      // Create Cognito user with wallet address as username
      const tempPassword = this.generateSecurePassword();
      const signUpResult = await signUp({
        username: usernameEmail, // Use email as username due to pool config
        password: tempPassword, // Generate a secure random password
        options: {
          userAttributes: {
            email: usernameEmail,
            preferred_username: displayName
          }
        },
      });

      // If the pool auto-confirms emails, proceed to sign-in; otherwise signal creation required
      if (!signUpResult.isSignUpComplete) {
        return {
          success: true,
          message: 'Account created. Please confirm your email to continue.',
          user: {
            userId: '',
            email: usernameEmail,
            username: displayName,
            walletAddress,
            isEmailVerified: false,
            hasWallet: true,
            authMethod: 'wallet',
            walletManaged: false,
            isNonCustodial: true
          }
        };
      }

      // Sign in the user
      const signInRes = await signIn({
        username: usernameEmail,
        password: tempPassword
      });

      // Create user object - always non-custodial
      const current = await getCurrentUser();
      const authUser: AuthUser = {
        userId: current.userId,
        email: usernameEmail,
        username: displayName,
        walletAddress: walletAddress,
        isEmailVerified: true,
        hasWallet: true,
        authMethod: 'wallet',
        walletManaged: false, // User always manages their own wallet
        isNonCustodial: true
      };

      return {
        success: true,
        message: 'Account created successfully',
        user: authUser,
        walletAddress: walletAddress
      };
    } catch (error) {
      console.error('Error creating account with wallet:', error);
      return {
        success: false,
        message: 'Failed to create account. Please try again.'
      };
    }
  }

  /**
   * Create a new non-custodial wallet
   */
  async createNewWallet(displayName: string): Promise<WalletCreateResult> {
    try {
      console.log('Creating new non-custodial wallet');
      
      // Generate a new wallet
      const walletResult = await this.walletGenerationService.generateNonCustodialWallet(
        `temp_${Date.now()}`, // Temporary user ID
        'temp_passphrase' // Temporary passphrase
      );

      if (!walletResult) {
        return {
          success: false,
          message: 'Failed to generate wallet'
        };
      }

      // Create Cognito user with wallet address as username
      const signUpResult = await signUp({
        username: walletResult.publicAddress,
        password: this.generateSecurePassword(),
        options: {
          userAttributes: {
            email: `${displayName.toLowerCase().replace(/\s+/g, '')}@cardano.local`,
            preferred_username: displayName,
          },
        },
      });

      // Confirm the user
      await confirmSignUp({
        username: walletResult.publicAddress,
        confirmationCode: '000000'
      });

      // Sign in the user
      await signIn({
        username: walletResult.publicAddress,
        password: this.generateSecurePassword()
      });

      // Create user object
      const authUser: AuthUser = {
        userId: signUpResult.userId,
        email: `${displayName.toLowerCase().replace(/\s+/g, '')}@cardano.local`,
        username: displayName,
        walletAddress: walletResult.publicAddress,
        isEmailVerified: true,
        hasWallet: true,
        authMethod: 'wallet',
        walletManaged: false,
        isNonCustodial: true
      };

      return {
        success: true,
        message: 'Wallet created successfully',
        user: authUser,
        mnemonic: '', // Mnemonic is not available in NonCustodialWalletResult
        walletAddress: walletResult.publicAddress
      };
    } catch (error) {
      console.error('Error creating new wallet:', error);
      return {
        success: false,
        message: 'Failed to create wallet. Please try again.'
      };
    }
  }

  /**
   * Get user by wallet address
   */
  private async getUserByWalletAddress(walletAddress: string): Promise<AuthUser | null> {
    try {
      // In a real implementation, you'd query your database
      // For now, we'll return null to indicate new user
      return null;
    } catch (error) {
      console.error('Error getting user by wallet address:', error);
      return null;
    }
  }

  /**
   * Generate a secure random password for Cognito
   */
  private generateSecurePassword(): string {
    const uppers = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowers = 'abcdefghijklmnopqrstuvwxyz';
    const digits = '0123456789';
    const symbols = '!@#$%^&*()_+-={}[]:;,.?';
    const all = uppers + lowers + digits + symbols;
    const pick = (set: string) => set.charAt(Math.floor(Math.random() * set.length));
    const length = 16;
    const required = [pick(uppers), pick(lowers), pick(digits), pick(symbols)];
    const remaining: string[] = [];
    for (let i = required.length; i < length; i++) remaining.push(pick(all));
    const combined = required.concat(remaining);
    // Shuffle
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    return combined.join('');
  }
}

import { getCurrentUser, signIn, signUp, confirmSignUp, signOut, signInWithRedirect } from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import EmailVerificationService from './EmailVerificationService';
import WalletGenerationService, { NonCustodialWalletResult } from './WalletGenerationService';
import { getEnvironmentRedirectUri } from '../utils/redirectUri';

const client = generateClient<Schema>();

export interface AuthUser {
  userId: string;
  email: string;
  username?: string;
  walletAddress?: string;
  isEmailVerified: boolean;
  hasWallet: boolean;
  authMethod: 'email' | 'wallet' | 'oauth';
  walletManaged?: boolean; // true if system manages wallet, false if user manages
  isNonCustodial?: boolean; // true if wallet is encrypted client-side
}

export interface SignInOptions {
  method: 'email' | 'wallet' | 'oauth';
  email?: string;
  password?: string;
  walletAddress?: string;
  oauthProvider?: 'google' | 'apple' | 'facebook';
}

export interface SignUpOptions {
  method: 'email' | 'oauth';
  email: string;
  password?: string;
  username?: string;
  oauthProvider?: 'google' | 'apple' | 'facebook';
}

export interface EmailSignUpResult {
  success: boolean;
  message: string;
  verificationId?: string;
  requiresVerification: boolean;
}

export interface WalletSignInResult {
  success: boolean;
  message: string;
  user?: AuthUser;
  requiresWalletGeneration: boolean;
}

export interface WalletConnectResult {
  success: boolean;
  message: string;
  user?: AuthUser;
  walletAddress?: string;
  requiresAccountCreation: boolean;
}

export interface WalletCreateResult {
  success: boolean;
  message: string;
  user?: AuthUser;
  mnemonic?: string;
  walletAddress?: string;
}

export default class AuthenticationService {
  private static instance: AuthenticationService;
  private emailVerificationService: EmailVerificationService;
  private walletGenerationService: WalletGenerationService;

  private constructor() {
    this.emailVerificationService = EmailVerificationService.getInstance();
    this.walletGenerationService = WalletGenerationService.getInstance();
  }

  public static getInstance(): AuthenticationService {
    if (!AuthenticationService.instance) {
      AuthenticationService.instance = new AuthenticationService();
    }
    return AuthenticationService.instance;
  }

  /**
   * Sign up with email and generate wallet
   */
  async signUpWithEmail(options: SignUpOptions): Promise<EmailSignUpResult> {
    try {
      const { email, password, username } = options;

      // Send verification code
      const verificationResult = await this.emailVerificationService.sendVerificationCode(email);
      
      if (!verificationResult.success) {
        return {
          success: false,
          message: verificationResult.message,
          requiresVerification: false
        };
      }

      return {
        success: true,
        message: 'Verification code sent to your email',
        verificationId: verificationResult.verificationId,
        requiresVerification: true
      };
    } catch (error) {
      console.error('Error in email sign up:', error);
      return {
        success: false,
        message: 'Failed to start sign up process',
        requiresVerification: false
      };
    }
  }

  /**
   * Verify email and complete sign up
   */
  async verifyEmailAndCompleteSignUp(
    verificationId: string, 
    code: string, 
    email: string, 
    password: string, 
    username?: string
  ): Promise<{ success: boolean; message: string; user?: AuthUser }> {
    try {
      // Verify email code
      const verificationResult = await this.emailVerificationService.verifyEmail(verificationId, code);
      
      if (!verificationResult.success) {
        return {
          success: false,
          message: verificationResult.message
        };
      }

      // Create AWS Amplify user account
      const signUpResult = await signUp({
        username: email,
        password,
        options: {
          userAttributes: {
            email,
            ...(username && { preferred_username: username })
          }
        }
      });

      if (signUpResult.isSignUpComplete) {
        // Generate wallet for the user
        const walletResult = await this.emailVerificationService.generateWalletForEmail(email);
        
        if (!walletResult.success) {
          return {
            success: false,
            message: 'Email verified but failed to generate wallet. Please try again.'
          };
        }

        // Get current user
        const currentUser = await getCurrentUser();
        
        const user: AuthUser = {
          userId: currentUser.userId,
          email,
          username,
          walletAddress: walletResult.walletAddress,
          isEmailVerified: true,
          hasWallet: true,
          authMethod: 'email',
          walletManaged: true // System manages email-generated wallets
        };

        return {
          success: true,
          message: 'Account created successfully with wallet generated',
          user
        };
      } else {
        // Handle confirmation required
        return {
          success: false,
          message: 'Please check your email for confirmation code'
        };
      }
    } catch (error) {
      console.error('Error verifying email and completing sign up:', error);
      return {
        success: false,
        message: 'Failed to complete sign up process'
      };
    }
  }

  /**
   * Sign in with email and password
   */
  async signInWithEmail(email: string, password: string): Promise<{ success: boolean; message: string; user?: AuthUser }> {
    try {
      const signInResult = await signIn({
        username: email,
        password
      });

      if (signInResult.isSignedIn) {
        const currentUser = await getCurrentUser();
        
        // Check if user has wallet
        const wallet = await this.walletGenerationService.getWalletByEmail(email);
        
        const user: AuthUser = {
          userId: currentUser.userId,
          email,
          username: currentUser.signInDetails?.loginId,
          walletAddress: wallet?.address,
          isEmailVerified: true,
          hasWallet: !!wallet,
          authMethod: 'email',
          walletManaged: true // System manages email wallets
        };

        return {
          success: true,
          message: 'Signed in successfully',
          user
        };
      } else {
        return {
          success: false,
          message: 'Sign in failed'
        };
      }
    } catch (error) {
      console.error('Error signing in with email:', error);
      return {
        success: false,
        message: 'Invalid email or password'
      };
    }
  }

  /**
   * Sign in with wallet address
   */
  async signInWithWallet(walletAddress: string): Promise<WalletSignInResult> {
    try {
      // Check if wallet exists in system
      const wallet = await this.findWalletByAddress(walletAddress);
      
      if (wallet) {
        // Wallet exists, sign in user
        const currentUser = await getCurrentUser();
        
        const user: AuthUser = {
          userId: currentUser.userId,
          email: wallet.email,
          walletAddress: wallet.address,
          isEmailVerified: true,
          hasWallet: true,
          authMethod: 'wallet',
          walletManaged: false // User manages their own wallet
        };

        return {
          success: true,
          message: 'Signed in with wallet successfully',
          user,
          requiresWalletGeneration: false
        };
      } else {
        // Wallet doesn't exist, offer to create account
        return {
          success: false,
          message: 'Wallet not found. Would you like to create an account?',
          requiresWalletGeneration: true
        };
      }
    } catch (error) {
      console.error('Error signing in with wallet:', error);
      return {
        success: false,
        message: 'Failed to sign in with wallet',
        requiresWalletGeneration: false
      };
    }
  }

  /**
   * OAuth sign in (Google, Apple)
   */
  async signInWithOAuth(provider: 'google' | 'apple'): Promise<{ success: boolean; message: string; user?: AuthUser }> {
    try {
      console.log(`Starting OAuth sign in with ${provider}`);
      
      // Get the appropriate redirect URI for the current environment
      const redirectUri = getEnvironmentRedirectUri();
      console.log(`Using redirect URI: ${redirectUri}`);
      
      // Configure OAuth redirect
      await signInWithRedirect({
        provider: provider.toUpperCase() as any,
        customState: redirectUri // Pass the redirect URI as custom state
      });

      // Listen for OAuth completion
      return new Promise((resolve) => {
        const unsubscribe = Hub.listen('auth', ({ payload }) => {
          if (payload.event === 'signInWithRedirect') {
            unsubscribe();
            if ((payload as any).data) {
              this.handleOAuthSuccess((payload as any).data, provider, resolve);
            } else {
              resolve({
                success: false,
                message: 'OAuth sign-in failed'
              });
            }
          }
        });
      });
    } catch (error) {
      console.error('Error with OAuth sign in:', error);
      return {
        success: false,
        message: 'OAuth sign-in failed'
      };
    }
  }

  /**
   * Handle successful OAuth authentication
   */
  private async handleOAuthSuccess(
    oauthData: any, 
    provider: string, 
    resolve: (result: any) => void
  ) {
    try {
      console.log(`OAuth success with ${provider}:`, oauthData);
      
      const currentUser = await getCurrentUser();
      const userEmail = currentUser.signInDetails?.loginId || '';
      
      // Check if user has wallet, if not generate one (no seed phrase shown)
      let wallet = await this.walletGenerationService.getWalletByEmail(userEmail);
      
      if (!wallet) {
        console.log('Generating wallet for OAuth user');
        // Generate wallet for OAuth user (managed by system)
        const walletResult = await this.walletGenerationService.generateManagedWalletForUser(
          userEmail,
          currentUser.userId
        );
        wallet = walletResult;
      }

      const user: AuthUser = {
        userId: currentUser.userId,
        email: userEmail,
        username: currentUser.username,
        walletAddress: wallet?.address,
        isEmailVerified: true,
        hasWallet: !!wallet,
        authMethod: 'oauth',
        walletManaged: true // System manages this wallet
      };

      console.log('OAuth user created:', user);

      resolve({
        success: true,
        message: 'Signed in successfully',
        user
      });
    } catch (error) {
      console.error('Error handling OAuth success:', error);
      resolve({
        success: false,
        message: 'Failed to complete OAuth sign-in'
      });
    }
  }

  /**
   * Get current authenticated user
   */
  async getCurrentAuthUser(): Promise<AuthUser | null> {
    try {
      const currentUser = await getCurrentUser();
      
      // Get user's wallet information
      const wallet = await this.getUserWallet(currentUser.userId);
      
      return {
        userId: currentUser.userId,
        email: currentUser.signInDetails?.loginId || '',
        username: currentUser.username,
        walletAddress: wallet?.address,
        isEmailVerified: true, // Assume verified if signed in
        hasWallet: !!wallet,
        authMethod: 'email' // Default for now
      };
    } catch (error) {
      console.error('Error getting current auth user:', error);
      return null;
    }
  }

  /**
   * Sign out
   */
  async signOut(): Promise<{ success: boolean; message: string }> {
    try {
      await signOut();
      return {
        success: true,
        message: 'Signed out successfully'
      };
    } catch (error) {
      console.error('Error signing out:', error);
      return {
        success: false,
        message: 'Failed to sign out'
      };
    }
  }

  /**
   * Find wallet by address
   */
  private async findWalletByAddress(address: string): Promise<{ address: string; email: string } | null> {
    try {
      // In production, query database for wallet by address
      // For now, return null to simulate no existing wallet
      return null;
    } catch (error) {
      console.error('Error finding wallet by address:', error);
      return null;
    }
  }

  /**
   * Get user's wallet
   */
  private async getUserWallet(userId: string): Promise<{ address: string } | null> {
    try {
      // In production, query database for user's wallet
      // For now, return null to simulate no wallet
      return null;
    } catch (error) {
      console.error('Error getting user wallet:', error);
      return null;
    }
  }

  /**
   * Create a non-custodial wallet for authenticated user
   */
  async createNonCustodialWallet(
    userId: string,
    passphrase: string
  ): Promise<{ success: boolean; message: string; wallet?: NonCustodialWalletResult }> {
    try {
      const walletService = WalletGenerationService.getInstance();
      
      // Check if user already has a wallet
      const hasWallet = await walletService.hasEncryptedWallet(userId);
      if (hasWallet) {
        return {
          success: false,
          message: 'User already has a wallet'
        };
      }

      // Generate non-custodial wallet
      const wallet = await walletService.generateNonCustodialWallet(userId, passphrase);

      return {
        success: true,
        message: 'Non-custodial wallet created successfully',
        wallet
      };
    } catch (error) {
      console.error('Error creating non-custodial wallet:', error);
      return {
        success: false,
        message: 'Failed to create secure wallet'
      };
    }
  }

  /**
   * Get available authentication methods
   */
  getAvailableAuthMethods(): Array<{id: string, name: string, description: string, icon: string, enabled: boolean}> {
    return [
      {
        id: 'email',
        name: 'Email & Password',
        description: 'Sign up with email and get a secure wallet',
        icon: '📧',
        enabled: true
      },
      {
        id: 'wallet',
        name: 'Wallet Address',
        description: 'Sign in with existing Cardano wallet',
        icon: '🔗',
        enabled: true
      },
      {
        id: 'google',
        name: 'Google',
        description: 'Sign in with Google account',
        icon: '🔍',
        enabled: true
      },
      {
        id: 'apple',
        name: 'Apple',
        description: 'Sign in with Apple ID',
        icon: '🍎',
        enabled: true
      }
    ];
  }

  /**
   * Check if email is available
   */
  async isEmailAvailable(email: string): Promise<boolean> {
    try {
      // In production, check against user database
      // For now, always return true
      return true;
    } catch (error) {
      console.error('Error checking email availability:', error);
      return false;
    }
  }

  /**
   * Resend verification code
   */
  async resendVerificationCode(email: string): Promise<{ success: boolean; message: string }> {
    try {
      const result = await this.emailVerificationService.sendVerificationCode(email);
      return {
        success: result.success,
        message: result.message
      };
    } catch (error) {
      console.error('Error resending verification code:', error);
      return {
        success: false,
        message: 'Failed to resend verification code'
      };
    }
  }

  /**
   * Connect to an existing Cardano wallet
   */
  async connectWallet(walletId: string): Promise<WalletConnectResult> {
    try {
      console.log(`Connecting to wallet: ${walletId}`);
      
      // Import CardanoBlockchainService dynamically to avoid circular dependencies
      const blockchainService = require('./CardanoBlockchainService').default;
      
      // Connect to the wallet
      const wallet = await blockchainService.connectWallet(walletId);
      
      if (!wallet) {
        return {
          success: false,
          message: 'Failed to connect to wallet',
          requiresAccountCreation: false
        };
      }

      // Check if this wallet address is already registered
      const existingUser = await this.getUserByWalletAddress(wallet.address);
      
      if (existingUser) {
        // User exists, sign them in
        return {
          success: true,
          message: 'Wallet connected successfully',
          user: existingUser,
          walletAddress: wallet.address,
          requiresAccountCreation: false
        };
      } else {
        // New wallet - auto-create Cognito user using wallet address and sign them in
        const displayName = `user_${wallet.address.slice(-8)}`;
        const created = await this.createAccountWithWallet(wallet.address, displayName);
        if (created.success && created.user) {
          return {
            success: true,
            message: 'Wallet connected and account created',
            user: created.user,
            walletAddress: wallet.address,
            requiresAccountCreation: false
          };
        }
        return {
          success: true,
          message: 'Wallet connected. Please create an account.',
          walletAddress: wallet.address,
          requiresAccountCreation: true
        };
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      return {
        success: false,
        message: 'Failed to connect to wallet. Please try again.',
        requiresAccountCreation: false
      };
    }
  }

  /**
   * Create account with connected wallet (non-custodial only)
   */
  async createAccountWithWallet(
    walletAddress: string, 
    displayName: string
  ): Promise<WalletCreateResult> {
    try {
      console.log(`Creating account for wallet: ${walletAddress}`);
      
      // Create a unique username based on wallet address
      const username = `user_${walletAddress.slice(-8)}`;
      const usernameEmail = `${username}@wallet.cardano.local`;
      
      // Create Cognito user with wallet address as username
      const tempPassword = this.generateSecurePassword();
      const signUpResult = await signUp({
        username: usernameEmail, // Use email as username due to pool config
        password: tempPassword, // Generate a secure random password
        options: {
          userAttributes: {
            email: usernameEmail,
            preferred_username: displayName,
            'custom:wallet_address': walletAddress
          },
        },
      });

      // If the pool auto-confirms emails, proceed to sign-in; otherwise signal creation required
      if (!signUpResult.isSignUpComplete) {
        return {
          success: true,
          message: 'Account created. Please confirm your email to continue.',
          user: {
            userId: '',
            email: usernameEmail,
            username: displayName,
            walletAddress,
            isEmailVerified: false,
            hasWallet: true,
            authMethod: 'wallet',
            walletManaged: false,
            isNonCustodial: true
          }
        };
      }

      // Sign in the user
      const signInRes = await signIn({
        username: usernameEmail,
        password: tempPassword
      });

      // Create user object - always non-custodial
      const current = await getCurrentUser();
      const authUser: AuthUser = {
        userId: current.userId,
        email: usernameEmail,
        username: displayName,
        walletAddress: walletAddress,
        isEmailVerified: true,
        hasWallet: true,
        authMethod: 'wallet',
        walletManaged: false, // User always manages their own wallet
        isNonCustodial: true
      };

      return {
        success: true,
        message: 'Account created successfully',
        user: authUser,
        walletAddress: walletAddress
      };
    } catch (error) {
      console.error('Error creating account with wallet:', error);
      return {
        success: false,
        message: 'Failed to create account. Please try again.'
      };
    }
  }

  /**
   * Create a new non-custodial wallet
   */
  async createNewWallet(displayName: string): Promise<WalletCreateResult> {
    try {
      console.log('Creating new non-custodial wallet');
      
      // Generate a new wallet
      const walletResult = await this.walletGenerationService.generateNonCustodialWallet(
        `temp_${Date.now()}`, // Temporary user ID
        'temp_passphrase' // Temporary passphrase
      );

      if (!walletResult) {
        return {
          success: false,
          message: 'Failed to generate wallet'
        };
      }

      // Create Cognito user with wallet address as username
      const signUpResult = await signUp({
        username: walletResult.publicAddress,
        password: this.generateSecurePassword(),
        options: {
          userAttributes: {
            email: `${displayName.toLowerCase().replace(/\s+/g, '')}@cardano.local`,
            preferred_username: displayName,
          },
        },
      });

      // Confirm the user
      await confirmSignUp({
        username: walletResult.publicAddress,
        confirmationCode: '000000'
      });

      // Sign in the user
      await signIn({
        username: walletResult.publicAddress,
        password: this.generateSecurePassword()
      });

      // Create user object
      const authUser: AuthUser = {
        userId: signUpResult.userId,
        email: `${displayName.toLowerCase().replace(/\s+/g, '')}@cardano.local`,
        username: displayName,
        walletAddress: walletResult.publicAddress,
        isEmailVerified: true,
        hasWallet: true,
        authMethod: 'wallet',
        walletManaged: false,
        isNonCustodial: true
      };

      return {
        success: true,
        message: 'Wallet created successfully',
        user: authUser,
        mnemonic: '', // Mnemonic is not available in NonCustodialWalletResult
        walletAddress: walletResult.publicAddress
      };
    } catch (error) {
      console.error('Error creating new wallet:', error);
      return {
        success: false,
        message: 'Failed to create wallet. Please try again.'
      };
    }
  }

  /**
   * Get user by wallet address
   */
  private async getUserByWalletAddress(walletAddress: string): Promise<AuthUser | null> {
    try {
      // In a real implementation, you'd query your database
      // For now, we'll return null to indicate new user
      return null;
    } catch (error) {
      console.error('Error getting user by wallet address:', error);
      return null;
    }
  }

  /**
   * Generate a secure random password for Cognito
   */
  private generateSecurePassword(): string {
    const uppers = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowers = 'abcdefghijklmnopqrstuvwxyz';
    const digits = '0123456789';
    const symbols = '!@#$%^&*()_+-={}[]:;,.?';
    const all = uppers + lowers + digits + symbols;
    const pick = (set: string) => set.charAt(Math.floor(Math.random() * set.length));
    const length = 16;
    const required = [pick(uppers), pick(lowers), pick(digits), pick(symbols)];
    const remaining: string[] = [];
    for (let i = required.length; i < length; i++) remaining.push(pick(all));
    const combined = required.concat(remaining);
    // Shuffle
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    return combined.join('');
  }
}
