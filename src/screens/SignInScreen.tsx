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
  const { login, bypassLogin, forgotPassword } = useAuth();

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

    setLoading(true);
    try {
      const success = await bypassLogin();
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
      setErrors(prev => ({ ...prev, general: 'Failed to sign in. Please try again.' }));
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
    // Navigate to main screen (HomeScreen)
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      })
    );
  };

  // Always enable the sign in button since we're using bypass login
  const isFormValid = true;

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
                    value={loginData.password}
                    onChangeText={(text) => setLoginData(prev => ({ ...prev, password: text }))}
                    placeholder="Enter your password"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    textContentType="password"
                    autoComplete="password"
                    onSubmitEditing={handleLogin}
                  />
                  {errors.password ? (
                    <Text style={styles.fieldErrorText}>{errors.password}</Text>
                  ) : null}
                  <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPassword}>
                    <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.bottomSection}>
                  <TouchableOpacity onPress={handleLogin} style={[styles.bottomButtonFull, !isFormValid && styles.bottomButtonDisabled]} disabled={!isFormValid || loading}>
                    <Image
                      source={require('../../assets/SignIn/snektwitter.png')}
                      style={styles.snekIcon}
                      resizeMode="contain"
                    />
                    <Text style={[styles.bottomButtonText, !isFormValid && styles.bottomButtonTextDisabled]}>
                      {loading ? 'Signing In...' : 'Sign In'}
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity onPress={navigateToSignUp} style={[styles.bottomButtonFull, styles.signUpButton]}>
                    <Text style={[styles.bottomButtonText, styles.signUpButtonText]}>
                      Don't have an account? <Text style={styles.signUpLinkText}>Sign Up</Text>
                    </Text>
                  </TouchableOpacity>
                </View>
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
    paddingTop: 37,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 17,
    color: '#1F2937',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 37,
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  logoContainer: {
    width: 120,
    height: 120,
    marginBottom: 29,
  },
  authImage: {
    width: '100%',
    height: '100%',
  },
  formContainer: {
    width: '100%',
    marginTop: 13,
    paddingBottom: 24,
  },
  inputContainer: {
    marginBottom: 25,
  },
  inputLabel: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 13,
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
  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: 8,
    marginBottom: 0,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  forgotPasswordText: {
    color: '#3154A5',
    fontSize: 14,
    fontWeight: '500',
  },
  button: {
    marginTop: 16,
    marginBottom: 16,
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
    marginBottom: 37,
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
    paddingBottom: 0,
    marginTop: 24,
    gap: 12,
  },
  bottomButton: {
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
  bottomButtonFull: {
    width: '100%',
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
  snekIcon: {
    width: 20,
    height: 20,
    marginRight: 8,
  },
  signUpButton: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    marginTop: 8,
  },
  signUpButtonText: {
    color: '#6B7280',
    fontWeight: '400',
    fontSize: 14,
  },
  signUpLinkText: {
    color: '#3154A5',
    fontWeight: '500',
    fontSize: 14,
  },
});

export default SignInScreen; 