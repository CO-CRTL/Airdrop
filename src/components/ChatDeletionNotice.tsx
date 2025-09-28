import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PrivacySettingsService from '../services/PrivacySettingsService';

interface ChatDeletionNoticeProps {
  onDismiss?: () => void;
  onOpenSettings?: () => void;
}

const ChatDeletionNotice: React.FC<ChatDeletionNoticeProps> = ({
  onDismiss,
  onOpenSettings
}) => {
  const privacyService = PrivacySettingsService.getInstance();
  const settings = privacyService.getSettings();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="shield-checkmark" size={20} color="#007AFF" />
        </View>
        
        <View style={styles.textContainer}>
          <Text style={styles.title}>Privacy Protection Active</Text>
          <Text style={styles.description}>
            Messages automatically delete after {settings.chatDeletionDays} days to protect your privacy.
          </Text>
        </View>

        <View style={styles.actions}>
          {onOpenSettings && (
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={onOpenSettings}
            >
              <Ionicons name="settings-outline" size={16} color="#007AFF" />
              <Text style={styles.settingsText}>Settings</Text>
            </TouchableOpacity>
          )}
          
          {onDismiss && (
            <TouchableOpacity
              style={styles.dismissButton}
              onPress={onDismiss}
            >
              <Ionicons name="close" size={16} color="#666" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 8,
    margin: 16,
    marginBottom: 8
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12
  },
  iconContainer: {
    marginRight: 12,
    marginTop: 2
  },
  textContainer: {
    flex: 1
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0369a1',
    marginBottom: 4
  },
  description: {
    fontSize: 13,
    color: '#0369a1',
    lineHeight: 18
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#e0f2fe',
    borderRadius: 6,
    marginRight: 8
  },
  settingsText: {
    fontSize: 12,
    color: '#007AFF',
    marginLeft: 4,
    fontWeight: '500'
  },
  dismissButton: {
    padding: 4
  }
});

export default ChatDeletionNotice;

