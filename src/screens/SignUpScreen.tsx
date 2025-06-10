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

    if (!registerData.email || !registerData.password || !registerData.username) {
      setErrors(prev => ({ ...prev, general: 'Please fill in all fields' }));
      return;
    }

    if (!validateEmail(registerData.email)) {
      setErrors(prev => ({ ...prev, general: 'Please enter a valid email address' }));
      return;
    }

    if (!validatePassword(registerData.password)) {
      setErrors(prev => ({ ...prev, general: 'Password must be at least 8 characters long' }));
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      setErrors(prev => ({ ...prev, general: 'Passwords do not match' }));
      return;
    }

    setLoading(true);
    try {
      const success = await register(
        registerData.email,
        registerData.password,
        registerData.username
      );
      if (success) {
        Alert.alert(
          'Registration Successful',
          'Your account has been created successfully. Please check your email to confirm your account before signing in.',
          [{ text: 'OK', onPress: () => navigation.navigate('SignIn') }]
        );
        // Clear registration form
        setRegisterData({
          username: '',
          email: '',
          password: '',
          confirmPassword: '',
        });
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      let errorMessage = 'Registration failed. Please try again.';
      
      if (error.code === 'UsernameExistsException') {
        errorMessage = 'An account with this email already exists.';
      } else if (error.code === 'InvalidPasswordException') {
        errorMessage = 'Password does not meet requirements.';
      } else if (error.code === 'InvalidParameterException') {
        errorMessage = 'Invalid email format.';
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
                  <Text style={styles.title}>Create Account</Text>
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
                Mining and Airdrops for everyone, everyday.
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
                  />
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
                  />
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
                  />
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
                  />
                </View>
              </View>

              <View style={styles.bottomSection}>
                <TouchableOpacity onPress={handleRegister} style={[styles.bottomButtonFull, !isFormValid && styles.bottomButtonDisabled]} disabled={!isFormValid || loading}>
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
    paddingBottom: 20,
  },
  content: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 12,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
  },
  logoButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallLogo: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 0,
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 15,
  },
  formContainer: {
    width: '100%',
    marginTop: 5,
    paddingBottom: 10,
  },
  inputContainer: {
    marginBottom: 6,
  },
  inputLabel: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    marginBottom: 10,
    textAlign: 'center',
  },
  socialButtonsContainer: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 20,
    gap: 10,
  },
  socialButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  socialButtonText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 10,
  },
  bottomSection: {
    width: '100%',
    paddingBottom: 20,
    marginTop: 0,
  },
  bottomButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  bottomButtonFull: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  bottomButtonDisabled: {
    backgroundColor: '#E5E7EB',
    borderColor: '#D1D5DB',
  },
  bottomButtonText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  bottomButtonTextDisabled: {
    color: '#9CA3AF',
  },
});

export default SignUpScreen; 