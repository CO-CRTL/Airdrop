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
import { AuthStackParamList, RootStackParamList } from '../navigation/types';
import { useAuth } from '../context/AWSAuthContext';
import Button from '../components/Button';
import { Auth } from 'aws-amplify';

type AuthScreenNavigationProp = StackNavigationProp<
  AuthStackParamList & RootStackParamList,
  'SignIn' | 'Main'
>;

type TabType = 'login' | 'register';

const AuthScreen: React.FC = () => {
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const { login, register, forgotPassword } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('login');

  // Login state
  const [loginData, setLoginData] = useState({
    email: '',
    password: '',
  });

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

  const handleLogin = async () => {
    // Clear previous errors
    setErrors({
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      general: '',
    });

    if (!loginData.email || !loginData.password) {
      setErrors(prev => ({ ...prev, general: 'Please fill in all fields' }));
      return;
    }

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
          [{ text: 'OK', onPress: () => setActiveTab('login') }]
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

  const testAWSConfig = async () => {
    try {
      console.log('Testing AWS Configuration...');
      
      if (Platform.OS === 'web') {
        console.log('⚠️ Web platform detected - AWS Auth may have limited functionality');
        Alert.alert('Info', 'Web platform detected. AWS authentication has limited functionality on web. Please test on mobile for full AWS features.');
        return;
      }
      
      const currentConfig = await Auth.currentCredentials();
      console.log('✅ AWS Configuration Test:', {
        authenticated: currentConfig?.authenticated,
        identityId: currentConfig?.identityId,
      });
      Alert.alert('Success', 'AWS Configuration is working!');
    } catch (error: any) {
      console.error('❌ AWS Configuration Test Failed:', error);
        Alert.alert('Error', `AWS Configuration test failed: ${error?.message || 'Unknown error'}`);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={true}
          bounces={true}
          alwaysBounceVertical={true}
        >
          <View style={styles.content}>
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'login' && styles.activeTab]}
                onPress={() => setActiveTab('login')}
              >
                <Text style={[styles.tabText, activeTab === 'login' && styles.activeTabText]}>
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'register' && styles.activeTab]}
                onPress={() => setActiveTab('register')}
              >
                <Text style={[styles.tabText, activeTab === 'register' && styles.activeTabText]}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.title}>Welcome to Cardano Online</Text>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                style={styles.authImage}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.subtitle}>
              {activeTab === 'login' ? 'Mining and Airdrops for everyone, everyday.' : 'Create an account to get started'}
            </Text>

            {errors.general ? (
              <Text style={styles.errorText}>{errors.general}</Text>
            ) : null}

            <Button
              title="Test AWS Config"
              onPress={testAWSConfig}
              style={styles.button}
            />

            {activeTab === 'login' ? (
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
                </View>

                <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPassword}>
                  <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                </TouchableOpacity>

                <Button
                  title="Sign In"
                  onPress={handleLogin}
                  loading={loading}
                  style={styles.button}
                />
              </View>
            ) : (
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
              </View>
            )}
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
  },
  content: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    width: '100%',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#E5E7EB',
  },
  activeTab: {
    borderBottomColor: '#3154A5',
  },
  tabText: {
    fontSize: 16,
    color: '#6B7280',
  },
  activeTabText: {
    color: '#3154A5',
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  logoContainer: {
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  authImage: {
    width: '100%',
    height: '100%',
  },
  formContainer: {
    width: '100%',
    marginTop: 20,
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
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 20,
  },
  forgotPasswordText: {
    color: '#3154A5',
    fontSize: 14,
  },
  button: {
    marginTop: 10,
  },
});

export default AuthScreen; 