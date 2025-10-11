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
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [showDiscordFeatures, setShowDiscordFeatures] = useState(false);

  const oauthService = OAuthService.getInstance();

  // Define OAuth providers organized by rows
  const oauthProvidersByRow = [
    // Row 1: GOOGLE - DISCORD - UNITY - TWITCH
    [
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
      {
        id: 'unity',
        name: 'Unity',
        icon: 'game-controller',
        color: '#000000',
        method: () => oauthService.signInWithUnity(),
        isAvailable: false,
      },
      {
        id: 'twitch',
        name: 'Twitch',
        icon: 'logo-twitch',
        color: '#9146FF',
        method: () => oauthService.signInWithTwitch(),
        isAvailable: true,
      },
    ],
    // Row 2: VESPR - ETERNL - TOKEO - META MASK - BEGIN
    [
      {
        id: 'vespr',
        name: 'Vespr',
        icon: 'wallet',
        color: '#00D4AA',
        method: () => oauthService.signInWithVespr(),
        isAvailable: false,
      },
      {
        id: 'eternl',
        name: 'Eternl',
        icon: 'wallet',
        color: '#FF6B35',
        method: () => oauthService.signInWithEternl(),
        isAvailable: false,
      },
      {
        id: 'tokeo',
        name: 'Tokeo',
        icon: 'wallet',
        color: '#8B5CF6',
        method: () => oauthService.signInWithTokeo(),
        isAvailable: false,
      },
      {
        id: 'metamask',
        name: 'MetaMask',
        icon: 'logo-bitcoin',
        color: '#F6851B',
        method: () => oauthService.signInWithMetaMask(),
        isAvailable: false,
      },
      {
        id: 'begin',
        name: 'Begin',
        icon: 'play-circle',
        color: '#10B981',
        method: () => oauthService.signInWithBegin(),
        isAvailable: false,
      },
    ],
    // Row 3: FACEBOOK - CLAUDE - OUTLOOK - GITHUB
    [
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
        method: () => oauthService.signInWithMicrosoft(),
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
    ],
    // Row 4: STRIPE - LinkedIn - Zoom - Reddit - Paypal
    [
      {
        id: 'stripe',
        name: 'Stripe',
        icon: 'card',
        color: '#635BFF',
        method: () => oauthService.signInWithStripe(),
        isAvailable: true,
      },
      {
        id: 'linkedin',
        name: 'LinkedIn',
        icon: 'logo-linkedin',
        color: '#0077B5',
        method: () => oauthService.signInWithLinkedIn(),
        isAvailable: true,
      },
      {
        id: 'zoom',
        name: 'Zoom',
        icon: 'videocam',
        color: '#2D8CFF',
        method: () => oauthService.signInWithZoom(),
        isAvailable: false,
      },
      {
        id: 'reddit',
        name: 'Reddit',
        icon: 'logo-reddit',
        color: '#FF4500',
        method: () => oauthService.signInWithReddit(),
        isAvailable: true,
      },
      {
        id: 'paypal',
        name: 'PayPal',
        icon: 'logo-paypal',
        color: '#0070BA',
        method: () => oauthService.signInWithPayPal(),
        isAvailable: true,
      },
    ],
    // Row 5: Shopify - Square - Amazon - Spotify - Soundcloud
    [
      {
        id: 'shopify',
        name: 'Shopify',
        icon: 'storefront',
        color: '#96BF48',
        method: () => oauthService.signInWithShopify(),
        isAvailable: false,
      },
      {
        id: 'square',
        name: 'Square',
        icon: 'square',
        color: '#00A86B',
        method: () => oauthService.signInWithSquare(),
        isAvailable: false,
      },
      {
        id: 'amazon',
        name: 'Amazon',
        icon: 'logo-amazon',
        color: '#FF9900',
        method: () => oauthService.signInWithAmazon(),
        isAvailable: false,
      },
      {
        id: 'spotify',
        name: 'Spotify',
        icon: 'logo-spotify',
        color: '#1DB954',
        method: () => oauthService.signInWithSpotify(),
        isAvailable: false,
      },
      {
        id: 'soundcloud',
        name: 'SoundCloud',
        icon: 'musical-notes',
        color: '#FF5500',
        method: () => oauthService.signInWithSoundCloud(),
        isAvailable: false,
      },
    ],
    // Row 6: SLACK - eBay - Youtube - TikTok - Pinterest
    [
      {
        id: 'slack',
        name: 'Slack',
        icon: 'logo-slack',
        color: '#4A154B',
        method: () => oauthService.signInWithSlack(),
        isAvailable: false,
      },
      {
        id: 'ebay',
        name: 'eBay',
        icon: 'storefront',
        color: '#E53238',
        method: () => oauthService.signInWithEbay(),
        isAvailable: false,
      },
      {
        id: 'youtube',
        name: 'YouTube',
        icon: 'logo-youtube',
        color: '#FF0000',
        method: () => oauthService.signInWithYouTube(),
        isAvailable: false,
      },
      {
        id: 'tiktok',
        name: 'TikTok',
        icon: 'musical-notes',
        color: '#000000',
        method: () => oauthService.signInWithTikTok(),
        isAvailable: false,
      },
      {
        id: 'pinterest',
        name: 'Pinterest',
        icon: 'logo-pinterest',
        color: '#BD081C',
        method: () => oauthService.signInWithPinterest(),
        isAvailable: false,
      },
    ],
  ];

  // Additional login methods
  const additionalMethods: LoginProvider[] = [
    {
      id: 'number',
      name: 'Phone Number',
      icon: 'call',
      color: '#34C759',
      method: () => oauthService.signInWithNumber(),
      isAvailable: false,
    },
    {
      id: 'email',
      name: 'Email',
      icon: 'mail',
      color: '#007AFF',
      method: () => oauthService.signInWithEmail(),
      isAvailable: false,
    },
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

          {/* OAuth Providers Grid - Organized by Rows */}
          <View style={styles.providersContainer}>
            {oauthProvidersByRow.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.providerRow}>
                {row.map(renderProviderButton)}
              </View>
            ))}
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
    marginBottom: 20,
  },
  providerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 15,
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 15,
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
