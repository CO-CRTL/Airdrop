import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import EnhancedAuthService from '../services/EnhancedAuthService';
import EmailOTPSignIn from './EmailOTPSignIn';
import TOTPSetup from './TOTPSetup';

interface EnhancedSignInScreenProps {
  onSuccess: (user: any) => void;
  onSignUp: () => void;
}

/**
 * @deprecated Email authentication is disabled for security. Use OAuthLoginModal or ComprehensiveLoginScreen instead.
 */
type SignInMethod = 'email_password' | 'email_otp' | 'totp_setup';

/**
 * @deprecated This component uses email authentication which is disabled for security.
 * Use OAuthLoginModal or ComprehensiveLoginScreen instead which only support OAuth.
 */
const EnhancedSignInScreen: React.FC<EnhancedSignInScreenProps> = ({
  onSuccess,
  onSignUp,
}) => {
  const [method, setMethod] = useState<SignInMethod>('email_password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showTOTPSetup, setShowTOTPSetup] = useState(false);

  const handleEmailPasswordSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await EnhancedAuthService.signInWithPassword(email, password);
      
      if (result.success) {
        if (result.requiresMFA) {
          // Handle MFA challenge
          Alert.alert(
            'Two-Factor Authentication',
            'Please enter the code from your authenticator app',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Enter Code',
                onPress: () => {
                  // In a real app, you would show a TOTP input modal
                  Alert.prompt(
                    'Enter TOTP Code',
                    'Enter the 6-digit code from your authenticator app',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Verify',
                        onPress: async (code) => {
                          if (code) {
                            const totpResult = await EnhancedAuthService.confirmTOTP(code, result.session);
                            if (totpResult.success && totpResult.user) {
                              onSuccess(totpResult.user);
                            } else {
                              setError(totpResult.error || 'Invalid TOTP code');
                            }
                          }
                        },
                      },
                    ],
                    'plain-text',
                    '',
                    'number-pad'
                  );
                },
              },
            ]
          );
        } else if (result.user) {
          onSuccess(result.user);
        }
      } else {
        setError(result.error || 'Sign-in failed');
      }
    } catch (error) {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailOTPSuccess = (user: any) => {
    onSuccess(user);
  };

  const handleTOTPSetupSuccess = () => {
    setShowTOTPSetup(false);
    Alert.alert('Success', 'Google Authenticator has been set up successfully!');
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Email Required', 'Please enter your email address first');
      return;
    }

    try {
      const result = await EnhancedAuthService.resetPasswordWithOTP(email);
      if (result.success) {
        Alert.alert(
          'Password Reset',
          'A password reset code has been sent to your email. Please check your inbox.',
          [
            { text: 'OK' },
            {
              text: 'Enter Code',
              onPress: () => {
                Alert.prompt(
                  'Reset Password',
                  'Enter the code from your email and your new password',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Reset',
                      onPress: async (code) => {
                        if (code) {
                          Alert.prompt(
                            'New Password',
                            'Enter your new password',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Confirm',
                                onPress: async (newPassword) => {
                                  if (newPassword) {
                                    const resetResult = await EnhancedAuthService.confirmPasswordReset(
                                      email,
                                      code,
                                      newPassword
                                    );
                                    if (resetResult.success) {
                                      Alert.alert('Success', 'Password has been reset successfully!');
                                    } else {
                                      Alert.alert('Error', resetResult.error || 'Password reset failed');
                                    }
                                  }
                                },
                              },
                            ],
                            'secure-text'
                          );
                        }
                      },
                    },
                  ],
                  'plain-text',
                  '',
                  'number-pad'
                );
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to send reset code');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    }
  };

  if (showTOTPSetup) {
    return (
      <TOTPSetup
        onSuccess={handleTOTPSetupSuccess}
        onCancel={() => setShowTOTPSetup(false)}
      />
    );
  }

  if (method === 'email_otp') {
    return (
      <EmailOTPSignIn
        onSuccess={handleEmailOTPSuccess}
        onBack={() => setMethod('email_password')}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to your account</Text>

          <View style={styles.methodSelector}>
            <TouchableOpacity
              style={[
                styles.methodButton,
                method === 'email_password' && styles.methodButtonActive,
              ]}
              onPress={() => setMethod('email_password')}
            >
              <Text
                style={[
                  styles.methodButtonText,
                  method === 'email_password' && styles.methodButtonTextActive,
                ]}
              >
                Email & Password
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.methodButton,
                method === 'email_otp' && styles.methodButtonActive,
              ]}
              onPress={() => setMethod('email_otp')}
            >
              <Text
                style={[
                  styles.methodButtonText,
                  method === 'email_otp' && styles.methodButtonTextActive,
                ]}
              >
                One time code
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isLoading}
            />
          </View>

          {method === 'email_password' && (
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                secureTextEntry
                editable={!isLoading}
              />
            </View>
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.signInButton, isLoading && styles.signInButtonDisabled]}
            onPress={handleEmailPasswordSignIn}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.signInButtonText}>
                {method === 'email_password' ? 'Sign In' : 'Send Code'}
              </Text>
            )}
          </TouchableOpacity>

          {method === 'email_password' && (
            <TouchableOpacity style={styles.forgotPasswordButton} onPress={handleForgotPassword}>
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>
          )}

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.totpButton}
            onPress={() => setShowTOTPSetup(true)}
          >
            <Text style={styles.totpButtonText}>Set up Google Authenticator</Text>
          </TouchableOpacity>

          <View style={styles.signUpContainer}>
            <Text style={styles.signUpText}>Don't have an account? </Text>
            <TouchableOpacity onPress={onSignUp}>
              <Text style={styles.signUpLink}>Sign up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 40,
  },
  methodSelector: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 30,
  },
  methodButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  methodButtonActive: {
    backgroundColor: '#007AFF',
  },
  methodButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
  },
  methodButtonTextActive: {
    color: '#fff',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  signInButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  signInButtonDisabled: {
    backgroundColor: '#ccc',
  },
  signInButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  forgotPasswordButton: {
    alignItems: 'center',
    marginBottom: 30,
  },
  forgotPasswordText: {
    color: '#007AFF',
    fontSize: 16,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 30,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  dividerText: {
    marginHorizontal: 16,
    color: '#666',
    fontSize: 14,
  },
  totpButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 30,
  },
  totpButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '500',
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signUpText: {
    color: '#666',
    fontSize: 16,
  },
  signUpLink: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 15,
  },
});

export default EnhancedSignInScreen;

