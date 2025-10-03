import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PinInputModalProps {
  visible: boolean;
  onClose: () => void;
  onPinSet: (pin: string) => void;
  onPinVerify: (pin: string) => Promise<boolean>;
  mode: 'set' | 'verify';
  title?: string;
  subtitle?: string;
}

const PinInputModal: React.FC<PinInputModalProps> = ({
  visible,
  onClose,
  onPinSet,
  onPinVerify,
  mode,
  title = mode === 'set' ? 'Set Your Magic Password' : 'Enter Your Magic Password',
  subtitle = mode === 'set' 
    ? 'Create a 4-digit PIN to secure your OAuth wallet transactions'
    : 'Enter your 4-digit PIN to continue'
}) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  
  const inputRefs = useRef<React.ElementRef<typeof TextInput>[]>([]);
  const confirmInputRefs = useRef<React.ElementRef<typeof TextInput>[]>([]);

  useEffect(() => {
    if (visible) {
      setPin('');
      setConfirmPin('');
      setError('');
      setIsLoading(false);
    }
  }, [visible, mode]);

  const handlePinChange = (value: string, index: number, isConfirm = false) => {
    const newPin = isConfirm ? confirmPin : pin;
    const updatedPin = newPin.split('');
    updatedPin[index] = value;
    const newPinString = updatedPin.join('');

    if (isConfirm) {
      setConfirmPin(newPinString);
    } else {
      setPin(newPinString);
    }

    // Auto-focus next input
    if (value && index < 3) {
      const nextRef = isConfirm ? confirmInputRefs.current[index + 1] : inputRefs.current[index + 1];
      (nextRef as any)?.focus();
    }

    // Auto-submit when PIN is complete
    if (newPinString.length === 4) {
      if (mode === 'set') {
        // Wait for confirm PIN
        return;
      } else {
        handleSubmit(newPinString);
      }
    }
  };

  const handleKeyPress = (key: string, index: number, isConfirm = false) => {
    if (key === 'Backspace') {
      const currentPin = isConfirm ? confirmPin : pin;
      if (currentPin[index]) {
        // Clear current digit
        const updatedPin = currentPin.split('');
        updatedPin[index] = '';
        const newPinString = updatedPin.join('');
        
        if (isConfirm) {
          setConfirmPin(newPinString);
        } else {
          setPin(newPinString);
        }
      } else if (index > 0) {
        // Move to previous input
        const prevRef = isConfirm ? confirmInputRefs.current[index - 1] : inputRefs.current[index - 1];
        (prevRef as any)?.focus();
      }
    }
  };

  const handleSubmit = async (pinToSubmit?: string) => {
    const pinToUse = pinToSubmit || pin;
    
    if (pinToUse.length !== 4) {
      setError('Please enter a complete 4-digit PIN');
      return;
    }

    if (mode === 'set') {
      if (pinToUse !== confirmPin) {
        setError('PINs do not match. Please try again.');
        return;
      }
    }

    setIsLoading(true);
    setError('');

    try {
      if (mode === 'set') {
        onPinSet(pinToUse);
      } else {
        const isValid = await onPinVerify(pinToUse);
        if (!isValid) {
          setError('Incorrect PIN. Please try again.');
          setPin('');
          inputRefs.current[0]?.focus();
        }
      }
    } catch (error) {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderPinInput = (isConfirm = false) => {
    const currentPin = isConfirm ? confirmPin : pin;
    const refs = isConfirm ? confirmInputRefs : inputRefs;
    const label = isConfirm ? 'Confirm PIN' : 'Enter PIN';

    return (
      <View style={styles.pinContainer}>
        <Text style={styles.pinLabel}>{label}</Text>
        <View style={styles.pinInputs}>
          {[0, 1, 2, 3].map((index) => (
            <TextInput
              key={index}
              ref={(ref) => {
                if (ref) (refs.current as any)[index] = ref;
              }}
              style={[
                styles.pinInput,
                currentPin[index] && styles.pinInputFilled,
                error && styles.pinInputError
              ]}
              value={currentPin[index] || ''}
              onChangeText={(value) => handlePinChange(value, index, isConfirm)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index, isConfirm)}
              keyboardType="numeric"
              maxLength={1}
              secureTextEntry={!showPin}
              selectTextOnFocus
              editable={!isLoading}
            />
          ))}
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} disabled={isLoading}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.subtitle}>{subtitle}</Text>

            {renderPinInput()}

            {mode === 'set' && (
              <>
                <View style={styles.divider} />
                {renderPinInput(true)}
              </>
            )}

            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.showPinButton}
                onPress={() => setShowPin(!showPin)}
                disabled={isLoading}
              >
                <Ionicons 
                  name={showPin ? "eye-off" : "eye"} 
                  size={20} 
                  color="#6B7280" 
                />
                <Text style={styles.showPinText}>
                  {showPin ? 'Hide' : 'Show'} PIN
                </Text>
              </TouchableOpacity>

              {mode === 'set' && pin.length === 4 && confirmPin.length === 4 && (
                <TouchableOpacity
                  style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                  onPress={() => handleSubmit()}
                  disabled={isLoading}
                >
                  <Text style={styles.submitButtonText}>
                    {isLoading ? 'Setting PIN...' : 'Set Magic Password'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.securityNote}>
              <Ionicons name="shield-checkmark" size={16} color="#10B981" />
              <Text style={styles.securityText}>
                Your PIN is encrypted and stored securely on your device
              </Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    padding: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  pinContainer: {
    marginBottom: 16,
  },
  pinLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
    textAlign: 'center',
  },
  pinInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  pinInput: {
    width: 45,
    height: 45,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: '#F9FAFB',
  },
  pinInputFilled: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  pinInputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  actions: {
    alignItems: 'center',
    marginBottom: 16,
  },
  showPinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  showPinText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
  },
  submitButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 160,
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  securityText: {
    fontSize: 12,
    color: '#166534',
    marginLeft: 6,
    textAlign: 'center',
  },
});

export default PinInputModal;
