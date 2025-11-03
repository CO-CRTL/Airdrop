import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as RN from 'react-native';
import { useScreenCaptureProtection } from '../../hooks/useScreenCaptureProtection';
const Clipboard = (RN as any).Clipboard;

interface PaymentModalProps {
  visible: boolean;
  onClose: () => void;
  paymentAddress: string;
  totalAdaRequired: number;
  timeRemaining: number;
  onPaymentComplete: () => void;
}

const PaymentModal: React.FC<PaymentModalProps> = ({
  visible,
  onClose,
  paymentAddress,
  totalAdaRequired,
  timeRemaining,
  onPaymentComplete,
}) => {
  const [timeLeft, setTimeLeft] = useState(timeRemaining);

  // Protect payment screen from screen capture
  useScreenCaptureProtection(visible);

  useEffect(() => {
    setTimeLeft(timeRemaining);
  }, [timeRemaining]);

  useEffect(() => {
    if (!visible || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [visible, timeLeft, onClose]);

  const formatTimeRemaining = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const copyPaymentAddress = async () => {
    try {
      await Clipboard.setString(paymentAddress);
      Alert.alert('Copied!', 'Payment address copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy address');
    }
  };

  const handlePaymentComplete = () => {
    Alert.alert(
      'Payment Confirmed',
      'Your payment has been recorded. Tokens will be sent to your wallet once confirmed on-chain.',
      [
        {
          text: 'OK',
          onPress: () => {
            onPaymentComplete();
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
            <Text style={styles.title}>Payment Required</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <View style={styles.timeContainer}>
              <Ionicons name="time-outline" size={20} color="#EF4444" />
              <Text style={styles.timeText}>
                Time remaining: {formatTimeRemaining(timeLeft)}
              </Text>
            </View>

            <Text style={styles.description}>
              Send exactly <Text style={styles.amountText}>{totalAdaRequired.toFixed(2)} ADA</Text> to the address below to complete your claim.
            </Text>

            <View style={styles.addressContainer}>
              <Text style={styles.addressLabel}>Payment Address:</Text>
              <View style={styles.addressRow}>
                <Text style={styles.addressValue}>{paymentAddress}</Text>
                <TouchableOpacity 
                  style={styles.copyButton}
                  onPress={copyPaymentAddress}
                >
                  <Ionicons name="copy-outline" size={16} color="#3154A5" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.breakdownContainer}>
              <Text style={styles.breakdownTitle}>Payment Breakdown:</Text>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Service Fee:</Text>
                <Text style={styles.breakdownValue}>1.00 ADA</Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Token Validation:</Text>
                <Text style={styles.breakdownValue}>{(totalAdaRequired - 1.0 - 0.2).toFixed(2)} ADA</Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Transaction Fee:</Text>
                <Text style={styles.breakdownValue}>0.20 ADA</Text>
              </View>
              <View style={[styles.breakdownRow, styles.breakdownTotal]}>
                <Text style={styles.breakdownTotalLabel}>Total:</Text>
                <Text style={styles.breakdownTotalValue}>{totalAdaRequired.toFixed(2)} ADA</Text>
              </View>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={onClose}
              >
                <Text style={styles.backButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.completeButton}
                onPress={handlePaymentComplete}
              >
                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                <Text style={styles.completeButtonText}>I've Sent Payment</Text>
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
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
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
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
    marginLeft: 8,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  amountText: {
    fontWeight: 'bold',
    color: '#3154A5',
  },
  addressContainer: {
    marginBottom: 20,
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  addressValue: {
    flex: 1,
    fontSize: 12,
    color: '#333333',
    fontFamily: 'monospace',
  },
  copyButton: {
    padding: 8,
    marginLeft: 8,
  },
  breakdownContainer: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  breakdownTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  breakdownLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
  },
  breakdownTotal: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 8,
    marginTop: 8,
  },
  breakdownTotalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  breakdownTotalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  backButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  completeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
});

export default PaymentModal;
