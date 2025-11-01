import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import DiscordVoiceService from '../services/DiscordVoiceService';
import { useTheme } from '../context/ThemeContext';
import { getSignupPresetsOrdered, getProviderConfig } from '../config/OAuthProviderConfig';

interface ComprehensiveLoginScreenProps {
  onSuccess: (user: any) => void;
  onSignUp: () => void;
}

interface LoginProvider {
  id: string;
  name: string;
  icon: string;
  color: string;
  method: () => Promise<any>;
  isAvailable: boolean;
}

const ComprehensiveLoginScreen: React.FC<ComprehensiveLoginScreenProps> = ({
  onSuccess,
  onSignUp,
}) => {
  const { theme } = useTheme();
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [showDiscordFeatures, setShowDiscordFeatures] = useState(false);

  const oauthService = OAuthService.getInstance();

  // Define all OAuth providers according to your corrected layout
  // Primary OAuth providers (Google and Discord only)
  const primaryOAuthProviders: LoginProvider[] = [
    {
      id: 'google',
      name: 'Google',
      icon: 'logo-google',
      color: '#4285F4',
      method: () => oauthService.signInWithGoogle(),
      isAvailable: true,
    },
    {
      id: 'discord',
      name: 'Discord',
      icon: 'logo-discord',
      color: '#5865F2',
      method: () => oauthService.signInWithDiscord(),
      isAvailable: true,
    },
  ];

  // Additional OAuth providers (available in settings)
  const additionalOAuthProviders: LoginProvider[] = [
    {
      id: 'twitch',
      name: 'Twitch',
      icon: 'logo-twitch',
      color: '#9146FF',
      method: () => oauthService.signInWithTwitch(),
      isAvailable: true,
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: 'logo-facebook',
      color: '#1877F2',
      method: () => oauthService.signInWithFacebook(),
      isAvailable: true,
    },
    {
      id: 'claude',
      name: 'Claude',
      icon: 'chatbubbles',
      color: '#FF6B6B',
      method: () => oauthService.signInWithClaude(),
      isAvailable: false,
    },
    {
      id: 'outlook',
      name: 'Outlook',
      icon: 'mail',
      color: '#0078D4',
      method: () => oauthService.signInWithOutlook(),
      isAvailable: true,
    },
    {
      id: 'shopify',
      name: 'Shopify',
      icon: 'storefront',
      color: '#96BF48',
      method: () => oauthService.signInWithShopify(),
      isAvailable: true,
    },
    {
      id: 'github',
      name: 'GitHub',
      icon: 'logo-github',
      color: '#333333',
      method: () => oauthService.signInWithGitHub(),
      isAvailable: true,
    },
    {
      id: 'itch',
      name: 'itch.io',
      icon: 'game-controller',
      color: '#FA5C5C',
      method: () => oauthService.signInWithItch(),
      isAvailable: true,
    },
    {
      id: 'slack',
      name: 'Slack',
      icon: 'logo-slack',
      color: '#4A154B',
      method: () => oauthService.signInWithSlack(),
      isAvailable: true,
    },
    {
      id: 'stripe',
      name: 'Stripe',
      icon: 'card',
      color: '#635BFF',
      method: () => oauthService.signInWithStripe(),
      isAvailable: true,
    },
  ];

  // Additional login methods (Bottom row: RECOVERY PHRASE - CREATE WALLET)
  const additionalMethods: LoginProvider[] = [
    {
      id: 'recovery_phrase',
      name: 'Recovery Phrase',
      icon: 'key',
      color: '#FF9500',
      method: () => oauthService.signInWithRecoveryPhrase(),
      isAvailable: false,
    },
    {
      id: 'create_wallet',
      name: 'Create Wallet',
      icon: 'add-circle',
      color: '#5856D6',
      method: () => oauthService.signInWithCreateWallet(),
      isAvailable: false,
    },
  ];

  const handleProviderLogin = async (provider: LoginProvider) => {
    if (!provider.isAvailable) {
      Alert.alert('Coming Soon', `${provider.name} integration is coming soon!`);
      return;
    }

    setIsLoading(true);
    setLoadingProvider(provider.id);

    try {
      const result = await provider.method();
      
      if (result.success && result.user) {
        onSuccess(result.user);
      } else {
        Alert.alert('Login Failed', result.error || 'An error occurred during login');
      }
    } catch (error: any) {
      Alert.alert('Login Error', error.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
      setLoadingProvider(null);
    }
  };

  const handleDiscordFeatures = () => {
    setShowDiscordFeatures(!showDiscordFeatures);
  };

  const renderProviderButton = (provider: LoginProvider) => (
    <TouchableOpacity
      key={provider.id}
      style={[
        styles.providerButton,
        { backgroundColor: provider.color },
        !provider.isAvailable && styles.disabledButton
      ]}
      onPress={() => handleProviderLogin(provider)}
      disabled={isLoading || !provider.isAvailable}
    >
      {loadingProvider === provider.id ? (
        <ActivityIndicator color="#fff" size="small" />
      ) : (
        <>
          <Ionicons name={provider.icon as any} size={20} color="#fff" />
          <Text style={styles.providerButtonText}>{provider.name}</Text>
        </>
      )}
    </TouchableOpacity>
  );

  // Build Sign-up presets based on ordered config
  const signupPresetProviders: LoginProvider[] = getSignupPresetsOrdered()
    .map(id => {
      const cfg = getProviderConfig(id);
      if (!cfg) return null;
      // Map to available OAuthService methods where implemented
      const methodMap: Record<string, () => Promise<any>> = {
        google: () => oauthService.signInWithGoogle(),
        discord: () => oauthService.signInWithDiscord(),
        microsoft: () => oauthService.signInWithOutlook(),
        outlook: () => oauthService.signInWithOutlook(),
        facebook: () => oauthService.signInWithFacebook(),
        twitch: () => oauthService.signInWithTwitch(),
        github: () => oauthService.signInWithGitHub(),
        itch: () => oauthService.signInWithItch(),
        slack: () => oauthService.signInWithSlack(),
        stripe: () => oauthService.signInWithStripe(),
        zoom: () => oauthService.signInWithZoom?.(),
        notion: () => oauthService.signInWithNotion?.(),
        yahoo: () => oauthService.signInWithYahoo?.(),
        gitlab: () => oauthService.signInWithGitLab?.(),
        medium: () => oauthService.signInWithMedium?.(),
        pinterest: () => oauthService.signInWithPinterest?.(),
        'recovery_phrase': () => oauthService.signInWithRecoveryPhrase(),
        'create_wallet': () => oauthService.signInWithCreateWallet(),
      } as any;

      const method = methodMap[id];
      const isAvailable = typeof method === 'function';

      return {
        id: cfg.id,
        name: cfg.displayName,
        icon: cfg.icon,
        color: cfg.color,
        method: isAvailable ? method : async () => { throw new Error('Not implemented'); },
        isAvailable,
      } as LoginProvider;
    })
    .filter(Boolean) as LoginProvider[];

  const renderDiscordFeatures = () => {
    if (!showDiscordFeatures) return null;

    return (
      <View style={styles.discordFeaturesContainer}>
        <Text style={styles.discordFeaturesTitle}>Discord Features</Text>
        <View style={styles.discordFeaturesGrid}>
          <TouchableOpacity
            style={[styles.discordFeatureButton, { backgroundColor: '#5865F2' }]}
            onPress={() => {
              Alert.alert('Voice Call', 'Voice calling feature coming soon!');
            }}
          >
            <Ionicons name="mic" size={24} color="#fff" />
            <Text style={styles.discordFeatureText}>Voice Call</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.discordFeatureButton, { backgroundColor: '#5865F2' }]}
            onPress={() => {
              Alert.alert('Screen Share', 'Screen sharing feature coming soon!');
            }}
          >
            <Ionicons name="desktop" size={24} color="#fff" />
            <Text style={styles.discordFeatureText}>Screen Share</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.discordFeatureButton, { backgroundColor: '#5865F2' }]}
            onPress={() => {
              Alert.alert('Video Call', 'Video calling feature coming soon!');
            }}
          >
            <Ionicons name="videocam" size={24} color="#fff" />
            <Text style={styles.discordFeatureText}>Video Call</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Choose your preferred sign-in method</Text>

          {/* Primary OAuth Providers (Google and Discord) */}
          <View style={styles.primaryProvidersContainer}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Sign in with
            </Text>
            <View style={styles.primaryProvidersGrid}>
              {primaryOAuthProviders.map(renderProviderButton)}
            </View>
            
            {/* More Options Link */}
            <TouchableOpacity
              style={styles.moreOptionsButton}
              onPress={() => {
                Alert.alert(
                  'More Sign-in Options',
                  'Additional sign-in providers are available in Settings > Account > Sign-in Methods',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Text style={[styles.moreOptionsText, { color: theme.colors.primary }]}>
                More sign-in options available in Settings
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Discord Features Toggle */}
          <TouchableOpacity
            style={styles.discordToggle}
            onPress={handleDiscordFeatures}
          >
            <Ionicons name="logo-discord" size={24} color="#5865F2" />
            <Text style={styles.discordToggleText}>
              Discord Features {showDiscordFeatures ? '▼' : '▶'}
            </Text>
          </TouchableOpacity>

          {renderDiscordFeatures()}

          {/* Sign-up Integrations Preset */}
          <View style={{ marginTop: 10 }}>
            <Text style={styles.sectionTitle}>Sign up with integrations</Text>
            <Text style={{ textAlign: 'center', color: '#666', marginBottom: 10 }}>
              3-Party integrations for OAuth 2.0 and API access. Airdrop and connect to integrate!
            </Text>
            <View style={styles.providersContainer}>
              {signupPresetProviders.map(renderProviderButton)}
            </View>
          </View>

          {/* Additional Methods */}
          <View style={styles.additionalMethodsContainer}>
            <Text style={styles.sectionTitle}>Other Options</Text>
            <View style={styles.additionalMethodsGrid}>
              {additionalMethods.map(renderProviderButton)}
            </View>
          </View>

          {/* Sign Up Link */}
          <TouchableOpacity style={styles.signUpButton} onPress={onSignUp}>
            <Text style={styles.signUpText}>
              Don't have an account? <Text style={styles.signUpLink}>Sign Up</Text>
            </Text>
          </TouchableOpacity>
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
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  providersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 20,
  },
  primaryProvidersContainer: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  primaryProvidersGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  moreOptionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
    marginTop: 8,
  },
  moreOptionsText: {
    fontSize: 14,
    fontWeight: '500',
    marginRight: 4,
  },
  providerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    margin: 4,
    minWidth: 120,
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  providerButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  discordToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    marginVertical: 10,
  },
  discordToggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#5865F2',
    marginLeft: 8,
  },
  discordFeaturesContainer: {
    backgroundColor: '#f0f0f0',
    borderRadius: 15,
    padding: 20,
    marginVertical: 10,
  },
  discordFeaturesTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 15,
  },
  discordFeaturesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  discordFeatureButton: {
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    minWidth: 80,
  },
  discordFeatureText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },
  additionalMethodsContainer: {
    marginTop: 20,
  },
  additionalMethodsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  signUpButton: {
    marginTop: 30,
    alignItems: 'center',
  },
  signUpText: {
    fontSize: 16,
    color: '#666',
  },
  signUpLink: {
    color: '#007AFF',
    fontWeight: '600',
  },
});

export default ComprehensiveLoginScreen;
