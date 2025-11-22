import React, { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import PWAInstallPrompt from './PWAInstallPrompt';
import { useAuth } from '../context/UnifiedAuthContext';
import ComprehensiveSettingsService from '../services/ComprehensiveSettingsService';

/**
 * Wrapper component that checks user settings before showing PWA install prompt
 */
const PWAInstallPromptWrapper: React.FC = () => {
  const { user } = useAuth();
  const [userPreferenceEnabled, setUserPreferenceEnabled] = useState(true);
  const settingsService = ComprehensiveSettingsService.getInstance();

  useEffect(() => {
    const loadUserPreference = async () => {
      if (!user?.userId || Platform.OS !== 'web') return;

      try {
        const settings = await settingsService.getUserSettings(user.userId);
        setUserPreferenceEnabled(settings.pwa?.showInstallPrompt ?? true);
      } catch (error) {
        console.error('Error loading PWA preference:', error);
        // Default to enabled if error
        setUserPreferenceEnabled(true);
      }
    };

    loadUserPreference();
  }, [user?.userId]);

  // Only render on web platform
  if (Platform.OS !== 'web') {
    return null;
  }

  return (
    <PWAInstallPrompt
      autoShow={true}
      delay={3000}
      userPreferenceEnabled={userPreferenceEnabled}
    />
  );
};

export default PWAInstallPromptWrapper;











