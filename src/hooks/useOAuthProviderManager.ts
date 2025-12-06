/**
 * OAuth Provider Manager Hook
 * Manages OAuth connections and provider switching
 * Handles data sync after OAuth connections
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/UnifiedAuthContext';
import MultiProviderService from '../services/MultiProviderService';
import MultiProviderSyncService from '../services/MultiProviderSyncService';
import OAuthService from '../services/OAuthService';
import TutorialService from '../services/TutorialService';
import type { OAuthProvider, CloudProvider } from '../services/MultiProviderService';

export interface OAuthProviderManagerResult {
  providerSetup: any;
  isSyncing: boolean;
  isLoading: boolean;
  connectOAuth: (oauthProvider: OAuthProvider) => Promise<{ success: boolean; error?: string }>;
  addManualProvider: (
    providerId: CloudProvider | 'groq' | 'mongodb' | 'netlify',
    credentials: {
      apiKey?: string;
      clientId?: string;
      clientSecret?: string;
      endpoint?: string;
    }
  ) => Promise<{ success: boolean; error?: string }>;
  syncData: () => Promise<void>;
  swapProvider: (newPrimary: CloudProvider) => Promise<{ success: boolean; error?: string }>;
  reload: () => Promise<void>;
}

export const useOAuthProviderManager = (): OAuthProviderManagerResult => {
  const { user } = useAuth();
  const [providerSetup, setProviderSetup] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const providerService = MultiProviderService.getInstance();
  const syncService = MultiProviderSyncService.getInstance();
  const oauthService = OAuthService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadProviderSetup();
    }
  }, [user?.userId]);

  const loadProviderSetup = async () => {
    if (!user?.userId) return;
    
    setIsLoading(true);
    try {
      const setup = await providerService.getUserProviderSetup(user.userId);
      setProviderSetup(setup);
      
      // Sync data on load (with first login protection)
      const syncResult = await syncService.syncUserData(user.userId);
      
      if (syncResult.isFirstLogin) {
        console.log('First login detected - empty data structure created');
      }
    } catch (error) {
      console.error('Error loading provider setup:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const connectOAuth = useCallback(async (
    oauthProvider: OAuthProvider
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user?.userId) {
      return { success: false, error: 'User not authenticated' };
    }

    setIsSyncing(true);
    try {
      // Sign in with OAuth
      let oauthResult;
      
      switch (oauthProvider) {
        case 'google':
          oauthResult = await oauthService.signInWithGoogle();
          break;
        case 'twitter':
          // Note: Twitter OAuth would need to be implemented in OAuthService
          return { success: false, error: 'Twitter OAuth not yet implemented' };
        default:
          return { success: false, error: `OAuth provider ${oauthProvider} not supported` };
      }
      
      if (oauthResult.success) {
        // Update provider setup based on OAuth (Option 2 logic)
        const updatedSetup = await providerService.handleOAuthConnection(
          user.userId,
          oauthProvider
        );
        
        setProviderSetup(updatedSetup);
        
        // Sync data after provider change (safe sync with conflict resolution)
        await syncService.syncUserData(user.userId, true);
        
        // Check if this is the first OAuth connection and mint Soul-bound HP
        try {
          const tutorialService = TutorialService.getInstance();
          const hasReceived = await tutorialService.hasReceivedFirstOAuthReward(user.userId);
          
          if (!hasReceived && user.walletAddress) {
            // This is the first OAuth connection - mint Soul-bound HP
            const mintResult = await tutorialService.handleFirstOAuthConnection(
              user.userId,
              user.walletAddress,
              oauthProvider
            );
            
            if (mintResult.success) {
              console.log('First OAuth connection reward: Soul-bound HP minted!', mintResult.tokenId);
            } else {
              console.warn('Failed to mint Soul-bound HP for first OAuth:', mintResult.error);
            }
          }
        } catch (error) {
          console.error('Error checking first OAuth reward:', error);
          // Don't fail the OAuth connection if reward minting fails
        }
        
        return { success: true };
      }
      
      return { success: false, error: oauthResult.error || 'OAuth connection failed' };
    } catch (error: any) {
      console.error('Error connecting OAuth:', error);
      return { success: false, error: error.message || 'Failed to connect OAuth' };
    } finally {
      setIsSyncing(false);
    }
  }, [user?.userId, providerService, syncService, oauthService]);

  const addManualProvider = useCallback(async (
    providerId: CloudProvider | 'groq' | 'mongodb' | 'netlify',
    credentials: {
      apiKey?: string;
      clientId?: string;
      clientSecret?: string;
      endpoint?: string;
    }
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user?.userId) {
      return { success: false, error: 'User not authenticated' };
    }

    setIsSyncing(true);
    try {
      await providerService.addManualProvider(
        user.userId,
        providerId,
        credentials
      );
      
      // Reload setup
      await loadProviderSetup();
      
      // Sync data after adding provider
      await syncService.syncUserData(user.userId, true);
      
      return { success: true };
    } catch (error: any) {
      console.error('Error adding manual provider:', error);
      return { success: false, error: error.message || 'Failed to add provider' };
    } finally {
      setIsSyncing(false);
    }
  }, [user?.userId, providerService, syncService]);

  const syncData = useCallback(async () => {
    if (!user?.userId) return;
    
    setIsSyncing(true);
    try {
      await syncService.syncUserData(user.userId, true);
      await loadProviderSetup(); // Reload to get updated state
    } catch (error) {
      console.error('Error syncing data:', error);
    } finally {
      setIsSyncing(false);
    }
  }, [user?.userId, syncService]);

  const swapProvider = useCallback(async (
    newPrimary: CloudProvider
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user?.userId) {
      return { success: false, error: 'User not authenticated' };
    }

    setIsSyncing(true);
    try {
      const MultiProviderService = require('../services/MultiProviderService').default;
      const providerService = MultiProviderService.getInstance();
      
      await providerService.swapPrimaryProvider(user.userId, newPrimary);
      await loadProviderSetup();
      
      return { success: true };
    } catch (error: any) {
      console.error('Error swapping provider:', error);
      return { success: false, error: error.message || 'Failed to swap provider' };
    } finally {
      setIsSyncing(false);
    }
  }, [user?.userId]);

  const reload = useCallback(async () => {
    await loadProviderSetup();
  }, []);

  return {
    providerSetup,
    isSyncing,
    isLoading,
    connectOAuth,
    addManualProvider,
    syncData,
    swapProvider,
    reload,
  };
};

