import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import OAuthService, { OAuthUser } from '../services/OAuthService';

interface UseOAuthWalletBackupReturn {
  showBackupModal: boolean;
  oauthUser: OAuthUser | null;
  handleOAuthSignIn: (result: { success: boolean; user?: OAuthUser; error?: string }, onSuccess?: () => void) => void;
  handleBackupComplete: (onSuccess?: () => void) => void;
  handleBackupCancel: () => void;
}

export const useOAuthWalletBackup = (): UseOAuthWalletBackupReturn => {
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [oauthUser, setOauthUser] = useState<OAuthUser | null>(null);

  const handleOAuthSignIn = useCallback((result: { success: boolean; user?: OAuthUser; error?: string }, onSuccess?: () => void) => {
    if (result.success && result.user) {
      setOauthUser(result.user);
      
      // Check if user needs to backup their wallet
      if (result.user.requiresBackup && result.user.walletCredentials) {
        setShowBackupModal(true);
      } else {
        // User already backed up or no wallet needed - go directly to success
        if (onSuccess) {
          onSuccess();
        }
      }
    } else {
      Alert.alert(
        'Sign In Failed',
        result.error || 'An error occurred during sign in',
        [{ text: 'OK' }]
      );
    }
  }, []);

  const handleBackupComplete = useCallback(async (onSuccess?: () => void) => {
    if (!oauthUser) return;

    try {
      const oauthService = OAuthService.getInstance();
      const success = await oauthService.markWalletAsBackedUp(
        oauthUser.provider,
        oauthUser.id
      );

      if (success) {
        // Update user state to reflect backup completion
        setOauthUser(prev => prev ? { ...prev, requiresBackup: false } : null);
        
        // Call success callback instead of showing alert
        if (onSuccess) {
          onSuccess();
        }
      } else {
        Alert.alert(
          'Backup Error',
          'Failed to complete backup process. Please try again.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error completing backup:', error);
      Alert.alert(
        'Backup Error',
        'An error occurred during backup. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setShowBackupModal(false);
    }
  }, [oauthUser]);

  const handleBackupCancel = useCallback(() => {
    setShowBackupModal(false);
    setOauthUser(null);
  }, []);

  return {
    showBackupModal,
    oauthUser,
    handleOAuthSignIn,
    handleBackupComplete,
    handleBackupCancel,
  };
};
