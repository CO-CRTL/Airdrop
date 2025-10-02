import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import OAuthWalletBackupModal from './OAuthWalletBackupModal';
import { useOAuthWalletBackup } from '../hooks/useOAuthWalletBackup';

/**
 * Example component showing how to integrate OAuth wallet creation
 * This would typically be part of your main authentication flow
 */
const OAuthIntegrationExample: React.FC = () => {
  const {
    showBackupModal,
    oauthUser,
    handleOAuthSignIn,
    handleBackupComplete,
    handleBackupCancel,
  } = useOAuthWalletBackup();

  const handleGoogleSignIn = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithGoogle();
      handleOAuthSignIn(result);
    } catch (error) {
      console.error('Google sign in error:', error);
      Alert.alert('Error', 'Failed to sign in with Google');
    }
  };

  const handleAppleSignIn = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithApple();
      handleOAuthSignIn(result);
    } catch (error) {
      console.error('Apple sign in error:', error);
      Alert.alert('Error', 'Failed to sign in with Apple');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>OAuth Wallet Integration</Text>
      <Text style={styles.subtitle}>
        Sign in to create your secure Cardano wallet
      </Text>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.googleButton} onPress={handleGoogleSignIn}>
          <Ionicons name="logo-google" size={20} color="#FFFFFF" />
          <Text style={styles.buttonText}>Sign in with Google</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.appleButton} onPress={handleAppleSignIn}>
          <Ionicons name="logo-apple" size={20} color="#FFFFFF" />
          <Text style={styles.buttonText}>Sign in with Apple</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoContainer}>
        <Ionicons name="shield-checkmark" size={20} color="#34c759" />
        <Text style={styles.infoText}>
          Your wallet credentials are encrypted and stored securely on your device
        </Text>
      </View>

      {/* OAuth Wallet Backup Modal */}
      {oauthUser?.walletCredentials && (
        <OAuthWalletBackupModal
          visible={showBackupModal}
          onClose={handleBackupCancel}
          onBackupComplete={handleBackupComplete}
          credentials={oauthUser.walletCredentials}
          provider={oauthUser.provider}
          providerId={oauthUser.id}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
  },
  buttonContainer: {
    gap: 16,
    marginBottom: 32,
  },
  googleButton: {
    backgroundColor: '#4285f4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
  },
  appleButton: {
    backgroundColor: '#000000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#2d5a2d',
    flex: 1,
  },
});

export default OAuthIntegrationExample;
