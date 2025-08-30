import React, { createContext, useContext, useState, useEffect } from 'react';
import { Auth } from 'aws-amplify';

interface CognitoUser {
  username: string;
  attributes: {
    email: string;
    email_verified: boolean;
    sub: string;
  };
}

interface AuthContextType {
  user: CognitoUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  confirmSignUp: (email: string, code: string) => Promise<{ success: boolean; error?: string }>;
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  confirmForgotPassword: (email: string, code: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  resendSignUp: (email: string) => Promise<{ success: boolean; error?: string }>;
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
      const currentUser = await Auth.currentAuthenticatedUser();
      console.log('Auth: Current authenticated user:', currentUser);
      
      if (currentUser) {
        setUser(currentUser);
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
      
      const user = await Auth.signIn(email, password);
      console.log('Auth: Sign-in successful:', user);
      
      setUser(user);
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

  const signUp = async (email: string, password: string) => {
    try {
      console.log('Auth: Attempting Cognito sign-up');
      
      const { user } = await Auth.signUp({
        username: email,
        password,
        attributes: {
          email,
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
          errorMessage = 'Password must be at least 8 characters and contain uppercase, lowercase, numbers, and special characters';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const confirmSignUp = async (email: string, code: string) => {
    try {
      console.log('Auth: Confirming sign-up with code');
      
      await Auth.confirmSignUp(email, code);
      console.log('Auth: Sign-up confirmation successful');
      
      return { success: true };
    } catch (error) {
      console.error('Sign-up confirmation failed:', error);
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
      console.log('Auth: Requesting password reset');
      
      await Auth.forgotPassword(email);
      console.log('Auth: Password reset code sent');
      
      return { success: true };
    } catch (error) {
      console.error('Password reset request failed:', error);
      let errorMessage = 'Password reset request failed';
      
      if (error instanceof Error) {
        if (error.name === 'UserNotFoundException') {
          errorMessage = 'No account found with this email address';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const confirmForgotPassword = async (email: string, code: string, newPassword: string) => {
    try {
      console.log('Auth: Confirming password reset');
      
      await Auth.forgotPasswordSubmit(email, code, newPassword);
      console.log('Auth: Password reset successful');
      
      return { success: true };
    } catch (error) {
      console.error('Password reset confirmation failed:', error);
      let errorMessage = 'Password reset failed';
      
      if (error instanceof Error) {
        if (error.name === 'CodeMismatchException') {
          errorMessage = 'Invalid reset code';
        } else if (error.name === 'ExpiredCodeException') {
          errorMessage = 'Reset code has expired';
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
      console.log('Auth: Resending sign-up confirmation code');
      
      await Auth.resendSignUp(email);
      console.log('Auth: Confirmation code resent');
      
      return { success: true };
    } catch (error) {
      console.error('Resend sign-up code failed:', error);
      let errorMessage = 'Failed to resend confirmation code';
      
      if (error instanceof Error) {
        if (error.name === 'UserNotFoundException') {
          errorMessage = 'No account found with this email address';
        } else if (error.name === 'InvalidParameterException') {
          errorMessage = 'User is already confirmed';
        } else {
          errorMessage = error.message;
        }
      }
      
      return { success: false, error: errorMessage };
    }
  };

  const signOut = async () => {
    try {
      console.log('Auth: Attempting sign out');
      
      await Auth.signOut();
      console.log('Auth: Sign out successful');
      setUser(null);
    } catch (error) {
      console.error('Sign out failed:', error);
      // Even if sign out fails, clear local user state
      setUser(null);
    }
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signIn,
    signUp,
    confirmSignUp,
    forgotPassword,
    confirmForgotPassword,
    resendSignUp,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 