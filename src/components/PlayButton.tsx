import React, { useState, useEffect } from 'react';
import { TouchableOpacity, Text, StyleSheet, View, Modal, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ValidatorNotificationService from '../services/ValidatorNotificationService';
import ValidatorNotificationPreferencesService from '../services/ValidatorNotificationPreferencesService';
import { useAuth } from '../context/UnifiedAuthContext';

interface PlayButtonProps {
  onLoginRequired?: () => void;
}

const PlayButton: React.FC<PlayButtonProps> = ({ onLoginRequired }) => {
  const { user } = useAuth();
  const [showNotificationPopup, setShowNotificationPopup] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<any>(null);
  const [pendingHardfork, setPendingHardfork] = useState<any>(null);

  useEffect(() => {
    if (user?.userId) {
      checkForNotifications();
      // Check every 30 seconds
      const interval = setInterval(checkForNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user?.userId]);

  const checkForNotifications = async () => {
    if (!user?.userId) return;

    // Check if user has validator notifications enabled
    const prefs = ValidatorNotificationPreferencesService.getPreferences(user.userId);
    if (!prefs?.enabled) return;

    // Get pending updates
    const updates = ValidatorNotificationService.getPendingUpdates(user.userId);
    if (updates.length > 0) {
      setPendingUpdate(updates[0]);
      setShowNotificationPopup(true);
      return;
    }

    // Get active hardfork proposals
    const hardforks = ValidatorNotificationService.getActiveHardforkProposals();
    if (hardforks.length > 0) {
      setPendingHardfork(hardforks[0]);
      setShowNotificationPopup(true);
    }
  };

  const handleDismiss = () => {
    setShowNotificationPopup(false);
    setPendingUpdate(null);
    setPendingHardfork(null);
  };

  const handleViewDetails = () => {
    setShowNotificationPopup(false);
    // Navigate to validator notifications or details
    Alert.alert('View Details', 'Navigate to validator notifications screen');
  };

  return (
    <>
      <TouchableOpacity style={styles.btn} onPress={onLoginRequired}>
        <Text style={styles.txt}>Play</Text>
        {(pendingUpdate || pendingHardfork) && (
          <View style={styles.notificationBadge}>
            <Ionicons name="alert-circle" size={16} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>

      <Modal
        visible={showNotificationPopup}
        transparent
        animationType="fade"
        onRequestClose={handleDismiss}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.popupContainer}>
            <View style={styles.popupHeader}>
              <View style={styles.iconContainer}>
                <Ionicons name="alert-circle" size={24} color="#EF4444" />
                <View style={styles.iconCircle} />
              </View>
              <Text style={styles.popupTitle}>
                {pendingUpdate ? 'Node Update Required' : 'Hardfork Proposal'}
              </Text>
            </View>

            <Text style={styles.popupMessage}>
              {pendingUpdate
                ? `${pendingUpdate.description}\n\nVersion: ${pendingUpdate.version}\nDeadline: ${new Date(pendingUpdate.deadline).toLocaleDateString()}`
                : `${pendingHardfork?.description}\n\nVoting Deadline: ${new Date(pendingHardfork?.votingDeadline).toLocaleDateString()}`}
            </Text>

            <View style={styles.popupActions}>
              <TouchableOpacity style={styles.dismissButton} onPress={handleDismiss}>
                <Text style={styles.dismissButtonText}>Dismiss</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.viewButton} onPress={handleViewDetails}>
                <Text style={styles.viewButtonText}>View Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  btn: {
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignSelf: 'center',
    marginVertical: 12,
    position: 'relative',
  },
  txt: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  notificationBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  popupContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '85%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  popupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    position: 'relative',
    marginRight: 12,
  },
  iconCircle: {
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
  popupTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  popupMessage: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 20,
  },
  popupActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  dismissButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  dismissButtonText: {
    color: '#6B7280',
    fontWeight: '600',
  },
  viewButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  viewButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default PlayButton;
