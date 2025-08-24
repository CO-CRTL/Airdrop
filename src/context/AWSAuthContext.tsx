import React, { createContext, useContext, useState, useEffect } from 'react';
import WalletAuthService, { WalletUser } from '../services/WalletAuthService';
import { isConfigured } from '../aws-config';

interface AuthContextType {
  user: WalletUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signInWithWallet: (seedPhrase: string) => Promise<boolean>;
  createNewWallet: () => Promise<{ seedPhrase: string; user: WalletUser } | null>;
  signOut: () => Promise<void>;
  getWalletBalance: () => Promise<number>;
  bypassLogin: () => Promise<boolean>; // Keep for development/testing
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<WalletUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const walletAuth = WalletAuthService.getInstance();

  useEffect(() => {
    console.log('AuthProvider: Component mounted');
    initializeAuth();
    return () => {
      console.log('AuthProvider: Component unmounted');
    };
  }, []);

  const initializeAuth = async () => {
    try {
      console.log('Auth: Starting wallet authentication initialization');
      
      if (!isConfigured) {
        console.warn('AWS not configured, skipping authentication initialization');
        setIsLoading(false);
        return;
      }

      // Check if user is already authenticated with wallet
      const isAuth = await walletAuth.isAuthenticated();
      console.log('Auth: Wallet authentication status:', isAuth);
      
      if (isAuth) {
        const user = walletAuth.getCurrentUser();
        console.log('Auth: Wallet user loaded:', user);
        setUser(user);
      }
    } catch (error) {
      console.error('Failed to initialize wallet auth:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
    } finally {
      console.log('Auth: Finishing wallet initialization');
      setIsLoading(false);
    }
  };

  const signInWithWallet = async (seedPhrase: string) => {
    try {
      console.log('Auth: Attempting wallet sign-in');
      
      if (!isConfigured) {
        console.error('AWS not configured, cannot perform wallet sign-in');
        throw new Error('Authentication service not configured. Please check your environment variables.');
      }

      const result = await walletAuth.signInWithSeedPhrase(seedPhrase);
      console.log('Auth: Wallet sign-in result:', result.success);
      
      if (result.success && result.user) {
        console.log('Auth: User after wallet sign-in:', result.user);
        setUser(result.user);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Wallet sign-in failed:', error);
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

  const createNewWallet = async () => {
    try {
      console.log('Auth: Creating new wallet');
      
      if (!isConfigured) {
        console.error('AWS not configured, cannot create wallet');
        throw new Error('Authentication service not configured. Please check your environment variables.');
      }

      const result = await walletAuth.createNewWallet();
      console.log('Auth: New wallet creation result:', result ? 'success' : 'failed');
      
      if (result) {
        console.log('Auth: User after wallet creation:', result.user);
        setUser(result.user);
        return result;
      }
      return null;
    } catch (error) {
      console.error('Wallet creation failed:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      return null;
    }
  };

  const bypassLogin = async () => {
    try {
      console.log('Auth: Attempting bypass login (development only)');
      
      // Create a mock wallet user for bypass login
      const mockUser: WalletUser = {
        id: 'bypass-user-123',
        walletAddress: 'addr1q9testbypasswalletaddressformockingdevelopment123456789',
        username: 'DevUser_bypass',
      };
      
      console.log('Auth: Setting mock wallet user for bypass login:', mockUser);
      setUser(mockUser);
      return true;
    } catch (error) {
      console.error('Bypass login failed:', error);
      return false;
    }
  };

  const signOut = async () => {
    try {
      console.log('Auth: Attempting sign out');
      
      if (!isConfigured) {
        console.warn('AWS not configured, performing local sign out only');
        setUser(null);
        return;
      }

      await walletAuth.signOut();
      console.log('Auth: Sign out successful');
      setUser(null);
    } catch (error) {
      console.error('Sign out failed:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
    }
  };

  const getWalletBalance = async () => {
    try {
      if (!user?.walletAddress) {
        console.warn('No wallet address available');
        return 0;
      }

      const balance = await walletAuth.getWalletBalance(user.walletAddress);
      console.log('Auth: Wallet balance:', balance);
      return balance;
    } catch (error) {
      console.error('Failed to get wallet balance:', error);
      return 0;
    }
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signInWithWallet,
    createNewWallet,
    signOut,
    getWalletBalance,
    bypassLogin,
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