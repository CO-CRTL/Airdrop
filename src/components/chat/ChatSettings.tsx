import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Modal from '../ui/Modal';
import ActionSheet from '../ui/ActionSheet';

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

  const chatActions = [
    {
      id: 'export',
      title: 'Export Chat',
      icon: 'download',
      color: '#3154A5',
      onPress: handleExportChat,
    },
    {
      id: 'clear',
      title: 'Clear History',
      icon: 'trash',
      color: '#EF4444',
      destructive: true,
      onPress: handleClearHistory,
    },
  ];

  const userActions = [
    {
      id: 'block',
      title: 'Block User',
      icon: 'ban',
      color: '#EF4444',
      destructive: true,
      onPress: handleBlockUser,
    },
    {
      id: 'report',
      title: 'Report User',
      icon: 'flag',
      color: '#F59E0B',
      onPress: handleReportUser,
    },
  ];

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title="Chat Settings"
    >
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
          
          {chatActions.map((action) => (
            <TouchableOpacity key={action.id} style={styles.actionButton} onPress={action.onPress}>
              <Ionicons name={action.icon as any} size={20} color={action.color} />
              <Text style={[styles.actionLabel, action.destructive && styles.destructiveText]}>
                {action.title}
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          ))}
        </View>

        {/* User Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>User Actions</Text>
          
          {userActions.map((action) => (
            <TouchableOpacity key={action.id} style={styles.actionButton} onPress={action.onPress}>
              <Ionicons name={action.icon as any} size={20} color={action.color} />
              <Text style={[styles.actionLabel, action.destructive && styles.destructiveText]}>
                {action.title}
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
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
  destructiveText: {
    color: '#EF4444',
  },
});

export default ChatSettings;
