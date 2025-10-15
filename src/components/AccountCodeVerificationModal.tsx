import React, { useState } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AccountCodeService from '../services/AccountCodeService';

interface AccountCodeVerificationModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (link: any) => void;
  childAge: number;
  childId: string;
}

const AccountCodeVerificationModal: React.FC<AccountCodeVerificationModalProps> = ({
  visible,
  onClose,
  onSuccess,
  childAge,
  childId,
}) => {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerifyCode = async () => {
    if (!code.trim()) {
      setError('Please enter an account code');
      return;
    }

    if (code.length < 6) {
      setError('Account code must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await AccountCodeService.getInstance().verifyAndLinkAccount(
        code.toUpperCase(),
        childId,
        childAge
      );

      if (result.success && result.link) {
        Alert.alert(
          'Success',
          'Account code verified successfully! You can now access the platform.',
          [
            {
              text: 'Continue',
              onPress: () => {
                onSuccess(result.link);
                setCode('');
                onClose();
              },
            },
          ]
        );
      } else {
        setError(result.error || 'Failed to verify account code');
      }
    } catch (error) {
      console.error('Error verifying account code:', error);
      setError('An error occurred while verifying the code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setCode('');
    setError('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Account Verification</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="shield-checkmark" size={64} color="#3154A5" />
          </View>

          <Text style={styles.title}>
            Parent/Teacher Verification Required
          </Text>

          <Text style={styles.description}>
            {childAge < 18 
              ? `Since you're under 18, you need a verification code from a parent or teacher to access the platform.`
              : 'Please enter your account verification code to continue.'
            }
          </Text>

          {/* Age-specific information */}
          {childAge < 18 && (
            <View style={styles.ageInfo}>
              <View style={styles.ageInfoItem}>
                <Ionicons name="people" size={20} color="#10B981" />
                <Text style={styles.ageInfoText}>
                  Parent verification allows full access with restrictions
                </Text>
              </View>
              <View style={styles.ageInfoItem}>
                <Ionicons name="school" size={20} color="#8B5CF6" />
                <Text style={styles.ageInfoText}>
                  Teacher verification requires parent approval for withdrawals
                </Text>
              </View>
              <View style={styles.ageInfoItem}>
                <Ionicons name="time" size={20} color="#F59E0B" />
                <Text style={styles.ageInfoText}>
                  Timeout controls available (24h, 7 days)
                </Text>
              </View>
            </View>
          )}

          {/* Code Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Account Code</Text>
            <TextInput
              style={styles.input}
              value={code}
              onChangeText={(text) => {
                setCode(text.toUpperCase());
                setError('');
              }}
              placeholder="Enter verification code"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={12}
              editable={!isLoading}
            />
            {error ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color="#EF4444" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
          </View>

          {/* Instructions */}
          <View style={styles.instructions}>
            <Text style={styles.instructionsTitle}>How to get a code:</Text>
            <Text style={styles.instructionsText}>
              • Ask your parent or teacher to generate a code from their profile{'\n'}
              • Codes can be used multiple times and refreshed{'\n'}
              • Codes expire after 30 days for security{'\n'}
              • Contact support if you need help
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.verifyButton,
                (!code.trim() || isLoading) && styles.verifyButtonDisabled
              ]}
              onPress={handleVerifyCode}
              disabled={!code.trim() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.verifyButtonText}>Verify Code</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.supportButton}
              onPress={() => {
                Alert.alert(
                  'Contact Support',
                  'Our AI support assistant Claude can help you with account verification issues.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Contact Support',
                      onPress: () => {
                        // TODO: Open Claude AI support
                        Alert.alert('Support', 'Claude AI support will be available here');
                      },
                    },
                  ]
                );
              }}
            >
              <Ionicons name="chatbubble" size={20} color="#6B7280" />
              <Text style={styles.supportButtonText}>Get Help</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    letterSpacing: 2,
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
  instructions: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  actions: {
    gap: 12,
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  verifyButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  verifyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  supportButton: {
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
  supportButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
});

export default AccountCodeVerificationModal;
