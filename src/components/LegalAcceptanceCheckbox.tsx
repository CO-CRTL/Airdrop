import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LegalDocumentModal from './LegalDocumentModal';

interface LegalAcceptanceCheckboxProps {
  onAcceptanceChange: (accepted: boolean) => void;
  requiredDocuments?: ('privacy' | 'terms' | 'licensing')[];
  showLicensingAgreement?: boolean;
  style?: any;
}

const LegalAcceptanceCheckbox: React.FC<LegalAcceptanceCheckboxProps> = ({
  onAcceptanceChange,
  requiredDocuments = ['privacy', 'terms'],
  showLicensingAgreement = false,
  style,
}) => {
  const [acceptedDocuments, setAcceptedDocuments] = useState<Set<string>>(new Set());
  const [modalVisible, setModalVisible] = useState(false);
  const [currentDocument, setCurrentDocument] = useState<'privacy' | 'terms' | 'licensing'>('privacy');

  const allDocuments = showLicensingAgreement 
    ? [...requiredDocuments, 'licensing']
    : requiredDocuments;

  const allAccepted = allDocuments.every(doc => acceptedDocuments.has(doc));

  const handleDocumentPress = (documentType: 'privacy' | 'terms' | 'licensing') => {
    setCurrentDocument(documentType);
    setModalVisible(true);
  };

  const handleDocumentAccept = () => {
    setAcceptedDocuments(prev => new Set([...prev, currentDocument]));
    setModalVisible(false);
    onAcceptanceChange(allAccepted);
  };

  const handleCheckboxPress = () => {
    if (allAccepted) {
      // Uncheck all
      setAcceptedDocuments(new Set());
      onAcceptanceChange(false);
    } else {
      // Check all
      const newAccepted = new Set(allDocuments);
      setAcceptedDocuments(newAccepted);
      onAcceptanceChange(true);
    }
  };

  const getDocumentTitle = (doc: string) => {
    switch (doc) {
      case 'privacy':
        return 'Privacy Policy';
      case 'terms':
        return 'Terms of Service';
      case 'licensing':
        return 'Widget & API Licensing Agreement';
      default:
        return 'Legal Document';
    }
  };

  const getDocumentIcon = (doc: string) => {
    switch (doc) {
      case 'privacy':
        return 'shield-checkmark';
      case 'terms':
        return 'document-text';
      case 'licensing':
        return 'code-slash';
      default:
        return 'document';
    }
  };

  return (
    <View style={[styles.container, style]}>
      {/* Main Checkbox */}
      <TouchableOpacity 
        style={styles.mainCheckbox} 
        onPress={handleCheckboxPress}
        activeOpacity={0.7}
      >
        <View style={[
          styles.checkbox,
          allAccepted && styles.checkboxChecked
        ]}>
          {allAccepted && (
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
          )}
        </View>
        
        <View style={styles.checkboxContent}>
          <Text style={styles.checkboxTitle}>
            I agree to the legal terms and conditions
          </Text>
          <Text style={styles.checkboxSubtitle}>
            By checking this box, you accept our Privacy Policy, Terms of Service
            {showLicensingAgreement && ', and Widget & API Licensing Agreement'}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Individual Document Links */}
      <View style={styles.documentLinks}>
        {allDocuments.map((doc) => (
          <TouchableOpacity
            key={doc}
            style={styles.documentLink}
            onPress={() => handleDocumentPress(doc as 'privacy' | 'terms' | 'licensing')}
            activeOpacity={0.7}
          >
            <View style={styles.documentLinkContent}>
              <Ionicons 
                name={getDocumentIcon(doc) as any} 
                size={16} 
                color={acceptedDocuments.has(doc) ? "#10B981" : "#6B7280"} 
              />
              <Text style={[
                styles.documentLinkText,
                acceptedDocuments.has(doc) && styles.documentLinkTextAccepted
              ]}>
                {getDocumentTitle(doc)}
              </Text>
              {acceptedDocuments.has(doc) && (
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              )}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Legal Notice */}
      <View style={styles.legalNotice}>
        <Ionicons name="information-circle" size={16} color="#6B7280" />
        <Text style={styles.legalNoticeText}>
          You must accept all legal documents to use our services. 
          Your wallet address and transaction data will be processed according to our Privacy Policy.
        </Text>
      </View>

      {/* Legal Document Modal */}
      <LegalDocumentModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        documentType={currentDocument}
        onAccept={handleDocumentAccept}
        showAcceptButton={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  mainCheckbox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  checkboxContent: {
    flex: 1,
  },
  checkboxTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  checkboxSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  documentLinks: {
    marginLeft: 32,
    marginBottom: 12,
  },
  documentLink: {
    marginBottom: 8,
  },
  documentLinkContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  documentLinkText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
    flex: 1,
  },
  documentLinkTextAccepted: {
    color: '#10B981',
    fontWeight: '500',
  },
  legalNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  legalNoticeText: {
    fontSize: 12,
    color: '#92400E',
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
});

export default LegalAcceptanceCheckbox;
