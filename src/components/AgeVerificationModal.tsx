import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Switch,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AgeVerificationService, { AgeVerificationData } from '../services/AgeVerificationService';

interface AgeVerificationModalProps {
  visible: boolean;
  onClose: () => void;
  onVerificationComplete: (data: AgeVerificationData) => void;
  required?: boolean;
}

const AgeVerificationModal: React.FC<AgeVerificationModalProps> = ({
  visible,
  onClose,
  onVerificationComplete,
  required = false
}) => {
  const [step, setStep] = useState<'age' | 'consent' | 'restrictions' | 'complete'>('age');
  const [birthDate, setBirthDate] = useState('');
  const [parentalConsent, setParentalConsent] = useState(false);
  const [restrictionsAccepted, setRestrictionsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ageVerificationService] = useState(() => AgeVerificationService.getInstance());

  const [verificationData, setVerificationData] = useState<AgeVerificationData | null>(null);

  useEffect(() => {
    if (visible) {
      loadExistingVerification();
    }
  }, [visible]);

  const loadExistingVerification = async () => {
    try {
      const existingData = await ageVerificationService.getVerificationStatus();
      if (existingData) {
        setVerificationData(existingData);
        setBirthDate(existingData.birthDate || '');
        setParentalConsent(existingData.parentalConsent || false);
        setRestrictionsAccepted(existingData.restrictionsAccepted);
        
        if (existingData.isVerified) {
          setStep('complete');
        } else {
          setStep('restrictions');
        }
      } else {
        setStep('age');
      }
    } catch (error) {
      console.error('Error loading existing verification:', error);
      setStep('age');
    }
  };

  const handleAgeVerification = async () => {
    if (!birthDate.trim()) {
      Alert.alert('Error', 'Please enter your birth date.');
      return;
    }

    const validation = ageVerificationService.validateBirthDate(birthDate);
    if (!validation.isValid) {
      Alert.alert('Error', validation.error || 'Invalid birth date.');
      return;
    }

    setLoading(true);
    try {
      const data = await ageVerificationService.verifyAge(birthDate, 'self_declared', parentalConsent);
      setVerificationData(data);
      
      if (data.isVerified) {
        setStep('complete');
      } else {
        setStep('restrictions');
      }
    } catch (error) {
      console.error('Error verifying age:', error);
      Alert.alert('Error', 'Failed to verify age. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRestrictionsAcceptance = async () => {
    if (!restrictionsAccepted) {
      Alert.alert('Required', 'You must accept the restrictions to continue.');
      return;
    }

    if (verificationData) {
      verificationData.restrictionsAccepted = true;
      await ageVerificationService.updateParentalConsent(parentalConsent);
      onVerificationComplete(verificationData);
      onClose();
    }
  };

  const handleComplete = () => {
    if (verificationData) {
      onVerificationComplete(verificationData);
      onClose();
    }
  };

  const getAgeFromBirthDate = (birthDate: string): number => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  };

  const renderAgeStep = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Ionicons name="calendar" size={48} color="#3154A5" />
        <Text style={styles.stepTitle}>Age Verification</Text>
        <Text style={styles.stepDescription}>
          We need to verify your age to provide appropriate access and content.
        </Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Date of Birth</Text>
        <TextInput
          style={styles.dateInput}
          placeholder="YYYY-MM-DD"
          value={birthDate}
          onChangeText={setBirthDate}
          keyboardType="numeric"
        />
        <Text style={styles.inputHint}>
          Format: YYYY-MM-DD (e.g., 2000-01-15)
        </Text>
      </View>

      {birthDate && ageVerificationService.validateBirthDate(birthDate).isValid && (
        <View style={styles.agePreview}>
          <Text style={styles.agePreviewText}>
            Age: {getAgeFromBirthDate(birthDate)} years old
          </Text>
        </View>
      )}

      <View style={styles.parentalConsentContainer}>
        <View style={styles.switchContainer}>
          <Switch
            value={parentalConsent}
            onValueChange={setParentalConsent}
            trackColor={{ false: '#E5E7EB', true: '#3154A5' }}
            thumbColor={parentalConsent ? '#FFFFFF' : '#FFFFFF'}
          />
          <Text style={styles.switchLabel}>I have parental consent</Text>
        </View>
        <Text style={styles.switchDescription}>
          Required for users under 18 to access certain features
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, loading && styles.disabledButton]}
        onPress={handleAgeVerification}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>Verify Age</Text>
        )}
      </TouchableOpacity>

      {!required && (
        <TouchableOpacity style={styles.secondaryButton} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>Skip for Now</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderRestrictionsStep = () => {
    const restrictions = ageVerificationService.getVerificationRequirements();
    const educationalContent = ageVerificationService.getEducationalContent();

    return (
      <ScrollView style={styles.stepContent}>
        <View style={styles.stepHeader}>
          <Ionicons name="shield-checkmark" size={48} color="#F59E0B" />
          <Text style={styles.stepTitle}>Age-Appropriate Access</Text>
          <Text style={styles.stepDescription}>
            Based on your age, some features are restricted for your safety and compliance.
          </Text>
        </View>

        <View style={styles.restrictionsContainer}>
          <Text style={styles.sectionTitle}>Restricted Features</Text>
          {restrictions.restrictions.map((restriction, index) => (
            <View key={index} style={styles.restrictionItem}>
              <Ionicons name="close-circle" size={20} color="#EF4444" />
              <Text style={styles.restrictionText}>{restriction}</Text>
            </View>
          ))}
        </View>

        <View style={styles.allowedContainer}>
          <Text style={styles.sectionTitle}>Available Features</Text>
          <View style={styles.allowedItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.allowedText}>Mining and earning rewards</Text>
          </View>
          <View style={styles.allowedItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.allowedText}>Wallet management</Text>
          </View>
          <View style={styles.allowedItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.allowedText}>Educational content</Text>
          </View>
          <View style={styles.allowedItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.allowedText}>Feed with moderated content</Text>
          </View>
        </View>

        <View style={styles.educationalContainer}>
          <Text style={styles.sectionTitle}>Educational Content</Text>
          {educationalContent.map((content, index) => (
            <View key={index} style={styles.educationalItem}>
              <Ionicons 
                name={content.type === 'educational' ? 'school' : 'information-circle'} 
                size={20} 
                color="#3154A5" 
              />
              <View style={styles.educationalContent}>
                <Text style={styles.educationalTitle}>{content.title}</Text>
                <Text style={styles.educationalDescription}>{content.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.acceptanceContainer}>
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setRestrictionsAccepted(!restrictionsAccepted)}
          >
            <View style={[styles.checkbox, restrictionsAccepted && styles.checkboxChecked]}>
              {restrictionsAccepted && (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              )}
            </View>
            <Text style={styles.checkboxLabel}>
              I understand and accept the age-appropriate restrictions
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, !restrictionsAccepted && styles.disabledButton]}
          onPress={handleRestrictionsAcceptance}
          disabled={!restrictionsAccepted}
        >
          <Text style={styles.primaryButtonText}>Continue</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  );

  const renderCompleteStep = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Ionicons name="checkmark-circle" size={48} color="#10B981" />
        <Text style={styles.stepTitle}>Verification Complete</Text>
        <Text style={styles.stepDescription}>
          Your age has been verified and you have full access to the platform.
        </Text>
      </View>

      <View style={styles.successContainer}>
        <Text style={styles.successText}>
          Welcome! You can now access all features of the platform.
        </Text>
      </View>

      <TouchableOpacity style={styles.primaryButton} onPress={handleComplete}>
        <Text style={styles.primaryButtonText}>Get Started</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Age Verification</Text>
            {!required && (
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>

          {step === 'age' && renderAgeStep()}
          {step === 'restrictions' && renderRestrictionsStep()}
          {step === 'complete' && renderCompleteStep()}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  stepContent: {
    padding: 24,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  inputHint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  agePreview: {
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  agePreviewText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E40AF',
    textAlign: 'center',
  },
  parentalConsentContainer: {
    marginBottom: 24,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  switchLabel: {
    fontSize: 16,
    color: '#111827',
    marginLeft: 12,
  },
  switchDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 44,
  },
  primaryButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryButton: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    color: '#6B7280',
  },
  disabledButton: {
    backgroundColor: '#9CA3AF',
    opacity: 0.6,
  },
  restrictionsContainer: {
    marginBottom: 24,
  },
  allowedContainer: {
    marginBottom: 24,
  },
  educationalContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  restrictionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  restrictionText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  allowedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  allowedText: {
    fontSize: 14,
    color: '#111827',
    marginLeft: 8,
  },
  educationalItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  educationalContent: {
    flex: 1,
    marginLeft: 8,
  },
  educationalTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  educationalDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  acceptanceContainer: {
    marginBottom: 24,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#111827',
    flex: 1,
  },
  successContainer: {
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  successText: {
    fontSize: 16,
    color: '#166534',
    textAlign: 'center',
  },
});

export default AgeVerificationModal;
