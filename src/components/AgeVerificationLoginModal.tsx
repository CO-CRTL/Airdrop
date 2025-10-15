import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AgeVerificationLoginService, { LoginAgeVerificationResult } from '../services/AgeVerificationLoginService';
import AccountCodeVerificationModal from './AccountCodeVerificationModal';
import AgeVerificationBanScreen from './AgeVerificationBanScreen';

interface AgeVerificationLoginModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (verificationData: any) => void;
  userId: string;
}

type VerificationStep = 'age_input' | 'account_code' | 'suspicious_age' | 'id_verification';

const AgeVerificationLoginModal: React.FC<AgeVerificationLoginModalProps> = ({
  visible,
  onClose,
  onSuccess,
  userId,
}) => {
  const [currentStep, setCurrentStep] = useState<VerificationStep>('age_input');
  const [declaredAge, setDeclaredAge] = useState('');
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationResult, setVerificationResult] = useState<LoginAgeVerificationResult | null>(null);
  const [showAccountCodeModal, setShowAccountCodeModal] = useState(false);
  const [showBanScreen, setShowBanScreen] = useState(false);

  useEffect(() => {
    if (visible) {
      setCurrentStep('age_input');
      setDeclaredAge('');
      setBirthDate(null);
      setError('');
      setVerificationResult(null);
    }
  }, [visible]);

  const handleAgeSubmit = async () => {
    if (!declaredAge.trim()) {
      setError('Please enter your age');
      return;
    }

    const age = parseInt(declaredAge);
    if (isNaN(age) || age < 13 || age > 120) {
      setError('Please enter a valid age between 13 and 120');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Calculate birth date from age
      const today = new Date();
      const calculatedBirthDate = new Date(today.getFullYear() - age, today.getMonth(), today.getDate());
      setBirthDate(calculatedBirthDate);

      const result = await AgeVerificationLoginService.getInstance().checkLoginAgeVerification(
        userId,
        age,
        calculatedBirthDate
      );

      setVerificationResult(result);

      if (result.success) {
        // Verification successful
        onSuccess(result.ageVerificationData);
        onClose();
      } else if (result.requiresAccountCode) {
        // Under 18 - requires account code
        setCurrentStep('account_code');
        setShowAccountCodeModal(true);
      } else if (result.suspiciousAgeDetected) {
        // Suspicious age detected
        setCurrentStep('suspicious_age');
        setShowBanScreen(true);
      } else {
        // Other verification required
        setError(result.error || 'Age verification required');
      }
    } catch (error) {
      console.error('Error processing age verification:', error);
      setError('An error occurred during age verification');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccountCodeSuccess = (link: any) => {
    setShowAccountCodeModal(false);
    // Account code verification successful, proceed with login
    if (verificationResult?.ageVerificationData) {
      onSuccess(verificationResult.ageVerificationData);
      onClose();
    }
  };

  const handleBanScreenConfirmAge = async (confirmedBirthDate: Date) => {
    setShowBanScreen(false);
    setIsLoading(true);

    try {
      const result = await AgeVerificationLoginService.getInstance().handleSuspiciousAgeVerification(
        userId,
        confirmedBirthDate
      );

      if (result.success) {
        onSuccess(result.ageVerificationData);
        onClose();
      } else {
        setError(result.error || 'Age verification failed');
        setCurrentStep('age_input');
      }
    } catch (error) {
      console.error('Error handling suspicious age verification:', error);
      setError('Age verification failed');
      setCurrentStep('age_input');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBanScreenContactSupport = () => {
    setShowBanScreen(false);
    Alert.alert(
      'Contact Support',
      'Our AI support assistant Claude can help you resolve age verification issues. This feature will be available soon.',
      [{ text: 'OK' }]
    );
  };

  const handleBanScreenDismiss = () => {
    setShowBanScreen(false);
    setCurrentStep('age_input');
  };

  const renderAgeInputStep = () => (
    <View style={styles.stepContent}>
      <View style={styles.iconContainer}>
        <Ionicons name="calendar" size={64} color="#3154A5" />
      </View>

      <Text style={styles.title}>Age Verification Required</Text>
      <Text style={styles.description}>
        To ensure a safe and compliant platform, we need to verify your age.
      </Text>

      <View style={styles.ageInfo}>
        <View style={styles.ageInfoItem}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
          <Text style={styles.ageInfoText}>
            Age verification helps protect minors and ensure platform safety
          </Text>
        </View>
        <View style={styles.ageInfoItem}>
          <Ionicons name="people" size={20} color="#8B5CF6" />
          <Text style={styles.ageInfoText}>
            Users under 18 require parent/teacher verification
          </Text>
        </View>
        <View style={styles.ageInfoItem}>
          <Ionicons name="lock-closed" size={20} color="#F59E0B" />
          <Text style={styles.ageInfoText}>
            Your age information is kept secure and private
          </Text>
        </View>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>What is your age?</Text>
        <TextInput
          style={styles.input}
          value={declaredAge}
          onChangeText={(text) => {
            setDeclaredAge(text.replace(/[^0-9]/g, ''));
            setError('');
          }}
          placeholder="Enter your age"
          placeholderTextColor="#9CA3AF"
          keyboardType="numeric"
          maxLength={3}
          editable={!isLoading}
        />
        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={16} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.ageRequirements}>
        <Text style={styles.ageRequirementsTitle}>Age Requirements:</Text>
        <Text style={styles.ageRequirementsText}>
          • Minimum age: 13 years old{'\n'}
          • Under 18: Parent/teacher verification required{'\n'}
          • 18+: Full access with age verification{'\n'}
          • 21+: Independent access to all features
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.continueButton,
          (!declaredAge.trim() || isLoading) && styles.continueButtonDisabled
        ]}
        onPress={handleAgeSubmit}
        disabled={!declaredAge.trim() || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.continueButtonText}>Continue</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <>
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
            <Text style={styles.headerTitle}>Age Verification</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Content */}
          <ScrollView style={styles.content}>
            {currentStep === 'age_input' && renderAgeInputStep()}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Account Code Verification Modal */}
      <AccountCodeVerificationModal
        visible={showAccountCodeModal}
        onClose={() => setShowAccountCodeModal(false)}
        onSuccess={handleAccountCodeSuccess}
        childAge={parseInt(declaredAge) || 0}
        childId={userId}
      />

      {/* Age Verification Ban Screen */}
      <AgeVerificationBanScreen
        visible={showBanScreen}
        suspiciousFlags={verificationResult?.suspiciousFlags || []}
        confidence={verificationResult?.confidence || 0}
        onConfirmAge={handleBanScreenConfirmAge}
        onContactSupport={handleBanScreenContactSupport}
        onDismiss={handleBanScreenDismiss}
      />
    </>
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
  },
  stepContent: {
    padding: 24,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  ageInfo: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#3154A5',
  },
  ageInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  ageInfoText: {
    fontSize: 14,
    color: '#1E40AF',
    marginLeft: 8,
    flex: 1,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: '#F9FAFB',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#EF4444',
    marginLeft: 4,
  },
  ageRequirements: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  ageRequirementsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  ageRequirementsText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  continueButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default AgeVerificationLoginModal;
