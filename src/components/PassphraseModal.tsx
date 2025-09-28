import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import KeyEncryptionService from '../services/KeyEncryptionService';

interface PassphraseModalProps {
  visible: boolean;
  onConfirm: (passphrase: string) => void;
  onCancel: () => void;
  title?: string;
  description?: string;
  isRecovery?: boolean;
}

const PassphraseModal: React.FC<PassphraseModalProps> = ({
  visible,
  onConfirm,
  onCancel,
  title = 'Create Wallet Passphrase',
  description = 'Create a strong passphrase to encrypt your wallet. This passphrase will be required to access your wallet.',
  isRecovery = false
}) => {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [showConfirmPassphrase, setShowConfirmPassphrase] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  const encryptionService = KeyEncryptionService.getInstance();

  const handleConfirm = async () => {
    if (isValidating) return;

    setIsValidating(true);

    try {
      // Validate passphrase strength
      const validation = encryptionService.validatePassphraseStrength(passphrase);
      
      if (!validation.isValid) {
        Alert.alert(
          'Weak Passphrase',
          `Please improve your passphrase:\n\n${validation.feedback.join('\n')}`,
          [{ text: 'OK' }]
        );
        setIsValidating(false);
        return;
      }

      // For new wallets, confirm passphrase
      if (!isRecovery && passphrase !== confirmPassphrase) {
        Alert.alert(
          'Passphrase Mismatch',
          'The passphrases do not match. Please try again.',
          [{ text: 'OK' }]
        );
        setIsValidating(false);
        return;
      }

      onConfirm(passphrase);
      handleCancel();
    } catch (error) {
      console.error('Error validating passphrase:', error);
      Alert.alert('Error', 'Failed to validate passphrase. Please try again.');
    } finally {
      setIsValidating(false);
    }
  };

  const handleCancel = () => {
    setPassphrase('');
    setConfirmPassphrase('');
    setShowPassphrase(false);
    setShowConfirmPassphrase(false);
    setIsValidating(false);
    onCancel();
  };

  const getPassphraseStrength = (passphrase: string) => {
    const validation = encryptionService.validatePassphraseStrength(passphrase);
    return {
      score: validation.score,
      color: validation.score >= 4 ? '#10B981' : validation.score >= 2 ? '#F59E0B' : '#EF4444',
      text: validation.score >= 4 ? 'Strong' : validation.score >= 2 ? 'Medium' : 'Weak'
    };
  };

  const strength = getPassphraseStrength(passphrase);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.container}>
            <View style={styles.header}>
              <Text style={styles.title}>{title}</Text>
              <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.description}>{description}</Text>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Passphrase</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.textInput}
                  value={passphrase}
                  onChangeText={setPassphrase}
                  placeholder="Enter a strong passphrase"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!showPassphrase}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassphrase(!showPassphrase)}
                >
                  <Ionicons
                    name={showPassphrase ? 'eye-off' : 'eye'}
                    size={20}
                    color="#6B7280"
                  />
                </TouchableOpacity>
              </View>
              
              {passphrase.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBar}>
                    <View
                      style={[
                        styles.strengthFill,
                        {
                          width: `${(strength.score / 6) * 100}%`,
                          backgroundColor: strength.color
                        }
                      ]}
                    />
                  </View>
                  <Text style={[styles.strengthText, { color: strength.color }]}>
                    {strength.text}
                  </Text>
                </View>
              )}
            </View>

            {!isRecovery && (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Confirm Passphrase</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={styles.textInput}
                    value={confirmPassphrase}
                    onChangeText={setConfirmPassphrase}
                    placeholder="Confirm your passphrase"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showConfirmPassphrase}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowConfirmPassphrase(!showConfirmPassphrase)}
                  >
                    <Ionicons
                      name={showConfirmPassphrase ? 'eye-off' : 'eye'}
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={styles.securityTips}>
              <Text style={styles.tipsTitle}>Security Tips:</Text>
              <Text style={styles.tipText}>• Use at least 8 characters</Text>
              <Text style={styles.tipText}>• Include uppercase and lowercase letters</Text>
              <Text style={styles.tipText}>• Add numbers and special characters</Text>
              <Text style={styles.tipText}>• Avoid common words or personal info</Text>
              <Text style={styles.tipText}>• Store your passphrase securely</Text>
            </View>

            <View style={styles.buttons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCancel}
                disabled={isValidating}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  (!passphrase || (!isRecovery && passphrase !== confirmPassphrase) || isValidating) && styles.confirmButtonDisabled
                ]}
                onPress={handleConfirm}
                disabled={!passphrase || (!isRecovery && passphrase !== confirmPassphrase) || isValidating}
              >
                <Text style={styles.confirmButtonText}>
                  {isValidating ? 'Validating...' : 'Confirm'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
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
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333333',
  },
  eyeButton: {
    padding: 12,
  },
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginRight: 8,
  },
  strengthFill: {
    height: '100%',
    borderRadius: 2,
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '600',
  },
  securityTips: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PassphraseModal;
