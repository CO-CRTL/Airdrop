import React, { useState, useRef } from 'react';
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
import PinService from '../services/PinService';
import OAuthService from '../services/OAuthService';

interface PinResetModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  provider: 'google' | 'apple' | 'discord';
  providerId: string;
}

export default function PinResetModal({
  visible,
  onClose,
  onSuccess,
  provider,
  providerId,
}: PinResetModalProps) {
  const [currentPin, setCurrentPin] = useState(['', '', '', '']);
  const [newPin, setNewPin] = useState(['', '', '', '']);
  const [confirmPin, setConfirmPin] = useState(['', '', '', '']);
  const [step, setStep] = useState<'current' | 'new' | 'confirm'>('current');
  const [loading, setLoading] = useState(false);

  const currentInputRefs = useRef<React.ElementRef<typeof TextInput>[]>([]);
  const newInputRefs = useRef<React.ElementRef<typeof TextInput>[]>([]);
  const confirmInputRefs = useRef<React.ElementRef<typeof TextInput>[]>([]);

  const pinService = new PinService();
  const oauthService = new OAuthService();

  const resetForm = () => {
    setCurrentPin(['', '', '', '']);
    setNewPin(['', '', '', '']);
    setConfirmPin(['', '', '', '']);
    setStep('current');
    setLoading(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handlePinChange = (value: string, index: number, type: 'current' | 'new' | 'confirm') => {
    const pinArray = type === 'current' ? currentPin : type === 'new' ? newPin : confirmPin;
    const setPinArray = type === 'current' ? setCurrentPin : type === 'new' ? setNewPin : setConfirmPin;
    const refs = type === 'current' ? currentInputRefs : type === 'new' ? newInputRefs : confirmInputRefs;

    const newPinArray = [...pinArray];
    newPinArray[index] = value;
    setPinArray(newPinArray);

    // Auto-focus next input
    if (value && index < 3) {
      const nextRef = refs.current[index + 1];
      (nextRef as any)?.focus();
    }

    // Check if PIN is complete
    const pinString = newPinArray.join('');
    if (pinString.length === 4) {
      if (type === 'current') {
        verifyCurrentPin(pinString);
      } else if (type === 'new') {
        setStep('confirm');
        // Focus first confirm input
        setTimeout(() => {
          (confirmInputRefs.current[0] as any)?.focus();
        }, 100);
      } else if (type === 'confirm') {
        handleConfirmPin(pinString);
      }
    }
  };

  const verifyCurrentPin = async (pin: string) => {
    setLoading(true);
    try {
      const result = await oauthService.verifyPin(provider, providerId, pin);
      if (result.success) {
        setStep('new');
        // Focus first new PIN input
        setTimeout(() => {
          (newInputRefs.current[0] as any)?.focus();
        }, 100);
      } else {
        Alert.alert('Error', 'Current PIN is incorrect. Please try again.');
        setCurrentPin(['', '', '', '']);
        (currentInputRefs.current[0] as any)?.focus();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to verify current PIN. Please try again.');
      setCurrentPin(['', '', '', '']);
      (currentInputRefs.current[0] as any)?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPin = async (pin: string) => {
    const newPinString = newPin.join('');
    
    if (pin !== newPinString) {
      Alert.alert('Error', 'PINs do not match. Please try again.');
      setNewPin(['', '', '', '']);
      setConfirmPin(['', '', '', '']);
      setStep('new');
      setTimeout(() => {
        (newInputRefs.current[0] as any)?.focus();
      }, 100);
      return;
    }

    setLoading(true);
    try {
      const result = await oauthService.setPin(provider, providerId, pin);
      if (result.success) {
        Alert.alert('Success', 'PIN has been updated successfully!', [
          {
            text: 'OK',
            onPress: () => {
              handleClose();
              onSuccess();
            },
          },
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to update PIN. Please try again.');
        resetForm();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update PIN. Please try again.');
      resetForm();
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = ({ nativeEvent: { key } }: any, index: number, type: 'current' | 'new' | 'confirm') => {
    const pinArray = type === 'current' ? currentPin : type === 'new' ? newPin : confirmPin;
    const setPinArray = type === 'current' ? setCurrentPin : type === 'new' ? setNewPin : setConfirmPin;
    const refs = type === 'current' ? currentInputRefs : type === 'new' ? newInputRefs : confirmInputRefs;

    if (key === 'Backspace' && !pinArray[index] && index > 0) {
      const newPinArray = [...pinArray];
      newPinArray[index - 1] = '';
      setPinArray(newPinArray);
      const prevRef = refs.current[index - 1];
      (prevRef as any)?.focus();
    }
  };

  const renderPinInputs = (pinArray: string[], setPinArray: (pin: string[]) => void, refs: any, type: 'current' | 'new' | 'confirm') => (
    <View style={styles.pinInputs}>
      {[0, 1, 2, 3].map((index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            if (ref) (refs.current as any)[index] = ref;
          }}
          style={styles.pinInput}
          value={pinArray[index]}
          onChangeText={(value) => handlePinChange(value, index, type)}
          onKeyPress={(e) => handleKeyPress(e, index, type)}
          keyboardType="numeric"
          maxLength={1}
          secureTextEntry
          autoFocus={index === 0}
          editable={!loading}
        />
      ))}
    </View>
  );

  const getStepTitle = () => {
    switch (step) {
      case 'current':
        return 'Enter Current PIN';
      case 'new':
        return 'Enter New PIN';
      case 'confirm':
        return 'Confirm New PIN';
      default:
        return 'Reset PIN';
    }
  };

  const getStepDescription = () => {
    switch (step) {
      case 'current':
        return 'Please enter your current 4-digit PIN to continue';
      case 'new':
        return 'Enter a new 4-digit PIN for your wallet';
      case 'confirm':
        return 'Confirm your new 4-digit PIN';
      default:
        return '';
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <Text style={styles.title}>{getStepTitle()}</Text>
            <View style={styles.placeholder} />
          </View>

          <Text style={styles.description}>{getStepDescription()}</Text>

          {step === 'current' && renderPinInputs(currentPin, setCurrentPin, currentInputRefs, 'current')}
          {step === 'new' && renderPinInputs(newPin, setNewPin, newInputRefs, 'new')}
          {step === 'confirm' && renderPinInputs(confirmPin, setConfirmPin, confirmInputRefs, 'confirm')}

          {loading && (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Verifying...</Text>
            </View>
          )}

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={handleClose}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  closeButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
  },
  pinInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  pinInput: {
    width: 60,
    height: 60,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 12,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    backgroundColor: '#f9f9f9',
  },
  loadingContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  button: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 120,
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

