import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
  Animated
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAccessibility } from '../../context/AccessibilityContext';
import ClaudeUpgradeNotificationService, { ClaudeUpgradeNotification } from '../../services/ClaudeUpgradeNotificationService';
import RemindersService from '../../services/RemindersService';
import ValidatorNotificationService from '../../services/ValidatorNotificationService';
import ValidatorNotificationPreferencesService from '../../services/ValidatorNotificationPreferencesService';
import type { Reminder } from '../../types/reminders';

interface NotificationBellProps {
  userId: string;
  onNotificationPress?: (notification: ClaudeUpgradeNotification) => void;
}

const NotificationBell: React.FC<NotificationBellProps> = ({
  userId,
  onNotificationPress
}) => {
  const { theme } = useTheme();
  const { checkForDeviceSetup, transferSettings } = useAccessibility();
  const [notifications, setNotifications] = useState<ClaudeUpgradeNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [remindersDueCount, setRemindersDueCount] = useState(0);
  const [hasCriticalNotification, setHasCriticalNotification] = useState(false);
  const [needsDeviceSetup, setNeedsDeviceSetup] = useState(false);
  const [showBell, setShowBell] = useState(true); // Toggle between bell and !
  const bellOpacity = useRef(new Animated.Value(1)).current;

  const notificationService = ClaudeUpgradeNotificationService.getInstance();
  const remindersService = RemindersService.getInstance();

  useEffect(() => {
    if (userId) {
      loadNotifications();
      checkCriticalNotifications();
      checkDeviceSetup();
      // Check for critical notifications every 30 seconds
      const interval = setInterval(() => {
        checkCriticalNotifications();
        checkDeviceSetup();
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [userId]);

  const checkDeviceSetup = async () => {
    if (!userId) return;
    try {
      const needsSetup = await checkForDeviceSetup();
      setNeedsDeviceSetup(needsSetup);
      // Device setup is also a critical notification
      if (needsSetup) {
        setHasCriticalNotification(true);
      }
    } catch (error) {
      console.error('Error checking device setup:', error);
    }
  };

  // Toggle bell/! icon every 1 second for critical notifications
  useEffect(() => {
    if (hasCriticalNotification) {
      const timer = setInterval(() => {
        setShowBell(prev => !prev);
      }, 1000);
      return () => clearInterval(timer);
    } else {
      setShowBell(true);
    }
  }, [hasCriticalNotification]);

  const checkCriticalNotifications = async () => {
    if (!userId) return;

    // Check if user has validator notifications enabled
    const prefs = ValidatorNotificationPreferencesService.getPreferences(userId);
    if (!prefs?.enabled) {
      setHasCriticalNotification(false);
      return;
    }

    // Check for critical node updates
    const updates = ValidatorNotificationService.getPendingUpdates(userId);
    const criticalUpdate = updates.find(u => u.urgency === 'critical');
    
    // Check for critical attack alerts
    const alerts = ValidatorNotificationService.getActiveHardforkProposals();
    // In production, would check for critical attack alerts

    setHasCriticalNotification(!!criticalUpdate);
  };

  const loadNotifications = async () => {
    try {
      setIsLoading(true);
      const userNotifications = await notificationService.getUserNotifications(userId);
      const unread = await notificationService.getUnreadCount(userId);
      // Also load reminders
      const rems = await remindersService.list(userId);
      const stats = await remindersService.stats(userId);
      
      setNotifications(userNotifications);
      setUnreadCount(unread + stats.due);
      setReminders(rems);
      setRemindersDueCount(stats.due);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBellPress = () => {
    setShowNotifications(true);
  };

  const handleNotificationPress = async (notification: ClaudeUpgradeNotification) => {
    try {
      // Mark as read
      await notificationService.markAsRead(userId, notification.id);
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => n.id === notification.id ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      
      // Call callback
      if (onNotificationPress) {
        onNotificationPress(notification);
      }
      
      setShowNotifications(false);
    } catch (error) {
      console.error('Error handling notification press:', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead(userId);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    try {
      await notificationService.deleteNotification(userId, notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return theme.colors.error;
      case 'medium':
        return theme.colors.warning;
      case 'low':
        return theme.colors.success;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high':
        return '🔴';
      case 'medium':
        return '🟡';
      case 'low':
        return '🟢';
      default:
        return '⚪';
    }
  };

  const renderNotificationItem = (notification: ClaudeUpgradeNotification) => (
    <TouchableOpacity
      key={notification.id}
      style={[
        styles.notificationItem,
        { 
          backgroundColor: notification.isRead ? theme.colors.surface : theme.colors.primary + '10',
          borderLeftColor: getPriorityColor(notification.priority)
        }
      ]}
      onPress={() => handleNotificationPress(notification)}
    >
      <View style={styles.notificationHeader}>
        <View style={styles.notificationTitleContainer}>
          <Text style={[styles.notificationTitle, { color: theme.colors.text }]}>
            {notification.title}
          </Text>
          {!notification.isRead && (
            <View style={[styles.unreadDot, { backgroundColor: theme.colors.primary }]} />
          )}
        </View>
        <View style={styles.notificationMeta}>
          <Text style={[styles.priorityIcon, { color: getPriorityColor(notification.priority) }]}>
            {getPriorityIcon(notification.priority)}
          </Text>
          <Text style={[styles.notificationTime, { color: theme.colors.textSecondary }]}>
            {new Date(notification.timestamp).toLocaleDateString()}
          </Text>
        </View>
      </View>
      
      <Text style={[styles.notificationMessage, { color: theme.colors.textSecondary }]}>
        {notification.message}
      </Text>
      
      <View style={styles.notificationFeatures}>
        <Text style={[styles.featuresLabel, { color: theme.colors.textSecondary }]}>
          New features:
        </Text>
        {notification.features.slice(0, 2).map((feature, index) => (
          <Text key={index} style={[styles.featureItem, { color: theme.colors.text }]}>
            • {feature}
          </Text>
        ))}
        {notification.features.length > 2 && (
          <Text style={[styles.moreFeatures, { color: theme.colors.primary }]}>
            +{notification.features.length - 2} more features
          </Text>
        )}
      </View>
      
      <TouchableOpacity
        style={[styles.deleteButton, { backgroundColor: theme.colors.error + '20' }]}
        onPress={() => handleDeleteNotification(notification.id)}
      >
        <Text style={[styles.deleteButtonText, { color: theme.colors.error }]}>
          Delete
        </Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <>
      <TouchableOpacity
        style={[styles.bellContainer, { backgroundColor: theme.colors.surface }]}
        onPress={handleBellPress}
      >
        {hasCriticalNotification && !showBell ? (
          <View style={styles.criticalContainer}>
            <Ionicons name="alert-circle" size={20} color="#EF4444" />
            <View style={styles.criticalCircle} />
          </View>
        ) : (
          <Ionicons name="notifications-outline" size={20} color={hasCriticalNotification ? '#EF4444' : theme.colors.text} />
        )}
        {unreadCount > 0 && !hasCriticalNotification && (
          <View style={[styles.badge, { backgroundColor: theme.colors.error }]}>
            <Text style={styles.badgeText}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </Text>
          </View>
        )}
        {hasCriticalNotification && (
          <View style={[styles.criticalBadge, { backgroundColor: '#EF4444' }]}>
            <View style={styles.criticalBadgeCircle} />
          </View>
        )}
      </TouchableOpacity>

      <Modal
        visible={showNotifications}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowNotifications(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
            <TouchableOpacity
              onPress={() => setShowNotifications(false)}
              style={styles.closeButton}
            >
              <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>✕</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Notifications</Text>
            {unreadCount > 0 && (
              <TouchableOpacity
                onPress={handleMarkAllRead}
                style={styles.markAllReadButton}
              >
                <Text style={[styles.markAllReadText, { color: theme.colors.primary }]}>
                  Mark All Read
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView style={styles.notificationsList}>
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <Text style={[styles.loadingText, { color: theme.colors.text }]}>Loading notifications...</Text>
              </View>
            ) : (
              <>
                {/* Device Setup Notification - Critical */}
                {needsDeviceSetup && (
                  <View style={[styles.notificationItem, { 
                    backgroundColor: theme.colors.error + '20',
                    borderLeftColor: theme.colors.error,
                    borderLeftWidth: 4,
                    marginBottom: 12
                  }]}>
                    <View style={styles.notificationHeader}>
                      <View style={styles.notificationTitleContainer}>
                        <Ionicons name="alert-circle" size={20} color={theme.colors.error} />
                        <Text style={[styles.notificationTitle, { color: theme.colors.text, marginLeft: 8 }]}>
                          New Device Detected
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.notificationMessage, { color: theme.colors.textSecondary, marginTop: 8 }]}>
                      Would you like to transfer your accessibility settings from cloud save? This will help set up your new device with your preferred language, display, and accessibility options.
                    </Text>
                    <TouchableOpacity
                      style={[styles.setupButton, { backgroundColor: theme.colors.primary, marginTop: 12 }]}
                      onPress={async () => {
                        try {
                          // Check if auth is required
                          const result = await transferSettings();
                          if (result.requiresAuth) {
                            Alert.alert(
                              'Authentication Required',
                              'Settings transfer must be signed. Please use the Accessibility button in the header to authenticate and transfer settings.',
                              [{ text: 'OK' }]
                            );
                          } else if (result.success) {
                            Alert.alert('Success', 'Settings transferred successfully!');
                            setNeedsDeviceSetup(false);
                            setHasCriticalNotification(false);
                            await checkDeviceSetup();
                          } else {
                            Alert.alert('Error', result.error || 'Failed to transfer settings');
                          }
                        } catch (error) {
                          Alert.alert('Error', 'Failed to transfer settings');
                        }
                      }}
                    >
                      <Ionicons name="cloud-download" size={16} color="#FFFFFF" />
                      <Text style={[styles.setupButtonText, { color: '#FFFFFF', marginLeft: 8 }]}>
                        Transfer Settings
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Reminders section */}
                <View style={{ marginBottom: 12 }}>
                  <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Reminders {remindersDueCount > 0 ? `(${remindersDueCount} due)` : ''}</Text>
                  {reminders.length === 0 ? (
                    <Text style={[styles.emptyMessage, { color: theme.colors.textSecondary }]}>No reminders yet</Text>
                  ) : (
                    reminders.slice(0, 5).map(r => (
                      <View key={r.id} style={[styles.notificationItem, { borderLeftColor: theme.colors.primary, borderLeftWidth: r.status === 'pending' ? 4 : 0 }]}>
                        <Text style={[styles.notificationTitle, { color: theme.colors.text }]}>{r.title}</Text>
                        {r.notes ? (
                          <Text style={[styles.notificationMessage, { color: theme.colors.textSecondary }]}>{r.notes}</Text>
                        ) : null}
                      </View>
                    ))
                  )}
                </View>

                {/* Updates section */}
                {notifications.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyIcon}>🔔</Text>
                    <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No Updates</Text>
                    <Text style={[styles.emptyMessage, { color: theme.colors.textSecondary }]}>You'll see updates and new features here</Text>
                  </View>
                ) : (
                  notifications.map(renderNotificationItem)
                )}
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  bellContainer: {
    position: 'relative',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  bellIcon: {
    fontSize: 20,
  },
  criticalContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  criticalCircle: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  criticalBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  criticalBadgeCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  markAllReadButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  markAllReadText: {
    fontSize: 14,
    fontWeight: '500',
  },
  notificationsList: {
    flex: 1,
    padding: 15,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  setupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  setupButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  notificationItem: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  notificationTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  notificationMeta: {
    alignItems: 'flex-end',
  },
  priorityIcon: {
    fontSize: 12,
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 12,
  },
  notificationMessage: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  notificationFeatures: {
    marginBottom: 10,
  },
  featuresLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  featureItem: {
    fontSize: 12,
    marginBottom: 2,
  },
  moreFeatures: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  deleteButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },
  deleteButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default NotificationBell;


