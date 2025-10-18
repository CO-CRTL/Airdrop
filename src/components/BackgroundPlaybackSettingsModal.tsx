import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import BackgroundPlaybackManager, { BackgroundPlaybackSettings } from '../services/BackgroundPlaybackManager';

interface BackgroundPlaybackSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const BackgroundPlaybackSettingsModal: React.FC<BackgroundPlaybackSettingsModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const [settings, setSettings] = useState<BackgroundPlaybackSettings>({
    enabled: true,
    allowedContentTypes: ['audio', 'course'],
    maxBackgroundTime: 60,
    pauseOnPhoneCall: true,
    resumeOnAppActive: true,
  });
  const [isLoading, setIsLoading] = useState(false);

  const backgroundPlaybackManager = BackgroundPlaybackManager.getInstance();

  useEffect(() => {
    if (visible) {
      loadSettings();
    }
  }, [visible]);

  const loadSettings = () => {
    const currentSettings = backgroundPlaybackManager.getSettings();
    setSettings(currentSettings);
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      await backgroundPlaybackManager.saveSettings(settings);
      Alert.alert('Success', 'Background playback settings saved successfully!');
      onClose();
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSetting = (key: keyof BackgroundPlaybackSettings, value?: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value !== undefined ? value : !prev[key]
    }));
  };

  const toggleContentType = (contentType: string) => {
    setSettings(prev => {
      const allowedTypes = prev.allowedContentTypes.includes(contentType)
        ? prev.allowedContentTypes.filter(type => type !== contentType)
        : [...prev.allowedContentTypes, contentType];
      
      return {
        ...prev,
        allowedContentTypes: allowedTypes
      };
    });
  };

  const contentTypes = [
    { id: 'audio', name: 'Audio Content', icon: 'musical-notes', description: 'Music, podcasts, audiobooks' },
    { id: 'video', name: 'Video Content', icon: 'play-circle', description: 'Videos, tutorials, courses' },
    { id: 'course', name: 'Course Content', icon: 'school', description: 'Educational courses and lessons' },
    { id: 'livestream', name: 'Live Streams', icon: 'radio', description: 'Live audio and video streams' },
  ];

  const timeOptions = [
    { value: 15, label: '15 minutes' },
    { value: 30, label: '30 minutes' },
    { value: 60, label: '1 hour' },
    { value: 120, label: '2 hours' },
    { value: 240, label: '4 hours' },
    { value: 480, label: '8 hours' },
  ];

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 500,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    settingInfo: {
      flex: 1,
      marginRight: 12,
    },
    settingTitle: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 4,
    },
    settingDescription: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    contentTypeItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      marginBottom: 8,
    },
    contentTypeIcon: {
      marginRight: 12,
    },
    contentTypeInfo: {
      flex: 1,
    },
    contentTypeName: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 2,
    },
    contentTypeDescription: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    timeOption: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      marginBottom: 8,
    },
    timeOptionSelected: {
      backgroundColor: theme.colors.primary + '20',
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },
    timeOptionText: {
      fontSize: 16,
      color: theme.colors.text,
    },
    timeOptionSelectedText: {
      color: theme.colors.primary,
      fontWeight: '600',
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 20,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    disabledButton: {
      backgroundColor: theme.colors.border,
    },
    disabledButtonText: {
      color: theme.colors.textSecondary,
    },
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Background Playback Settings</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Enable Background Playback */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>General Settings</Text>
              
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingTitle}>Enable Background Playback</Text>
                  <Text style={styles.settingDescription}>
                    Allow content to continue playing when the app is in the background
                  </Text>
                </View>
                <Switch
                  value={settings.enabled}
                  onValueChange={() => toggleSetting('enabled')}
                  trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  thumbColor={settings.enabled ? '#FFFFFF' : theme.colors.textSecondary}
                />
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingTitle}>Resume on App Active</Text>
                  <Text style={styles.settingDescription}>
                    Automatically resume paused content when returning to the app
                  </Text>
                </View>
                <Switch
                  value={settings.resumeOnAppActive}
                  onValueChange={() => toggleSetting('resumeOnAppActive')}
                  trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  thumbColor={settings.resumeOnAppActive ? '#FFFFFF' : theme.colors.textSecondary}
                />
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingTitle}>Pause on Phone Call</Text>
                  <Text style={styles.settingDescription}>
                    Automatically pause content when receiving a phone call
                  </Text>
                </View>
                <Switch
                  value={settings.pauseOnPhoneCall}
                  onValueChange={() => toggleSetting('pauseOnPhoneCall')}
                  trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  thumbColor={settings.pauseOnPhoneCall ? '#FFFFFF' : theme.colors.textSecondary}
                />
              </View>
            </View>

            {/* Allowed Content Types */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Allowed Content Types</Text>
              <Text style={[styles.settingDescription, { marginBottom: 12 }]}>
                Select which types of content can play in the background
              </Text>
              
              {contentTypes.map((contentType) => (
                <TouchableOpacity
                  key={contentType.id}
                  style={styles.contentTypeItem}
                  onPress={() => toggleContentType(contentType.id)}
                >
                  <Ionicons
                    name={contentType.icon as any}
                    size={24}
                    color={theme.colors.primary}
                    style={styles.contentTypeIcon}
                  />
                  <View style={styles.contentTypeInfo}>
                    <Text style={styles.contentTypeName}>{contentType.name}</Text>
                    <Text style={styles.contentTypeDescription}>{contentType.description}</Text>
                  </View>
                  <Ionicons
                    name={
                      settings.allowedContentTypes.includes(contentType.id)
                        ? 'checkmark-circle'
                        : 'ellipse-outline'
                    }
                    size={20}
                    color={
                      settings.allowedContentTypes.includes(contentType.id)
                        ? theme.colors.primary
                        : theme.colors.textSecondary
                    }
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Maximum Background Time */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Maximum Background Time</Text>
              <Text style={[styles.settingDescription, { marginBottom: 12 }]}>
                How long content can play in the background before automatically stopping
              </Text>
              
              {timeOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.timeOption,
                    settings.maxBackgroundTime === option.value && styles.timeOptionSelected,
                  ]}
                  onPress={() => toggleSetting('maxBackgroundTime', option.value)}
                >
                  <Text
                    style={[
                      styles.timeOptionText,
                      settings.maxBackgroundTime === option.value && styles.timeOptionSelectedText,
                    ]}
                  >
                    {option.label}
                  </Text>
                  {settings.maxBackgroundTime === option.value && (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={theme.colors.primary}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={onClose}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.primaryButton,
                isLoading && styles.disabledButton,
              ]}
              onPress={handleSave}
              disabled={isLoading}
            >
              <Text style={[
                styles.buttonText,
                isLoading && styles.disabledButtonText,
              ]}>
                {isLoading ? 'Saving...' : 'Save Settings'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default BackgroundPlaybackSettingsModal;
