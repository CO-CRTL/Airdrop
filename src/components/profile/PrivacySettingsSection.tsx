import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PrivacySettingsService, { PrivacySettings } from '../../services/PrivacySettingsService';

interface PrivacySettingsSectionProps {
  onOpenDataDeletion?: () => void;
}

const PrivacySettingsSection: React.FC<PrivacySettingsSectionProps> = ({
  onOpenDataDeletion
}) => {
  const [settings, setSettings] = useState<PrivacySettings>({
    chatAutoDeletionEnabled: true,
    chatDeletionDays: 7,
    dataRetentionAcknowledged: false
  });
  const [loading, setLoading] = useState(true);

  const privacyService = PrivacySettingsService.getInstance();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const loadedSettings = await privacyService.loadSettings();
      setSettings(loadedSettings);
    } catch (error) {
      console.error('Error loading privacy settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChatDeletion = async (enabled: boolean) => {
    try {
      await privacyService.updateChatAutoDeletion(enabled, settings.chatDeletionDays);
      setSettings(prev => ({ ...prev, chatAutoDeletionEnabled: enabled }));
    } catch (error) {
      console.error('Error updating chat deletion setting:', error);
      Alert.alert('Error', 'Failed to update chat deletion setting');
    }
  };

  const handleChangeDeletionDays = () => {
    Alert.alert(
      'Chat Deletion Period',
      'Select how many days to keep messages before auto-deletion:',
      [
        { text: '3 days', onPress: () => updateDeletionDays(3) },
        { text: '7 days', onPress: () => updateDeletionDays(7) },
        { text: '14 days', onPress: () => updateDeletionDays(14) },
        { text: '30 days', onPress: () => updateDeletionDays(30) },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const updateDeletionDays = async (days: number) => {
    try {
      await privacyService.updateChatAutoDeletion(settings.chatAutoDeletionEnabled, days);
      setSettings(prev => ({ ...prev, chatDeletionDays: days }));
    } catch (error) {
      console.error('Error updating deletion days:', error);
      Alert.alert('Error', 'Failed to update deletion period');
    }
  };

  const handleDataRetentionInfo = () => {
    Alert.alert(
      'Data Retention Policy',
      'The following data is preserved and cannot be deleted:\n\n• Wallet address (needed for future rewards)\n• Reward history (needed for settlement windows)\n• Mining data (steps, clicks, CO earned)\n\nPersonal data (chats, profile, settings) can be deleted.',
      [{ text: 'OK' }]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.sectionTitle}>Privacy Settings</Text>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Privacy Settings</Text>
      
      {/* Chat Auto-Deletion */}
      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Ionicons name="shield-checkmark" size={20} color="#007AFF" />
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Auto-Delete Messages</Text>
            <Text style={styles.settingDescription}>
              Messages automatically delete after {settings.chatDeletionDays} days
            </Text>
          </View>
        </View>
        <Switch
          value={settings.chatAutoDeletionEnabled}
          onValueChange={handleToggleChatDeletion}
          trackColor={{ false: '#e5e7eb', true: '#dbeafe' }}
          thumbColor={settings.chatAutoDeletionEnabled ? '#007AFF' : '#9ca3af'}
        />
      </View>

      {settings.chatAutoDeletionEnabled && (
        <TouchableOpacity style={styles.settingItem} onPress={handleChangeDeletionDays}>
          <View style={styles.settingInfo}>
            <Ionicons name="time-outline" size={20} color="#666" />
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Deletion Period</Text>
              <Text style={styles.settingDescription}>
                Currently set to {settings.chatDeletionDays} days
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#6B7280" />
        </TouchableOpacity>
      )}

      {/* Data Retention Info */}
      <TouchableOpacity style={styles.settingItem} onPress={handleDataRetentionInfo}>
        <View style={styles.settingInfo}>
          <Ionicons name="information-circle" size={20} color="#007AFF" />
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Data Retention Policy</Text>
            <Text style={styles.settingDescription}>
              Learn about what data is kept and why
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color="#6B7280" />
      </TouchableOpacity>

      {/* Data Deletion */}
      {onOpenDataDeletion && (
        <TouchableOpacity style={styles.settingItem} onPress={onOpenDataDeletion}>
          <View style={styles.settingInfo}>
            <Ionicons name="trash-outline" size={20} color="#EF4444" />
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Delete My Data</Text>
              <Text style={styles.settingDescription}>
                Clear personal data while keeping mining rewards
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#6B7280" />
        </TouchableOpacity>
      )}

      {/* Privacy Notice */}
      <View style={styles.noticeContainer}>
        <Ionicons name="lock-closed" size={16} color="#6B7280" />
        <Text style={styles.noticeText}>
          Your privacy is protected. Only wallet address and reward history are kept for future rewards and settlement.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    marginBottom: 20
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
    paddingHorizontal: 16
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 20
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6'
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  settingText: {
    marginLeft: 12,
    flex: 1
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 2
  },
  settingDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 18
  },
  noticeContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f9fafb',
    padding: 12,
    margin: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb'
  },
  noticeText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18
  }
});

export default PrivacySettingsSection;
