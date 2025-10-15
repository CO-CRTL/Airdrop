import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AccountCodeService, { TimeoutSettings } from '../services/AccountCodeService';

interface TimeoutManagementModalProps {
  visible: boolean;
  onClose: () => void;
  childId: string;
  childName?: string;
  parentId: string;
}

const TimeoutManagementModal: React.FC<TimeoutManagementModalProps> = ({
  visible,
  onClose,
  childId,
  childName = 'Child',
  parentId,
}) => {
  const [currentTimeout, setCurrentTimeout] = useState<TimeoutSettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      loadCurrentTimeout();
    }
  }, [visible]);

  const loadCurrentTimeout = async () => {
    setIsLoading(true);
    try {
      const timeout = await AccountCodeService.getInstance().getChildTimeout(childId);
      setCurrentTimeout(timeout);
    } catch (error) {
      console.error('Error loading timeout:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetTimeout = async (timeoutType: '24h' | '7d' | 'custom', customHours?: number) => {
    setIsLoading(true);
    try {
      const success = await AccountCodeService.getInstance().setTimeoutForChild(
        childId,
        timeoutType,
        customHours,
        `Timeout set by parent/teacher`
      );

      if (success) {
        Alert.alert('Success', `${timeoutType === '24h' ? '24-hour' : timeoutType === '7d' ? '7-day' : 'Custom'} timeout has been set`);
        loadCurrentTimeout();
      } else {
        Alert.alert('Error', 'Failed to set timeout');
      }
    } catch (error) {
      console.error('Error setting timeout:', error);
      Alert.alert('Error', 'Failed to set timeout');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveTimeout = async () => {
    Alert.alert(
      'Remove Timeout',
      'Are you sure you want to remove the timeout for this child?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          onPress: async () => {
            setIsLoading(true);
            try {
              const success = await AccountCodeService.getInstance().removeTimeout(childId);
              if (success) {
                Alert.alert('Success', 'Timeout has been removed');
                loadCurrentTimeout();
              } else {
                Alert.alert('Error', 'Failed to remove timeout');
              }
            } catch (error) {
              console.error('Error removing timeout:', error);
              Alert.alert('Error', 'Failed to remove timeout');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const formatTimeRemaining = (endTime: Date): string => {
    const now = new Date();
    const diff = endTime.getTime() - now.getTime();
    
    if (diff <= 0) {
      return 'Expired';
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  const getTimeoutStatusColor = (): string => {
    if (!currentTimeout) return '#10B981'; // Green - No timeout
    
    const now = new Date();
    const diff = currentTimeout.endTime.getTime() - now.getTime();
    
    if (diff <= 0) {
      return '#EF4444'; // Red - Expired
    } else if (diff < 60 * 60 * 1000) { // Less than 1 hour
      return '#F59E0B'; // Orange - Almost expired
    } else {
      return '#6B7280'; // Gray - Active
    }
  };

  const getTimeoutStatusText = (): string => {
    if (!currentTimeout) return 'No Timeout Active';
    
    const now = new Date();
    const diff = currentTimeout.endTime.getTime() - now.getTime();
    
    if (diff <= 0) {
      return 'Timeout Expired';
    } else {
      return `Timeout Active - ${formatTimeRemaining(currentTimeout.endTime)} remaining`;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Timeout Management</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          {/* Child Info */}
          <View style={styles.childInfo}>
            <Ionicons name="person" size={32} color="#3154A5" />
            <Text style={styles.childName}>{childName}</Text>
            <Text style={styles.childId}>ID: {childId}</Text>
          </View>

          {/* Current Timeout Status */}
          <View style={styles.statusSection}>
            <Text style={styles.sectionTitle}>Current Status</Text>
            <View style={[styles.statusCard, { borderLeftColor: getTimeoutStatusColor() }]}>
              <View style={styles.statusHeader}>
                <Ionicons 
                  name={currentTimeout ? "time" : "checkmark-circle"} 
                  size={24} 
                  color={getTimeoutStatusColor()} 
                />
                <Text style={[styles.statusText, { color: getTimeoutStatusColor() }]}>
                  {getTimeoutStatusText()}
                </Text>
              </View>
              
              {currentTimeout && (
                <View style={styles.timeoutDetails}>
                  <Text style={styles.detailText}>
                    Type: {currentTimeout.timeoutType === '24h' ? '24 Hours' : 
                          currentTimeout.timeoutType === '7d' ? '7 Days' : 
                          `${currentTimeout.customHours} Hours`}
                  </Text>
                  <Text style={styles.detailText}>
                    Started: {currentTimeout.startTime.toLocaleString()}
                  </Text>
                  <Text style={styles.detailText}>
                    Ends: {currentTimeout.endTime.toLocaleString()}
                  </Text>
                  {currentTimeout.reason && (
                    <Text style={styles.detailText}>
                      Reason: {currentTimeout.reason}
                    </Text>
                  )}
                </View>
              )}
            </View>
          </View>

          {/* Timeout Actions */}
          <View style={styles.actionsSection}>
            <Text style={styles.sectionTitle}>Set New Timeout</Text>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleSetTimeout('24h')}
              disabled={isLoading}
            >
              <View style={styles.actionContent}>
                <Ionicons name="time" size={24} color="#F59E0B" />
                <View style={styles.actionText}>
                  <Text style={styles.actionTitle}>24 Hours</Text>
                  <Text style={styles.actionDescription}>
                    Block access for 24 hours
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleSetTimeout('7d')}
              disabled={isLoading}
            >
              <View style={styles.actionContent}>
                <Ionicons name="calendar" size={24} color="#EF4444" />
                <View style={styles.actionText}>
                  <Text style={styles.actionTitle}>7 Days</Text>
                  <Text style={styles.actionDescription}>
                    Block access for 7 days
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                Alert.prompt(
                  'Custom Timeout',
                  'Enter number of hours:',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Set',
                      onPress: (hours) => {
                        const hourCount = parseInt(hours || '0');
                        if (hourCount > 0 && hourCount <= 168) { // Max 1 week
                          handleSetTimeout('custom', hourCount);
                        } else {
                          Alert.alert('Error', 'Please enter a valid number of hours (1-168)');
                        }
                      },
                    },
                  ],
                  'plain-text',
                  '',
                  'numeric'
                );
              }}
              disabled={isLoading}
            >
              <View style={styles.actionContent}>
                <Ionicons name="settings" size={24} color="#8B5CF6" />
                <View style={styles.actionText}>
                  <Text style={styles.actionTitle}>Custom Duration</Text>
                  <Text style={styles.actionDescription}>
                    Set custom timeout duration
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Remove Timeout */}
          {currentTimeout && (
            <View style={styles.removeSection}>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={handleRemoveTimeout}
                disabled={isLoading}
              >
                <Ionicons name="close-circle" size={24} color="#EF4444" />
                <Text style={styles.removeButtonText}>Remove Current Timeout</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Information */}
          <View style={styles.infoSection}>
            <Text style={styles.infoTitle}>About Timeouts</Text>
            <Text style={styles.infoText}>
              • Timeouts prevent children from accessing the platform{'\n'}
              • Children will see a timeout message when trying to log in{'\n'}
              • Timeouts can be removed at any time by parents/teachers{'\n'}
              • Custom timeouts can be set for any duration up to 1 week{'\n'}
              • Timeout status is automatically tracked and updated
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  childInfo: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    marginBottom: 24,
  },
  childName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
    marginBottom: 4,
  },
  childId: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  statusCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  timeoutDetails: {
    marginTop: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  actionsSection: {
    marginBottom: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionText: {
    marginLeft: 12,
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  removeSection: {
    marginBottom: 24,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  removeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
    marginLeft: 8,
  },
  infoSection: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#1E40AF',
    lineHeight: 20,
  },
});

export default TimeoutManagementModal;
