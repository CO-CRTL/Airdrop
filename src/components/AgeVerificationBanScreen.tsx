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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AgeVerificationService from '../services/AgeVerificationService';

interface AgeVerificationBanScreenProps {
  visible: boolean;
  suspiciousFlags: string[];
  confidence: number;
  onConfirmAge: (birthDate: Date) => void;
  onContactSupport: () => void;
  onDismiss: () => void;
}

const AgeVerificationBanScreen: React.FC<AgeVerificationBanScreenProps> = ({
  visible,
  suspiciousFlags,
  confidence,
  onConfirmAge,
  onContactSupport,
  onDismiss,
}) => {
  const [showAgeModal, setShowAgeModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const getSeverityColor = () => {
    if (confidence >= 0.8) return '#EF4444'; // Red - High confidence
    if (confidence >= 0.5) return '#F59E0B'; // Orange - Medium confidence
    return '#6B7280'; // Gray - Low confidence
  };

  const getSeverityText = () => {
    if (confidence >= 0.8) return 'High Risk';
    if (confidence >= 0.5) return 'Medium Risk';
    return 'Low Risk';
  };

  const handleConfirmAge = () => {
    Alert.alert(
      'Confirm Age',
      'Please confirm your date of birth to verify your age.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            onConfirmAge(selectedDate);
            setShowAgeModal(false);
          },
        },
      ]
    );
  };

  const handleContactSupport = () => {
    Alert.alert(
      'Contact Support',
      'Our AI support assistant Claude can help you resolve age verification issues. Would you like to contact support?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Contact Support',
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
            <Ionicons name="warning" size={32} color={getSeverityColor()} />
            <Text style={styles.headerTitle}>Age Verification Required</Text>
            <View style={[styles.severityBadge, { backgroundColor: getSeverityColor() }]}>
              <Text style={styles.severityText}>{getSeverityText()}</Text>
            </View>
          </View>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          <View style={styles.warningSection}>
            <Text style={styles.warningTitle}>
              Suspicious Age Pattern Detected
            </Text>
            <Text style={styles.warningDescription}>
              Our system has detected patterns that suggest your declared age may not be accurate. 
              This is for the safety and compliance of our platform.
            </Text>
          </View>

          {/* Suspicious Flags */}
          <View style={styles.flagsSection}>
            <Text style={styles.flagsTitle}>Detected Issues:</Text>
            {suspiciousFlags.map((flag, index) => (
              <View key={index} style={styles.flagItem}>
                <Ionicons name="alert-circle" size={20} color="#F59E0B" />
                <Text style={styles.flagText}>{flag}</Text>
              </View>
            ))}
          </View>

          {/* Confidence Score */}
          <View style={styles.confidenceSection}>
            <Text style={styles.confidenceTitle}>Risk Assessment</Text>
            <View style={styles.confidenceBar}>
              <View 
                style={[
                  styles.confidenceFill, 
                  { 
                    width: `${confidence * 100}%`,
                    backgroundColor: getSeverityColor()
                  }
                ]} 
              />
            </View>
            <Text style={styles.confidenceText}>
              Confidence: {Math.round(confidence * 100)}%
            </Text>
          </View>

          {/* Resolution Options */}
          <View style={styles.optionsSection}>
            <Text style={styles.optionsTitle}>Resolution Options:</Text>
            
            <TouchableOpacity 
              style={styles.optionButton}
              onPress={() => setShowAgeModal(true)}
            >
              <View style={styles.optionContent}>
                <Ionicons name="calendar" size={24} color="#3154A5" />
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>Confirm Your Age</Text>
                  <Text style={styles.optionDescription}>
                    Provide your correct date of birth for verification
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
                <Ionicons name="chatbubble" size={24} color="#10B981" />
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>Contact AI Support</Text>
                  <Text style={styles.optionDescription}>
                    Get help from Claude AI assistant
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
              • Age verification helps protect minors and ensure platform safety{'\n'}
              • Suspicious patterns may indicate fake ages or account misuse{'\n'}
              • Our AI system analyzes account behavior and age patterns{'\n'}
              • This helps maintain a safe environment for all users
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

        {/* Age Confirmation Modal */}
        <Modal
          visible={showAgeModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowAgeModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Confirm Your Age</Text>
              <Text style={styles.modalDescription}>
                Please select your correct date of birth:
              </Text>
              
              {/* Date picker would go here - simplified for now */}
              <View style={styles.datePicker}>
                <Text style={styles.dateText}>
                  Selected: {selectedDate.toLocaleDateString()}
                </Text>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.modalCancelButton}
                  onPress={() => setShowAgeModal(false)}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.modalConfirmButton}
                  onPress={handleConfirmAge}
                >
                  <Text style={styles.modalConfirmText}>Confirm</Text>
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
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 8,
  },
  warningDescription: {
    fontSize: 14,
    color: '#92400E',
    lineHeight: 20,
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
  confidenceSection: {
    marginBottom: 20,
  },
  confidenceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  confidenceBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 8,
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 4,
  },
  confidenceText: {
    fontSize: 14,
    color: '#6B7280',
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
  datePicker: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 20,
    alignItems: 'center',
  },
  dateText: {
    fontSize: 16,
    color: '#111827',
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
    backgroundColor: '#3154A5',
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default AgeVerificationBanScreen;
