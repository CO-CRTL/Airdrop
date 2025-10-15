import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PermanentBanService from '../services/PermanentBanService';
import AccountCodeService from '../services/AccountCodeService';

interface PermanentBanScreenProps {
  visible: boolean;
  userId: string;
  banReason: string;
  confidence: number;
  flags: string[];
  parentUnlockCode: string;
  onUnlockSuccess: () => void;
  onContactSupport: () => void;
  onDismiss: () => void;
}

const PermanentBanScreen: React.FC<PermanentBanScreenProps> = ({
  visible,
  userId,
  banReason,
  confidence,
  flags,
  parentUnlockCode,
  onUnlockSuccess,
  onContactSupport,
  onDismiss,
}) => {
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockCode, setUnlockCode] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);

  const getSeverityColor = () => {
    if (confidence >= 0.7) return '#EF4444'; // Red - High confidence
    if (confidence >= 0.5) return '#F59E0B'; // Orange - Medium confidence
    return '#6B7280'; // Gray - Low confidence
  };

  const getSeverityText = () => {
    if (confidence >= 0.7) return 'High Risk';
    if (confidence >= 0.5) return 'Medium Risk';
    return 'Low Risk';
  };

  const handleUnlockAttempt = async () => {
    if (!unlockCode.trim()) {
      Alert.alert('Error', 'Please enter the unlock code');
      return;
    }

    setIsUnlocking(true);

    try {
      // For demo purposes, we'll simulate parent verification
      // In real implementation, this would verify against actual parent account
      const result = await PermanentBanService.getInstance().unlockAccount(
        userId,
        unlockCode,
        'parent_demo_id' // This would be the actual parent ID
      );

      if (result.success) {
        Alert.alert(
          'Account Unlocked',
          'Your account has been successfully unlocked by your parent.',
          [
            {
              text: 'Continue',
              onPress: () => {
                setShowUnlockModal(false);
                setUnlockCode('');
                onUnlockSuccess();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to unlock account');
      }
    } catch (error) {
      console.error('Error unlocking account:', error);
      Alert.alert('Error', 'An error occurred while unlocking the account');
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleContactSupport = () => {
    Alert.alert(
      'Contact AI Support',
      'Our AI support assistant Claude can help you resolve this account issue. Claude can assist with age verification and account recovery.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Contact Claude',
          onPress: onContactSupport,
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onDismiss}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Ionicons name="ban" size={32} color={getSeverityColor()} />
            <Text style={styles.headerTitle}>Account Suspended</Text>
            <View style={[styles.severityBadge, { backgroundColor: getSeverityColor() }]}>
              <Text style={styles.severityText}>{getSeverityText()}</Text>
            </View>
          </View>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          <View style={styles.warningSection}>
            <Text style={styles.warningTitle}>
              Account Suspended for Age Verification
            </Text>
            <Text style={styles.warningDescription}>
              Your account has been suspended due to suspicious activity patterns that suggest 
              you may be underage and claiming to be 18+. This is for the safety and compliance of our platform.
            </Text>
          </View>

          {/* Ban Details */}
          <View style={styles.detailsSection}>
            <Text style={styles.detailsTitle}>Suspension Details:</Text>
            <View style={styles.detailItem}>
              <Ionicons name="information-circle" size={20} color="#6B7280" />
              <Text style={styles.detailText}>{banReason}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="shield" size={20} color="#6B7280" />
              <Text style={styles.detailText}>
                Confidence: {Math.round(confidence * 100)}%
              </Text>
            </View>
          </View>

          {/* Suspicious Flags */}
          <View style={styles.flagsSection}>
            <Text style={styles.flagsTitle}>Detected Issues:</Text>
            {flags.map((flag, index) => (
              <View key={index} style={styles.flagItem}>
                <Ionicons name="alert-circle" size={20} color="#F59E0B" />
                <Text style={styles.flagText}>{flag}</Text>
              </View>
            ))}
          </View>

          {/* Resolution Options */}
          <View style={styles.optionsSection}>
            <Text style={styles.optionsTitle}>Resolution Options:</Text>
            
            <TouchableOpacity 
              style={styles.optionButton}
              onPress={() => setShowUnlockModal(true)}
            >
              <View style={styles.optionContent}>
                <Ionicons name="key" size={24} color="#10B981" />
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>Parent Unlock</Text>
                  <Text style={styles.optionDescription}>
                    Have your parent unlock your account using the provided code
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.optionButton}
              onPress={handleContactSupport}
            >
              <View style={styles.optionContent}>
                <Ionicons name="chatbubble" size={24} color="#3154A5" />
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>Contact Claude AI</Text>
                  <Text style={styles.optionDescription}>
                    Get help from our AI support assistant
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.optionButton}
              onPress={() => {
                Alert.alert(
                  'ID Verification',
                  'For manual verification, please contact our support team with a valid ID document.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <View style={styles.optionContent}>
                <Ionicons name="card" size={24} color="#8B5CF6" />
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>ID Verification</Text>
                  <Text style={styles.optionDescription}>
                    Submit ID document for manual review
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Information */}
          <View style={styles.infoSection}>
            <Text style={styles.infoTitle}>Why is this happening?</Text>
            <Text style={styles.infoText}>
              • Our AI system detected patterns suggesting you may be underage{'\n'}
              • Location data shows scattered patterns typical of minors{'\n'}
              • Activity patterns match those of underage users{'\n'}
              • This helps protect minors and ensure platform safety{'\n'}
              • Your parent can unlock your account if you're legitimate
            </Text>
          </View>

          {/* Parent Unlock Code */}
          <View style={styles.unlockCodeSection}>
            <Text style={styles.unlockCodeTitle}>Parent Unlock Code</Text>
            <View style={styles.unlockCodeContainer}>
              <Text style={styles.unlockCodeText}>{parentUnlockCode}</Text>
            </View>
            <Text style={styles.unlockCodeDescription}>
              Share this code with your parent to unlock your account
            </Text>
          </View>
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.dismissButton}
            onPress={onDismiss}
          >
            <Text style={styles.dismissButtonText}>Dismiss</Text>
          </TouchableOpacity>
        </View>

        {/* Unlock Modal */}
        <Modal
          visible={showUnlockModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowUnlockModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Parent Unlock</Text>
              <Text style={styles.modalDescription}>
                Enter the unlock code provided to your parent:
              </Text>
              
              <TextInput
                style={styles.modalInput}
                value={unlockCode}
                onChangeText={setUnlockCode}
                placeholder="Enter unlock code"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
                maxLength={6}
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelButton}
                  onPress={() => {
                    setShowUnlockModal(false);
                    setUnlockCode('');
                  }}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalConfirmButton,
                    (!unlockCode.trim() || isUnlocking) && styles.modalConfirmButtonDisabled
                  ]}
                  onPress={handleUnlockAttempt}
                  disabled={!unlockCode.trim() || isUnlocking}
                >
                  <Text style={styles.modalConfirmText}>
                    {isUnlocking ? 'Unlocking...' : 'Unlock'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
    marginBottom: 8,
  },
  severityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  severityText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  warningSection: {
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 8,
  },
  warningDescription: {
    fontSize: 14,
    color: '#DC2626',
    lineHeight: 20,
  },
  detailsSection: {
    marginBottom: 20,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  detailText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  flagsSection: {
    marginBottom: 20,
  },
  flagsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  flagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  flagText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  optionsSection: {
    marginBottom: 20,
  },
  optionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  optionButton: {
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
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionText: {
    marginLeft: 12,
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  infoSection: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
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
  unlockCodeSection: {
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  unlockCodeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#059669',
    marginBottom: 8,
    textAlign: 'center',
  },
  unlockCodeContainer: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#10B981',
    marginBottom: 8,
  },
  unlockCodeText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#059669',
    textAlign: 'center',
    letterSpacing: 4,
  },
  unlockCodeDescription: {
    fontSize: 12,
    color: '#059669',
    textAlign: 'center',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  dismissButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  dismissButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 18,
    textAlign: 'center',
    letterSpacing: 2,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalConfirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#10B981',
    alignItems: 'center',
  },
  modalConfirmButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  modalConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default PermanentBanScreen;
