import React, { createContext, useContext, useState, useEffect } from 'react';
import AWSAuthService, { UserInfo } from '../services/AWSAuthService';

interface AuthContextType {
  user: UserInfo | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, username?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<boolean>;
  confirmForgotPassword: (email: string, code: string, newPassword: string) => Promise<boolean>;
  updateProfile: (updates: Partial<UserInfo>) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      console.log('Auth: Starting initialization');
      const isInitialized = await AWSAuthService.initialize();
      console.log('Auth: Initialization result:', isInitialized);
      if (isInitialized) {
        const user = AWSAuthService.getUser();
        console.log('Auth: User loaded:', user);
        setUser(user);
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
    } finally {
      console.log('Auth: Finishing initialization');
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const success = await AWSAuthService.login(email, password);
      if (success) {
        setUser(AWSAuthService.getUser());
      }
      return success;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    }
  };

  const register = async (email: string, password: string, username?: string) => {
    try {
      const success = await AWSAuthService.register(email, password, username);
      if (success) {
        setUser(AWSAuthService.getUser());
      }
      return success;
    } catch (error) {
      console.error('Registration failed:', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await AWSAuthService.logout();
      setUser(null);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      return await AWSAuthService.forgotPassword(email);
    } catch (error) {
      console.error('Forgot password failed:', error);
      return false;
    }
  };

  const confirmForgotPassword = async (email: string, code: string, newPassword: string) => {
    try {
      return await AWSAuthService.confirmForgotPassword(email, code, newPassword);
    } catch (error) {
      console.error('Password reset confirmation failed:', error);
      return false;
    }
  };

  const updateProfile = async (updates: Partial<UserInfo>) => {
    try {
      const success = await AWSAuthService.updateProfile(updates);
      if (success) {
        setUser(AWSAuthService.getUser());
      }
      return success;
    } catch (error) {
      console.error('Profile update failed:', error);
      return false;
    }
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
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