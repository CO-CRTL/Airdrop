import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ExternalLinkValidationModalProps {
  visible: boolean;
  onClose: () => void;
  onProceed: () => void;
  url: string;
  domain: string;
  isSecure: boolean;
}

const ExternalLinkValidationModal: React.FC<ExternalLinkValidationModalProps> = ({
  visible,
  onClose,
  onProceed,
  url,
  domain,
  isSecure,
}) => {
  const handleProceed = () => {
    onProceed();
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  const getSecurityIcon = () => {
    return isSecure ? 'shield-checkmark' : 'warning';
  };

  const getSecurityColor = () => {
    return isSecure ? '#10B981' : '#F59E0B';
  };

  const getSecurityText = () => {
    return isSecure ? 'Secure Connection' : 'Insecure Connection';
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Ionicons name="link" size={24} color="#3154A5" />
            <Text style={styles.title}>External Link</Text>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.warningSection}>
              <Ionicons name="warning" size={32} color="#F59E0B" />
              <Text style={styles.warningTitle}>Leaving Circle of Trust</Text>
              <Text style={styles.warningText}>
                You are about to visit an external website. Please verify this is the correct destination before proceeding.
              </Text>
            </View>

            <View style={styles.linkSection}>
              <Text style={styles.linkLabel}>Destination URL:</Text>
              <View style={styles.urlContainer}>
                <Text style={styles.urlText} numberOfLines={3}>
                  {url}
                </Text>
              </View>
            </View>

            <View style={styles.domainSection}>
              <Text style={styles.domainLabel}>Domain:</Text>
              <View style={styles.domainContainer}>
                <Ionicons 
                  name={getSecurityIcon()} 
                  size={20} 
                  color={getSecurityColor()} 
                />
                <Text style={[styles.domainText, { color: getSecurityColor() }]}>
                  {domain}
                </Text>
                <Text style={[styles.securityText, { color: getSecurityColor() }]}>
                  {getSecurityText()}
                </Text>
              </View>
            </View>

            <View style={styles.securityTips}>
              <Text style={styles.tipsTitle}>Security Tips:</Text>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={styles.tipText}>
                  Verify the domain matches the expected website
                </Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={styles.tipText}>
                  Look for HTTPS in the URL for secure connections
                </Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={styles.tipText}>
                  Be cautious of suspicious or unexpected links
                </Text>
              </View>
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
            >
              <Ionicons name="close" size={20} color="#6B7280" />
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.proceedButton}
              onPress={handleProceed}
            >
              <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              <Text style={styles.proceedButtonText}>Proceed</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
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
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 12,
  },
  content: {
    padding: 20,
  },
  warningSection: {
    alignItems: 'center',
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#92400E',
    marginTop: 8,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#92400E',
    textAlign: 'center',
    lineHeight: 20,
  },
  linkSection: {
    marginBottom: 20,
  },
  linkLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  urlContainer: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  urlText: {
    fontSize: 14,
    color: '#1F2937',
    fontFamily: 'monospace',
  },
  domainSection: {
    marginBottom: 20,
  },
  domainLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  domainContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  domainText: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
    flex: 1,
  },
  securityText: {
    fontSize: 12,
    fontWeight: '500',
  },
  securityTips: {
    marginBottom: 8,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 8,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 8,
  },
  proceedButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#3154A5',
  },
  proceedButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
});

export default ExternalLinkValidationModal;
