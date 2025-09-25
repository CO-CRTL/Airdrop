import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ChatSettingsProps {
  visible: boolean;
  onClose: () => void;
  onClearHistory: () => void;
  onExportChat: () => void;
  onBlockUser: (userId: string) => void;
  onReportUser: (userId: string) => void;
}

const ChatSettings: React.FC<ChatSettingsProps> = ({
  visible,
  onClose,
  onClearHistory,
  onExportChat,
  onBlockUser,
  onReportUser,
}) => {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Chat History',
      'Are you sure you want to clear all chat history? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear', 
          style: 'destructive',
          onPress: () => {
            onClearHistory();
            onClose();
          }
        }
      ]
    );
  };

  const handleExportChat = () => {
    Alert.alert(
      'Export Chat',
      'Your chat history will be exported as a text file.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Export', 
          onPress: () => {
            onExportChat();
            onClose();
          }
        }
      ]
    );
  };

  const handleBlockUser = () => {
    Alert.alert(
      'Block User',
      'Are you sure you want to block this user? You will no longer receive messages from them.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Block', 
          style: 'destructive',
          onPress: () => {
            onBlockUser('current-user-id');
            onClose();
          }
        }
      ]
    );
  };

  const handleReportUser = () => {
    Alert.alert(
      'Report User',
      'Are you sure you want to report this user for inappropriate behavior?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Report', 
          style: 'destructive',
          onPress: () => {
            onReportUser('current-user-id');
            onClose();
          }
        }
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Chat Settings</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            {/* Notification Settings */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Notifications</Text>
              
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Ionicons name="notifications" size={20} color="#3154A5" />
                  <Text style={styles.settingLabel}>Enable Notifications</Text>
                </View>
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: '#D1D5DB', true: '#3154A5' }}
                  thumbColor={notificationsEnabled ? '#FFFFFF' : '#FFFFFF'}
                />
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Ionicons name="volume-high" size={20} color="#3154A5" />
                  <Text style={styles.settingLabel}>Sound</Text>
                </View>
                <Switch
                  value={soundEnabled}
                  onValueChange={setSoundEnabled}
                  trackColor={{ false: '#D1D5DB', true: '#3154A5' }}
                  thumbColor={soundEnabled ? '#FFFFFF' : '#FFFFFF'}
                />
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Ionicons name="phone-portrait" size={20} color="#3154A5" />
                  <Text style={styles.settingLabel}>Vibration</Text>
                </View>
                <Switch
                  value={vibrationEnabled}
                  onValueChange={setVibrationEnabled}
                  trackColor={{ false: '#D1D5DB', true: '#3154A5' }}
                  thumbColor={vibrationEnabled ? '#FFFFFF' : '#FFFFFF'}
                />
              </View>
            </View>

            {/* Chat Actions */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Chat Actions</Text>
              
              <TouchableOpacity style={styles.actionButton} onPress={handleExportChat}>
                <Ionicons name="download" size={20} color="#3154A5" />
                <Text style={styles.actionLabel}>Export Chat</Text>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionButton} onPress={handleClearHistory}>
                <Ionicons name="trash" size={20} color="#EF4444" />
                <Text style={[styles.actionLabel, { color: '#EF4444' }]}>Clear History</Text>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* User Actions */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>User Actions</Text>
              
              <TouchableOpacity style={styles.actionButton} onPress={handleBlockUser}>
                <Ionicons name="ban" size={20} color="#EF4444" />
                <Text style={[styles.actionLabel, { color: '#EF4444' }]}>Block User</Text>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionButton} onPress={handleReportUser}>
                <Ionicons name="flag" size={20} color="#F59E0B" />
                <Text style={[styles.actionLabel, { color: '#F59E0B' }]}>Report User</Text>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    color: '#333333',
    marginLeft: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  actionLabel: {
    fontSize: 16,
    color: '#333333',
    marginLeft: 12,
    flex: 1,
  },
});

export default ChatSettings;
