import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Linking,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import EnhancedAuthService from '../services/EnhancedAuthService';

interface TOTPSetupProps {
  onSuccess: () => void;
  onCancel: () => void;
}

const TOTPSetup: React.FC<TOTPSetupProps> = ({ onSuccess, onCancel }) => {
  const [step, setStep] = useState<'setup' | 'verify'>('setup');
  const [secret, setSecret] = useState<any>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    initializeTOTP();
  }, []);

  const initializeTOTP = async () => {
    setIsLoading(true);
    setError('');

    try {
      const result = await EnhancedAuthService.setupTOTP();
      
      if (result.success && result.secret) {
        setSecret(result.secret);
      } else {
        setError(result.error || 'Failed to initialize TOTP');
      }
    } catch (error) {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode.trim()) {
      setError('Please enter the verification code');
      return;
    }

    if (verificationCode.length !== 6) {
      setError('Verification code must be 6 digits');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await EnhancedAuthService.verifyTOTPSetup(verificationCode);
      
      if (result.success) {
        Alert.alert(
          'Success!',
          'Google Authenticator has been set up successfully. You can now use it for two-factor authentication.',
          [{ text: 'OK', onPress: onSuccess }]
        );
      } else {
        setError(result.error || 'Invalid verification code');
      }
    } catch (error) {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const openAuthenticatorApp = () => {
    const url = 'https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2';
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open the Google Authenticator app');
    });
  };

  const copySecretKey = () => {
    if (secret?.secretKey) {
      // In a real app, you would use Clipboard.setString(secret.secretKey)
      Alert.alert('Secret Key', secret.secretKey, [
        { text: 'Copy', onPress: () => console.log('Copied to clipboard') },
        { text: 'Close' }
      ]);
    }
  };

  if (step === 'setup' && secret) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Set up Google Authenticator</Text>
          <Text style={styles.subtitle}>
            Scan the QR code with your Google Authenticator app to enable two-factor authentication
          </Text>

          <View style={styles.qrContainer}>
            <QRCode
              value={secret.qrCodeUrl}
              size={200}
              backgroundColor="white"
              color="black"
            />
          </View>

          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>How to set up:</Text>
            <Text style={styles.instructionText}>
              1. Open Google Authenticator on your phone
            </Text>
            <Text style={styles.instructionText}>
              2. Tap the + button and select "Scan a QR code"
            </Text>
            <Text style={styles.instructionText}>
              3. Scan the QR code above
            </Text>
            <Text style={styles.instructionText}>
              4. Enter the 6-digit code from the app below
            </Text>
          </View>

          <TouchableOpacity style={styles.appButton} onPress={openAuthenticatorApp}>
            <Text style={styles.appButtonText}>Download Google Authenticator</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secretButton} onPress={copySecretKey}>
            <Text style={styles.secretButtonText}>View Secret Key</Text>
          </TouchableOpacity>

          <View style={styles.backupCodesContainer}>
            <Text style={styles.backupCodesTitle}>Backup Codes</Text>
            <Text style={styles.backupCodesText}>
              Save these codes in a safe place. You can use them to access your account if you lose your phone.
            </Text>
            <View style={styles.codesContainer}>
              {secret.backupCodes.map((code: string, index: number) => (
                <Text key={index} style={styles.backupCode}>
                  {code}
                </Text>
              ))}
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.continueButton}
              onPress={() => setStep('verify')}
            >
              <Text style={styles.continueButtonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Verify Setup</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code from your Google Authenticator app
        </Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Verification Code</Text>
          <TextInput
            style={styles.input}
            value={verificationCode}
            onChangeText={setVerificationCode}
            placeholder="000000"
            keyboardType="number-pad"
            maxLength={6}
            editable={!isLoading}
          />
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleVerifyCode}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Verify & Enable</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.backButton} onPress={() => setStep('setup')}>
          <Text style={styles.backButtonText}>← Back to QR Code</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: 30,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  instructionsContainer: {
    marginBottom: 20,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  instructionText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
    lineHeight: 22,
  },
  appButton: {
    backgroundColor: '#4285F4',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 15,
  },
  appButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secretButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  secretButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '500',
  },
  backupCodesContainer: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: 16,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  backupCodesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 8,
  },
  backupCodesText: {
    fontSize: 14,
    color: '#856404',
    marginBottom: 12,
    lineHeight: 20,
  },
  codesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  backupCode: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#856404',
    backgroundColor: '#fff',
    padding: 4,
    margin: 2,
    borderRadius: 4,
    minWidth: 60,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    alignItems: 'center',
  },
  backButtonText: {
    color: '#666',
    fontSize: 16,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 15,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginRight: 10,
  },
  cancelButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  continueButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginLeft: 10,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TOTPSetup;

