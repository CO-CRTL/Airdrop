import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthStackParamList, RootStackParamList } from '../navigation/types';
import { useAuth } from '../context/AWSAuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { BlurView } from 'expo-blur';
import Button from '../components/Button';
import LegalDocumentModal from '../components/LegalDocumentModal';
import { PRIVACY_POLICY, TERMS_OF_SERVICE, DOCUMENT_TITLES } from '../constants/legalDocuments';

type SignInScreenNavigationProp = StackNavigationProp<
  AuthStackParamList & RootStackParamList,
  'SignIn' | 'SignUp' | 'Main'
>;

const SignInScreen: React.FC = () => {
  const navigation = useNavigation<SignInScreenNavigationProp>();
  const { signIn, signUp, confirmSignUp, forgotPassword, confirmForgotPassword, resendSignUp } = useAuth();

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showNewAccountModal, setShowNewAccountModal] = useState(false);
  const [showConfirmSignUpModal, setShowConfirmSignUpModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [showConfirmForgotPasswordModal, setShowConfirmForgotPasswordModal] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordValidation, setPasswordValidation] = useState({
    hasUpper: false,
    hasSymbol: false,
    hasMinLength: false,
  });
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newPasswordStrength, setNewPasswordStrength] = useState<'Weak' | 'Medium' | 'Strong'>('Weak');
  const [acceptedTermsNew, setAcceptedTermsNew] = useState(false);
  const [confirmCode, setConfirmCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [showTermsOfService, setShowTermsOfService] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const { theme: appTheme, setTheme } = useTheme();

  const toggleTheme = async () => {
    const next = appTheme === 'dark' ? 'bright' : 'dark';
    setTheme(next);
  };

  const navigateToSignUp = () => {
    navigation.navigate('SignUp');
  };

  const handleCreateAccount = async () => {
    setShowNewAccountModal(true);
    setPasswordValidation({
      hasUpper: false,
      hasSymbol: false,
      hasMinLength: false,
    });
    setNewPasswordStrength('Weak');
    setAcceptedTermsNew(false);
  };

  const handlePasswordChange = (password: string) => {
    setNewPassword(password);
    const validation = validatePassword(password);
    setPasswordValidation({
      hasUpper: validation.hasUpper,
      hasSymbol: validation.hasSymbol,
      hasMinLength: validation.hasMinLength,
    });
    setNewPasswordStrength(validation.strength);
  };

  const validatePassword = (password: string) => {
    const hasUpper = /[A-Z]/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);
    const hasMinLength = password.length >= 8;
    const isValid = hasUpper && hasSymbol && hasMinLength;

    let strength: 'Weak' | 'Medium' | 'Strong' = 'Weak';
    const checksPassed = [hasUpper, hasSymbol, hasMinLength].filter(Boolean).length;
    if (checksPassed >= 2) strength = 'Medium';
    if (isValid && password.length >= 12) strength = 'Strong';

    return { isValid, hasUpper, hasSymbol, hasMinLength, strength };
  };

  const handleCreateAccountSubmit = async () => {
    if (!newEmail.trim() || !newUsername.trim() || !newPassword.trim()) {
      Alert.alert('Error', 'Please enter email, username, and password');
      return;
    }

    if (newUsername.length < 3) {
      Alert.alert('Error', 'Username must be at least 3 characters long');
      return;
    }

    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      const missingRequirements: string[] = [];
      if (!passwordValidation.hasUpper) missingRequirements.push('uppercase letter');
      if (!passwordValidation.hasSymbol) missingRequirements.push('symbol');
      if (!passwordValidation.hasMinLength) missingRequirements.push('8+ characters');
      
      Alert.alert('Password Requirements', 
        `Password must include: ${missingRequirements.join(', ')}`);
      return;
    }

    setLoading(true);
    try {
      console.log('🆕 Creating new account...');
      const result = await signUp(newEmail, newUsername, newPassword);
      
      if (result.success) {
        setShowNewAccountModal(false);
        setPendingEmail(newEmail);
        setShowConfirmSignUpModal(true);
        setNewEmail('');
        setNewUsername('');
        setNewPassword('');
      } else {
        Alert.alert('Error', result.error || 'Failed to create account. Please try again.');
      }
    } catch (error: any) {
      console.error('Account creation error:', error);
      Alert.alert('Error', 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSignUp = async () => {
    if (!confirmCode.trim()) {
      Alert.alert('Error', 'Please enter the confirmation code');
      return;
    }

    setLoading(true);
    try {
      console.log('🔐 Confirming sign-up...');
      const result = await confirmSignUp(pendingEmail, confirmCode);
      
      if (result.success) {
        setShowConfirmSignUpModal(false);
        setConfirmCode('');
        setPendingEmail('');
        Alert.alert('Success', 'Account confirmed! You can now sign in.', [
          { text: 'OK', onPress: () => setShowEmailModal(true) }
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to confirm account. Please try again.');
      }
    } catch (error: any) {
      console.error('Account confirmation error:', error);
      Alert.alert('Error', 'Failed to confirm account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    try {
      console.log('📧 Resending confirmation code...');
      const result = await resendSignUp(pendingEmail);
      
      if (result.success) {
        Alert.alert('Success', 'Confirmation code has been resent to your email.');
      } else {
        Alert.alert('Error', result.error || 'Failed to resend code. Please try again.');
      }
    } catch (error: any) {
      console.error('Resend code error:', error);
      Alert.alert('Error', 'Failed to resend code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      console.log('🔑 Requesting password reset...');
      const result = await forgotPassword(email);
      
      if (result.success) {
        setShowForgotPasswordModal(false);
        setPendingEmail(email);
        setShowConfirmForgotPasswordModal(true);
      } else {
        Alert.alert('Error', result.error || 'Failed to request password reset. Please try again.');
      }
    } catch (error: any) {
      console.error('Password reset request error:', error);
      Alert.alert('Error', 'Failed to request password reset. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmForgotPassword = async () => {
    if (!resetCode.trim() || !newResetPassword.trim()) {
      Alert.alert('Error', 'Please enter both the reset code and new password');
      return;
    }

    const passwordValidation = validatePassword(newResetPassword);
    if (!passwordValidation.isValid) {
      const missingRequirements = [] as string[];
      if (!passwordValidation.hasUpper) missingRequirements.push('uppercase letter');
      if (!passwordValidation.hasSymbol) missingRequirements.push('symbol');
      if (!passwordValidation.hasMinLength) missingRequirements.push('8+ characters');
      
      Alert.alert('Password Requirements', 
        `Password must include: ${missingRequirements.join(', ')}`);
      return;
    }

    setLoading(true);
    try {
      console.log('🔑 Confirming password reset...');
      const result = await confirmForgotPassword(pendingEmail, resetCode, newResetPassword);
      
      if (result.success) {
        setShowConfirmForgotPasswordModal(false);
        setResetCode('');
        setNewResetPassword('');
        setPendingEmail('');
        Alert.alert('Success', 'Password has been reset! You can now sign in with your new password.', [
          { text: 'OK', onPress: () => setShowEmailModal(true) }
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to reset password. Please try again.');
      }
    } catch (error: any) {
      console.error('Password reset confirmation error:', error);
      Alert.alert('Error', 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTermsPress = () => {
    setShowTermsOfService(true);
  };

  const handlePrivacyPress = () => {
    setShowPrivacyPolicy(true);
  };

  const handleSignIn = () => {
    setShowEmailModal(true);
  };

  const handleEmailSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setLoading(true);
    try {
      console.log('🔐 Signing in with email...');
      const result = await signIn(email, password);
      
      if (result.success) {
        console.log('✅ Email sign-in successful');
        setShowEmailModal(false);
        setEmail(''); // Clear email for security
        setPassword(''); // Clear password for security
        
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          })
        );
      } else {
        Alert.alert('Error', result.error || 'Invalid email or password. Please try again.');
      }
    } catch (error: any) {
      console.error('Email sign-in error:', error);
      Alert.alert('Error', 'Failed to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.topBar}>
            <View style={styles.topBarSpacer} />
            <BlurView intensity={appTheme === 'dark' ? 30 : 25} tint={appTheme === 'dark' ? 'dark' : 'light'} style={styles.blurBadge}>
              <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme}>
                <Ionicons name={appTheme === 'dark' ? 'sunny' : 'moon'} size={18} color={appTheme === 'dark' ? '#F59E0B' : '#6B7280'} />
              </TouchableOpacity>
            </BlurView>
          </View>
          <View style={styles.mainContent}>
            <Text style={styles.title}>Welcome to Cardano Online</Text>
            
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                style={styles.authImage}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.subtitle}>
              Mining and Airdrops for everyone, everyday.
            </Text>

            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.primaryButton} 
                onPress={handleSignIn}
                disabled={loading}
              >
                <Text style={styles.primaryButtonText}>
                  {loading ? 'Signing In...' : 'Sign In'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.secondaryButton, loading && styles.disabledSecondaryButton]} 
                onPress={handleCreateAccount}
                disabled={loading}
              >
                <Text style={[styles.secondaryButtonText, loading && styles.disabledButtonText]}>
                  {loading ? 'Creating Account...' : 'Create New Account'}
                </Text>
              </TouchableOpacity>

              <View style={styles.walletButtonsContainer}>
                <TouchableOpacity 
                  style={[styles.walletButton, loading && styles.disabledWalletButton]} 
                  onPress={() => console.log('Connect Wallet')}
                  disabled={loading}
                >
                  <Ionicons name="wallet-outline" size={20} color="#3154A5" />
                  <Text style={[styles.walletButtonText, loading && styles.disabledWalletButtonText]}>
                    Connect Wallet
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.walletButton, loading && styles.disabledWalletButton]} 
                  onPress={() => console.log('Create Wallet')}
                  disabled={loading}
                >
                  <Ionicons name="add-circle-outline" size={20} color="#3154A5" />
                  <Text style={[styles.walletButtonText, loading && styles.disabledWalletButtonText]}>
                    Create Wallet
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.footer}>
              <View style={styles.footerTextContainer}>
                <Text style={styles.footerText}>
                  By using our service, you agree to our{' '}
                </Text>
                <TouchableOpacity onPress={handleTermsPress} style={styles.linkButton}>
                  <Text style={styles.linkText}>Terms of Service</Text>
                </TouchableOpacity>
                <Text style={styles.footerText}> and </Text>
                <TouchableOpacity onPress={handlePrivacyPress} style={styles.linkButton}>
                  <Text style={styles.linkText}>Privacy Policy</Text>
                </TouchableOpacity>
                <Text style={styles.footerText}>.</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Email Sign In Modal */}
        <Modal
          visible={showEmailModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowEmailModal(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                onPress={() => setShowEmailModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Sign In</Text>
              <View style={styles.placeholder} />
            </View>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Enter your email and password to sign in
              </Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.textInput}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email..."
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Password</Text>
                <TextInput
                  style={styles.textInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password..."
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <TouchableOpacity 
                onPress={handleForgotPassword}
                style={styles.forgotPasswordButton}
              >
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </TouchableOpacity>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[styles.primaryButton, (!email.trim() || !password.trim()) && styles.disabledButton]} 
                  onPress={handleEmailSignIn}
                  disabled={!email.trim() || !password.trim() || loading}
                >
                  <Text style={[styles.primaryButtonText, (!email.trim() || !password.trim()) && styles.disabledButtonText]}>
                    {loading ? 'Signing In...' : 'Sign In'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Modal>

        {/* Create Account Modal */}
        <Modal
          visible={showNewAccountModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowNewAccountModal(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                onPress={() => setShowNewAccountModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Create Account</Text>
              <View style={styles.placeholder} />
            </View>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Create a new account with email, username, and password
                </Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.textInput}
                  value={newEmail}
                  onChangeText={setNewEmail}
                  placeholder="Enter your email..."
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  autoComplete="email"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Username</Text>
                <TextInput
                  style={styles.textInput}
                  value={newUsername}
                  onChangeText={setNewUsername}
                  placeholder="Choose a username..."
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="username"
                  autoComplete="off"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.passwordInputRow}>
                <TextInput
                    style={[styles.textInput, styles.textInputFlex]}
                  value={newPassword}
                    onChangeText={handlePasswordChange}
                    placeholder="Enter your password..."
                    secureTextEntry={!showNewPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                    textContentType="newPassword"
                    autoComplete="new-password"
                  />
                  <TouchableOpacity style={styles.eyeButton} onPress={() => setShowNewPassword(!showNewPassword)}>
                    <Ionicons name={showNewPassword ? 'eye-off' : 'eye'} size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
                <View style={styles.passwordRequirements}>
                  <Text style={styles.passwordRequirementsTitle}>Password must include:</Text>
                  <View style={styles.requirementItem}>
                    <Ionicons name={passwordValidation.hasUpper ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={passwordValidation.hasUpper ? '#10B981' : '#9CA3AF'} />
                    <Text style={[styles.requirementText, passwordValidation.hasUpper && styles.requirementTextValid]}>At least one uppercase letter</Text>
                  </View>
                  <View style={styles.requirementItem}>
                    <Ionicons name={passwordValidation.hasSymbol ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={passwordValidation.hasSymbol ? '#10B981' : '#9CA3AF'} />
                    <Text style={[styles.requirementText, passwordValidation.hasSymbol && styles.requirementTextValid]}>At least one symbol</Text>
                  </View>
                  <View style={styles.requirementItem}>
                    <Ionicons name={passwordValidation.hasMinLength ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={passwordValidation.hasMinLength ? '#10B981' : '#9CA3AF'} />
                    <Text style={[styles.requirementText, passwordValidation.hasMinLength && styles.requirementTextValid]}>At least 8 characters</Text>
                  </View>
                  <Text style={styles.passwordStrengthText}>Strength: {newPasswordStrength}</Text>
                </View>
              </View>

              <View style={styles.checkboxRow}>
                <TouchableOpacity style={styles.checkbox} onPress={() => setAcceptedTermsNew(!acceptedTermsNew)}>
                  <Ionicons name={acceptedTermsNew ? 'checkbox' : 'square-outline'} size={20} color={acceptedTermsNew ? '#3154A5' : '#9CA3AF'} />
                </TouchableOpacity>
                <Text style={styles.checkboxText}>I agree to the Terms of Service and Privacy Policy</Text>
              </View>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[
                    styles.primaryButton,
                    (!newEmail.trim() || !newUsername.trim() || !newPassword.trim() || !validatePassword(newPassword).isValid || !acceptedTermsNew) && styles.disabledButton
                  ]} 
                  onPress={handleCreateAccountSubmit}
                  disabled={!newEmail.trim() || !newUsername.trim() || !newPassword.trim() || !validatePassword(newPassword).isValid || !acceptedTermsNew || loading}
                >
                  <Text style={[styles.primaryButtonText, (!newEmail.trim() || !newUsername.trim() || !newPassword.trim()) && styles.disabledButtonText]}>
                    {loading ? 'Creating Account...' : 'Create Account'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Modal>

        {/* Confirm Sign Up Modal */}
        <Modal
          visible={showConfirmSignUpModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowConfirmSignUpModal(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                onPress={() => setShowConfirmSignUpModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Confirm Account</Text>
              <View style={styles.placeholder} />
            </View>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                We've sent a confirmation code to your email. Please enter it below.
              </Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Confirmation Code</Text>
                <TextInput
                  style={styles.textInput}
                  value={confirmCode}
                  onChangeText={setConfirmCode}
                  placeholder="Enter the 6-digit code..."
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[styles.primaryButton, !confirmCode.trim() && styles.disabledButton]} 
                  onPress={handleConfirmSignUp}
                  disabled={!confirmCode.trim() || loading}
                >
                  <Text style={[styles.primaryButtonText, !confirmCode.trim() && styles.disabledButtonText]}>
                    {loading ? 'Confirming...' : 'Confirm Account'}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.secondaryButton}
                  onPress={handleResendCode}
                  disabled={loading}
                >
                  <Text style={styles.secondaryButtonText}>
                    {loading ? 'Sending...' : 'Resend Code'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Modal>

        {/* Forgot Password Modal */}
        <Modal
          visible={showForgotPasswordModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowForgotPasswordModal(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                onPress={() => setShowForgotPasswordModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <View style={styles.placeholder} />
            </View>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Enter your email address and we'll send you a reset code.
              </Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.textInput}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email..."
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[styles.primaryButton, !email.trim() && styles.disabledButton]} 
                  onPress={handleForgotPassword}
                  disabled={!email.trim() || loading}
                >
                  <Text style={[styles.primaryButtonText, !email.trim() && styles.disabledButtonText]}>
                    {loading ? 'Sending...' : 'Send Reset Code'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Modal>

        {/* Confirm Forgot Password Modal */}
        <Modal
          visible={showConfirmForgotPasswordModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowConfirmForgotPasswordModal(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                onPress={() => setShowConfirmForgotPasswordModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Set New Password</Text>
              <View style={styles.placeholder} />
            </View>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Enter the reset code from your email and your new password.
              </Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Reset Code</Text>
                <TextInput
                  style={styles.textInput}
                  value={resetCode}
                  onChangeText={setResetCode}
                  placeholder="Enter the 6-digit code..."
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>New Password</Text>
                <TextInput
                  style={styles.textInput}
                  value={newResetPassword}
                  onChangeText={setNewResetPassword}
                  placeholder="Enter new password (min 8 characters)..."
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[styles.primaryButton, (!resetCode.trim() || !newResetPassword.trim()) && styles.disabledButton]} 
                  onPress={handleConfirmForgotPassword}
                  disabled={!resetCode.trim() || !newResetPassword.trim() || loading}
                >
                  <Text style={[styles.primaryButtonText, (!resetCode.trim() || !newResetPassword.trim()) && styles.disabledButtonText]}>
                    {loading ? 'Resetting...' : 'Reset Password'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Modal>

        {/* Legal Document Modals */}
        <LegalDocumentModal
          visible={showPrivacyPolicy}
          onClose={() => setShowPrivacyPolicy(false)}
          title={DOCUMENT_TITLES.PRIVACY_POLICY}
          content={PRIVACY_POLICY}
        />

        <LegalDocumentModal
          visible={showTermsOfService}
          onClose={() => setShowTermsOfService(false)}
          title={DOCUMENT_TITLES.TERMS_OF_SERVICE}
          content={TERMS_OF_SERVICE}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  topBarSpacer: { width: 24 },
  themeToggle: {
    alignSelf: 'flex-end',
    padding: 8,
    borderRadius: 12,
  },
  blurBadge: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainContent: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1F2937',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  logoContainer: {
    width: 120,
    height: 120,
    marginBottom: 24,
  },
  authImage: {
    width: '100%',
    height: '100%',
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    minHeight: 56,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#3154A5',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    minHeight: 56,
    marginTop: 12,
  },
  secondaryButtonText: {
    color: '#3154A5',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#E5E7EB',
  },
  disabledButtonText: {
    color: '#9CA3AF',
  },
  disabledSecondaryButton: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    color: '#3154A5',
    fontSize: 14,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  footer: {
    marginTop: 32,
    paddingHorizontal: 16,
  },
  footerTextContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  linkButton: {
    alignSelf: 'baseline',
  },
  linkText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '500',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
    minHeight: 56,
  },
  textInputFlex: { flex: 1 },
  modalButtonContainer: {
    paddingBottom: 32,
  },
  passwordRequirements: {
    marginTop: 12,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  passwordRequirementsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  requirementText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 8,
  },
  requirementTextValid: {
    color: '#10B981',
    fontWeight: '500',
  },
  passwordStrengthText: {
    marginTop: 8,
    fontSize: 13,
    color: '#6B7280',
  },
  passwordInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyeButton: {
    padding: 8,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 16,
  },
  checkbox: { padding: 4 },
  checkboxText: { color: '#374151' },
  walletButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16
  },
  walletButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8
  },
  walletButtonText: {
    color: '#3154A5',
    fontSize: 14,
    fontWeight: '600'
  },
  disabledWalletButton: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB'
  },
  disabledWalletButtonText: {
    color: '#9CA3AF'
  }
});

export default SignInScreen; 