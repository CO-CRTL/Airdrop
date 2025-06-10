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

type SignInScreenNavigationProp = StackNavigationProp<
  AuthStackParamList & RootStackParamList,
  'SignIn' | 'SignUp' | 'Main'
>;

const SignInScreen: React.FC = () => {
  const navigation = useNavigation<SignInScreenNavigationProp>();
  const { login, forgotPassword } = useAuth();

  // Login state
  const [loginData, setLoginData] = useState({
    email: '',
    password: '',
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({
    email: '',
    password: '',
    general: '',
  });

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleLogin = async () => {
    // Clear previous errors
    setErrors({
      email: '',
      password: '',
      general: '',
    });

    if (!validateEmail(loginData.email)) {
      setErrors(prev => ({ ...prev, general: 'Please enter a valid email address' }));
      return;
    }

    setLoading(true);
    try {
      const success = await login(loginData.email, loginData.password);
      if (success) {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          })
        );
      }
    } catch (error: any) {
      console.error('Login error:', error);
      let errorMessage = 'Failed to login. Please check your credentials.';
      
      if (error.code === 'UserNotConfirmedException') {
        errorMessage = 'Please check your email and confirm your account before signing in.';
      } else if (error.code === 'NotAuthorizedException') {
        errorMessage = 'Incorrect email or password.';
      } else if (error.code === 'UserNotFoundException') {
        errorMessage = 'No account found with this email address.';
      }
      
      setErrors(prev => ({ ...prev, general: errorMessage }));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!loginData.email) {
      setErrors(prev => ({ ...prev, email: 'Please enter your email address' }));
      return;
    }

    if (!validateEmail(loginData.email)) {
      setErrors(prev => ({ ...prev, email: 'Please enter a valid email address' }));
      return;
    }

    setLoading(true);
    try {
      await forgotPassword(loginData.email);
      Alert.alert(
        'Password Reset Requested',
        'Please check your email for password reset instructions.'
      );
    } catch (error: any) {
      console.error('Forgot password error:', error);
      let errorMessage = 'Failed to process password reset request';
      
      if (error.code === 'UserNotFoundException') {
        errorMessage = 'No account found with this email address.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const navigateToSignUp = () => {
    navigation.navigate('SignUp');
  };

  const handleSocialAuth = async (provider: 'google' | 'apple') => {
    // TODO: Implement social authentication
    Alert.alert(
      'Coming Soon',
      `${provider === 'google' ? 'Google' : 'Apple'} authentication will be available soon.`
    );
  };

  // Check if form is valid for enabling/disabling button
  const isFormValid = loginData.email.trim() !== '' && loginData.password.trim() !== '';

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
              <Text style={styles.title}>Welcome Back!</Text>
              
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
                  <Text style={styles.inputLabel}>Email</Text>
                  <TextInput
                    style={[styles.input, errors.email ? styles.inputError : null]}
                    value={loginData.email}
                    onChangeText={(text) => setLoginData(prev => ({ ...prev, email: text }))}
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
                    value={loginData.password}
                    onChangeText={(text) => setLoginData(prev => ({ ...prev, password: text }))}
                    placeholder="Enter your password"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPassword}>
                    <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.bottomSection}>
                <TouchableOpacity onPress={navigateToSignUp} style={styles.bottomButton}>
                  <Text style={styles.bottomButtonText}>Sign Up</Text>
                </TouchableOpacity>
                
                <TouchableOpacity onPress={handleLogin} style={[styles.bottomButton, !isFormValid && styles.bottomButtonDisabled]} disabled={!isFormValid || loading}>
                  <Text style={[styles.bottomButtonText, !isFormValid && styles.bottomButtonTextDisabled]}>
                    {loading ? 'Signing In...' : 'Sign In'}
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 15,
  },
  logoContainer: {
    width: 100,
    height: 100,
    marginBottom: 15,
  },
  authImage: {
    width: '100%',
    height: '100%',
  },
  formContainer: {
    width: '100%',
    marginTop: 5,
    paddingBottom: 20,
  },
  inputContainer: {
    marginBottom: 8,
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
  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: 3,
    marginBottom: 0,
  },
  forgotPasswordText: {
    color: '#3154A5',
    fontSize: 14,
  },
  button: {
    marginTop: 12,
    marginBottom: 12,
  },
  switchPageLink: {
    alignSelf: 'center',
  },
  switchPageText: {
    fontSize: 14,
    color: '#6B7280',
  },
  linkText: {
    color: '#3154A5',
    fontWeight: '600',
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
    flexDirection: 'row',
    width: '100%',
    gap: 10,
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

export default SignInScreen; 