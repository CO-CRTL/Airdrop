import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import NotificationService from '../services/NotificationService';

interface NotificationSettingsProps {
  visible: boolean;
  onClose: () => void;
}

interface NotificationPreferences {
  walletInflux: boolean;
  priceAlerts: boolean;
  rewardBoosts: boolean;
  socialActivity: boolean;
  achievements: boolean;
  marketTrends: boolean;
  systemUpdates: boolean;
  allNotifications: boolean;
}

const NotificationSettings: React.FC<NotificationSettingsProps> = ({ visible, onClose }) => {
  const { theme } = useTheme();
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    walletInflux: true,
    priceAlerts: true,
    rewardBoosts: true,
    socialActivity: false,
    achievements: true,
    marketTrends: true,
    systemUpdates: false,
    allNotifications: true,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    if (visible) {
      loadNotificationSettings();
      checkNotificationStatus();
    }
  }, [visible]);

  const loadNotificationSettings = async () => {
    try {
      // Load from AsyncStorage or your preferred storage
      // For now, using default values
      setIsLoading(false);
    } catch (error) {
      console.error('Error loading notification settings:', error);
    }
  };

  const checkNotificationStatus = async () => {
    try {
      const enabled = await NotificationService.getInstance().areNotificationsEnabled();
      setNotificationsEnabled(enabled);
    } catch (error) {
      console.error('Error checking notification status:', error);
    }
  };

  const handleToggle = (key: keyof NotificationPreferences) => {
    setPreferences(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleAllNotificationsToggle = () => {
    const newValue = !preferences.allNotifications;
    setPreferences({
      walletInflux: newValue,
      priceAlerts: newValue,
      rewardBoosts: newValue,
      socialActivity: newValue,
      achievements: newValue,
      marketTrends: newValue,
      systemUpdates: newValue,
      allNotifications: newValue,
    });
  };

  const handleRequestPermissions = async () => {
    try {
      const granted = await NotificationService.getInstance().requestPermissions();
      if (granted) {
        setNotificationsEnabled(true);
        Alert.alert('Success', 'Notification permissions granted!');
      } else {
        Alert.alert('Permission Denied', 'Please enable notifications in your device settings to receive alerts.');
      }
    } catch (error) {
      console.error('Error requesting permissions:', error);
      Alert.alert('Error', 'Failed to request notification permissions.');
    }
  };

  const handleTestNotification = async () => {
    try {
      await NotificationService.getInstance().sendWalletInfluxNotification(1247);
      Alert.alert('Test Sent', 'Check your notification panel!');
    } catch (error) {
      console.error('Error sending test notification:', error);
      Alert.alert('Error', 'Failed to send test notification.');
    }
  };

  const renderSwitchItem = (
    title: string,
    description: string,
    value: boolean,
    onToggle: () => void,
    icon: string,
    color: string = theme.colors.primary
  ) => (
    <View style={[styles.switchItem, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.switchLeft}>
        <Ionicons name={icon as any} size={24} color={color} />
        <View style={styles.switchText}>
          <Text style={[styles.switchTitle, { color: theme.colors.text }]}>{title}</Text>
          <Text style={[styles.switchDescription, { color: theme.colors.textSecondary }]}>
            {description}
          </Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: theme.colors.border, true: color }}
        thumbColor={value ? '#FFFFFF' : theme.colors.textSecondary}
      />
    </View>
  );

  if (!visible) return null;

  return (
    <View style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}>
      <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Notification Settings</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Permission Status */}
          <View style={[styles.permissionCard, { backgroundColor: theme.colors.card }]}>
            <View style={styles.permissionHeader}>
              <Ionicons 
                name={notificationsEnabled ? "checkmark-circle" : "alert-circle"} 
                size={24} 
                color={notificationsEnabled ? "#10B981" : "#F59E0B"} 
              />
              <Text style={[styles.permissionTitle, { color: theme.colors.text }]}>
                {notificationsEnabled ? 'Notifications Enabled' : 'Notifications Disabled'}
              </Text>
            </View>
            <Text style={[styles.permissionDescription, { color: theme.colors.textSecondary }]}>
              {notificationsEnabled 
                ? 'You will receive notifications based on your preferences below.'
                : 'Enable notifications to stay updated with important alerts and updates.'
              }
            </Text>
            {!notificationsEnabled && (
              <TouchableOpacity
                style={[styles.permissionButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleRequestPermissions}
              >
                <Text style={styles.permissionButtonText}>Enable Notifications</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Test Notification */}
          {notificationsEnabled && (
            <View style={[styles.testCard, { backgroundColor: theme.colors.card }]}>
              <Text style={[styles.testTitle, { color: theme.colors.text }]}>Test Notifications</Text>
              <Text style={[styles.testDescription, { color: theme.colors.textSecondary }]}>
                Send a test notification to verify everything is working correctly.
              </Text>
              <TouchableOpacity
                style={[styles.testButton, { backgroundColor: theme.colors.secondary }]}
                onPress={handleTestNotification}
              >
                <Ionicons name="send" size={16} color="#FFFFFF" />
                <Text style={styles.testButtonText}>Send Test Notification</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* All Notifications Toggle */}
          <View style={[styles.sectionHeader, { borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>All Notifications</Text>
          </View>
          {renderSwitchItem(
            'Enable All Notifications',
            'Master switch for all notification types',
            preferences.allNotifications,
            handleAllNotificationsToggle,
            'notifications',
            theme.colors.primary
          )}

          {/* Individual Notification Types */}
          <View style={[styles.sectionHeader, { borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Notification Types</Text>
          </View>

          {renderSwitchItem(
            'Wallet Influx Alerts',
            'Get notified when there are large numbers of new wallet registrations',
            preferences.walletInflux,
            () => handleToggle('walletInflux'),
            'people',
            '#10B981'
          )}

          {renderSwitchItem(
            'Price Alerts',
            'Receive notifications for significant price movements',
            preferences.priceAlerts,
            () => handleToggle('priceAlerts'),
            'trending-up',
            '#F59E0B'
          )}

          {renderSwitchItem(
            'Reward Boosts',
            'Get notified when you earn bonus rewards or boosts',
            preferences.rewardBoosts,
            () => handleToggle('rewardBoosts'),
            'gift',
            '#8B5CF6'
          )}

          {renderSwitchItem(
            'Social Activity',
            'Notifications for community activity and social features',
            preferences.socialActivity,
            () => handleToggle('socialActivity'),
            'chatbubbles',
            '#3B82F6'
          )}

          {renderSwitchItem(
            'Achievements',
            'Get notified when you unlock new achievements',
            preferences.achievements,
            () => handleToggle('achievements'),
            'trophy',
            '#EF4444'
          )}

          {renderSwitchItem(
            'Market Trends',
            'Receive updates on overall market movements and trends',
            preferences.marketTrends,
            () => handleToggle('marketTrends'),
            'bar-chart',
            '#06B6D4'
          )}

          {renderSwitchItem(
            'System Updates',
            'Notifications for app updates and system maintenance',
            preferences.systemUpdates,
            () => handleToggle('systemUpdates'),
            'settings',
            '#6B7280'
          )}

          {/* Notification Examples */}
          <View style={[styles.sectionHeader, { borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Notification Examples</Text>
          </View>

          <View style={[styles.exampleCard, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.exampleTitle, { color: theme.colors.text }]}>Wallet Influx</Text>
            <Text style={[styles.exampleText, { color: theme.colors.textSecondary }]}>
              "🚀 HUGE INFLUX OF NEW WALLETS! 1,247 NEW WALLETS IN THE LAST 24 HOURS! Remember to support newcomers and earn increased rewards!"
            </Text>
          </View>

          <View style={[styles.exampleCard, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.exampleTitle, { color: theme.colors.text }]}>Price Alert</Text>
            <Text style={[styles.exampleText, { color: theme.colors.textSecondary }]}>
              "📈 ADA Price Alert - ADA has increased by 5.2% to $0.4521"
            </Text>
          </View>

          <View style={[styles.exampleCard, { backgroundColor: theme.colors.card }]}>
            <Text style={[styles.exampleTitle, { color: theme.colors.text }]}>Reward Boost</Text>
            <Text style={[styles.exampleText, { color: theme.colors.textSecondary }]}>
              "💰 REWARD BOOST ACTIVATED! You're earning 25% more rewards! Party bonus active"
            </Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modal: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  permissionCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  permissionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  permissionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  permissionDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  permissionButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  testCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  testTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  testDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  testButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  sectionHeader: {
    borderBottomWidth: 1,
    paddingBottom: 8,
    marginBottom: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  switchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  switchText: {
    marginLeft: 12,
    flex: 1,
  },
  switchTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  switchDescription: {
    fontSize: 14,
    lineHeight: 18,
  },
  exampleCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  exampleText: {
    fontSize: 13,
    lineHeight: 18,
    fontStyle: 'italic',
  },
});

export default NotificationSettings;
