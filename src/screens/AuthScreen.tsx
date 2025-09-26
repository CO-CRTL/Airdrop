import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Button from '../components/Button';
import InputField from '../components/InputField';
import EmailVerificationModal from '../components/EmailVerificationModal';
import WalletBackupModal from '../components/WalletBackupModal';
import AuthHeader from '../components/AuthHeader';
import AuthenticationService, { AuthUser } from '../services/AuthenticationService';

type AuthMode = 'signin' | 'signup' | 'wallet' | 'oauth';
type AuthMethod = 'email' | 'wallet' | 'google' | 'apple';

const AuthScreen: React.FC = () => {
  const navigation = useNavigation();
  const authService = AuthenticationService.getInstance();
  
  // State management
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [authMethod, setAuthMethod] = useState<AuthMethod>('email');
  const [loading, setLoading] = useState(false);
  
  // Form data
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  
  // Modal states
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [showWalletBackup, setShowWalletBackup] = useState(false);
  const [verificationId, setVerificationId] = useState('');
  
  // Generated wallet data
  const [generatedWallet, setGeneratedWallet] = useState<{
    mnemonic: string;
    privateKey: string;
  } | null>(null);

  const availableAuthMethods = authService.getAvailableAuthMethods();

  const handleSignUp = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    if (!password.trim()) {
      Alert.alert('Error', 'Please enter a password');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.signUpWithEmail({
        method: 'email',
        email: email.trim(),
        password,
        username: username.trim() || undefined
      });

      if (result.success && result.verificationId) {
        setVerificationId(result.verificationId);
        setShowEmailVerification(true);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.signInWithEmail(email.trim(), password);
      
      if (result.success && result.user) {
        // Navigate to main app
        navigation.navigate('Main' as never);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleWalletSignIn = async () => {
    if (!walletAddress.trim()) {
      Alert.alert('Error', 'Please enter your wallet address');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.signInWithWallet(walletAddress.trim());
      
      if (result.success && result.user) {
        navigation.navigate('Main' as never);
      } else if (result.requiresWalletGeneration) {
        Alert.alert(
          'Wallet Not Found',
          'This wallet is not registered. Would you like to create an account with this wallet?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Create Account', onPress: () => setAuthMode('signup') }
          ]
        );
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to sign in with wallet. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailVerificationComplete = async (success: boolean, user?: any) => {
    setShowEmailVerification(false);
    
    if (success) {
      // Generate wallet for the user (no seed phrase shown)
      const walletResult = await authService.verifyEmailAndCompleteSignUp(
        verificationId,
        '123456', // Mock verification code
        email,
        password,
        username || undefined
      );

      if (walletResult.success && walletResult.user) {
        // Direct sign in - no wallet backup modal for managed wallets
        Alert.alert(
          'Account Created!',
          'Your account has been created and your wallet is ready to use. You can view your wallet address in settings.',
          [{ text: 'Continue', onPress: () => navigation.navigate('Main' as never) }]
        );
      } else {
        Alert.alert('Error', walletResult.message);
      }
    }
  };

  const handleWalletBackupComplete = () => {
    setShowWalletBackup(false);
    setGeneratedWallet(null);
    Alert.alert(
      'Account Created!',
      'Your account has been created and your wallet is ready to use. You can view your wallet address in settings.',
      [{ text: 'Continue', onPress: () => navigation.navigate('Main' as never) }]
    );
  };

  const handleResendCode = async () => {
    try {
      const result = await authService.resendVerificationCode(email);
      if (!result.success) {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to resend verification code');
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setAuthMethod('google');
    try {
      const result = await authService.signInWithOAuth('google');
      if (result.success && result.user) {
        navigation.navigate('Main' as never);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    setLoading(true);
    setAuthMethod('apple');
    try {
      const result = await authService.signInWithOAuth('apple');
      if (result.success && result.user) {
        navigation.navigate('Main' as never);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to sign in with Apple');
    } finally {
      setLoading(false);
    }
  };

  const renderAuthMethodSelector = () => (
    <View style={styles.methodContainer}>
      <Text style={styles.methodTitle}>Choose Sign In Method</Text>
      <View style={styles.methodGrid}>
        {availableAuthMethods.map((method) => (
          <TouchableOpacity
            key={method.id}
            style={[
              styles.methodCard,
              !method.enabled && styles.methodCardDisabled
            ]}
            onPress={() => {
              if (method.enabled) {
                setAuthMethod(method.id as AuthMethod);
                if (method.id === 'wallet') {
                  setAuthMode('wallet');
                } else if (method.id === 'google' || method.id === 'apple') {
                  setAuthMode('oauth');
                } else {
                  setAuthMode('signin');
                }
              }
            }}
            disabled={!method.enabled}
          >
            <Text style={styles.methodIcon}>{method.icon}</Text>
            <Text style={[
              styles.methodName,
              !method.enabled && styles.methodNameDisabled
            ]}>
              {method.name}
            </Text>
            <Text style={[
              styles.methodDescription,
              !method.enabled && styles.methodDescriptionDisabled
            ]}>
              {method.description}
            </Text>
            {!method.enabled && (
              <Text style={styles.comingSoonText}>Coming Soon</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderEmailForm = () => (
    <View style={styles.formContainer}>
      <Text style={styles.formTitle}>
        {authMode === 'signup' ? 'Create Account' : 'Sign In'}
      </Text>
      
      <InputField
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="Enter your email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {authMode === 'signup' && (
        <InputField
          label="Username (Optional)"
          value={username}
          onChangeText={setUsername}
          placeholder="Choose a username"
          autoCapitalize="none"
          autoCorrect={false}
        />
      )}

      <InputField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Enter your password"
        secureTextEntry
      />

      {authMode === 'signup' && (
        <InputField
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Confirm your password"
          secureTextEntry
        />
      )}

      <Button
        title={authMode === 'signup' ? 'Create Account' : 'Sign In'}
        onPress={authMode === 'signup' ? handleSignUp : handleSignIn}
        loading={loading}
        style={styles.submitButton}
      />

      <TouchableOpacity
        style={styles.switchModeButton}
        onPress={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
      >
        <Text style={styles.switchModeText}>
          {authMode === 'signin' 
            ? "Don't have an account? Sign up" 
            : "Already have an account? Sign in"
          }
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderWalletForm = () => (
    <View style={styles.formContainer}>
      <Text style={styles.formTitle}>Sign In with Wallet</Text>
      <Text style={styles.formDescription}>
        Enter your Cardano wallet address to sign in
      </Text>
      
      <InputField
        label="Wallet Address"
        value={walletAddress}
        onChangeText={setWalletAddress}
        placeholder="addr1..."
        multiline
        numberOfLines={3}
        style={styles.walletInput}
      />

      <Button
        title="Sign In with Wallet"
        onPress={handleWalletSignIn}
        loading={loading}
        style={styles.submitButton}
      />

      <TouchableOpacity
        style={styles.switchModeButton}
        onPress={() => setAuthMode('signin')}
      >
        <Text style={styles.switchModeText}>
          Sign in with email instead
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderOAuthForm = () => (
    <View style={styles.formContainer}>
      <Text style={styles.formTitle}>Sign In with {authMethod === 'google' ? 'Google' : 'Apple'}</Text>
      <Text style={styles.formDescription}>
        Continue with your {authMethod === 'google' ? 'Google' : 'Apple'} account to get started
      </Text>
      
      <View style={styles.oauthButtonsContainer}>
        <Button
          title="Continue with Google"
          onPress={handleGoogleSignIn}
          loading={loading && authMethod === 'google'}
          variant="outline"
          style={[styles.oauthButton, styles.googleButton]}
          icon="logo-google"
        />

        <Button
          title="Continue with Apple"
          onPress={handleAppleSignIn}
          loading={loading && authMethod === 'apple'}
          variant="outline"
          style={[styles.oauthButton, styles.appleButton]}
          icon="logo-apple"
        />
      </View>

      <TouchableOpacity
        style={styles.switchModeButton}
        onPress={() => setAuthMode('signin')}
      >
        <Text style={styles.switchModeText}>
          Sign in with email instead
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <AuthHeader />
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.header}>
            <Text style={styles.logo}>CO</Text>
            <Text style={styles.tagline}>Cardano Online</Text>
            <Text style={styles.subtitle}>
              Earn CO tokens for being human
            </Text>
          </View>

          {authMethod === 'email' ? renderEmailForm() : 
           authMethod === 'wallet' ? renderWalletForm() : 
           authMethod === 'google' || authMethod === 'apple' ? renderOAuthForm() :
           renderAuthMethodSelector()}

          {authMethod !== 'email' && authMethod !== 'wallet' && authMethod !== 'google' && authMethod !== 'apple' && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setAuthMethod('email')}
            >
              <Ionicons name="arrow-back" size={20} color="#007AFF" />
              <Text style={styles.backButtonText}>Back to Email Sign In</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        <EmailVerificationModal
          visible={showEmailVerification}
          email={email}
          verificationId={verificationId}
          onVerificationComplete={handleEmailVerificationComplete}
          onClose={() => setShowEmailVerification(false)}
          onResendCode={handleResendCode}
        />

        <WalletBackupModal
          visible={showWalletBackup}
          mnemonic={generatedWallet?.mnemonic || ''}
          privateKey={generatedWallet?.privateKey || ''}
          onBackupComplete={handleWalletBackupComplete}
          onClose={() => setShowWalletBackup(false)}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  keyboardContainer: {
    flex: 1
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 40
  },
  header: {
    alignItems: 'center',
    marginBottom: 40
  },
  logo: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 8
  },
  tagline: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center'
  },
  methodContainer: {
    marginBottom: 20
  },
  methodTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center'
  },
  methodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12
  },
  methodCard: {
    width: '48%',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center'
  },
  methodCardDisabled: {
    opacity: 0.5
  },
  methodIcon: {
    fontSize: 32,
    marginBottom: 8
  },
  methodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
    textAlign: 'center'
  },
  methodNameDisabled: {
    color: '#999'
  },
  methodDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 16
  },
  methodDescriptionDisabled: {
    color: '#ccc'
  },
  comingSoonText: {
    fontSize: 10,
    color: '#FF9500',
    fontWeight: '600',
    marginTop: 4
  },
  formContainer: {
    marginBottom: 20
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center'
  },
  formDescription: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center'
  },
  walletInput: {
    minHeight: 80
  },
  submitButton: {
    marginTop: 20,
    marginBottom: 16
  },
  switchModeButton: {
    alignItems: 'center',
    paddingVertical: 12
  },
  switchModeText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500'
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 20
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
    marginLeft: 4
  },
  oauthButtonsContainer: {
    gap: 12,
    marginBottom: 20
  },
  oauthButton: {
    marginBottom: 0
  },
  googleButton: {
    backgroundColor: '#fff',
    borderColor: '#dadce0',
    borderWidth: 1,
  },
  appleButton: {
    backgroundColor: '#000',
    borderColor: '#000',
  }
});

export default AuthScreen;
