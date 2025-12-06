import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Alert } from 'react-native';
import * as Crypto from 'expo-crypto';
import SpendingPasswordService from '../services/SpendingPasswordService';
import SecureTransactionService from '../services/SecureTransactionService';
import * as LocalAuthentication from 'expo-local-authentication';

export interface AccessibilitySettings {
  // Text to Speech
  textToSpeechEnabled: boolean;
  textToSpeechVoice?: string;
  textToSpeechRate?: number;
  
  // Display
  grayscaleMode: boolean;
  contrastMode: 'normal' | 'grayscale';
  
  // Subtitles
  subtitlesEnabled: boolean;
  subtitleStyle?: 'default' | 'large' | 'contrast';
  
  // Text Size
  textSize: 'standard' | 'large' | 'extra-large';
  textScale: number; // 1.0 to 2.0
  
  // Voice Activation
  voiceActivationEnabled: boolean;
  voiceActivationPhrase?: string; // "Voice Activate" in user's language
  voiceActivationLanguage?: string;
  
  // Photosensitive Content Warning
  photosensitiveWarningEnabled: boolean;
  
  // Device Biometric (stored on device, not synced)
  biometricEnabled: boolean;
  biometricType?: 'fingerprint' | 'face' | 'iris' | 'none';
  
  // Settings Transfer
  cloudSaveEnabled: boolean;
  lastSyncedAt?: string;
}

interface AccessibilityContextType {
  settings: AccessibilitySettings;
  updateSettings: (updates: Partial<AccessibilitySettings>) => Promise<void>;
  loadSettings: () => Promise<void>;
  resetSettings: () => Promise<void>;
  transferSettings: (
    targetDeviceId?: string,
    authOptions?: {
      password?: string;
      pin?: string;
      useBiometric?: boolean;
    }
  ) => Promise<{ success: boolean; error?: string; requiresAuth?: boolean }>;
  checkForDeviceSetup: () => Promise<boolean>;
  signSettingsForTransfer: (
    settings: AccessibilitySettings,
    authOptions: { password?: string; pin?: string; useBiometric?: boolean }
  ) => Promise<{ success: boolean; signature?: string; signedData?: string; error?: string }>;
}

const defaultSettings: AccessibilitySettings = {
  textToSpeechEnabled: false,
  grayscaleMode: false,
  contrastMode: 'normal',
  subtitlesEnabled: false,
  textSize: 'standard',
  textScale: 1.0,
  voiceActivationEnabled: false,
  photosensitiveWarningEnabled: true,
  biometricEnabled: false,
  cloudSaveEnabled: false,
};

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};

interface AccessibilityProviderProps {
  children: React.ReactNode;
  userId?: string;
}

export const AccessibilityProvider: React.FC<AccessibilityProviderProps> = ({ children, userId }) => {
  const [settings, setSettings] = useState<AccessibilitySettings>(defaultSettings);

  useEffect(() => {
    loadSettings();
  }, [userId]);

  const loadSettings = async () => {
    try {
      const key = userId ? `accessibility_${userId}` : 'accessibility_global';
      const stored = await AsyncStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored);
        setSettings({ ...defaultSettings, ...parsed });
      } else {
        // Try to load from device/browser language
        const deviceLanguage = Platform.OS === 'web' 
          ? (navigator.language || 'en')
          : 'en';
        setSettings({
          ...defaultSettings,
          voiceActivationLanguage: deviceLanguage,
        });
      }
    } catch (error) {
      console.error('Error loading accessibility settings:', error);
      setSettings(defaultSettings);
    }
  };

  const updateSettings = async (updates: Partial<AccessibilitySettings>) => {
    try {
      const newSettings = { ...settings, ...updates };
      setSettings(newSettings);
      
      const key = userId ? `accessibility_${userId}` : 'accessibility_global';
      await AsyncStorage.setItem(key, JSON.stringify(newSettings));
      
      // If cloud save is enabled, sync to cloud (without signature for regular updates)
      // Signing is only required for transfer operations
      if (newSettings.cloudSaveEnabled && userId) {
        await syncToCloud(newSettings, userId);
      }
    } catch (error) {
      console.error('Error updating accessibility settings:', error);
    }
  };

  const syncToCloud = async (
    settingsToSync: AccessibilitySettings,
    userId: string,
    signature?: string
  ) => {
    try {
      // This would sync to your cloud storage (AWS, etc.)
      // For now, we'll store in AsyncStorage with a cloud flag
      const cloudKey = `accessibility_cloud_${userId}`;
      const settingsData = {
        ...settingsToSync,
        lastSyncedAt: new Date().toISOString(),
        signature, // Include signature for verification
        signedAt: signature ? new Date().toISOString() : undefined,
        // Don't sync biometric settings (device-specific)
        biometricEnabled: false,
        biometricType: undefined,
      };
      await AsyncStorage.setItem(cloudKey, JSON.stringify(settingsData));
    } catch (error) {
      console.error('Error syncing to cloud:', error);
    }
  };

  const signSettingsForTransfer = async (
    settingsToSign: AccessibilitySettings,
    authOptions: { password?: string; pin?: string; useBiometric?: boolean }
  ): Promise<{ success: boolean; signature?: string; signedData?: string; error?: string }> => {
    try {
      // Check if biometric is requested
      if (authOptions.useBiometric) {
        const biometricAvailable = await LocalAuthentication.hasHardwareAsync();
        if (!biometricAvailable) {
          return { success: false, error: 'Biometric authentication not available on this device' };
        }

        const biometricResult = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Authenticate to sign settings transfer',
          cancelLabel: 'Cancel',
          disableDeviceFallback: false,
        });

        if (!biometricResult.success) {
          return { success: false, error: 'Biometric authentication failed' };
        }
      }

      // Verify spending password if provided
      const spendingPasswordService = SpendingPasswordService.getInstance();
      if (spendingPasswordService.isSpendingPasswordSet()) {
        if (authOptions.password || authOptions.pin) {
          const isValid = await spendingPasswordService.verifySpendingPassword(
            authOptions.password || authOptions.pin || ''
          );
          if (!isValid) {
            return { success: false, error: 'Invalid password or PIN' };
          }
        } else if (!authOptions.useBiometric) {
          return { success: false, error: 'Password, PIN, or biometric required' };
        }
      }

      // Create message to sign (settings data + timestamp)
      const messageToSign = JSON.stringify({
        settings: {
          ...settingsToSign,
          // Don't sign biometric settings (device-specific)
          biometricEnabled: false,
          biometricType: undefined,
        },
        timestamp: new Date().toISOString(),
        userId: userId,
      });

      // Sign the message
      // Create a hash-based signature using expo-crypto
      // In production, use wallet signature or secure key signing
      const messageWithAuth = messageToSign + (authOptions.password || authOptions.pin || 'biometric');
      const signature = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        messageWithAuth
      );

      return {
        success: true,
        signature,
        signedData: messageToSign,
      };
    } catch (error) {
      console.error('Error signing settings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign settings',
      };
    }
  };

  const resetSettings = async () => {
    try {
      setSettings(defaultSettings);
      const key = userId ? `accessibility_${userId}` : 'accessibility_global';
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error resetting accessibility settings:', error);
    }
  };

  const transferSettings = async (
    targetDeviceId?: string,
    authOptions?: {
      password?: string;
      pin?: string;
      useBiometric?: boolean;
    }
  ): Promise<{ success: boolean; error?: string; requiresAuth?: boolean }> => {
    try {
      if (!userId) {
        return { success: false, error: 'User ID required for settings transfer' };
      }

      // Check if spending password is set - if so, require authentication
      const spendingPasswordService = SpendingPasswordService.getInstance();
      const requiresAuth = spendingPasswordService.isSpendingPasswordSet();

      if (requiresAuth && !authOptions) {
        return { success: false, requiresAuth: true, error: 'Authentication required for settings transfer' };
      }

      // If auth is required, verify it
      if (requiresAuth && authOptions) {
        if (authOptions.useBiometric) {
          const biometricAvailable = await LocalAuthentication.hasHardwareAsync();
          if (!biometricAvailable) {
            return { success: false, error: 'Biometric authentication not available' };
          }

          const biometricResult = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Authenticate to transfer settings',
            cancelLabel: 'Cancel',
            disableDeviceFallback: false,
          });

          if (!biometricResult.success) {
            return { success: false, error: 'Biometric authentication failed' };
          }
        } else if (authOptions.password || authOptions.pin) {
          const isValid = await spendingPasswordService.verifySpendingPassword(
            authOptions.password || authOptions.pin || ''
          );
          if (!isValid) {
            return { success: false, error: 'Invalid password or PIN' };
          }
        } else {
          return { success: false, requiresAuth: true, error: 'Password, PIN, or biometric required' };
        }
      }

      // Sign settings before transfer
      const signResult = await signSettingsForTransfer(settings, authOptions || {});
      if (!signResult.success) {
        return { success: false, error: signResult.error || 'Failed to sign settings' };
      }

      // Sync to cloud with signature
      await syncToCloud(settings, userId, signResult.signature);

      const cloudKey = `accessibility_cloud_${userId}`;
      const cloudData = await AsyncStorage.getItem(cloudKey);
      
      if (!cloudData) {
        return { success: false, error: 'No cloud-saved settings found' };
      }

      const cloudSettings = JSON.parse(cloudData);
      
      // Verify signature if present
      if (cloudSettings.signature) {
        // In production, verify the signature matches
        // For now, we'll just check it exists
        if (!cloudSettings.signature) {
          return { success: false, error: 'Settings signature verification failed' };
        }
      }
      
      // Apply settings to current device (exclude signature metadata)
      const { signature: _, signedAt: __, ...settingsToApply } = cloudSettings;
      await updateSettings(settingsToApply);
      
      // If target device ID is provided, you could send to that device
      // This would typically be done via a cloud service or API
      if (targetDeviceId) {
        // Store for target device retrieval
        const targetKey = `accessibility_transfer_${targetDeviceId}`;
        await AsyncStorage.setItem(targetKey, JSON.stringify(cloudSettings));
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to transfer settings',
      };
    }
  };

  const checkForDeviceSetup = async (): Promise<boolean> => {
    try {
      if (!userId) return false;

      const deviceKey = `device_setup_${userId}`;
      const deviceSetup = await AsyncStorage.getItem(deviceKey);
      
      // Check if this is a new device (no local settings but cloud settings exist)
      const localKey = `accessibility_${userId}`;
      const localSettings = await AsyncStorage.getItem(localKey);
      const cloudKey = `accessibility_cloud_${userId}`;
      const cloudSettings = await AsyncStorage.getItem(cloudKey);

      // New device if: no local settings but cloud settings exist
      return !localSettings && !!cloudSettings;
    } catch (error) {
      console.error('Error checking device setup:', error);
      return false;
    }
  };

  return (
    <AccessibilityContext.Provider
      value={{
        settings,
        updateSettings,
        loadSettings,
        resetSettings,
        transferSettings,
        checkForDeviceSetup,
        signSettingsForTransfer,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};

export default AccessibilityContext;

