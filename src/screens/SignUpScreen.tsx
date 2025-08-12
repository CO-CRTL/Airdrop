import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  TextInput,
  SafeAreaView,
} from 'react-native';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthStackParamList, RootStackParamList } from '../navigation/types';
import { useAuth } from '../context/AWSAuthContext';
import Button from '../components/Button';

type SignUpScreenNavigationProp = StackNavigationProp<
  AuthStackParamList & RootStackParamList,
  'SignUp' | 'SignIn' | 'Main'
>;

const SignUpScreen: React.FC = () => {
  const navigation = useNavigation<SignUpScreenNavigationProp>();
  const { register } = useAuth();

  // Register state
  const [registerData, setRegisterData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    general: '',
  });

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string): boolean => {
    // AWS Cognito default password requirements
    return password.length >= 8;
  };

  const handleRegister = async () => {
    // Clear previous errors
    setErrors({
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      general: '',
    });

    // Validate form
    let hasErrors = false;
    const newErrors = {
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      general: '',
    };

    if (!registerData.username.trim()) {
      newErrors.username = 'Username is required';
      hasErrors = true;
    }

    if (!registerData.email.trim()) {
      newErrors.email = 'Email is required';
      hasErrors = true;
    } else if (!validateEmail(registerData.email)) {
      newErrors.email = 'Please enter a valid email address';
      hasErrors = true;
    }

    if (!registerData.password) {
      newErrors.password = 'Password is required';
      hasErrors = true;
    } else if (!validatePassword(registerData.password)) {
      newErrors.password = 'Password must be at least 8 characters long';
      hasErrors = true;
    }

    if (!registerData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
      hasErrors = true;
    } else if (registerData.password !== registerData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
      hasErrors = true;
    }

    if (hasErrors) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const success = await register(registerData.email, registerData.password, registerData.username);
      if (success) {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          })
        );
      } else {
        setErrors(prev => ({ ...prev, general: 'Failed to create account. Please try again.' }));
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      let errorMessage = 'Failed to create account. Please try again.';
      
      if (error.code === 'UsernameExistsException') {
        errorMessage = 'An account with this email already exists.';
      } else if (error.code === 'InvalidPasswordException') {
        errorMessage = 'Password does not meet requirements.';
      } else if (error.code === 'InvalidParameterException') {
        errorMessage = 'Please check your input and try again.';
      }
      
      setErrors(prev => ({ ...prev, general: errorMessage }));
    } finally {
      setLoading(false);
    }
  };

  const navigateToSignIn = () => {
    navigation.navigate('SignIn');
  };

  const handleSocialAuth = async (provider: 'google' | 'apple') => {
    // TODO: Implement social authentication
    Alert.alert(
      'Coming Soon',
      `${provider === 'google' ? 'Google' : 'Apple'} authentication will be available soon.`
    );
  };

  // Check if form is valid for enabling/disabling button
  const isFormValid = registerData.username.trim() !== '' && 
                     registerData.email.trim() !== '' && 
                     registerData.password.trim() !== '' && 
                     registerData.confirmPassword.trim() !== '';

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        enabled={true}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={true}
          bounces={true}
          scrollEnabled={true}
        >
          <View style={styles.content}>
            <View style={styles.mainContent}>
              <View style={styles.header}>
                <TouchableOpacity onPress={navigateToSignIn} style={styles.backButton}>
                  <Ionicons name="arrow-back" size={24} color="#374151" />
                </TouchableOpacity>
                <View style={styles.centerContainer}>
                  <Text style={styles.title}>Sign Up</Text>
                </View>
                <View style={styles.logoButton}>
                  <Image
                    source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                    style={styles.smallLogo}
                    resizeMode="contain"
                  />
                </View>
              </View>

              <Text style={styles.subtitle}>
                The fast and easy way to explore Web3 on Cardano
              </Text>

              {errors.general ? (
                <Text style={styles.errorText}>{errors.general}</Text>
              ) : null}

              <View style={styles.socialButtonsContainer}>
                <TouchableOpacity style={styles.socialButton} onPress={() => handleSocialAuth('google')}>
                  <Ionicons name="logo-google" size={20} color="#DB4437" />
                  <Text style={styles.socialButtonText}>Google</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.socialButton} onPress={() => handleSocialAuth('apple')}>
                  <Ionicons name="logo-apple" size={20} color="#000" />
                  <Text style={styles.socialButtonText}>Apple</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Username</Text>
                  <TextInput
                    style={[styles.input, errors.username ? styles.inputError : null]}
                    value={registerData.username}
                    onChangeText={(text) => setRegisterData(prev => ({ ...prev, username: text }))}
                    placeholder="Choose a username"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    textContentType="username"
                    autoComplete="username"
                  />
                  {errors.username ? (
                    <Text style={styles.fieldErrorText}>{errors.username}</Text>
                  ) : null}
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Email</Text>
                  <TextInput
                    style={[styles.input, errors.email ? styles.inputError : null]}
                    value={registerData.email}
                    onChangeText={(text) => setRegisterData(prev => ({ ...prev, email: text }))}
                    placeholder="Enter your email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    textContentType="emailAddress"
                    autoComplete="email"
                  />
                  {errors.email ? (
                    <Text style={styles.fieldErrorText}>{errors.email}</Text>
                  ) : null}
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Password</Text>
                  <TextInput
                    style={[styles.input, errors.password ? styles.inputError : null]}
                    value={registerData.password}
                    onChangeText={(text) => setRegisterData(prev => ({ ...prev, password: text }))}
                    placeholder="Create a password (min 8 characters)"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    textContentType="newPassword"
                    autoComplete="password-new"
                  />
                  {errors.password ? (
                    <Text style={styles.fieldErrorText}>{errors.password}</Text>
                  ) : null}
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Confirm Password</Text>
                  <TextInput
                    style={[styles.input, errors.confirmPassword ? styles.inputError : null]}
                    value={registerData.confirmPassword}
                    onChangeText={(text) => setRegisterData(prev => ({ ...prev, confirmPassword: text }))}
                    placeholder="Confirm your password"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    textContentType="newPassword"
                    autoComplete="password-new"
                    onSubmitEditing={handleRegister}
                  />
                  {errors.confirmPassword ? (
                    <Text style={styles.fieldErrorText}>{errors.confirmPassword}</Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.bottomSection}>
                <TouchableOpacity 
                  onPress={handleRegister} 
                  style={[styles.bottomButtonFull, !isFormValid && styles.bottomButtonDisabled]} 
                  disabled={!isFormValid || loading}
                >
                  <Text style={[styles.bottomButtonText, !isFormValid && styles.bottomButtonTextDisabled]}>
                    {loading ? 'Creating Account...' : 'Sign Up'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: '100%',
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    paddingTop: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backButton: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 12,
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
  },
  logoButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallLogo: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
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
  formContainer: {
    width: '100%',
    marginTop: 8,
    paddingBottom: 24,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
    minHeight: 48,
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  fieldErrorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  socialButtonsContainer: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 32,
    gap: 12,
  },
  socialButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    minHeight: 48,
  },
  socialButtonText: {
    fontSize: 15,
    color: '#374151',
    marginLeft: 8,
    fontWeight: '500',
  },
  bottomSection: {
    width: '100%',
    paddingBottom: 24,
    marginTop: 16,
  },
  bottomButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    minHeight: 48,
  },
  bottomButtonFull: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    minHeight: 48,
  },
  bottomButtonDisabled: {
    backgroundColor: '#E5E7EB',
    borderColor: '#D1D5DB',
  },
  bottomButtonText: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '600',
  },
  bottomButtonTextDisabled: {
    color: '#9CA3AF',
  },
});

export default SignUpScreen; 