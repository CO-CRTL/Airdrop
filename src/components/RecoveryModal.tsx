import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface RecoveryModalProps {
  visible: boolean;
  onClose: () => void;
  onRecoverySuccess?: (method: string, data: any) => void;
}

type RecoveryMethod = 'email' | 'number' | 'seed' | 'create' | 'google' | 'discord';

const RecoveryModal: React.FC<RecoveryModalProps> = ({
  visible,
  onClose,
  onRecoverySuccess,
}) => {
  const { theme } = useTheme();
  const [selectedMethod, setSelectedMethod] = useState<RecoveryMethod | null>(null);
  const [step, setStep] = useState<'method' | 'input' | 'verification' | 'password' | 'complete'>('method');
  
  // Form states
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [seedPhrase, setSeedPhrase] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [spendingPassword, setSpendingPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordType, setPasswordType] = useState<'pin' | 'password'>('pin');
  const [isLoading, setIsLoading] = useState(false);

  const recoveryMethods = [
    {
      id: 'google' as RecoveryMethod,
      title: 'Google',
      subtitle: 'Sign in with Google account',
      icon: 'logo-google',
      color: '#4285F4',
      category: 'OAuth',
    },
    {
      id: 'discord' as RecoveryMethod,
      title: 'Discord',
      subtitle: 'Sign in with Discord account',
      icon: 'logo-discord',
      color: '#5865F2',
      category: 'OAuth',
    },
    {
      id: 'email' as RecoveryMethod,
      title: 'Email',
      subtitle: '6-digit code → seed phrase',
      icon: 'mail',
      color: '#10B981',
      category: 'Traditional',
    },
    {
      id: 'number' as RecoveryMethod,
      title: 'Number',
      subtitle: '6-digit code + password/pin',
      icon: 'call',
      color: '#F59E0B',
      category: 'Traditional',
    },
    {
      id: 'seed' as RecoveryMethod,
      title: 'Seed Phrase',
      subtitle: 'Import existing Cardano wallet',
      icon: 'key',
      color: '#8B5CF6',
      category: 'Crypto',
    },
    {
      id: 'create' as RecoveryMethod,
      title: 'Create Wallet',
      subtitle: 'Generate new wallet + password/pin',
      icon: 'add-circle',
      color: '#EF4444',
      category: 'Crypto',
    },
  ];

  const resetForm = () => {
    setSelectedMethod(null);
    setStep('method');
    setEmail('');
    setPhoneNumber('');
    setSeedPhrase('');
    setVerificationCode('');
    setSpendingPassword('');
    setConfirmPassword('');
    setPasswordType('pin');
    setIsLoading(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleMethodSelect = (method: RecoveryMethod) => {
    setSelectedMethod(method);
    if (method === 'google' || method === 'discord') {
      handleOAuthRecovery(method);
    } else {
      setStep('input');
    }
  };

  const handleOAuthRecovery = async (method: RecoveryMethod) => {
    setIsLoading(true);
    try {
      // Simulate OAuth recovery
      await new Promise(resolve => setTimeout(resolve, 2000));
      Alert.alert('Success', `${method} recovery completed!`);
      onRecoverySuccess?.(method, {});
      handleClose();
    } catch (error) {
      Alert.alert('Error', `Failed to recover with ${method}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailRecovery = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setIsLoading(true);
    try {
      // Simulate sending verification code
      await new Promise(resolve => setTimeout(resolve, 1500));
      setStep('verification');
      Alert.alert('Code Sent', 'A 6-digit verification code has been sent to your email');
    } catch (error) {
      Alert.alert('Error', 'Failed to send verification code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNumberRecovery = async () => {
    if (!phoneNumber) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    setIsLoading(true);
    try {
      // Simulate sending SMS code
      await new Promise(resolve => setTimeout(resolve, 1500));
      setStep('verification');
      Alert.alert('Code Sent', 'A 6-digit verification code has been sent to your phone');
    } catch (error) {
      Alert.alert('Error', 'Failed to send verification code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerificationCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit code');
      return;
    }

    setIsLoading(true);
    try {
      // Simulate verification
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (selectedMethod === 'email') {
        // Email recovery shows seed phrase directly
        setStep('complete');
        Alert.alert('Recovery Complete', 'Your seed phrase has been retrieved successfully!');
      } else {
        // Number recovery requires password setup
        setStep('password');
      }
    } catch (error) {
      Alert.alert('Error', 'Invalid verification code');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSetup = async () => {
    if (!spendingPassword) {
      Alert.alert('Error', 'Please enter a spending password');
      return;
    }

    if (spendingPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (passwordType === 'pin' && spendingPassword.length !== 6) {
      Alert.alert('Error', 'PIN must be exactly 6 digits');
      return;
    }

    if (passwordType === 'password' && spendingPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }

    setIsLoading(true);
    try {
      // Simulate password setup
      await new Promise(resolve => setTimeout(resolve, 1000));
      setStep('complete');
      Alert.alert('Recovery Complete', 'Your account has been recovered successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to setup spending password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeedImport = async () => {
    if (!seedPhrase.trim()) {
      Alert.alert('Error', 'Please enter your seed phrase');
      return;
    }

    const words = seedPhrase.trim().split(/\s+/);
    if (words.length !== 15 && words.length !== 24) {
      Alert.alert('Error', 'Seed phrase must be 15 or 24 words');
      return;
    }

    setIsLoading(true);
    try {
      // Simulate seed phrase validation
      await new Promise(resolve => setTimeout(resolve, 1500));
      setStep('password');
      Alert.alert('Seed Valid', 'Seed phrase validated successfully! Now set up your spending password.');
    } catch (error) {
      Alert.alert('Error', 'Invalid seed phrase');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateWallet = async () => {
    setIsLoading(true);
    try {
      // Simulate wallet creation
      await new Promise(resolve => setTimeout(resolve, 2000));
      setStep('password');
      Alert.alert('Wallet Created', 'New wallet created! Now set up your spending password.');
    } catch (error) {
      Alert.alert('Error', 'Failed to create wallet');
    } finally {
      setIsLoading(false);
    }
  };

  const renderMethodSelection = () => (
    <View style={styles.content}>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Choose Recovery Method
      </Text>
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Select how you'd like to recover your account
      </Text>

      <ScrollView style={styles.methodsList}>
        {['OAuth', 'Traditional', 'Crypto'].map((category) => (
          <View key={category} style={styles.categorySection}>
            <Text style={[styles.categoryTitle, { color: theme.colors.text }]}>
              {category}
            </Text>
            {recoveryMethods
              .filter(method => method.category === category)
              .map((method) => (
                <TouchableOpacity
                  key={method.id}
                  style={[styles.methodCard, { backgroundColor: theme.colors.surface }]}
                  onPress={() => handleMethodSelect(method.id)}
                >
                  <View style={styles.methodIcon}>
                    <Ionicons name={method.icon as any} size={24} color={method.color} />
                  </View>
                  <View style={styles.methodInfo}>
                    <Text style={[styles.methodTitle, { color: theme.colors.text }]}>
                      {method.title}
                    </Text>
                    <Text style={[styles.methodSubtitle, { color: theme.colors.textSecondary }]}>
                      {method.subtitle}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );

  const renderInputStep = () => {
    const method = recoveryMethods.find(m => m.id === selectedMethod);
    return (
      <View style={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setStep('method')} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {method?.title} Recovery
          </Text>
          <View style={styles.headerRight} />
        </View>

        {selectedMethod === 'email' && (
          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
              Email Address
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              placeholder="Enter your email address"
              placeholderTextColor={theme.colors.textSecondary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Text style={[styles.inputDescription, { color: theme.colors.textSecondary }]}>
              We'll send a 6-digit code to verify your identity and retrieve your seed phrase
            </Text>
          </View>
        )}

        {selectedMethod === 'number' && (
          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
              Phone Number
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              placeholder="Enter your phone number"
              placeholderTextColor={theme.colors.textSecondary}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
            />
            <Text style={[styles.inputDescription, { color: theme.colors.textSecondary }]}>
              We'll send a 6-digit code via SMS to verify your identity
            </Text>
          </View>
        )}

        {selectedMethod === 'seed' && (
          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
              Seed Phrase
            </Text>
            <TextInput
              style={[styles.seedInput, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              placeholder="Enter your 15 or 24 word seed phrase"
              placeholderTextColor={theme.colors.textSecondary}
              value={seedPhrase}
              onChangeText={setSeedPhrase}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <Text style={[styles.inputDescription, { color: theme.colors.textSecondary }]}>
              Import your existing Cardano wallet (15 or 24 words supported)
            </Text>
          </View>
        )}

        {selectedMethod === 'create' && (
          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
              Create New Wallet
            </Text>
            <Text style={[styles.inputDescription, { color: theme.colors.textSecondary }]}>
              This will generate a new Cardano wallet with a 24-word seed phrase. Make sure to save it securely!
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.continueButton, isLoading && styles.disabledButton]}
          onPress={() => {
            if (selectedMethod === 'email') handleEmailRecovery();
            else if (selectedMethod === 'number') handleNumberRecovery();
            else if (selectedMethod === 'seed') handleSeedImport();
            else if (selectedMethod === 'create') handleCreateWallet();
          }}
          disabled={isLoading}
        >
          <Text style={styles.continueButtonText}>
            {isLoading ? 'Processing...' : 'Continue'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderVerificationStep = () => (
    <View style={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setStep('input')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Verification Code
        </Text>
        <View style={styles.headerRight} />
      </View>

      <View style={styles.inputSection}>
        <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
          Enter 6-Digit Code
        </Text>
        <TextInput
          style={[styles.codeInput, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
          placeholder="000000"
          placeholderTextColor={theme.colors.textSecondary}
          value={verificationCode}
          onChangeText={setVerificationCode}
          keyboardType="number-pad"
          maxLength={6}
        />
        <Text style={[styles.inputDescription, { color: theme.colors.textSecondary }]}>
          Enter the 6-digit code sent to your {selectedMethod === 'email' ? 'email' : 'phone'}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.continueButton, isLoading && styles.disabledButton]}
        onPress={handleVerificationCode}
        disabled={isLoading}
      >
        <Text style={styles.continueButtonText}>
          {isLoading ? 'Verifying...' : 'Verify Code'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderPasswordStep = () => (
    <View style={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setStep('verification')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Spending Password
        </Text>
        <View style={styles.headerRight} />
      </View>

      <View style={styles.inputSection}>
        <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
          Choose Password Type
        </Text>
        <View style={styles.passwordTypeSelector}>
          <TouchableOpacity
            style={[styles.passwordTypeButton, passwordType === 'pin' && styles.activePasswordType]}
            onPress={() => setPasswordType('pin')}
          >
            <Text style={[styles.passwordTypeText, passwordType === 'pin' && styles.activePasswordTypeText]}>
              PIN (6 digits)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.passwordTypeButton, passwordType === 'password' && styles.activePasswordType]}
            onPress={() => setPasswordType('password')}
          >
            <Text style={[styles.passwordTypeText, passwordType === 'password' && styles.activePasswordTypeText]}>
              Password (8+ chars)
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
          {passwordType === 'pin' ? 'PIN' : 'Password'}
        </Text>
        <TextInput
          style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
          placeholder={passwordType === 'pin' ? 'Enter 6-digit PIN' : 'Enter password (8+ characters)'}
          placeholderTextColor={theme.colors.textSecondary}
          value={spendingPassword}
          onChangeText={setSpendingPassword}
          secureTextEntry
          keyboardType={passwordType === 'pin' ? 'number-pad' : 'default'}
          maxLength={passwordType === 'pin' ? 6 : undefined}
        />

        <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
          Confirm {passwordType === 'pin' ? 'PIN' : 'Password'}
        </Text>
        <TextInput
          style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
          placeholder={`Confirm ${passwordType === 'pin' ? 'PIN' : 'password'}`}
          placeholderTextColor={theme.colors.textSecondary}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          keyboardType={passwordType === 'pin' ? 'number-pad' : 'default'}
          maxLength={passwordType === 'pin' ? 6 : undefined}
        />

        <Text style={[styles.inputDescription, { color: theme.colors.textSecondary }]}>
          This password will be used to authorize transactions and access your wallet
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.continueButton, isLoading && styles.disabledButton]}
        onPress={handlePasswordSetup}
        disabled={isLoading}
      >
        <Text style={styles.continueButtonText}>
          {isLoading ? 'Setting up...' : 'Complete Recovery'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderCompleteStep = () => (
    <View style={styles.content}>
      <View style={styles.completeSection}>
        <Ionicons name="checkmark-circle" size={64} color="#10B981" />
        <Text style={[styles.completeTitle, { color: theme.colors.text }]}>
          Recovery Complete!
        </Text>
        <Text style={[styles.completeDescription, { color: theme.colors.textSecondary }]}>
          Your account has been successfully recovered using {selectedMethod} method.
        </Text>
        
        {selectedMethod === 'email' && (
          <View style={[styles.seedPhraseDisplay, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.seedPhraseTitle, { color: theme.colors.text }]}>
              Your Seed Phrase
            </Text>
            <Text style={[styles.seedPhraseText, { color: theme.colors.text }]}>
              abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about
            </Text>
            <Text style={[styles.seedPhraseWarning, { color: '#EF4444' }]}>
              ⚠️ Save this seed phrase securely! Anyone with access to it can control your wallet.
            </Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={styles.continueButton}
        onPress={handleClose}
      >
        <Text style={styles.continueButtonText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContent}
        >
          {step === 'method' && renderMethodSelection()}
          {step === 'input' && renderInputStep()}
          {step === 'verification' && renderVerificationStep()}
          {step === 'password' && renderPasswordStep()}
          {step === 'complete' && renderCompleteStep()}
        </KeyboardAvoidingView>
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
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 0,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  headerRight: {
    width: 40,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  methodsList: {
    flex: 1,
  },
  categorySection: {
    marginBottom: 24,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#374151',
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  methodIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  methodInfo: {
    flex: 1,
  },
  methodTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  methodSubtitle: {
    fontSize: 14,
  },
  inputSection: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 8,
  },
  seedInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 8,
    height: 100,
  },
  codeInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: 8,
    marginBottom: 8,
  },
  inputDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  passwordTypeSelector: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
  },
  passwordTypeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  activePasswordType: {
    backgroundColor: '#3154A5',
  },
  passwordTypeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activePasswordTypeText: {
    color: '#FFFFFF',
  },
  continueButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#9CA3AF',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  completeSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  completeTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  completeDescription: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  seedPhraseDisplay: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: 16,
  },
  seedPhraseTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  seedPhraseText: {
    fontSize: 14,
    fontFamily: 'monospace',
    lineHeight: 20,
    marginBottom: 12,
  },
  seedPhraseWarning: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default RecoveryModal;

