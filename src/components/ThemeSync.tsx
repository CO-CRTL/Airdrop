/**
 * ThemeSync Component
 * Syncs theme with authentication state
 * When user logs in, ensures Pro display is set as default if no theme preference exists
 */

import React, { useEffect, useRef } from 'react';
import { useAuth } from '../context/UnifiedAuthContext';
import { useTheme } from '../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeSync: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { setTheme } = useTheme();
  const hasSyncedRef = useRef(false);

  useEffect(() => {
    const syncThemeOnLogin = async () => {
      if (isAuthenticated && user && !hasSyncedRef.current) {
        try {
          const savedTheme = await AsyncStorage.getItem('theme');
          if (!savedTheme) {
            // No theme saved, set to Pro display
            setTheme('pro');
            console.log('ThemeSync: Set default theme to Pro display for logged-in user');
            hasSyncedRef.current = true;
          }
        } catch (error) {
          console.error('ThemeSync: Error syncing theme:', error);
        }
      }
    };

    syncThemeOnLogin();
  }, [isAuthenticated, user, setTheme]);

  // Reset sync flag when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      hasSyncedRef.current = false;
    }
  }, [isAuthenticated]);

  // This component doesn't render anything
  return null;
};

export default ThemeSync;

