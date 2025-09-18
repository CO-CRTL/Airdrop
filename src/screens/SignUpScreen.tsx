import React, { useState } from 'react';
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

type SignUpScreenNavigationProp = StackNavigationProp<
  AuthStackParamList & RootStackParamList,
  'SignUp' | 'SignIn' | 'Main'
>;

const SignUpScreen: React.FC = () => {
  const navigation = useNavigation<SignUpScreenNavigationProp>();
  const { signUp, confirmSignUp, resendSignUp } = useAuth();

  const [showSignUpModal, setShowSignUpModal] = useState(false);
  const [showConfirmSignUpModal, setShowConfirmSignUpModal] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [passwordValidation, setPasswordValidation] = useState({
    hasLower: false,
    hasUpper: false,
    hasNumber: false,
    hasMinLength: false
  });

  const navigateToSignIn = () => {
    navigation.navigate('SignIn');
  };

  const validatePassword = (password: string) => {
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasMinLength = password.length >= 8;
    
    return {
      isValid: hasLower && hasUpper && hasNumber && hasMinLength,
      hasLower,
      hasUpper,
      hasNumber,
      hasMinLength
    };
  };

  const handlePasswordChange = (password: string) => {
    setPassword(password);
    const validation = validatePassword(password);
    setPasswordValidation({
      hasLower: validation.hasLower,
      hasUpper: validation.hasUpper,
      hasNumber: validation.hasNumber,
      hasMinLength: validation.hasMinLength
    });
  };

  const handleCreateAccount = () => {
    setShowSignUpModal(true);
    setPasswordValidation({
      hasLower: false,
      hasUpper: false,
      hasNumber: false,
      hasMinLength: false
    });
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
      const missingRequirements = [];
      if (!passwordValidation.hasLower) missingRequirements.push('lowercase letter');
      if (!passwordValidation.hasUpper) missingRequirements.push('uppercase letter');
      if (!passwordValidation.hasNumber) missingRequirements.push('number');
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
        setShowConfirmSignUpModal(true);
        setEmail('');
        setUsername('');
        setPassword('');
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
          { text: 'OK', onPress: () => navigation.navigate('SignIn') }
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={navigateToSignIn} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Account</Text>
          <View style={styles.placeholder} />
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
              
              <TouchableOpacity 
                style={[styles.secondaryButton, loading && styles.disabledSecondaryButton]} 
                onPress={navigateToSignIn}
                disabled={loading}
              >
                <Text style={[styles.secondaryButtonText, loading && styles.disabledButtonText]}>
                  I have an existing account
                </Text>
              </TouchableOpacity>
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
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Create a new account with email, username, and password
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
                <Text style={styles.inputLabel}>Username</Text>
                <TextInput
                  style={styles.textInput}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Choose a username..."
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Password</Text>
                <TextInput
                  style={styles.textInput}
                  value={password}
                  onChangeText={handlePasswordChange}
                  placeholder="Enter your password..."
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <View style={styles.passwordRequirements}>
                  <Text style={styles.passwordRequirementsTitle}>Password must include:</Text>
                  <View style={styles.requirementItem}>
                    <Ionicons 
                      name={passwordValidation.hasLower ? "checkmark-circle" : "ellipse-outline"} 
                      size={16} 
                      color={passwordValidation.hasLower ? "#10B981" : "#9CA3AF"} 
                    />
                    <Text style={[styles.requirementText, passwordValidation.hasLower && styles.requirementTextValid]}>
                      At least one lowercase letter
                    </Text>
                  </View>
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
                      name={passwordValidation.hasNumber ? "checkmark-circle" : "ellipse-outline"} 
                      size={16} 
                      color={passwordValidation.hasNumber ? "#10B981" : "#9CA3AF"} 
                    />
                    <Text style={[styles.requirementText, passwordValidation.hasNumber && styles.requirementTextValid]}>
                      At least one number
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
                </View>
              </View>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[styles.primaryButton, (!email.trim() || !username.trim() || !password.trim()) && styles.disabledButton]} 
                  onPress={handleCreateAccountSubmit}
                  disabled={!email.trim() || !username.trim() || !password.trim() || loading}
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
});

export default SignUpScreen; 