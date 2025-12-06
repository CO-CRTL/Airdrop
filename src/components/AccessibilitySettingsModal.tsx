import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { useTheme } from '../context/ThemeContext';
import { useAccessibility, AccessibilitySettings } from '../context/AccessibilityContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/UnifiedAuthContext';
import SpendingPasswordService from '../services/SpendingPasswordService';

interface AccessibilitySettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const AccessibilitySettingsModal: React.FC<AccessibilitySettingsModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { settings, updateSettings, transferSettings, checkForDeviceSetup } = useAccessibility();
  const { currentLanguage, t } = useLanguage();
  const { user } = useAuth();
  const [localSettings, setLocalSettings] = useState<AccessibilitySettings>(settings);
  const [showDeviceSetup, setShowDeviceSetup] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authPassword, setAuthPassword] = useState('');
  const [authPin, setAuthPin] = useState('');
  const [useBiometric, setUseBiometric] = useState(false);
  const [pendingTransfer, setPendingTransfer] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
    checkDeviceSetup();
  }, [settings, visible]);

  const checkDeviceSetup = async () => {
    if (user?.userId) {
      const needsSetup = await checkForDeviceSetup();
      setShowDeviceSetup(needsSetup);
    }
  };

  const handleUpdate = async (updates: Partial<AccessibilitySettings>) => {
    const newSettings = { ...localSettings, ...updates };
    setLocalSettings(newSettings);
    await updateSettings(updates);
  };

  const handleTransferSettings = async () => {
    try {
      // Check if spending password is set
      const spendingPasswordService = SpendingPasswordService.getInstance();
      const requiresAuth = spendingPasswordService.isSpendingPasswordSet();

      if (requiresAuth) {
        // Show authentication modal
        setPendingTransfer(true);
        setShowAuthModal(true);
        return;
      }

      // No auth required, proceed with transfer
      const result = await transferSettings();
      if (result.success) {
        Alert.alert('Success', 'Settings transferred successfully!');
        await checkDeviceSetup();
      } else {
        Alert.alert('Error', result.error || 'Failed to transfer settings');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to transfer settings');
    }
  };

  const handleAuthenticatedTransfer = async () => {
    try {
      setShowAuthModal(false);
      
      const authOptions: {
        password?: string;
        pin?: string;
        useBiometric?: boolean;
      } = {};

      if (useBiometric) {
        authOptions.useBiometric = true;
      } else if (authPassword) {
        authOptions.password = authPassword;
      } else if (authPin) {
        authOptions.pin = authPin;
      }

      const result = await transferSettings(undefined, authOptions);
      
      // Clear auth inputs
      setAuthPassword('');
      setAuthPin('');
      setUseBiometric(false);
      setPendingTransfer(false);

      if (result.success) {
        Alert.alert('Success', 'Settings transferred and signed successfully!');
        await checkDeviceSetup();
      } else if (result.requiresAuth) {
        // Retry auth
        setShowAuthModal(true);
        Alert.alert('Authentication Required', result.error || 'Please authenticate to transfer settings');
      } else {
        Alert.alert('Error', result.error || 'Failed to transfer settings');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to transfer settings');
      setAuthPassword('');
      setAuthPin('');
      setUseBiometric(false);
      setPendingTransfer(false);
    }
  };

  const handleBiometricAuth = async () => {
    try {
      const biometricAvailable = await LocalAuthentication.hasHardwareAsync();
      if (!biometricAvailable) {
        Alert.alert('Not Available', 'Biometric authentication is not available on this device');
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to sign and transfer settings',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setUseBiometric(true);
        await handleAuthenticatedTransfer();
      }
    } catch (error) {
      Alert.alert('Error', 'Biometric authentication failed');
    }
  };

  const getVoiceActivationPhrase = (lang: string): string => {
    const phrases: Record<string, string> = {
      en: 'Voice Activate',
      es: 'Activar Voz',
      fr: 'Activer la Voix',
      de: 'Stimme Aktivieren',
      hi: 'आवाज सक्रिय करें',
      ja: '音声を有効化',
      zh: '语音激活',
      pt: 'Ativar Voz',
      ru: 'Активировать Голос',
      ko: '음성 활성화',
      it: 'Attiva Voce',
      tr: 'Ses Aktifleştir',
      vi: 'Kích Hoạt Giọng Nói',
      th: 'เปิดใช้งานเสียง',
      pl: 'Aktywuj Głos',
      nl: 'Spraak Activeren',
      sv: 'Aktivera Röst',
      no: 'Aktiver Stemme',
      da: 'Aktiver Stemme',
      fi: 'Aktivoi Ääni',
    };
    const baseLang = lang.split('-')[0];
    return phrases[baseLang] || phrases[lang] || phrases['en'];
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
            <View style={styles.headerLeft}>
              <Ionicons name="person" size={24} color={theme.colors.primary} />
              <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
                Accessibility
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Device Setup Notification */}
            {showDeviceSetup && (
              <View style={[styles.setupBanner, { backgroundColor: theme.colors.primary + '20' }]}>
                <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
                <View style={styles.setupBannerContent}>
                  <Text style={[styles.setupBannerTitle, { color: theme.colors.text }]}>
                    New Device Detected
                  </Text>
                  <Text style={[styles.setupBannerText, { color: theme.colors.textSecondary }]}>
                    Would you like to transfer your accessibility settings from cloud save?
                  </Text>
                  <TouchableOpacity
                    style={[styles.setupButton, { backgroundColor: theme.colors.primary }]}
                    onPress={handleTransferSettings}
                  >
                    <Text style={styles.setupButtonText}>Transfer Settings</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Text to Speech */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Text to Speech
              </Text>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                    Enable Text to Speech
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                    Read content aloud using device voice
                  </Text>
                </View>
                <Switch
                  value={localSettings.textToSpeechEnabled}
                  onValueChange={(value) => handleUpdate({ textToSpeechEnabled: value })}
                  trackColor={{ false: '#767577', true: theme.colors.primary }}
                />
              </View>
            </View>

            {/* Display - Grayscale Mode */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Display
              </Text>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                    Grayscale Mode
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                    Remove all color for better contrast
                  </Text>
                </View>
                <Switch
                  value={localSettings.grayscaleMode}
                  onValueChange={(value) => handleUpdate({ 
                    grayscaleMode: value,
                    contrastMode: value ? 'grayscale' : 'normal'
                  })}
                  trackColor={{ false: '#767577', true: theme.colors.primary }}
                />
              </View>
              {localSettings.grayscaleMode && (
                <View style={[styles.infoBox, { backgroundColor: theme.colors.primary + '10' }]}>
                  <Ionicons name="information-circle" size={16} color={theme.colors.primary} />
                  <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                    Grayscale mode removes all photosensitive effects
                  </Text>
                </View>
              )}
            </View>

            {/* Subtitles */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Subtitles
              </Text>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                    Enable Subtitles
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                    Show subtitles on video content
                  </Text>
                </View>
                <Switch
                  value={localSettings.subtitlesEnabled}
                  onValueChange={(value) => handleUpdate({ subtitlesEnabled: value })}
                  trackColor={{ false: '#767577', true: theme.colors.primary }}
                />
              </View>
              {localSettings.subtitlesEnabled && (
                <View style={styles.subtitleOptions}>
                  {(['default', 'large', 'contrast'] as const).map((style) => (
                    <TouchableOpacity
                      key={style}
                      style={[
                        styles.optionChip,
                        localSettings.subtitleStyle === style && [
                          styles.optionChipActive,
                          { backgroundColor: theme.colors.primary },
                        ],
                      ]}
                      onPress={() => handleUpdate({ subtitleStyle: style })}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          {
                            color:
                              localSettings.subtitleStyle === style
                                ? '#FFFFFF'
                                : theme.colors.text,
                          },
                        ]}
                      >
                        {style.charAt(0).toUpperCase() + style.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Text Size */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Text Size
              </Text>
              <View style={styles.textSizeOptions}>
                {(['standard', 'large', 'extra-large'] as const).map((size) => (
                  <TouchableOpacity
                    key={size}
                    style={[
                      styles.sizeOption,
                      localSettings.textSize === size && [
                        styles.sizeOptionActive,
                        { backgroundColor: theme.colors.primary },
                      ],
                    ]}
                    onPress={() => {
                      const scale = size === 'standard' ? 1.0 : size === 'large' ? 1.25 : 1.5;
                      handleUpdate({ textSize: size, textScale: scale });
                    }}
                  >
                    <Text
                      style={[
                        styles.sizeOptionText,
                        {
                          color:
                            localSettings.textSize === size ? '#FFFFFF' : theme.colors.text,
                        },
                      ]}
                    >
                      {size === 'standard'
                        ? 'Standard'
                        : size === 'large'
                        ? 'Large'
                        : 'Extra Large'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Voice Activation */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Voice Activation
              </Text>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                    Enable Voice Activation
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                    Use "Voice Activate" phrase to start header prompt typing
                  </Text>
                </View>
                <Switch
                  value={localSettings.voiceActivationEnabled}
                  onValueChange={(value) => {
                    const phrase = value ? getVoiceActivationPhrase(currentLanguage) : undefined;
                    handleUpdate({
                      voiceActivationEnabled: value,
                      voiceActivationPhrase: phrase,
                      voiceActivationLanguage: value ? currentLanguage : undefined,
                    });
                  }}
                  trackColor={{ false: '#767577', true: theme.colors.primary }}
                />
              </View>
              {localSettings.voiceActivationEnabled && (
                <View style={styles.voiceInfo}>
                  <Text style={[styles.voicePhraseLabel, { color: theme.colors.text }]}>
                    Activation Phrase:
                  </Text>
                  <Text style={[styles.voicePhrase, { color: theme.colors.primary }]}>
                    "{localSettings.voiceActivationPhrase || getVoiceActivationPhrase(currentLanguage)}"
                  </Text>
                  <Text style={[styles.voiceInstructions, { color: theme.colors.textSecondary }]}>
                    Say this phrase to activate the header prompt. Press "Enter" to begin.
                  </Text>
                </View>
              )}
            </View>

            {/* Photosensitive Warning */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Content Warnings
              </Text>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                    Photosensitive Content Warning
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                    Warn before viewing photosensitive content
                  </Text>
                </View>
                <Switch
                  value={localSettings.photosensitiveWarningEnabled}
                  onValueChange={(value) => handleUpdate({ photosensitiveWarningEnabled: value })}
                  trackColor={{ false: '#767577', true: theme.colors.primary }}
                />
              </View>
            </View>

            {/* Cloud Save & Transfer */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Settings Transfer
              </Text>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                    Cloud Save
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                    Save settings to cloud for transfer across devices and OAuth
                  </Text>
                </View>
                <Switch
                  value={localSettings.cloudSaveEnabled}
                  onValueChange={(value) => handleUpdate({ cloudSaveEnabled: value })}
                  trackColor={{ false: '#767577', true: theme.colors.primary }}
                />
              </View>
              {localSettings.cloudSaveEnabled && (
                <TouchableOpacity
                  style={[styles.transferButton, { backgroundColor: theme.colors.primary }]}
                  onPress={handleTransferSettings}
                >
                  <Ionicons name="cloud-download" size={20} color="#FFFFFF" />
                  <Text style={styles.transferButtonText}>Transfer Settings Now</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  setupBanner: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  setupBannerContent: {
    flex: 1,
    gap: 8,
  },
  setupBannerTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  setupBannerText: {
    fontSize: 14,
    lineHeight: 20,
  },
  setupButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  setupButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  infoText: {
    fontSize: 12,
    flex: 1,
  },
  subtitleOptions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  optionChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  optionChipActive: {
    borderColor: 'transparent',
  },
  optionChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  textSizeOptions: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  sizeOption: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 100,
  },
  sizeOptionActive: {
    borderColor: 'transparent',
  },
  sizeOptionText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  voiceInfo: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  voicePhraseLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  voicePhrase: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  voiceInstructions: {
    fontSize: 12,
    lineHeight: 16,
  },
  transferButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
  },
  transferButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  authModalContent: {
    width: '100%',
    maxHeight: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
  },
  authModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  authModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  authModalBody: {
    padding: 20,
    gap: 16,
  },
  authModalDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  authOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  authOptionText: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  authInputContainer: {
    gap: 8,
  },
  authInputLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  authInput: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
  },
  authButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  authButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AccessibilitySettingsModal;

