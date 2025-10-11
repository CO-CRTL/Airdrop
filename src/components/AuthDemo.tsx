import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import EnhancedSignInScreen from './EnhancedSignInScreen';
import PasswordPolicySettings from './PasswordPolicySettings';
import TOTPSetup from './TOTPSetup';
import EnhancedAuthService from '../services/EnhancedAuthService';

const AuthDemo: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<'menu' | 'signin' | 'passwordPolicy' | 'totpSetup'>('menu');
  const [user, setUser] = useState<any>(null);

  const handleSignInSuccess = (authUser: any) => {
    setUser(authUser);
    setCurrentScreen('menu');
    Alert.alert('Success', `Welcome ${authUser.username}!`);
  };

  const handleSignUp = () => {
    Alert.alert('Sign Up', 'Sign up functionality would be implemented here');
  };

  const handlePasswordPolicyClose = () => {
    setCurrentScreen('menu');
  };

  const handleTOTPSetupSuccess = () => {
    setCurrentScreen('menu');
    Alert.alert('Success', 'Google Authenticator setup completed!');
  };

  const handleTOTPSetupCancel = () => {
    setCurrentScreen('menu');
  };

  const handleSignOut = async () => {
    try {
      await EnhancedAuthService.signOut();
      setUser(null);
      Alert.alert('Success', 'Signed out successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to sign out');
    }
  };

  const testPasswordValidation = () => {
    const testPasswords = [
      'password123',
      'Password123!',
      'weak',
      'StrongP@ssw0rd',
    ];

    testPasswords.forEach(password => {
      const validation = EnhancedAuthService.validatePassword(password);
      Alert.alert(
        'Password Validation',
        `Password: "${password}"\nValid: ${validation.valid}\nErrors: ${validation.errors.join(', ') || 'None'}`
      );
    });
  };

  if (currentScreen === 'signin') {
    return (
      <EnhancedSignInScreen
        onSuccess={handleSignInSuccess}
        onSignUp={handleSignUp}
      />
    );
  }

  if (currentScreen === 'passwordPolicy') {
    return (
      <PasswordPolicySettings onClose={handlePasswordPolicyClose} />
    );
  }

  if (currentScreen === 'totpSetup') {
    return (
      <TOTPSetup
        onSuccess={handleTOTPSetupSuccess}
        onCancel={handleTOTPSetupCancel}
      />
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Enhanced Authentication Demo</Text>
        <Text style={styles.subtitle}>
          Test the new authentication features
        </Text>

        {user ? (
          <View style={styles.userInfo}>
            <Text style={styles.userTitle}>Signed in as:</Text>
            <Text style={styles.userName}>{user.username}</Text>
            <Text style={styles.userEmail}>{user.email}</Text>
            <Text style={styles.userMethod}>Method: {user.authMethod}</Text>
            {user.mfaEnabled && (
              <Text style={styles.mfaStatus}>✓ MFA Enabled</Text>
            )}
            {user.totpEnabled && (
              <Text style={styles.totpStatus}>✓ TOTP Enabled</Text>
            )}
          </View>
        ) : (
          <View style={styles.notSignedIn}>
            <Text style={styles.notSignedInText}>Not signed in</Text>
          </View>
        )}

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.button}
            onPress={() => setCurrentScreen('signin')}
          >
            <Text style={styles.buttonText}>
              {user ? 'Switch Account' : 'Sign In'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={() => setCurrentScreen('passwordPolicy')}
          >
            <Text style={styles.buttonText}>Password Policy Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={() => setCurrentScreen('totpSetup')}
          >
            <Text style={styles.buttonText}>Setup Google Authenticator</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={testPasswordValidation}
          >
            <Text style={styles.buttonText}>Test Password Validation</Text>
          </TouchableOpacity>

          {user && (
            <TouchableOpacity
              style={[styles.button, styles.signOutButton]}
              onPress={handleSignOut}
            >
              <Text style={[styles.buttonText, styles.signOutButtonText]}>
                Sign Out
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.featuresList}>
          <Text style={styles.featuresTitle}>New Features:</Text>
          <Text style={styles.featureItem}>✓ Email + Password authentication</Text>
          <Text style={styles.featureItem}>✓ Email OTP-only authentication</Text>
          <Text style={styles.featureItem}>✓ Google Authenticator TOTP support</Text>
          <Text style={styles.featureItem}>✓ Enhanced password policies</Text>
          <Text style={styles.featureItem}>✓ Password reset with OTP verification</Text>
          <Text style={styles.featureItem}>✓ MFA challenge handling</Text>
          <Text style={styles.featureItem}>✓ Configurable password requirements</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  userInfo: {
    backgroundColor: '#e8f5e8',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#4caf50',
  },
  userTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2e7d32',
    marginBottom: 8,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  userMethod: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  mfaStatus: {
    fontSize: 14,
    color: '#4caf50',
    fontWeight: '600',
  },
  totpStatus: {
    fontSize: 14,
    color: '#2196f3',
    fontWeight: '600',
  },
  notSignedIn: {
    backgroundColor: '#fff3cd',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ffc107',
  },
  notSignedInText: {
    fontSize: 16,
    color: '#856404',
    textAlign: 'center',
  },
  buttonContainer: {
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  signOutButton: {
    backgroundColor: '#ff4444',
  },
  signOutButtonText: {
    color: '#fff',
  },
  featuresList: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  featureItem: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
});

export default AuthDemo;

