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

type SignUpScreenNavigationProp = StackNavigationProp<
  AuthStackParamList & RootStackParamList,
  'SignUp' | 'SignIn' | 'Main'
>;

const SignUpScreen: React.FC = () => {
  const navigation = useNavigation<SignUpScreenNavigationProp>();
  const { signUp, confirmSignUp, resendSignUp, signIn } = useAuth();

  const [showSignUpModal, setShowSignUpModal] = useState(false);
  const [showConfirmSignUpModal, setShowConfirmSignUpModal] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [pendingPassword, setPendingPassword] = useState('');
  const [resendSecondsLeft, setResendSecondsLeft] = useState(0);
  const [passwordValidation, setPasswordValidation] = useState({
    hasUpper: false,
    hasSymbol: false,
    hasMinLength: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<'Weak' | 'Medium' | 'Strong'>('Weak');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const { theme: appTheme, setTheme } = useTheme();

  const toggleTheme = async () => {
    const next = appTheme === 'dark' ? 'bright' : 'dark';
    setTheme(next);
  };
  const [emailError, setEmailError] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const navigateToSignIn = () => {
    navigation.navigate('SignIn');
  };

  const validatePassword = (password: string) => {
    const hasUpper = /[A-Z]/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);
    const hasMinLength = password.length >= 8;
    const isValid = hasUpper && hasSymbol && hasMinLength;

    // strength: weak (only length), medium (two of three), strong (all three and length >= 12)
    let strength: 'Weak' | 'Medium' | 'Strong' = 'Weak';
    const checksPassed = [hasUpper, hasSymbol, hasMinLength].filter(Boolean).length;
    if (checksPassed >= 2) strength = 'Medium';
    if (isValid && password.length >= 12) strength = 'Strong';
    
    return {
      isValid,
      hasUpper,
      hasSymbol,
      hasMinLength,
      strength,
    };
  };

  const handlePasswordChange = (password: string) => {
    setPassword(password);
    const validation = validatePassword(password);
    setPasswordValidation({
      hasUpper: validation.hasUpper,
      hasSymbol: validation.hasSymbol,
      hasMinLength: validation.hasMinLength
    });
    setPasswordStrength(validation.strength);
    setPasswordError(
      validation.isValid ? '' : 'Password must be 8+ chars, include uppercase and symbol'
    );
  };

  const handleCreateAccount = () => {
    setShowSignUpModal(true);
    setPasswordValidation({
      hasUpper: false,
      hasSymbol: false,
      hasMinLength: false
    });
    setPasswordStrength('Weak');
    setAcceptedTerms(false);
    setEmailError('');
    setUsernameError('');
    setPasswordError('');
  };

  const handleCreateAccountSubmit = async () => {
    if (!email.trim() || !username.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter email, username, and password');
      return;
    }

    if (username.length < 3) {
      Alert.alert('Error', 'Username must be at least 3 characters long');
      return;
    }

    const passwordValidation = validatePassword(password);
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
      console.log('🆕 Creating new account...');
      const result = await signUp(email, username, password);
      
      if (result.success) {
        setShowSignUpModal(false);
        setPendingEmail(email);
        setPendingPassword(password);
        setShowConfirmSignUpModal(true);
        setResendSecondsLeft(30);
        setEmail('');
        setUsername('');
        setPassword('');
      } else {
        // Handle existing email flow
        if ((result.error || '').toLowerCase().includes('already')) {
          setPendingEmail(email);
          setPendingPassword(password);
          // Try to resend code; if user already confirmed, prompt to sign in
          const resend = await resendSignUp(email);
          if (resend.success) {
            setShowSignUpModal(false);
            setShowConfirmSignUpModal(true);
            setResendSecondsLeft(30);
            Alert.alert('Code sent', 'We found an unconfirmed account. A new code was sent.');
          } else if ((resend.error || '').toLowerCase().includes('already confirmed')) {
            Alert.alert(
              'Email already in use',
              'This email is already confirmed. Would you like to sign in?',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign In', onPress: () => navigation.navigate('SignIn') },
              ]
            );
          } else {
            Alert.alert('Error', resend.error || 'This email may already be in use.');
          }
        } else {
          Alert.alert('Error', result.error || 'Failed to create account. Please try again.');
        }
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
        // Auto sign-in the newly confirmed user, then navigate to Home
        const signInResult = await signIn(pendingEmail, pendingPassword);

        setPendingEmail('');
        setPendingPassword('');

        if (signInResult.success) {
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [
                {
                  name: 'Main',
                  params: { screen: 'Home' },
                },
              ],
            })
          );
        } else {
          // Fallback: if auto sign-in fails, send user to Sign In screen
          navigation.navigate('SignIn');
        }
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
    if (resendSecondsLeft > 0) return;
    setLoading(true);
    try {
      console.log('📧 Resending confirmation code...');
      const result = await resendSignUp(pendingEmail);
      
      if (result.success) {
        Alert.alert('Success', 'Confirmation code has been resent to your email.');
        setResendSecondsLeft(30);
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

  // Countdown timer for resend button
  useEffect(() => {
    if (resendSecondsLeft <= 0) return;
    const id = setInterval(() => {
      setResendSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [resendSecondsLeft]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={navigateToSignIn} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Account</Text>
          <BlurView intensity={appTheme === 'dark' ? 30 : 25} tint={appTheme === 'dark' ? 'dark' : 'light'} style={styles.blurBadge}>
            <TouchableOpacity onPress={toggleTheme} style={styles.themeToggle}>
              <Ionicons name={appTheme === 'dark' ? 'sunny' : 'moon'} size={18} color={appTheme === 'dark' ? '#F59E0B' : '#6B7280'} />
            </TouchableOpacity>
          </BlurView>
        </View>

        <View style={styles.content}>
          <View style={styles.mainContent}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                style={styles.authImage}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.title}>Join Cardano Online</Text>
            
            <Text style={styles.subtitle}>
              Create a new account and start mining CO tokens instantly. Your account will be secured with AWS Cognito.
            </Text>

            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.primaryButton} 
                onPress={handleCreateAccount}
                disabled={loading}
              >
                <Text style={styles.primaryButtonText}>
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Text>
              </TouchableOpacity>
              
              <View style={styles.bottomButtonsRow}>
              <TouchableOpacity 
                  style={[styles.secondaryButton, styles.halfButton, loading && styles.disabledSecondaryButton]} 
                onPress={navigateToSignIn}
                disabled={loading}
              >
                <Text style={[styles.secondaryButtonText, loading && styles.disabledButtonText]}>
                    Sign In
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.secondaryButton, styles.halfButton, loading && styles.disabledSecondaryButton]} 
                  onPress={() => {}}
                  disabled={loading}
                >
                  <Text style={[styles.secondaryButtonText, loading && styles.disabledButtonText]}>
                    Skip
                </Text>
              </TouchableOpacity>
              </View>
            </View>

            <View style={styles.infoContainer}>
              <View style={styles.infoItem}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#10B981" />
                <Text style={styles.infoText}>Secure AWS Cognito authentication</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="flash-outline" size={20} color="#10B981" />
                <Text style={styles.infoText}>Instant access to mining</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="gift-outline" size={20} color="#10B981" />
                <Text style={styles.infoText}>Daily airdrops and rewards</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Create Account Modal */}
        <Modal
          visible={showSignUpModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowSignUpModal(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                onPress={() => setShowSignUpModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Create Account</Text>
              <View style={styles.placeholder} />
            </View>
            
            <View style={styles.modalContentCompact}>
              <Text style={styles.modalSubtitle}>
                Create a new account with email, username, and password
              </Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.textInput}
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    setEmailError(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email');
                  }}
                  placeholder="Enter your email..."
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  autoComplete="email"
                />
                {!!emailError && <Text style={styles.inputError}>{emailError}</Text>}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Username</Text>
                <TextInput
                  style={styles.textInput}
                  value={username}
                  onChangeText={(v) => {
                    setUsername(v);
                    setUsernameError(v.trim().length >= 3 ? '' : 'Username must be at least 3 characters');
                  }}
                  placeholder="Choose a username..."
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="username"
                  autoComplete="off"
                />
                {!!usernameError && <Text style={styles.inputError}>{usernameError}</Text>}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.passwordInputRow}>
                <TextInput
                  style={[styles.textInput, styles.textInputFlex]}
                  value={password}
                  onChangeText={handlePasswordChange}
                  placeholder="Enter your password..."
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  autoComplete="new-password"
                />
                <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color="#6B7280" />
                </TouchableOpacity>
                </View>
                <View style={styles.passwordRequirements}>
                  <Text style={styles.passwordRequirementsTitle}>Password must include:</Text>
                  <View style={styles.requirementItem}>
                    <Ionicons 
                      name={passwordValidation.hasUpper ? "checkmark-circle" : "ellipse-outline"} 
                      size={16} 
                      color={passwordValidation.hasUpper ? "#10B981" : "#9CA3AF"} 
                    />
                    <Text style={[styles.requirementText, passwordValidation.hasUpper && styles.requirementTextValid]}>
                      At least one uppercase letter
                    </Text>
                  </View>
                  <View style={styles.requirementItem}>
                    <Ionicons 
                      name={passwordValidation.hasSymbol ? "checkmark-circle" : "ellipse-outline"} 
                      size={16} 
                      color={passwordValidation.hasSymbol ? "#10B981" : "#9CA3AF"} 
                    />
                    <Text style={[styles.requirementText, passwordValidation.hasSymbol && styles.requirementTextValid]}>
                      At least one symbol
                    </Text>
                  </View>
                  <View style={styles.requirementItem}>
                    <Ionicons 
                      name={passwordValidation.hasMinLength ? "checkmark-circle" : "ellipse-outline"} 
                      size={16} 
                      color={passwordValidation.hasMinLength ? "#10B981" : "#9CA3AF"} 
                    />
                    <Text style={[styles.requirementText, passwordValidation.hasMinLength && styles.requirementTextValid]}>
                      At least 8 characters
                    </Text>
                  </View>
                  <Text style={styles.passwordStrengthText}>Strength: {passwordStrength}</Text>
                </View>
                {!!passwordError && <Text style={styles.inputError}>{passwordError}</Text>}
                </View>
              
              <View style={styles.checkboxRow}>
                <TouchableOpacity style={styles.checkbox} onPress={() => setAcceptedTerms(!acceptedTerms)}>
                  <Ionicons name={acceptedTerms ? 'checkbox' : 'square-outline'} size={20} color={acceptedTerms ? '#3154A5' : '#9CA3AF'} />
                </TouchableOpacity>
                <Text style={styles.checkboxText}>I agree to the Terms of Service and Privacy Policy</Text>
              </View>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[
                    styles.primaryButton,
                    (!email.trim() || !username.trim() || !password.trim() || !validatePassword(password).isValid || !acceptedTerms) && styles.disabledButton
                  ]} 
                  onPress={handleCreateAccountSubmit}
                  disabled={!email.trim() || !username.trim() || !password.trim() || !validatePassword(password).isValid || !acceptedTerms || loading}
                >
                  <Text style={[styles.primaryButtonText, (!email.trim() || !username.trim() || !password.trim()) && styles.disabledButtonText]}>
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
                  onChangeText={(v) => setConfirmCode(v.replace(/\D/g, '').slice(0,6))}
                  placeholder="Enter the 6-digit code..."
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                />
              </View>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[styles.primaryButton, (confirmCode.length !== 6) && styles.disabledButton]} 
                  onPress={handleConfirmSignUp}
                  disabled={confirmCode.length !== 6 || loading}
                >
                  <Text style={[styles.primaryButtonText, (confirmCode.length !== 6) && styles.disabledButtonText]}>
                    {loading ? 'Confirming...' : 'Confirm Account'}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.secondaryButton, resendSecondsLeft > 0 && styles.disabledSecondaryButton]}
                  onPress={handleResendCode}
                  disabled={loading || resendSecondsLeft > 0}
                >
                  <Text style={styles.secondaryButtonText}>
                    {loading ? 'Sending...' : resendSecondsLeft > 0 ? `Resend in ${resendSecondsLeft}s` : 'Resend Code'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Modal>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  themeToggle: {
    padding: 8,
    borderRadius: 12,
  },
  blurBadge: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainContent: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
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
    marginBottom: 32,
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
    marginBottom: 32,
  },
  bottomButtonsRow: {
    flexDirection: 'row',
    gap: 12,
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
  },
  halfButton: {
    flex: 1,
  },
  secondaryButtonText: {
    color: '#3154A5',
    fontSize: 16,
    fontWeight: '600',
  },

  infoContainer: {
    width: '100%',
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  infoText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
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
  modalContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  modalContentCompact: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 12,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  inputContainer: {
    marginBottom: 12,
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
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
    minHeight: 56,
  },
  inputError: {
    color: '#EF4444',
    marginTop: 6,
    fontSize: 12,
  },
  textInputFlex: {
    flex: 1,
  },
  passwordInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyeButton: {
    padding: 8,
  },
  modalButtonContainer: {
    paddingBottom: 16,
  },
  passwordRequirements: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  passwordRequirementsTitle: {
    fontSize: 13,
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
    fontSize: 12,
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
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 16,
  },
  checkbox: {
    padding: 4,
  },
  checkboxText: {
    color: '#374151',
  },
});

export default SignUpScreen; 
