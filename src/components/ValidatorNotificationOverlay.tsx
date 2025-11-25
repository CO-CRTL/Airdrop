/**
 * Validator Notification Overlay
 * Notification layer on top of loadouts
 * Validator notifications are prominent no matter the loadout
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import ValidatorNotificationService from '../services/ValidatorNotificationService';
import ValidatorNotificationPreferencesService from '../services/ValidatorNotificationPreferencesService';
import NetworkSecurityService from '../services/NetworkSecurityService';

interface ValidatorNotificationOverlayProps {
  visible: boolean;
  onClose?: () => void;
}

const ValidatorNotificationOverlay: React.FC<ValidatorNotificationOverlayProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [pendingUpdates, setPendingUpdates] = useState<any[]>([]);
  const [activeHardforks, setActiveHardforks] = useState<any[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);
  const [hasNotifications, setHasNotifications] = useState(false);
  const slideAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (user?.userId && visible) {
      loadNotifications();
      // Refresh every 30 seconds
      const interval = setInterval(loadNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user?.userId, visible]);

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const loadNotifications = () => {
    if (!user?.userId) return;

    // Check if user has validator notifications enabled
    const prefs = ValidatorNotificationPreferencesService.getPreferences(user.userId);
    if (!prefs?.enabled) {
      setHasNotifications(false);
      return;
    }

    // Get pending updates
    const updates = ValidatorNotificationService.getPendingUpdates(user.userId);
    
    // Get active hardfork proposals
    const hardforks = ValidatorNotificationService.getActiveHardforkProposals();
    
    // Get recent attack alerts
    const alerts = NetworkSecurityService.getRecentAlerts(undefined, 5);

    setPendingUpdates(updates);
    setActiveHardforks(hardforks);
    setRecentAlerts(alerts);
    setHasNotifications(updates.length > 0 || hardforks.length > 0 || alerts.length > 0);
  };

  if (!hasNotifications || !visible) {
    return null;
  }

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-100, 0],
  });

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.container,
          { backgroundColor: theme.colors.surface },
          {
            transform: [{ translateY }],
            opacity: slideAnim,
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Pending Updates */}
          {pendingUpdates.map((update) => (
            <TouchableOpacity
              key={update.id}
              style={[
                styles.notificationCard,
                {
                  backgroundColor:
                    update.urgency === 'critical'
                      ? '#FEE2E2'
                      : update.urgency === 'high'
                      ? '#FEF3C7'
                      : theme.colors.background,
                  borderLeftColor:
                    update.urgency === 'critical'
                      ? '#EF4444'
                      : update.urgency === 'high'
                      ? '#F59E0B'
                      : '#3B82F6',
                },
              ]}
            >
              <View style={styles.notificationHeader}>
                <Ionicons
                  name="alert-circle"
                  size={16}
                  color={
                    update.urgency === 'critical'
                      ? '#EF4444'
                      : update.urgency === 'high'
                      ? '#F59E0B'
                      : '#3B82F6'
                  }
                />
                <Text style={styles.notificationTitle}>Node Update</Text>
                {update.urgency === 'critical' && (
                  <View style={styles.criticalBadge}>
                    <Text style={styles.criticalBadgeText}>!</Text>
                  </View>
                )}
              </View>
              <Text style={styles.notificationText} numberOfLines={1}>
                {update.description}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Active Hardforks */}
          {activeHardforks.map((hardfork) => (
            <TouchableOpacity
              key={hardfork.id}
              style={[
                styles.notificationCard,
                {
                  backgroundColor: '#DBEAFE',
                  borderLeftColor: '#3B82F6',
                },
              ]}
            >
              <View style={styles.notificationHeader}>
                <Ionicons name="git-branch" size={16} color="#3B82F6" />
                <Text style={styles.notificationTitle}>Hardfork Vote</Text>
              </View>
              <Text style={styles.notificationText} numberOfLines={1}>
                {hardfork.name}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Recent Alerts */}
          {recentAlerts
            .filter((alert) => alert.severity === 'critical' || alert.severity === 'high')
            .map((alert) => (
              <TouchableOpacity
                key={alert.id}
                style={[
                  styles.notificationCard,
                  {
                    backgroundColor: '#FEE2E2',
                    borderLeftColor: '#EF4444',
                  },
                ]}
              >
                <View style={styles.notificationHeader}>
                  <Ionicons name="shield-alert" size={16} color="#EF4444" />
                  <Text style={styles.notificationTitle}>Attack Detected</Text>
                  <View style={styles.criticalBadge}>
                    <Text style={styles.criticalBadgeText}>!</Text>
                  </View>
                </View>
                <Text style={styles.notificationText} numberOfLines={1}>
                  {alert.attackType} at block {alert.blockHeight}
                </Text>
              </TouchableOpacity>
            ))}
        </ScrollView>

        {onClose && (
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    pointerEvents: 'box-none',
  },
  container: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  scrollContent: {
    gap: 12,
    paddingRight: 50,
  },
  notificationCard: {
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    minWidth: 200,
    maxWidth: 300,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  notificationTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  notificationText: {
    fontSize: 11,
    color: '#6B7280',
  },
  criticalBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  criticalBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 16,
    padding: 4,
  },
});

export default ValidatorNotificationOverlay;


