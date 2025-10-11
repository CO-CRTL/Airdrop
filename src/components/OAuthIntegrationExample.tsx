import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import { OAUTH_PROVIDERS } from '../config/OAuthProviderConfig';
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

  const handleUnitySignIn = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithUnity();
      handleOAuthSignIn(result);
    } catch (error) {
      console.error('Unity sign in error:', error);
      Alert.alert('Error', 'Failed to sign in with Unity');
    }
  };

  const handleGitHubSignIn = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithGitHub();
      handleOAuthSignIn(result);
    } catch (error) {
      console.error('GitHub sign in error:', error);
      Alert.alert('Error', 'Failed to sign in with GitHub');
    }
  };

  const handleLinkedInSignIn = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithLinkedIn();
      handleOAuthSignIn(result);
    } catch (error) {
      console.error('LinkedIn sign in error:', error);
      Alert.alert('Error', 'Failed to sign in with LinkedIn');
    }
  };

  const handleRedditSignIn = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithReddit();
      handleOAuthSignIn(result);
    } catch (error) {
      console.error('Reddit sign in error:', error);
      Alert.alert('Error', 'Failed to sign in with Reddit');
    }
  };

  const handleTwitchSignIn = async () => {
    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithTwitch();
      handleOAuthSignIn(result);
    } catch (error) {
      console.error('Twitch sign in error:', error);
      Alert.alert('Error', 'Failed to sign in with Twitch');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>OAuth Wallet Integration</Text>
      <Text style={styles.subtitle}>
        Sign in to create your secure Cardano wallet
      </Text>

      <View style={styles.buttonContainer}>
        {OAUTH_PROVIDERS.map((provider) => {
          return (
            <TouchableOpacity 
              key={provider.id}
              style={[
                styles.oauthButton,
                { backgroundColor: provider.color }
              ]} 
              onPress={() => {
                if (provider.id === 'google') {
                  handleGoogleSignIn();
                } else if (provider.id === 'discord') {
                  // TODO: Implement Discord sign-in
                } else if (provider.id === 'unity') {
                  handleUnitySignIn();
                } else if (provider.id === 'github') {
                  handleGitHubSignIn();
                } else if (provider.id === 'linkedin') {
                  handleLinkedInSignIn();
                } else if (provider.id === 'reddit') {
                  handleRedditSignIn();
                } else if (provider.id === 'twitch') {
                  handleTwitchSignIn();
                } else {
                  Alert.alert('Coming Soon', `${provider.displayName} integration coming soon!`);
                }
              }}
            >
              <Ionicons name={provider.icon as any} size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Sign in with {provider.displayName}</Text>
              {provider.recommended && (
                <View style={styles.recommendedIcon}>
                  <Ionicons name="star" size={12} color="#FFD700" />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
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
  oauthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
    marginBottom: 12,
  },
  recommendedIcon: {
    marginLeft: 8,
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
