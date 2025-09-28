import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import InputField from './InputField';

interface EmailVerificationModalProps {
  visible: boolean;
  email: string;
  verificationId: string;
  onVerificationComplete: (success: boolean, user?: any) => void;
  onClose: () => void;
  onResendCode: () => void;
}

const EmailVerificationModal: React.FC<EmailVerificationModalProps> = ({
  visible,
  email,
  verificationId,
  onVerificationComplete,
  onClose,
  onResendCode
}) => {
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [error, setError] = useState('');

  const maxAttempts = 3;

  useEffect(() => {
    if (visible) {
      setVerificationCode('');
      setError('');
      setAttempts(0);
      startCountdown();
    }
  }, [visible]);

  const startCountdown = () => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleVerification = async () => {
    if (!verificationCode.trim()) {
      setError('Please enter the verification code');
      return;
    }

    if (verificationCode.length !== 6) {
      setError('Verification code must be 6 digits');
      return;
    }

    setIsVerifying(true);
    setError('');

    try {
      // In a real implementation, this would call the verification service
      // For now, we'll simulate the verification
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simulate verification result
      const isValid = verificationCode === '123456'; // Mock valid code
      
      if (isValid) {
        onVerificationComplete(true, { email, verificationId });
      } else {
        setAttempts(prev => prev + 1);
        if (attempts + 1 >= maxAttempts) {
          Alert.alert(
            'Too Many Attempts',
            'You have exceeded the maximum number of verification attempts. Please request a new code.',
            [{ text: 'OK', onPress: onClose }]
          );
        } else {
          setError(`Invalid verification code. ${maxAttempts - attempts - 1} attempts remaining.`);
        }
      }
    } catch (error) {
      setError('Verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (countdown > 0) return;

    setIsResending(true);
    setError('');

    try {
      await onResendCode();
      startCountdown();
      Alert.alert('Code Sent', 'A new verification code has been sent to your email.');
    } catch (error) {
      setError('Failed to resend code. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const formatEmail = (email: string) => {
    const [username, domain] = email.split('@');
    if (username.length > 3) {
      return `${username.substring(0, 3)}***@${domain}`;
    }
    return `***@${domain}`;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.title}>Verify Your Email</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="mail" size={64} color="#007AFF" />
          </View>

          <Text style={styles.description}>
            We've sent a 6-digit verification code to:
          </Text>
          
          <Text style={styles.email}>{formatEmail(email)}</Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.codeInput}
              value={verificationCode}
              onChangeText={setVerificationCode}
              placeholder="000000"
              keyboardType="number-pad"
              maxLength={6}
              textAlign="center"
              autoFocus
            />
          </View>

          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}

          <Button
            title={isVerifying ? 'Verifying...' : 'Verify Email'}
            onPress={handleVerification}
            disabled={isVerifying || !verificationCode.trim()}
            loading={isVerifying}
            style={styles.verifyButton}
          />

          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>
              Didn't receive the code?
            </Text>
            <TouchableOpacity
              onPress={handleResendCode}
              disabled={countdown > 0 || isResending}
              style={[
                styles.resendButton,
                (countdown > 0 || isResending) && styles.resendButtonDisabled
              ]}
            >
              {isResending ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <Text style={[
                  styles.resendButtonText,
                  (countdown > 0 || isResending) && styles.resendButtonTextDisabled
                ]}>
                  {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.helpContainer}>
            <Text style={styles.helpText}>
              Check your spam folder if you don't see the email.
            </Text>
            <Text style={styles.helpText}>
              The code will expire in 10 minutes.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  closeButton: {
    padding: 8,
    marginRight: 12
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333'
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
    alignItems: 'center'
  },
  iconContainer: {
    marginBottom: 30
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10
  },
  email: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 40
  },
  inputContainer: {
    marginBottom: 20
  },
  codeInput: {
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: 8,
    textAlign: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    minWidth: 200,
    backgroundColor: '#f9f9f9'
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20
  },
  verifyButton: {
    marginBottom: 30,
    minWidth: 200
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: 30
  },
  resendText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8
  },
  resendButton: {
    paddingVertical: 8,
    paddingHorizontal: 16
  },
  resendButtonDisabled: {
    opacity: 0.5
  },
  resendButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600'
  },
  resendButtonTextDisabled: {
    color: '#999'
  },
  helpContainer: {
    alignItems: 'center'
  },
  helpText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 4
  }
});

export default EmailVerificationModal;
