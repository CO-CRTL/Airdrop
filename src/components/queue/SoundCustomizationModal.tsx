/**
 * Sound Customization Modal
 * Allows users to customize sounds for queue and wallet display
 */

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
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import SoundCustomizationService from '../../services/SoundCustomizationService';
import { SoundCustomization } from '../../services/SoundCustomizationService';

interface SoundCustomizationModalProps {
  visible: boolean;
  onClose: () => void;
  type: 'queue' | 'wallet';
}

const SoundCustomizationModal: React.FC<SoundCustomizationModalProps> = ({
  visible,
  onClose,
  type,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const soundService = SoundCustomizationService.getInstance();

  const [settings, setSettings] = useState<SoundCustomization>({
    queueSoundEnabled: true,
    walletSoundEnabled: true,
    volume: 0.7,
  });
  const [loading, setLoading] = useState(false);
  const [testingSound, setTestingSound] = useState(false);

  useEffect(() => {
    if (visible && user?.id) {
      loadSettings();
    }
  }, [visible, user?.id]);

  const loadSettings = () => {
    if (!user?.id) return;
    const currentSettings = soundService.getSoundCustomization(user.id);
    setSettings(currentSettings);
  };

  const handlePickSound = async () => {
    try {
      // Request permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant permission to access your media library to select sound files.'
        );
        return;
      }

      setLoading(true);

      // For audio files, we'd use a different picker in production
      // For now, this is a placeholder that shows the concept
      Alert.alert(
        'Select Sound File',
        'Choose a sound file from your device',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Select File',
            onPress: async () => {
              // In production, use expo-document-picker or similar for audio files
              // For now, this is a placeholder
              Alert.alert(
                'Info',
                'Audio file picker will be implemented. For now, you can use system sounds.'
              );
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error picking sound:', error);
      Alert.alert('Error', 'Failed to pick sound file');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCustomSound = async () => {
    if (!user?.id) return;

    Alert.alert(
      'Remove Custom Sound',
      'Are you sure you want to remove your custom sound and use the default?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await soundService.removeCustomSound(user.id, type);
            loadSettings();
          },
        },
      ]
    );
  };

  const handleToggleSound = async (enabled: boolean) => {
    if (!user?.id) return;

    await soundService.setSoundEnabled(user.id, type, enabled);
    setSettings((prev) => ({
      ...prev,
      [type === 'queue' ? 'queueSoundEnabled' : 'walletSoundEnabled']: enabled,
    }));
  };

  const handleVolumeChange = async (volume: number) => {
    if (!user?.id) return;

    await soundService.setVolume(user.id, volume);
    setSettings((prev) => ({ ...prev, volume }));
  };

  const handleTestSound = async () => {
    if (!user?.id) return;

    setTestingSound(true);
    try {
      await soundService.playSound(user.id, type);
    } catch (error) {
      console.error('Error testing sound:', error);
      Alert.alert('Error', 'Failed to play test sound');
    } finally {
      setTimeout(() => setTestingSound(false), 1000);
    }
  };

  const styles = createStyles(theme);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>
            Customize {type === 'queue' ? 'Queue' : 'Wallet'} Sounds
          </Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Sound Enabled Toggle */}
          <View style={styles.section}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons
                  name="volume-high"
                  size={24}
                  color={theme.colors.primary}
                />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Enable Sounds</Text>
                  <Text style={styles.settingDescription}>
                    Play sounds for {type === 'queue' ? 'queue' : 'wallet'}{' '}
                    notifications
                  </Text>
                </View>
              </View>
              <Switch
                value={
                  type === 'queue'
                    ? settings.queueSoundEnabled
                    : settings.walletSoundEnabled
                }
                onValueChange={handleToggleSound}
                trackColor={{ false: '#D1D5DB', true: theme.colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Custom Sound */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Custom Sound</Text>
            <Text style={styles.sectionDescription}>
              Upload your own sound file to use for{' '}
              {type === 'queue' ? 'queue' : 'wallet'} notifications
            </Text>

            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handlePickSound}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={theme.colors.primary} />
              ) : (
                <>
                  <Ionicons
                    name="musical-notes"
                    size={24}
                    color={theme.colors.primary}
                  />
                  <Text style={styles.uploadButtonText}>
                    {type === 'queue'
                      ? settings.queueSound
                        ? 'Change Queue Sound'
                        : 'Select Queue Sound'
                      : settings.walletSound
                      ? 'Change Wallet Sound'
                      : 'Select Wallet Sound'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {(type === 'queue' ? settings.queueSound : settings.walletSound) && (
              <TouchableOpacity
                style={styles.removeButton}
                onPress={handleRemoveCustomSound}
              >
                <Ionicons name="trash-outline" size={20} color="#EF4444" />
                <Text style={styles.removeButtonText}>Remove Custom Sound</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Volume Control */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Volume</Text>
            <View style={styles.volumeContainer}>
              <Ionicons
                name="volume-low"
                size={20}
                color={theme.colors.textSecondary}
              />
              <View style={styles.volumeSlider}>
                {/* In production, use Slider component from @react-native-community/slider */}
                <Text style={styles.volumeText}>
                  {Math.round(settings.volume * 100)}%
                </Text>
              </View>
              <Ionicons
                name="volume-high"
                size={20}
                color={theme.colors.textSecondary}
              />
            </View>
          </View>

          {/* Test Sound */}
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.testButton}
              onPress={handleTestSound}
              disabled={testingSound}
            >
              {testingSound ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="play" size={20} color="#FFFFFF" />
                  <Text style={styles.testButtonText}>Test Sound</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    closeButton: {
      padding: 4,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    placeholder: {
      width: 36,
    },
    content: {
      flex: 1,
      padding: 16,
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    sectionDescription: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginBottom: 16,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
    },
    settingInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 12,
    },
    settingText: {
      flex: 1,
    },
    settingLabel: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 4,
    },
    settingDescription: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    uploadButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: theme.colors.surface,
      borderWidth: 2,
      borderColor: theme.colors.primary,
      borderStyle: 'dashed',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
    },
    uploadButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    removeButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      padding: 12,
    },
    removeButtonText: {
      fontSize: 14,
      color: '#EF4444',
      fontWeight: '500',
    },
    volumeContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
    },
    volumeSlider: {
      flex: 1,
      height: 40,
      justifyContent: 'center',
    },
    volumeText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      textAlign: 'center',
    },
    testButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: theme.colors.primary,
      borderRadius: 12,
      padding: 16,
    },
    testButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
  });

export default SoundCustomizationModal;

