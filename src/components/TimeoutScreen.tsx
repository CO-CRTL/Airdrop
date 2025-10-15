import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AccountCodeService, { TimeoutSettings } from '../services/AccountCodeService';

interface TimeoutScreenProps {
  userId: string;
  onContactParent?: () => void;
}

const TimeoutScreen: React.FC<TimeoutScreenProps> = ({
  userId,
  onContactParent,
}) => {
  const [timeout, setTimeout] = useState<TimeoutSettings | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  useEffect(() => {
    loadTimeoutInfo();
    const interval = setInterval(updateTimeRemaining, 1000);
    return () => clearInterval(interval);
  }, []);

  const loadTimeoutInfo = async () => {
    try {
      const timeoutInfo = await AccountCodeService.getInstance().getChildTimeout(userId);
      setTimeout(timeoutInfo);
      if (timeoutInfo) {
        updateTimeRemaining();
      }
    } catch (error) {
      console.error('Error loading timeout info:', error);
    }
  };

  const updateTimeRemaining = () => {
    if (!timeout) return;

    const now = new Date();
    const diff = timeout.endTime.getTime() - now.getTime();

    if (diff <= 0) {
      setTimeRemaining('Timeout has expired');
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    if (days > 0) {
      setTimeRemaining(`${days}d ${hours}h ${minutes}m ${seconds}s`);
    } else if (hours > 0) {
      setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
    } else if (minutes > 0) {
      setTimeRemaining(`${minutes}m ${seconds}s`);
    } else {
      setTimeRemaining(`${seconds}s`);
    }
  };

  const handleContactParent = () => {
    if (onContactParent) {
      onContactParent();
    } else {
      Alert.alert(
        'Contact Parent/Teacher',
        'Please contact your parent or teacher to discuss the timeout.',
        [{ text: 'OK' }]
      );
    }
  };

  const getTimeoutTypeText = (): string => {
    if (!timeout) return '';
    
    switch (timeout.timeoutType) {
      case '24h':
        return '24 Hours';
      case '7d':
        return '7 Days';
      case 'custom':
        return `${timeout.customHours} Hours`;
      default:
        return 'Custom Duration';
    }
  };

  if (!timeout) {
    return null; // No timeout active
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="time" size={64} color="#F59E0B" />
          <Text style={styles.title}>Account Timeout</Text>
          <Text style={styles.subtitle}>
            Your account has been temporarily restricted
          </Text>
        </View>

        {/* Timeout Details */}
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Ionicons name="calendar" size={20} color="#6B7280" />
            <Text style={styles.detailLabel}>Timeout Duration:</Text>
            <Text style={styles.detailValue}>{getTimeoutTypeText()}</Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="time" size={20} color="#6B7280" />
            <Text style={styles.detailLabel}>Time Remaining:</Text>
            <Text style={styles.detailValue}>{timeRemaining}</Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={20} color="#6B7280" />
            <Text style={styles.detailLabel}>Started:</Text>
            <Text style={styles.detailValue}>
              {timeout.startTime.toLocaleDateString()} at {timeout.startTime.toLocaleTimeString()}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="flag" size={20} color="#6B7280" />
            <Text style={styles.detailLabel}>Ends:</Text>
            <Text style={styles.detailValue}>
              {timeout.endTime.toLocaleDateString()} at {timeout.endTime.toLocaleTimeString()}
            </Text>
          </View>

          {timeout.reason && (
            <View style={styles.reasonSection}>
              <Text style={styles.reasonLabel}>Reason:</Text>
              <Text style={styles.reasonText}>{timeout.reason}</Text>
            </View>
          )}
        </View>

        {/* Information */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>What does this mean?</Text>
          <Text style={styles.infoText}>
            • Your account has been temporarily restricted by a parent or teacher{'\n'}
            • You cannot access the platform until the timeout expires{'\n'}
            • This is a safety measure to help you take a break{'\n'}
            • Contact your parent or teacher if you have questions
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.contactButton}
            onPress={handleContactParent}
          >
            <Ionicons name="chatbubble" size={20} color="#FFFFFF" />
            <Text style={styles.contactButtonText}>Contact Parent/Teacher</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={loadTimeoutInfo}
          >
            <Ionicons name="refresh" size={20} color="#3154A5" />
            <Text style={styles.refreshButtonText}>Refresh Status</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Timeout will automatically expire when the time is up.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  detailsCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  reasonSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  reasonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#3154A5',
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
  actions: {
    gap: 12,
    marginBottom: 24,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  contactButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 8,
  },
  refreshButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default TimeoutScreen;
