import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BlockfrostService from '../services/BlockfrostService';

// Platform-specific imports for AWS Amplify v6
let authModule: any;

if (Platform.OS === 'web') {
  // Web platform
  authModule = require('aws-amplify/auth');
} else {
  // React Native platform (iOS/Android)
  authModule = require('aws-amplify/auth'); // Same package, different internal handling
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

interface AuthContextType {
  user: CognitoUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  confirmSignUp: (email: string, code: string) => Promise<{ success: boolean; error?: string }>;
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  confirmForgotPassword: (email: string, code: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  resendSignUp: (email: string) => Promise<{ success: boolean; error?: string }>;
  // Wallet authentication methods
  connectWallet: (walletId: string) => Promise<{ success: boolean; error?: string }>;
  createWallet: (displayName: string) => Promise<{ success: boolean; error?: string }>;
  createAccountWithWallet: (walletAddress: string, displayName: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CognitoUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log('AuthProvider: Component mounted');
    initializeAuth();
    return () => {
      console.log('AuthProvider: Component unmounted');
    };
  }, []);

  const initializeAuth = async () => {
    try {
      console.log('Auth: Starting Cognito authentication initialization');
      
      // Check if user is already authenticated
      const currentUser = await cognitoGetCurrentUser();
      console.log('Auth: Current authenticated user:', currentUser);
      
      if (currentUser) {
        setUser(currentUser as CognitoUser);
      }
    } catch (error) {
      console.log('Auth: No current authenticated user');
      // This is expected when no user is signed in
    } finally {
      console.log('Auth: Finishing authentication initialization');
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      console.log('Auth: Attempting Cognito sign-in');
      
      // Check logout cooldown first
      const cooldownCheck = await checkLogoutCooldown();
      if (!cooldownCheck.canLogin) {
        return { 
          success: false, 
          error: `Account is temporarily locked. Please try again in ${cooldownCheck.remainingTime}.` 
        };
      }
      
      const user = await cognitoSignIn({ username: email, password });
      console.log('Auth: Sign-in successful:', user);
      
      // Create user object with username from custom attributes
      const userWithUsername: CognitoUser = {
        ...user as CognitoUser,
        username: user.signInDetails?.loginId || email, // Fallback to email if no custom username
      };
      
      setUser(userWithUsername);
      return { success: true };
    } catch (error) {
      console.error('Cognito sign-in failed:', error);
      let errorMessage = 'Sign-in failed';
      
      if (error instanceof Error) {
        if (error.name === 'UserNotConfirmedException') {
          errorMessage = 'Please confirm your email address before signing in';
        } else if (error.name === 'NotAuthorizedException') {
          errorMessage = 'Invalid email or password';
        } else if (error.name === 'UserNotFoundException') {
          errorMessage = 'User not found';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const signUp = async (email: string, username: string, password: string) => {
    try {
      console.log('Auth: Attempting Cognito sign-up');
      
      const { user } = await cognitoSignUp({
        username: email,
        password,
        options: {
          userAttributes: {
            email,
            preferred_username: username,
          },
        },
      });
      
      console.log('Auth: Sign-up successful:', user);
      return { success: true };
    } catch (error) {
      console.error('Cognito sign-up failed:', error);
      let errorMessage = 'Sign-up failed';
      
      if (error instanceof Error) {
        if (error.name === 'UsernameExistsException') {
          errorMessage = 'An account with this email already exists';
        } else if (error.name === 'InvalidPasswordException') {
          errorMessage = 'Password does not meet requirements';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const confirmSignUp = async (email: string, code: string) => {
    try {
      console.log('Auth: Attempting Cognito sign-up confirmation');
      
      await cognitoConfirmSignUp({ username: email, confirmationCode: code });
      console.log('Auth: Sign-up confirmation successful');
      
      return { success: true };
    } catch (error) {
      console.error('Cognito sign-up confirmation failed:', error);
      let errorMessage = 'Confirmation failed';
      
      if (error instanceof Error) {
        if (error.name === 'CodeMismatchException') {
          errorMessage = 'Invalid confirmation code';
        } else if (error.name === 'ExpiredCodeException') {
          errorMessage = 'Confirmation code has expired';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      console.log('Auth: Attempting Cognito password reset');
      
      await cognitoResetPassword({ username: email });
      console.log('Auth: Password reset initiated successfully');
      
      return { success: true };
    } catch (error) {
      console.error('Cognito password reset failed:', error);
      let errorMessage = 'Password reset failed';
      
      if (error instanceof Error) {
        if (error.name === 'UserNotFoundException') {
          errorMessage = 'User not found';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const confirmForgotPassword = async (email: string, code: string, newPassword: string) => {
    try {
      console.log('Auth: Attempting Cognito password reset confirmation');
      
      await cognitoConfirmResetPassword({ username: email, confirmationCode: code, newPassword });
      console.log('Auth: Password reset confirmation successful');
      
      return { success: true };
    } catch (error) {
      console.error('Cognito password reset confirmation failed:', error);
      let errorMessage = 'Password reset confirmation failed';
      
      if (error instanceof Error) {
        if (error.name === 'CodeMismatchException') {
          errorMessage = 'Invalid confirmation code';
        } else if (error.name === 'ExpiredCodeException') {
          errorMessage = 'Confirmation code has expired';
        } else if (error.name === 'InvalidPasswordException') {
          errorMessage = 'New password does not meet requirements';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const resendSignUp = async (email: string) => {
    try {
      console.log('Auth: Attempting Cognito sign-up code resend');
      
      await cognitoResendSignUpCode({ username: email });
      console.log('Auth: Sign-up code resent successfully');
      
      return { success: true };
    } catch (error) {
      console.error('Cognito sign-up code resend failed:', error);
      let errorMessage = 'Code resend failed';
      
      if (error instanceof Error) {
        if (error.name === 'UserNotFoundException') {
          errorMessage = 'User not found';
        } else if (error.name === 'InvalidParameterException') {
          errorMessage = 'User is already confirmed';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const checkLogoutCooldown = async (): Promise<{ canLogin: boolean; remainingTime?: string }> => {
    try {
      const lastLogoutTime = await AsyncStorage.getItem('lastLogoutTime');
      if (!lastLogoutTime) {
        return { canLogin: true };
      }

      const logoutDate = new Date(lastLogoutTime);
      const now = new Date();

      // Try to align cooldown with Cardano epochs: block login until the end of the current epoch
      try {
        const bf = BlockfrostService.getInstance();
        const latest = await bf.getLatestEpoch();
        if (latest && latest.end_time) {
          const epochEnd = new Date(latest.end_time * 1000);
          // If user logged out before epoch end and we're still before epoch end, block until epoch end
          if (logoutDate < epochEnd && now < epochEnd) {
            const msRemaining = epochEnd.getTime() - now.getTime();
            const days = Math.floor(msRemaining / (1000 * 60 * 60 * 24));
            const hours = Math.floor((msRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((msRemaining % (1000 * 60 * 60)) / (1000 * 60));
            const remainingTime = days > 0
              ? `${days}d ${hours}h`
              : hours > 0
                ? `${hours}h ${minutes}m`
                : `${minutes}m`;
            return { canLogin: false, remainingTime };
          }

          // Epoch ended; clear cooldown
          await AsyncStorage.removeItem('lastLogoutTime');
          return { canLogin: true };
        }
      } catch (e) {
        console.warn('Epoch lookup failed, falling back to fixed cooldown');
      }

      // Fallback: 5-day fixed cooldown from logout time if epoch lookup fails
      const fiveDaysMs = 5 * 24 * 60 * 60 * 1000;
      const msSinceLogout = now.getTime() - logoutDate.getTime();
      if (msSinceLogout >= fiveDaysMs) {
        await AsyncStorage.removeItem('lastLogoutTime');
        return { canLogin: true };
      }
      const msRemaining = fiveDaysMs - msSinceLogout;
      const days = Math.floor(msRemaining / (1000 * 60 * 60 * 24));
      const hours = Math.floor((msRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((msRemaining % (1000 * 60 * 60)) / (1000 * 60));
      const remainingTime = days > 0
        ? `${days}d ${hours}h`
        : hours > 0
          ? `${hours}h ${minutes}m`
          : `${minutes}m`;
      return { canLogin: false, remainingTime };
    } catch (error) {
      console.error('Error checking logout cooldown:', error);
      return { canLogin: true }; // Allow login if there's an error
    }
  };

  const handleSignOut = async () => {
    try {
      console.log('Auth: Attempting Cognito sign-out');
      
      await cognitoSignOut();
      console.log('Auth: Sign-out successful');
      
      // Store logout timestamp for 48-hour cooldown
      const logoutTime = new Date().toISOString();
      await AsyncStorage.setItem('lastLogoutTime', logoutTime);
      
      setUser(null);
    } catch (error) {
      console.error('Cognito sign-out failed:', error);
      throw error; // Re-throw to handle in calling function
    }
  };

  // Wallet authentication methods
  const connectWallet = async (walletId: string) => {
    try {
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.connectWallet(walletId);
      
      if (result.success && result.user) {
        // Convert AuthUser to CognitoUser format
        const cognitoUser: CognitoUser = {
          userId: result.user.userId,
          username: result.user.username || result.user.walletAddress || '',
          signInDetails: {
            loginId: result.user.email || result.user.walletAddress
          }
        };
        setUser(cognitoUser);
        return { success: true };
      } else {
        return { success: false, error: result.message };
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      return { success: false, error: 'Failed to connect wallet' };
    }
  };

  const createWallet = async (displayName: string) => {
    try {
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.createNewWallet(displayName);
      
      if (result.success && result.user) {
        // Convert AuthUser to CognitoUser format
        const cognitoUser: CognitoUser = {
          userId: result.user.userId,
          username: result.user.username || result.user.walletAddress || '',
          signInDetails: {
            loginId: result.user.email || result.user.walletAddress
          }
        };
        setUser(cognitoUser);
        return { success: true };
      } else {
        return { success: false, error: result.message };
      }
    } catch (error) {
      console.error('Error creating wallet:', error);
      return { success: false, error: 'Failed to create wallet' };
    }
  };

  const createAccountWithWallet = async (walletAddress: string, displayName: string) => {
    try {
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.createAccountWithWallet(walletAddress, displayName);
      
      if (result.success && result.user) {
        // Convert AuthUser to CognitoUser format
        const cognitoUser: CognitoUser = {
          userId: result.user.userId,
          username: result.user.username || result.user.walletAddress || '',
          signInDetails: {
            loginId: result.user.email || result.user.walletAddress
          }
        };
        setUser(cognitoUser);
        return { success: true };
      } else {
        return { success: false, error: result.message };
      }
    } catch (error) {
      console.error('Error creating account with wallet:', error);
      return { success: false, error: 'Failed to create account' };
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signIn,
    signUp,
    signOut: handleSignOut,
    confirmSignUp,
    forgotPassword,
    confirmForgotPassword,
    resendSignUp,
    connectWallet,
    createWallet,
    createAccountWithWallet,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 