import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OfflineStateService from '../services/OfflineStateService';

// Import Animated and Dimensions using require for compatibility
const { Animated, Dimensions } = require('react-native');

interface FailedStatePopupProps {
  visible: boolean;
  onRetry: () => void;
  onDismiss: () => void;
  errorMessage?: string;
}

const FailedStatePopup: React.FC<FailedStatePopupProps> = ({
  visible,
  onRetry,
  onDismiss,
  errorMessage = 'Unable to load data'
}) => {
  const [slideAnim] = useState(new Animated.Value(-100));
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    if (visible) {
      // Slide in animation
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
    } else {
      // Slide out animation
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const handleRetry = async () => {
    setIsRetrying(true);
    setRetryCount(prev => prev + 1);
    
    try {
      const success = await OfflineStateService.retryConnection();
      if (success) {
        onRetry();
      } else {
        // Show retry failed message briefly
        setTimeout(() => {
          setIsRetrying(false);
        }, 1000);
      }
    } catch (error) {
      console.error('Retry failed:', error);
      setIsRetrying(false);
    }
  };

  const getRetryText = () => {
    if (isRetrying) return 'Retrying...';
    if (retryCount === 0) return 'Retry';
    return `Retry (${retryCount})`;
  };

  const getErrorMessage = () => {
    if (errorMessage) return errorMessage;
    if (retryCount > 0) return 'Still unable to connect. Please check your internet connection.';
    return 'Unable to load data. Please check your connection.';
  };

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <Animated.View 
          style={[
            styles.popup,
            {
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <View style={styles.header}>
            <Ionicons 
              name="warning-outline" 
              size={24} 
              color="#EF4444" 
            />
            <Text style={styles.title}>Connection Error</Text>
            <TouchableOpacity 
              onPress={onDismiss}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.content}>
            <Text style={styles.message}>
              {getErrorMessage()}
            </Text>
            
            <View style={styles.actions}>
              <TouchableOpacity
                style={[
                  styles.retryButton,
                  isRetrying && styles.retryButtonDisabled
                ]}
                onPress={handleRetry}
                disabled={isRetrying}
              >
                <Ionicons 
                  name={isRetrying ? "refresh" : "refresh-outline"} 
                  size={16} 
                  color={isRetrying ? "#9CA3AF" : "#FFFFFF"} 
                />
                <Text style={[
                  styles.retryButtonText,
                  isRetrying && styles.retryButtonTextDisabled
                ]}>
                  {getRetryText()}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.dismissButton}
                onPress={onDismiss}
              >
                <Text style={styles.dismissButtonText}>Continue Offline</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    paddingTop: 60, // Position at top
  },
  popup: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 16,
  },
  message: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  retryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  retryButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  retryButtonTextDisabled: {
    color: '#9CA3AF',
  },
  dismissButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  dismissButtonText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default FailedStatePopup;
