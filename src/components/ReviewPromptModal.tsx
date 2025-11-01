/**
 * Review Prompt Modal
 * Shows popup asking users to review on app stores
 * Privacy-first: No cookies, only local storage
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import ReviewPromptService from '../services/ReviewPromptService';
import AppOpenTrackingService from '../services/AppOpenTrackingService';

interface ReviewPromptModalProps {
  visible: boolean;
  userId: string;
  onClose: () => void;
  onReview: () => void;
  onDismiss: (permanently: boolean) => void;
}

const ReviewPromptModal: React.FC<ReviewPromptModalProps> = ({
  visible,
  userId,
  onClose,
  onReview,
  onDismiss,
}) => {
  const { theme } = useTheme();
  const reviewService = ReviewPromptService.getInstance();

  const handleReview = async () => {
    await reviewService.openStoreReview(userId);
    onReview();
    onClose();
  };

  const handleMaybeLater = async () => {
    const trackingService = AppOpenTrackingService.getInstance();
    await trackingService.markPromptDismissed(userId, false);
    // Schedule reminder in 3 days
    await reviewService.scheduleReviewReminder(userId, 3);
    onDismiss(false);
    onClose();
  };

  const handleNoThanks = async () => {
    const trackingService = AppOpenTrackingService.getInstance();
    await trackingService.markPromptDismissed(userId, true);
    await reviewService.cancelReviewReminder(userId);
    onDismiss(true);
    onClose();
  };

  const storeName = Platform.OS === 'ios' 
    ? 'App Store' 
    : Platform.OS === 'android' 
    ? 'Google Play' 
    : 'store';

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.iconContainer}>
            <Ionicons name="star" size={48} color="#FFB800" />
          </View>
          
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Enjoying the app?
          </Text>
          
          <Text style={[styles.message, { color: theme.colors.text }]}>
            Your feedback helps us improve! Would you mind taking a moment to rate us on the {storeName}?
          </Text>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.reviewButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleReview}
            >
              <Ionicons name="star" size={20} color="#fff" style={styles.buttonIcon} />
              <Text style={styles.reviewButtonText}>Rate Now</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.secondaryButton, { borderColor: theme.colors.border }]}
              onPress={handleMaybeLater}
            >
              <Text style={[styles.secondaryButtonText, { color: theme.colors.text }]}>
                Maybe Later
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dismissButton}
              onPress={handleNoThanks}
            >
              <Text style={[styles.dismissText, { color: theme.colors.text }]}>
                No Thanks
              </Text>
            </TouchableOpacity>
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  iconContainer: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  reviewButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  reviewButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  buttonIcon: {
    marginRight: 4,
  },
  secondaryButton: {
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  dismissButton: {
    paddingVertical: 10,
  },
  dismissText: {
    fontSize: 14,
    textAlign: 'center',
  },
});

export default ReviewPromptModal;

