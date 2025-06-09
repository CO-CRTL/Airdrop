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
            <View style={styles.header}>
              <TouchableOpacity onPress={navigateToSignIn} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <Text style={styles.title}>Create a account to get started!</Text>
            
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                style={styles.authImage}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.subtitle}>
              Create an account to get started
            </Text>

            {errors.general ? (
              <Text style={styles.errorText}>{errors.general}</Text>
            ) : null}

            <View style={styles.socialButtonsContainer}>
              <TouchableOpacity style={styles.socialButton} onPress={() => handleSocialAuth('google')}>
                <Ionicons name="logo-google" size={20} color="#DB4437" />
                <Text style={styles.socialButtonText}>Continue with Google</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.socialButton} onPress={() => handleSocialAuth('apple')}>
                <Ionicons name="logo-apple" size={20} color="#000" />
                <Text style={styles.socialButtonText}>Continue with Apple</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or sign up with email</Text>
              <View style={styles.dividerLine} />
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

              <Button
                title="Sign Up"
                onPress={handleRegister}
                loading={loading}
                style={styles.button}
              />

              <TouchableOpacity onPress={navigateToSignIn} style={styles.switchPageLink}>
                <Text style={styles.switchPageText}>
                  Already have an account? <Text style={styles.linkText}>Sign In</Text>
                </Text>
              </TouchableOpacity>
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
    paddingBottom: 100,
  },
  content: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'flex-start'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'flex-start',
    marginBottom: 10,
    paddingHorizontal: 0,
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
    marginTop: 15,
    paddingBottom: 20,
  },
  inputContainer: {
    marginBottom: 15,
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
  button: {
    marginTop: 10,
    marginBottom: 20,
  },
  switchPageLink: {
    alignSelf: 'center',
    marginTop: 10,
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
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
  },
  socialButtonText: {
    marginLeft: 10,
    fontSize: 14,
    color: '#374151',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D1D5DB',
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 14,
    color: '#6B7280',
  },
});

export default SignUpScreen; 