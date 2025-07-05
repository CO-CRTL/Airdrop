import React, { createContext, useContext, useState, useEffect } from 'react';
import AWSAuthService, { UserInfo } from '../services/AWSAuthService';

interface AuthContextType {
  user: UserInfo | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  bypassLogin: () => Promise<boolean>;
  register: (email: string, password: string, username?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<boolean>;
  confirmForgotPassword: (email: string, code: string, newPassword: string) => Promise<boolean>;
  updateProfile: (updates: Partial<UserInfo>) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Check if we're in a build environment
const isBuildTime = process.env.EAS_BUILD_RUNNER || 
                   process.env.EXPO_BUILD_RUNNER || 
                   process.env.EAS_BUILD || 
                   process.env.CI;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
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
      console.log('Auth: Starting initialization');
      
      // Skip AWS initialization during build time
      if (isBuildTime) {
        console.log('Auth: Skipping initialization during build');
        setIsLoading(false);
        return;
      }

      // Dynamically check if AWS is configured
      let isConfigured = false;
      try {
        const { isConfigured: awsConfigured } = await import('../aws-config');
        isConfigured = awsConfigured;
      } catch (error) {
        console.warn('Could not load AWS config:', error);
        isConfigured = false;
      }
      
      if (!isConfigured) {
        console.warn('AWS not configured, skipping authentication initialization');
        setIsLoading(false);
        return;
      }

      const isInitialized = await AWSAuthService.initialize();
      console.log('Auth: Initialization result:', isInitialized);
      if (isInitialized) {
        const user = AWSAuthService.getUser();
        console.log('Auth: User loaded:', user);
        setUser(user);
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
    } finally {
      console.log('Auth: Finishing initialization');
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      console.log('Auth: Attempting login for:', email);
      
      if (isBuildTime) {
        console.error('Cannot perform login during build time');
        return false;
      }

      // Dynamically check if AWS is configured
      let isConfigured = false;
      try {
        const { isConfigured: awsConfigured } = await import('../aws-config');
        isConfigured = awsConfigured;
      } catch (error) {
        console.warn('Could not load AWS config:', error);
        isConfigured = false;
      }
      
      if (!isConfigured) {
        console.error('AWS not configured, cannot perform login');
        throw new Error('Authentication service not configured. Please check your environment variables.');
      }

      const success = await AWSAuthService.login(email, password);
      console.log('Auth: Login result:', success);
      if (success) {
        const user = AWSAuthService.getUser();
        console.log('Auth: User after login:', user);
        setUser(user);
      }
      return success;
    } catch (error) {
      console.error('Login failed:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      return false;
    }
  };

  const bypassLogin = async () => {
    try {
      console.log('Auth: Attempting bypass login');
      
      // Create a mock user for bypass login
      const mockUser: UserInfo = {
        id: 'bypass-user-123',
        email: 'demo@example.com',
        username: 'DemoUser',
        profileIcon: null,
        socialAccounts: {
          twitter: undefined,
          telegram: undefined,
          discord: undefined,
        },
      };
      
      console.log('Auth: Setting mock user for bypass login:', mockUser);
      setUser(mockUser);
      return true;
    } catch (error) {
      console.error('Bypass login failed:', error);
      return false;
    }
  };

  const register = async (email: string, password: string, username?: string) => {
    try {
      console.log('Auth: Attempting registration for:', email);
      
      if (isBuildTime) {
        console.error('Cannot perform registration during build time');
        return false;
      }

      // Dynamically check if AWS is configured
      let isConfigured = false;
      try {
        const { isConfigured: awsConfigured } = await import('../aws-config');
        isConfigured = awsConfigured;
      } catch (error) {
        console.warn('Could not load AWS config:', error);
        isConfigured = false;
      }
      
      if (!isConfigured) {
        console.error('AWS not configured, cannot perform registration');
        throw new Error('Authentication service not configured. Please check your environment variables.');
      }

      const success = await AWSAuthService.register(email, password, username);
      console.log('Auth: Registration result:', success);
      if (success) {
        const user = AWSAuthService.getUser();
        console.log('Auth: User after registration:', user);
        setUser(user);
      }
      return success;
    } catch (error) {
      console.error('Registration failed:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      return false;
    }
  };

  const logout = async () => {
    try {
      console.log('Auth: Attempting logout');
      
      if (isBuildTime) {
        console.warn('Performing local logout only during build time');
        setUser(null);
        return;
      }

      // Dynamically check if AWS is configured
      let isConfigured = false;
      try {
        const { isConfigured: awsConfigured } = await import('../aws-config');
        isConfigured = awsConfigured;
      } catch (error) {
        console.warn('Could not load AWS config:', error);
        isConfigured = false;
      }
      
      if (!isConfigured) {
        console.warn('AWS not configured, performing local logout only');
        setUser(null);
        return;
      }

      await AWSAuthService.logout();
      console.log('Auth: Logout successful');
      setUser(null);
    } catch (error) {
      console.error('Logout failed:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      console.log('Auth: Attempting forgot password for:', email);
      
      if (isBuildTime) {
        console.warn('Cannot perform forgot password during build time');
        return false;
      }

      // Dynamically check if AWS is configured
      let isConfigured = false;
      try {
        const { isConfigured: awsConfigured } = await import('../aws-config');
        isConfigured = awsConfigured;
      } catch (error) {
        console.warn('Could not load AWS config:', error);
        isConfigured = false;
      }
      
      if (!isConfigured) {
        console.warn('AWS not configured, cannot perform forgot password');
        return false;
      }

      const result = await AWSAuthService.forgotPassword(email);
      console.log('Auth: Forgot password result:', result);
      return result;
    } catch (error) {
      console.error('Forgot password failed:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      return false;
    }
  };

  const confirmForgotPassword = async (email: string, code: string, newPassword: string) => {
    try {
      console.log('Auth: Attempting confirm forgot password for:', email);
      
      if (isBuildTime) {
        console.warn('Cannot perform confirm forgot password during build time');
        return false;
      }

      // Dynamically check if AWS is configured
      let isConfigured = false;
      try {
        const { isConfigured: awsConfigured } = await import('../aws-config');
        isConfigured = awsConfigured;
      } catch (error) {
        console.warn('Could not load AWS config:', error);
        isConfigured = false;
      }
      
      if (!isConfigured) {
        console.warn('AWS not configured, cannot perform confirm forgot password');
        return false;
      }

      const result = await AWSAuthService.confirmForgotPassword(email, code, newPassword);
      console.log('Auth: Confirm forgot password result:', result);
      return result;
    } catch (error) {
      console.error('Confirm forgot password failed:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      return false;
    }
  };

  const updateProfile = async (updates: Partial<UserInfo>) => {
    try {
      console.log('Auth: Attempting profile update');
      
      if (isBuildTime) {
        console.warn('Cannot perform profile update during build time');
        return false;
      }

      // Dynamically check if AWS is configured
      let isConfigured = false;
      try {
        const { isConfigured: awsConfigured } = await import('../aws-config');
        isConfigured = awsConfigured;
      } catch (error) {
        console.warn('Could not load AWS config:', error);
        isConfigured = false;
      }
      
      if (!isConfigured) {
        console.warn('AWS not configured, cannot perform profile update');
        return false;
      }

      const success = await AWSAuthService.updateProfile(updates);
      console.log('Auth: Profile update result:', success);
      if (success) {
        const user = AWSAuthService.getUser();
        console.log('Auth: User after profile update:', user);
        setUser(user);
      }
      return success;
    } catch (error) {
      console.error('Profile update failed:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      return false;
    }
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    bypassLogin,
    register,
    logout,
    forgotPassword,
    confirmForgotPassword,
    updateProfile,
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