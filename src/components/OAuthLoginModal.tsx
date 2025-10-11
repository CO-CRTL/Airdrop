import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import { OAUTH_PROVIDERS } from '../config/OAuthProviderConfig';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface OAuthLoginModalProps {
  visible: boolean;
  onClose: () => void;
  onOAuthSuccess: (user: any) => void;
  onRecoveryPhrase: () => void;
  onCreateWallet: () => void;
  onNumberLogin: () => void;
  onEmailLogin: () => void;
}

const { width } = Dimensions.get('window');

const OAuthLoginModal: React.FC<OAuthLoginModalProps> = ({
  visible,
  onClose,
  onOAuthSuccess,
  onRecoveryPhrase,
  onCreateWallet,
  onNumberLogin,
  onEmailLogin,
}) => {
  const { theme } = useTheme();
  const { t, currentLanguage, setLanguage, getAvailableLanguages } = useLanguage();
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [ageVerified, setAgeVerified] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  // Group providers by rows as specified
  const providerRows = [
    // Row 1: GOOGLE - DISCORD - UNITY - TWITCH
    ['google', 'discord', 'unity', 'twitch'],
    // Row 2: VESPR - ETERNL - TOKEO - META MASK - BEGIN
    ['vespr', 'eternl', 'tokeo', 'metamask', 'begin'],
    // Row 3: FACEBOOK - CLAUDE - OUTLOOK - GITHUB
    ['facebook', 'claude', 'microsoft', 'github'],
    // Row 4: STRIPE - LinkedIn - Zoom - Reddit - Paypal
    ['stripe', 'linkedin', 'zoom', 'reddit', 'paypal'],
    // Row 5: Shopify - Square - Amazon - Spotify - Soundcloud
    ['shopify', 'square', 'amazon', 'spotify', 'soundcloud'],
    // Row 6: SLACK - eBay - Youtube - TikTok - Pinterest
    ['slack', 'ebay', 'youtube', 'tiktok', 'pinterest'],
  ];

  const handleOAuthSignIn = async (providerId: string) => {
    if (isLoading) return;
    
    // Check if all required agreements are accepted
    if (!ageVerified || !termsAccepted || !privacyAccepted) {
      Alert.alert(
        'Agreement Required',
        'Please confirm you are 18+ and accept our Terms & Conditions and Privacy Policy to continue.'
      );
      return;
    }
    
    setIsLoading(providerId);
    try {
      const oauthService = OAuthService.getInstance();
      let result;

      switch (providerId) {
        case 'google':
          result = await oauthService.signInWithGoogle();
          break;
        case 'discord':
          result = await oauthService.signInWithDiscord();
          break;
        case 'unity':
          result = await oauthService.signInWithUnity();
          break;
        case 'twitch':
          result = await oauthService.signInWithTwitch();
          break;
        case 'microsoft':
          result = await oauthService.signInWithMicrosoft();
          break;
        case 'github':
          result = await oauthService.signInWithGitHub();
          break;
        case 'linkedin':
          result = await oauthService.signInWithLinkedIn();
          break;
        case 'reddit':
          result = await oauthService.signInWithReddit();
          break;
        case 'stripe':
          result = await oauthService.signInWithStripe();
          break;
        case 'paypal':
          result = await oauthService.signInWithPayPal();
          break;
        case 'shopify':
          result = await oauthService.signInWithShopify();
          break;
        case 'square':
          result = await oauthService.signInWithSquare();
          break;
        case 'spotify':
          result = await oauthService.signInWithSpotify();
          break;
        case 'soundcloud':
          result = await oauthService.signInWithSoundCloud();
          break;
        case 'youtube':
          result = await oauthService.signInWithYouTube();
          break;
        case 'slack':
          result = await oauthService.signInWithSlack();
          break;
        case 'zoom':
          result = await oauthService.signInWithZoom();
          break;
        default:
          Alert.alert('Coming Soon', `${providerId} integration coming soon!`);
          return;
      }

      if (result.success && result.user) {
        onOAuthSuccess(result.user);
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Authentication failed');
      }
    } catch (error) {
      console.error(`${providerId} sign in error:`, error);
      Alert.alert('Error', `Failed to sign in with ${providerId}`);
    } finally {
      setIsLoading(null);
    }
  };

  const getProviderConfig = (providerId: string) => {
    return OAUTH_PROVIDERS.find(p => p.id === providerId) || {
      id: providerId,
      displayName: providerId.charAt(0).toUpperCase() + providerId.slice(1),
      icon: 'help-circle',
      color: theme.colors.primary,
    };
  };

  const renderProviderButton = (providerId: string) => {
    const provider = getProviderConfig(providerId);
    const isDisabled = isLoading === providerId;
    
    return (
      <TouchableOpacity
        key={providerId}
        style={[
          styles.providerButton,
          { backgroundColor: provider.color },
          isDisabled && styles.disabledButton,
        ]}
        onPress={() => handleOAuthSignIn(providerId)}
        disabled={isDisabled}
      >
        <Ionicons 
          name={provider.icon as any} 
          size={16} 
          color="#FFFFFF" 
        />
        <Text style={styles.providerText}>
          {provider.displayName.toUpperCase()}
        </Text>
        {isDisabled && (
          <View style={styles.loadingIndicator}>
            <Ionicons name="refresh" size={12} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderProviderRow = (providers: string[], index: number) => (
    <View key={index} style={styles.providerRow}>
      {providers.map(renderProviderButton)}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.languageButton}
                onPress={() => setShowLanguageSelector(!showLanguageSelector)}
              >
                <Ionicons name="language" size={20} color={theme.colors.primary} />
                <Text style={[styles.languageButtonText, { color: theme.colors.primary }]}>
                  {currentLanguage.toUpperCase()}
                </Text>
              </TouchableOpacity>
              
              <Text style={[styles.title, { color: theme.colors.text }]}>
                {t('login.title')}
              </Text>
              
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            {/* Language Selector */}
            {showLanguageSelector && (
              <View style={[styles.languageSelector, { backgroundColor: theme.colors.surface }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {getAvailableLanguages().slice(0, 20).map((lang) => (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.languageOption,
                        { backgroundColor: currentLanguage === lang.code ? theme.colors.primary : theme.colors.card }
                      ]}
                      onPress={() => {
                        setLanguage(lang.code);
                        setShowLanguageSelector(false);
                      }}
                    >
                      <Text style={styles.languageFlag}>{lang.flag}</Text>
                      <Text style={[
                        styles.languageCode,
                        { color: currentLanguage === lang.code ? '#FFFFFF' : theme.colors.text }
                      ]}>
                        {lang.code.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* OAuth Providers Grid */}
            <View style={styles.providersContainer}>
              {providerRows.map(renderProviderRow)}
            </View>

            {/* Alternative Login Options */}
            <View style={styles.alternativeContainer}>
              <Text style={[styles.alternativeTitle, { color: theme.colors.text }]}>
                Alternative Login Methods
              </Text>
              
              <View style={styles.alternativeRow}>
                <TouchableOpacity
                  style={[styles.alternativeButton, { backgroundColor: theme.colors.primary }]}
                  onPress={onNumberLogin}
                >
                  <Ionicons name="call" size={20} color="#FFFFFF" />
                  <Text style={styles.alternativeText}>NUMBER</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.alternativeButton, { backgroundColor: theme.colors.primary }]}
                  onPress={onEmailLogin}
                >
                  <Ionicons name="mail" size={20} color="#FFFFFF" />
                  <Text style={styles.alternativeText}>EMAIL</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.alternativeRow}>
                <TouchableOpacity
                  style={[styles.alternativeButton, { backgroundColor: theme.colors.secondary }]}
                  onPress={onRecoveryPhrase}
                >
                  <Ionicons name="key" size={20} color="#FFFFFF" />
                  <Text style={styles.alternativeText}>RECOVERY PHRASE</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.alternativeButton, { backgroundColor: theme.colors.secondary }]}
                  onPress={onCreateWallet}
                >
                  <Ionicons name="add-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.alternativeText}>CREATE WALLET</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Legal Agreements */}
            <View style={styles.legalContainer}>
              {/* Age Verification */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setAgeVerified(!ageVerified)}
              >
                <View style={[
                  styles.checkbox,
                  { borderColor: theme.colors.border },
                  ageVerified && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                ]}>
                  {ageVerified && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>
                <Text style={[styles.checkboxText, { color: theme.colors.text }]}>
                  I am 18 years or older
                </Text>
              </TouchableOpacity>

              {/* Terms and Conditions */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setTermsAccepted(!termsAccepted)}
              >
                <View style={[
                  styles.checkbox,
                  { borderColor: theme.colors.border },
                  termsAccepted && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                ]}>
                  {termsAccepted && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>
                <Text style={[styles.checkboxText, { color: theme.colors.text }]}>
                  I accept the{' '}
                  <Text style={[styles.linkText, { color: theme.colors.primary }]}>
                    Terms & Conditions
                  </Text>
                </Text>
              </TouchableOpacity>

              {/* Privacy Policy */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setPrivacyAccepted(!privacyAccepted)}
              >
                <View style={[
                  styles.checkbox,
                  { borderColor: theme.colors.border },
                  privacyAccepted && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                ]}>
                  {privacyAccepted && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>
                <Text style={[styles.checkboxText, { color: theme.colors.text }]}>
                  I accept the{' '}
                  <Text style={[styles.linkText, { color: theme.colors.primary }]}>
                    Privacy Policy
                  </Text>
                </Text>
              </TouchableOpacity>
            </View>

            {/* Info Text */}
            <View style={styles.infoContainer}>
              <Ionicons name="information-circle" size={16} color={theme.colors.text} />
              <Text style={[styles.infoText, { color: theme.colors.text }]}>
                You can add one OAuth method per day. Guild rewards available for first-time connections.
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: width * 0.95,
    maxHeight: '90%',
    borderRadius: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  languageButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  closeButton: {
    padding: 4,
  },
  languageSelector: {
    marginBottom: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  languageOption: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    borderRadius: 6,
    minWidth: 50,
  },
  languageFlag: {
    fontSize: 20,
    marginBottom: 4,
  },
  languageCode: {
    fontSize: 10,
    fontWeight: '600',
  },
  providersContainer: {
    marginBottom: 30,
  },
  providerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  providerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    margin: 2,
    minWidth: 80,
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  providerText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
  },
  loadingIndicator: {
    marginLeft: 4,
  },
  alternativeContainer: {
    marginBottom: 20,
  },
  alternativeTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    textAlign: 'center',
  },
  alternativeRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  alternativeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    flex: 1,
    marginHorizontal: 4,
    justifyContent: 'center',
  },
  alternativeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.1)',
    padding: 12,
    borderRadius: 8,
  },
  infoText: {
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
  },
  legalContainer: {
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  linkText: {
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
});

export default OAuthLoginModal;
