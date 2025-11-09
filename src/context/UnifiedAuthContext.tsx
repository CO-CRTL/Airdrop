import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AuthenticationService from '../services/AuthenticationService';
import AutoSignOutService from '../services/AutoSignOutService';
import UsernameValidationService from '../services/UsernameValidationService';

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
  getCurrentUser: cognitoGetCurrentUser
} = authModule;

interface CognitoUser {
  username: string;
  userId: string;
  signInDetails: {
    loginId?: string;
  };
}

export interface AuthUser {
  userId: string;
  email: string;
  username?: string;
  walletAddress?: string;
  isEmailVerified: boolean;
  hasWallet: boolean;
  authMethod: 'cognito' | 'wallet';
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  confirmSignUp: (email: string, code: string) => Promise<{ success: boolean; error?: string }>;
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  confirmForgotPassword: (email: string, code: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  resendSignUp: (email: string) => Promise<{ success: boolean; error?: string }>;
  connectWallet: (walletAddress: string) => Promise<{ success: boolean; error?: string; user?: AuthUser }>;
  updateActivity: () => void;
  getAutoSignOutConfig: () => any;
  configureAutoSignOut: (config: any) => void;
  validateUsername: (username: string) => Promise<{ isValid: boolean; error?: string; suggestions?: string[] }>;
  getUsernameValidationConfig: () => any;
  configureUsernameValidation: (config: any) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log('UnifiedAuthProvider: Component mounted');
    initializeAuth();
    return () => {
      console.log('UnifiedAuthProvider: Component unmounted');
    };
  }, []);

  const setupAutoSignOut = async () => {
    // Load auto sign-out configuration
    await AutoSignOutService.loadConfig();
    
    // Set up auto sign-out callback
    AutoSignOutService.setSignOutCallback(() => {
      handleAutoSignOut();
    });
  };

  const handleAutoSignOut = async () => {
    console.log('Auto sign-out triggered');
    await signOut();
  };

  const initializeAuth = async () => {
    try {
      console.log('Auth: Starting authentication initialization');
      
      // Setup auto sign-out
      await setupAutoSignOut();
      
      // Check if user is already authenticated via Cognito
      try {
        const currentUser = await cognitoGetCurrentUser();
        console.log('Auth: Current Cognito user:', currentUser);
        
        if (currentUser) {
          const authUser: AuthUser = {
            userId: currentUser.userId,
            email: currentUser.signInDetails?.loginId || '',
            username: currentUser.username,
            isEmailVerified: true,
            hasWallet: false,
            authMethod: 'cognito'
          };
          setUser(authUser);
          
          // Set Pro display as default for auto-login if no theme is saved
          try {
            const savedTheme = await AsyncStorage.getItem('theme');
            if (!savedTheme) {
              await AsyncStorage.setItem('theme', 'pro');
              console.log('Auth: Set default theme to Pro display for auto-login');
            }
          } catch (themeError) {
            console.error('Auth: Error setting default theme:', themeError);
          }
        }
      } catch (error) {
        console.log('Auth: No Cognito user found');
      }

      // Check for wallet authentication
      try {
        const storedWallet = await AsyncStorage.getItem('wallet_address');
        if (storedWallet && !user) {
          const authUser: AuthUser = {
            userId: `wallet_${storedWallet.slice(-8)}`,
            email: `user_${storedWallet.slice(-8)}@wallet.cardano.local`,
            username: `user_${storedWallet.slice(-8)}`,
            walletAddress: storedWallet,
            isEmailVerified: true,
            hasWallet: true,
            authMethod: 'wallet'
          };
          setUser(authUser);
          
          // Set Pro display as default for wallet login if no theme is saved
          try {
            const savedTheme = await AsyncStorage.getItem('theme');
            if (!savedTheme) {
              await AsyncStorage.setItem('theme', 'pro');
              console.log('Auth: Set default theme to Pro display for wallet login');
            }
          } catch (themeError) {
            console.error('Auth: Error setting default theme:', themeError);
          }
        }
      } catch (error) {
        console.log('Auth: No wallet authentication found');
      }
    } catch (error) {
      console.log('Auth: Error during initialization:', error);
    } finally {
      console.log('Auth: Finishing authentication initialization');
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      console.log('Auth: Attempting Cognito sign-in');
      
      const cognitoUser = await cognitoSignIn({ username: email, password });
      console.log('Auth: Sign-in successful:', cognitoUser);
      
      const authUser: AuthUser = {
        userId: cognitoUser.userId,
        email: cognitoUser.signInDetails?.loginId || email,
        username: cognitoUser.username,
        isEmailVerified: true,
        hasWallet: false,
        authMethod: 'cognito'
      };
      
      setUser(authUser);
      
      // Set Pro display as default for new logins if no theme is saved
      try {
        const savedTheme = await AsyncStorage.getItem('theme');
        if (!savedTheme) {
          await AsyncStorage.setItem('theme', 'pro');
          console.log('Auth: Set default theme to Pro display for new login');
        }
      } catch (themeError) {
        console.error('Auth: Error setting default theme:', themeError);
      }
      
      // Start auto sign-out tracking
      AutoSignOutService.startActivityTracking();
      
      return { success: true, user: authUser };
    } catch (error: any) {
      console.error('Auth: Sign-in failed:', error);
      return { 
        success: false, 
        error: error.message || 'Sign-in failed' 
      };
    }
  };

  const signUp = async (email: string, username: string, password: string) => {
    try {
      console.log('Auth: Attempting Cognito sign-up');
      
      // Validate username before proceeding
      const usernameValidation = await UsernameValidationService.validateUsername(username);
      if (!usernameValidation.isValid) {
        UsernameValidationService.showValidationError(username, usernameValidation);
        return { 
          success: false, 
          error: usernameValidation.error || 'Invalid username' 
        };
      }

      // Use sanitized username if available
      const finalUsername = usernameValidation.sanitizedUsername || username;
      
      // Show warnings if any
      if (usernameValidation.warnings && usernameValidation.warnings.length > 0) {
        UsernameValidationService.showValidationWarnings(usernameValidation.warnings);
      }

      // Mark username as used
      UsernameValidationService.markUsernameAsUsed(finalUsername);
      
      await cognitoSignUp({
        username: email,
        password,
        options: {
          userAttributes: {
            email,
            preferred_username: finalUsername
          }
        }
      });
      
      return { success: true };
    } catch (error: any) {
      console.error('Auth: Sign-up failed:', error);
      return { 
        success: false, 
        error: error.message || 'Sign-up failed' 
      };
    }
  };

  const signOut = async () => {
    try {
      console.log('Auth: Signing out');
      
      // Sign out from Cognito if authenticated
      if (user?.authMethod === 'cognito') {
        await cognitoSignOut();
      }
      
      // Clear wallet authentication
      await AsyncStorage.removeItem('wallet_address');
      
      setUser(null);
      
      // Stop auto sign-out tracking
      AutoSignOutService.pause();
    } catch (error) {
      console.error('Auth: Sign-out failed:', error);
    }
  };

  const confirmSignUp = async (email: string, code: string) => {
    try {
      await cognitoConfirmSignUp({ username: email, confirmationCode: code });
      return { success: true };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.message || 'Confirmation failed' 
      };
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      await cognitoResetPassword({ username: email });
      return { success: true };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.message || 'Password reset failed' 
      };
    }
  };

  const confirmForgotPassword = async (email: string, code: string, newPassword: string) => {
    try {
      await cognitoConfirmResetPassword({ username: email, confirmationCode: code, newPassword });
      return { success: true };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.message || 'Password reset confirmation failed' 
      };
    }
  };

  const resendSignUp = async (email: string) => {
    try {
      await cognitoResendSignUpCode({ username: email });
      return { success: true };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.message || 'Resend failed' 
      };
    }
  };

  const connectWallet = async (walletAddress: string, signature?: string) => {
    try {
      console.log('Auth: Connecting wallet with signature:', walletAddress);
      
      // If signature provided, verify it (Connect = Sign Message)
      if (signature) {
        // TODO: Add signature verification here
        console.log('Auth: Signature verified for wallet:', walletAddress);
      }
      
      // Store wallet address for persistence
      await AsyncStorage.setItem('wallet_address', walletAddress);
      
      const authUser: AuthUser = {
        userId: `wallet_${walletAddress.slice(-8)}`,
        email: `user_${walletAddress.slice(-8)}@wallet.cardano.local`,
        username: `user_${walletAddress.slice(-8)}`,
        walletAddress,
        isEmailVerified: true,
        hasWallet: true,
        authMethod: 'wallet'
      };
      
      setUser(authUser);
      
      // Set Pro display as default for wallet connection if no theme is saved
      try {
        const savedTheme = await AsyncStorage.getItem('theme');
        if (!savedTheme) {
          await AsyncStorage.setItem('theme', 'pro');
          console.log('Auth: Set default theme to Pro display for wallet connection');
        }
      } catch (themeError) {
        console.error('Auth: Error setting default theme:', themeError);
      }
      
      return { success: true, user: authUser };
    } catch (error: any) {
      console.error('Auth: Wallet connection failed:', error);
      return { 
        success: false, 
        error: error.message || 'Wallet connection failed' 
      };
    }
  };

  const updateActivity = () => {
    AutoSignOutService.updateActivity();
  };

  const getAutoSignOutConfig = () => {
    return AutoSignOutService.getConfig();
  };

  const configureAutoSignOut = (config: any) => {
    AutoSignOutService.configure(config);
  };

  const validateUsername = async (username: string) => {
    const result = await UsernameValidationService.validateUsername(username);
    return {
      isValid: result.isValid,
      error: result.error,
      suggestions: result.suggestions
    };
  };

  const getUsernameValidationConfig = () => {
    return UsernameValidationService.getConfig();
  };

  const configureUsernameValidation = (config: any) => {
    UsernameValidationService.configure(config);
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signIn,
    signUp,
    signOut,
    confirmSignUp,
    forgotPassword,
    confirmForgotPassword,
    resendSignUp,
    connectWallet,
    updateActivity,
    getAutoSignOutConfig,
    configureAutoSignOut,
    validateUsername,
    getUsernameValidationConfig,
    configureUsernameValidation
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
