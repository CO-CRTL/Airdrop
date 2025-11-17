import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import * as Linking from 'expo-linking';

interface OAuthLoginPromptProps {
  visible: boolean;
  onClose: () => void;
  serviceName: string;
  serviceDescription?: string;
  oauthProvider?: 'google' | 'polymarket' | 'discord' | 'twitter' | 'github' | 'apple';
  onOAuthConnect?: () => void;
  message?: string;
}

const OAuthLoginPrompt: React.FC<OAuthLoginPromptProps> = ({
  visible,
  onClose,
  serviceName,
  serviceDescription,
  oauthProvider,
  onOAuthConnect,
  message,
}) => {
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();

  const handleOAuthConnect = () => {
    if (onOAuthConnect) {
      onOAuthConnect();
    } else {
      // Open OAuth in web browser
      const oauthUrls: { [key: string]: string } = {
        google: 'https://accounts.google.com/o/oauth2/v2/auth',
        polymarket: 'https://polymarket.com/',
        discord: 'https://discord.com/api/oauth2/authorize',
        twitter: 'https://twitter.com/i/oauth2/authorize',
        github: 'https://github.com/login/oauth/authorize',
        apple: 'https://appleid.apple.com/auth/authorize',
      };

      if (oauthProvider && oauthUrls[oauthProvider]) {
        Linking.openURL(oauthUrls[oauthProvider]);
      }
    }
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.iconContainer}>
            <Ionicons name="lock-closed" size={48} color={theme.colors.primary} />
          </View>
          
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Connect {serviceName}
          </Text>
          
          {serviceDescription && (
            <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
              {serviceDescription}
            </Text>
          )}
          
          {message && (
            <Text style={[styles.message, { color: theme.colors.textSecondary }]}>
              {message}
            </Text>
          )}
          
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Sign in with {oauthProvider || 'OAuth'} to access this feature
          </Text>
          
          <TouchableOpacity
            style={[styles.connectButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleOAuthConnect}
          >
            <Ionicons name="log-in" size={20} color="#FFFFFF" />
            <Text style={styles.connectButtonText}>
              Sign in with {oauthProvider ? oauthProvider.charAt(0).toUpperCase() + oauthProvider.slice(1) : 'OAuth'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={onClose}
          >
            <Text style={[styles.cancelButtonText, { color: theme.colors.textSecondary }]}>
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  iconContainer: {
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: '100%',
    marginBottom: 12,
    gap: 8,
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default OAuthLoginPrompt;


