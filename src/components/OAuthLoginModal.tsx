import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import { OAUTH_PROVIDERS } from '../config/OAuthProviderConfig';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import LegalAcceptanceCheckbox from './LegalAcceptanceCheckbox';
import AgeVerificationService from '../services/AgeVerificationService';
import RiskAssessmentModal from './RiskAssessmentModal';
import AgeVerificationLoginModal from './AgeVerificationLoginModal';
import AgeVerificationLoginService from '../services/AgeVerificationLoginService';
import OnboarderService from '../services/OnboarderService';
// Removed compliance and geo-blocking for decentralized operation

interface OAuthLoginModalProps {
  visible: boolean;
  onClose: () => void;
  onOAuthSuccess: (user: any) => void;
  onRecoveryPhrase: () => void;
  onCreateWallet: () => void;
  onNumberLogin: () => void;
  onEmailLogin: () => void;
}


// Country and currency data
const COUNTRIES = [
  { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', currency: 'CAD' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', currency: 'AUD' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', currency: 'EUR' },
  { code: 'FR', name: 'France', flag: '🇫🇷', currency: 'EUR' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹', currency: 'EUR' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸', currency: 'EUR' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱', currency: 'EUR' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', currency: 'JPY' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷', currency: 'KRW' },
  { code: 'CN', name: 'China', flag: '🇨🇳', currency: 'CNY' },
  { code: 'IN', name: 'India', flag: '🇮🇳', currency: 'INR' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷', currency: 'BRL' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽', currency: 'MXN' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺', currency: 'RUB' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', currency: 'SGD' },
  { code: 'HK', name: 'Hong Kong', flag: '🇭🇰', currency: 'HKD' },
  { code: 'CH', name: 'Switzerland', flag: '🇨🇭', currency: 'CHF' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪', currency: 'SEK' },
];

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'MXN', name: 'Mexican Peso', symbol: '$' },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr' },
];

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
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState('US');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [showCountrySelector, setShowCountrySelector] = useState(false);
  const [showCurrencySelector, setShowCurrencySelector] = useState(false);
  const [showRiskAssessment, setShowRiskAssessment] = useState(false);
  const [userAge, setUserAge] = useState<number | null>(null);
  const [showAgeVerification, setShowAgeVerification] = useState(false);
  const [pendingUser, setPendingUser] = useState<any>(null);
  const [geoDecision, setGeoDecision] = useState<GeoDecision | null>(null);
  const [isCheckingGeo, setIsCheckingGeo] = useState(false);
  const [totalWalletsCount, setTotalWalletsCount] = useState(0);

  // Load total wallet count
  useEffect(() => {
    const loadWalletCount = async () => {
      try {
        // Query total wallets from cloud storage or database
        // This would count all wallets across all providers
        // For now, use a placeholder - would need backend API
        const count = 125000; // Placeholder - replace with actual query
        setTotalWalletsCount(count);
      } catch (error) {
        console.error('Error loading wallet count:', error);
      }
    };
    
    if (visible) {
      loadWalletCount();
    }
  }, [visible]);

  // OAuth providers that actually support OAuth login
  const oauthProviders = [
    // Primary OAuth Providers (Most Popular)
    ['google', 'discord', 'unity', 'microsoft'],
    // Secondary OAuth Providers  
    ['twitch', 'github', 'itch', 'facebook'],
    // Social Media Platforms
    ['snapchat', 'instagram', 'twitter', 'tiktok'],
    // Additional OAuth Providers
    ['shopify', 'slack', 'reddit', 'stripe'],
  ];

  // Additional options (bottom section)
  const additionalOptions = [
    'number', 'email', 'recovery_phrase', 'create_wallet'
  ];

  // Stripe OAuth (corner placement)
  const stripeProviders = ['stripe'];

  const handleOAuthSignIn = async (providerId: string) => {
    if (isLoading) return;
    
    // Check if all required agreements are accepted
    if (!ageVerified || !legalAccepted) {
      Alert.alert(
        'Agreement Required',
        'Please confirm you are 18+ and accept our legal terms and conditions to continue.'
      );
      return;
    }
    
    // Removed geo-compliance checks for decentralized operation
    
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
        case 'itch':
          result = await oauthService.signInWithItch();
          break;
        case 'reddit':
          result = await oauthService.signInWithReddit();
          break;
        case 'snapchat':
          result = await oauthService.signInWithSnapchat();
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
        // 🎵 MUSIC STREAMING PLATFORMS
        case 'spotify':
          result = await oauthService.signInWithSpotify();
          break;
        case 'amazon-music':
          result = await oauthService.signInWithAmazonMusic();
          break;
        case 'pandora':
          result = await oauthService.signInWithPandora();
          break;
        case 'tidal':
          result = await oauthService.signInWithTidal();
          break;
        case 'deezer':
          result = await oauthService.signInWithDeezer();
          break;
        
        // 🎤 MUSIC CREATION & SHARING PLATFORMS
        case 'bandcamp':
          result = await oauthService.signInWithBandcamp();
          break;
        case 'soundcloud':
          result = await oauthService.signInWithSoundCloud();
          break;
        case 'mixcloud':
          result = await oauthService.signInWithMixcloud();
          break;
        
        // 🎙️ PODCAST & AUDIO CONTENT PLATFORMS
        case 'anchor':
          result = await oauthService.signInWithAnchor();
          break;
        case 'podbean':
          result = await oauthService.signInWithPodbean();
          break;
        case 'buzzsprout':
          result = await oauthService.signInWithBuzzsprout();
          break;
        
        // 🔍 MUSIC DISCOVERY & SOCIAL PLATFORMS
        case 'lastfm':
          result = await oauthService.signInWithLastfm();
          break;
        
        // 📹 VIDEO PLATFORMS WITH MUSIC CONTENT
        case 'vimeo':
          result = await oauthService.signInWithVimeo();
          break;
        case 'youtube':
          result = await oauthService.signInWithYouTube();
          break;
        
        // ✍️ CONTENT PUBLISHING & DISCOVERY PLATFORMS
        case 'medium':
          result = await oauthService.signInWithMedium();
          break;
        case 'pinterest':
          result = await oauthService.signInWithPinterest();
          break;
        
        // 🎮 GAMING & OTHER PLATFORMS
        case 'slack':
          result = await oauthService.signInWithSlack();
          break;
        case 'zoom':
          result = await oauthService.signInWithZoom();
          break;
        case 'expo':
          result = await oauthService.signInWithExpo();
          break;
        case 'twilio':
          result = await oauthService.signInWithTwilio();
          break;
        default:
          Alert.alert('Coming Soon', `${providerId} integration coming soon!`);
          return;
      }

      if (result.success && result.user) {
        // Check if age verification is required
        const ageVerificationResult = await AgeVerificationLoginService.getInstance().checkLoginAgeVerification(
          result.user.userId || result.user.id
        );

        if (ageVerificationResult.success) {
          // Age verification passed, proceed with login
          onOAuthSuccess(result.user);
          onClose();
        } else if (ageVerificationResult.requiresVerification) {
          // Age verification required, show modal
          setPendingUser(result.user);
          setShowAgeVerification(true);
        } else {
          // Age verification failed
          Alert.alert('Age Verification Required', ageVerificationResult.error || 'Please complete age verification');
        }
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

  const renderAdditionalOptions = () => (
    <View style={styles.additionalOptionsContainer}>
      <Text style={styles.additionalOptionsTitle}>Additional Options</Text>
      <View style={styles.additionalOptionsRow}>
        {additionalOptions.map(renderProviderButton)}
      </View>
    </View>
  );

  const renderStripeCorner = () => (
    <View style={styles.stripeCorner}>
      {stripeProviders.map(renderProviderButton)}
    </View>
  );

  const handleAgeVerificationSuccess = (verificationData: any) => {
    setShowAgeVerification(false);
    if (pendingUser) {
      onOAuthSuccess(pendingUser);
      onClose();
    }
  };

  const handleAgeVerificationClose = () => {
    setShowAgeVerification(false);
    setPendingUser(null);
  };

  // Show geo-blocked screen if access is not allowed
  if (geoDecision && !geoDecision.allowed) {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}>
          <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
            <GeoBlockedScreen
              reason={geoDecision.reason}
              country={geoDecision.country}
              onRetry={() => {
                setGeoDecision(null);
                setIsCheckingGeo(true);
                // Re-check geo compliance
                assertGeoAllowed(selectedCountry).then(setGeoDecision).finally(() => setIsCheckingGeo(false));
              }}
              onContactSupport={() => {
                // Open support contact
                console.log('Contact support');
              }}
            />
          </View>
        </View>
      </Modal>
    );
  }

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

            {/* Top Navigation: Search - Create Wallet - Seedphrase */}
            <View style={styles.topNavRow}>
              <TouchableOpacity
                style={styles.topNavButton}
                onPress={() => {
                  // Open Claude search/global search
                  Alert.alert('Search', 'Search functionality - will link to Claude search');
                }}
              >
                <Ionicons name="search" size={18} color={theme.colors.primary} />
                <Text style={[styles.topNavText, { color: theme.colors.primary }]}>SEARCH</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.topNavButton}
                onPress={onCreateWallet}
              >
                <Ionicons name="add-circle" size={18} color={theme.colors.primary} />
                <Text style={[styles.topNavText, { color: theme.colors.primary }]}>CREATE WALLET</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.topNavButton}
                onPress={onRecoveryPhrase}
              >
                <Ionicons name="key" size={18} color={theme.colors.primary} />
                <Text style={[styles.topNavText, { color: theme.colors.primary }]}>SEEDPHRASE</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.topNavButton}
                onPress={() => {
                  // Open Keys modal for API key input
                  Alert.alert('Keys', 'Manage API keys for cloud services (Tencent, AWS, GCP, Azure, etc.)');
                  // TODO: Open UnifiedKeysModal
                }}
              >
                <Ionicons name="key" size={18} color={theme.colors.primary} />
                <Text style={[styles.topNavText, { color: theme.colors.primary }]}>KEYS</Text>
              </TouchableOpacity>
            </View>

            {/* OAuth Providers Grid - Real OAuth Providers Only */}
            <View style={styles.providersContainer}>
              {oauthProviders.map(renderProviderRow)}
            </View>

            {/* Additional Options */}
            {renderAdditionalOptions()}

            {/* Everyone can be added message */}
            <View style={styles.everyoneMessageContainer}>
              <Text style={[styles.everyoneMessage, { color: theme.colors.textSecondary }]}>
                Everyone can be added! Have fun on the platform and reach out.
              </Text>
            </View>

            {/* All-Time Wallets Counter */}
            <View style={styles.walletsCounter}>
              <Text style={[styles.walletsLabel, { color: theme.colors.textSecondary }]}>
                All-Time Wallets Created
              </Text>
              <Text style={[styles.walletsCount, { color: theme.colors.primary }]}>
                {totalWalletsCount.toLocaleString()}
              </Text>
            </View>

            {/* Stripe OAuth Corner */}
            {renderStripeCorner()}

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
                  <Ionicons name="keypad" size={20} color="#FFFFFF" />
                  <Text style={styles.alternativeText}>ONE TIME CODE</Text>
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
              {/* Country Selection */}
              <TouchableOpacity
                style={styles.selectionRow}
                onPress={() => setShowCountrySelector(true)}
              >
                <View style={styles.selectionIcon}>
                  <Ionicons name="globe-outline" size={20} color={theme.colors.primary} />
                </View>
                <View style={styles.selectionContent}>
                  <Text style={[styles.selectionLabel, { color: theme.colors.text }]}>
                    Country
                  </Text>
                  <Text style={[styles.selectionValue, { color: theme.colors.textSecondary }]}>
                    {COUNTRIES.find(c => c.code === selectedCountry)?.flag} {COUNTRIES.find(c => c.code === selectedCountry)?.name}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>

              {/* Age Verification */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => {
                  if (!ageVerified) {
                    // Show age input modal or date picker
                    Alert.alert(
                      'Age Verification',
                      'Please confirm your age to continue. You must be 18 or older to use this platform.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { 
                          text: 'I am 18+', 
                          onPress: () => {
                            setAgeVerified(true);
                            setUserAge(18); // Default to 18 for now
                          }
                        }
                      ]
                    );
                  } else {
                    setAgeVerified(false);
                    setUserAge(null);
                  }
                }}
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

              {/* Currency Selection */}
              <TouchableOpacity
                style={styles.selectionRow}
                onPress={() => setShowCurrencySelector(true)}
              >
                <View style={styles.selectionIcon}>
                  <Ionicons name="cash-outline" size={20} color={theme.colors.primary} />
                </View>
                <View style={styles.selectionContent}>
                  <Text style={[styles.selectionLabel, { color: theme.colors.text }]}>
                    Currency
                  </Text>
                  <Text style={[styles.selectionValue, { color: theme.colors.textSecondary }]}>
                    {CURRENCIES.find(c => c.code === selectedCurrency)?.symbol} {selectedCurrency}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>

              {/* Legal Acceptance */}
              <LegalAcceptanceCheckbox
                onAcceptanceChange={setLegalAccepted}
                showLicensingAgreement={true}
                style={styles.legalSection}
              />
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

      {/* Country Selector Modal */}
      <Modal
        visible={showCountrySelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCountrySelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.selectorModal}>
            <View style={styles.selectorHeader}>
              <Text style={styles.selectorTitle}>Select Country</Text>
              <TouchableOpacity onPress={() => setShowCountrySelector(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.selectorList}>
              {COUNTRIES.map((country) => (
                <TouchableOpacity
                  key={country.code}
                  style={[
                    styles.selectorItem,
                    selectedCountry === country.code && styles.selectorItemSelected
                  ]}
                  onPress={() => {
                    setSelectedCountry(country.code);
                    setSelectedCurrency(country.currency);
                    setShowCountrySelector(false);
                  }}
                >
                  <Text style={styles.selectorItemFlag}>{country.flag}</Text>
                  <Text style={[
                    styles.selectorItemText,
                    selectedCountry === country.code && styles.selectorItemTextSelected
                  ]}>
                    {country.name}
                  </Text>
                  {selectedCountry === country.code && (
                    <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Currency Selector Modal */}
      <Modal
        visible={showCurrencySelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCurrencySelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.selectorModal}>
            <View style={styles.selectorHeader}>
              <Text style={styles.selectorTitle}>Select Currency</Text>
              <TouchableOpacity onPress={() => setShowCurrencySelector(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.selectorList}>
              {CURRENCIES.map((currency) => (
                <TouchableOpacity
                  key={currency.code}
                  style={[
                    styles.selectorItem,
                    selectedCurrency === currency.code && styles.selectorItemSelected
                  ]}
                  onPress={() => {
                    setSelectedCurrency(currency.code);
                    setShowCurrencySelector(false);
                  }}
                >
                  <Text style={styles.selectorItemSymbol}>{currency.symbol}</Text>
                  <View style={styles.selectorItemContent}>
                    <Text style={[
                      styles.selectorItemText,
                      selectedCurrency === currency.code && styles.selectorItemTextSelected
                    ]}>
                      {currency.name}
                    </Text>
                    <Text style={[
                      styles.selectorItemCode,
                      selectedCurrency === currency.code && styles.selectorItemCodeSelected
                    ]}>
                      {currency.code}
                    </Text>
                  </View>
                  {selectedCurrency === currency.code && (
                    <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    width: '95%',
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
  legalSection: {
    marginTop: 16,
    marginBottom: 16,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 8,
    marginBottom: 12,
  },
  selectionIcon: {
    marginRight: 12,
  },
  selectionContent: {
    flex: 1,
  },
  selectionLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  selectionValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectorModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '90%',
    maxHeight: '70%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  selectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  selectorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  selectorList: {
    maxHeight: 400,
  },
  selectorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  selectorItemSelected: {
    backgroundColor: '#F0F9FF',
  },
  selectorItemFlag: {
    fontSize: 24,
    marginRight: 12,
  },
  selectorItemSymbol: {
    fontSize: 20,
    fontWeight: '600',
    marginRight: 12,
    minWidth: 30,
  },
  selectorItemContent: {
    flex: 1,
  },
  selectorItemText: {
    fontSize: 16,
    color: '#111827',
    marginBottom: 2,
  },
  selectorItemTextSelected: {
    color: '#1E40AF',
    fontWeight: '600',
  },
  selectorItemCode: {
    fontSize: 14,
    color: '#6B7280',
  },
  selectorItemCodeSelected: {
    color: '#3B82F6',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 4,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxText: {
    fontSize: 14,
    flex: 1,
  },
  // New styles for additional options and Stripe corner
  additionalOptionsContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  additionalOptionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  additionalOptionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
  },
  everyoneMessageContainer: {
    marginTop: 20,
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  everyoneMessage: {
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  stripeCorner: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    flexDirection: 'row',
  },
  topNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 16,
  },
  topNavButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  topNavText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  walletsCounter: {
    alignItems: 'center',
    paddingVertical: 16,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  walletsLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  walletsCount: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});

  return (
    <>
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

              {/* OAuth Providers Grid - Real OAuth Providers Only */}
              <View style={styles.providersContainer}>
                {oauthProviders.map(renderProviderRow)}
              </View>

              {/* Additional Options */}
              {renderAdditionalOptions()}

              {/* Everyone can be added message */}
              <View style={styles.everyoneMessageContainer}>
                <Text style={[styles.everyoneMessage, { color: theme.colors.textSecondary }]}>
                  Everyone can be added! Have fun on the platform and reach out.
                </Text>
              </View>

              {/* Stripe OAuth Corner */}
              {renderStripeCorner()}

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
                    <Ionicons name="keypad" size={20} color="#FFFFFF" />
                    <Text style={styles.alternativeText}>ONE TIME CODE</Text>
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

              {/* Country and Currency Selection */}
              <View style={styles.selectionContainer}>
                <TouchableOpacity
                  style={styles.selectionRow}
                  onPress={() => setShowCountrySelector(true)}
                >
                  <Ionicons name="globe" size={20} color={theme.colors.primary} style={styles.selectionIcon} />
                  <View style={styles.selectionContent}>
                    <Text style={styles.selectionLabel}>Country</Text>
                    <Text style={styles.selectionValue}>
                      {COUNTRIES.find(c => c.code === selectedCountry)?.flag} {COUNTRIES.find(c => c.code === selectedCountry)?.name}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.selectionRow}
                  onPress={() => setShowCurrencySelector(true)}
                >
                  <Ionicons name="card" size={20} color={theme.colors.primary} style={styles.selectionIcon} />
                  <View style={styles.selectionContent}>
                    <Text style={styles.selectionLabel}>Currency</Text>
                    <Text style={styles.selectionValue}>
                      {CURRENCIES.find(c => c.code === selectedCurrency)?.symbol} {CURRENCIES.find(c => c.code === selectedCurrency)?.name}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
                </TouchableOpacity>
              </View>

              {/* Legal Acceptance */}
              <View style={styles.legalContainer}>
                <LegalAcceptanceCheckbox
                  checked={legalAccepted}
                  onToggle={setLegalAccepted}
                  theme={theme}
                />
              </View>

              {/* Age Verification Info */}
              {!ageVerified && (
                <View style={styles.infoContainer}>
                  <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
                  <Text style={[styles.infoText, { color: theme.colors.text }]}>
                    Age verification may be required for certain features
                  </Text>
                </View>
              )}

              {/* Risk Assessment Button for 18+ */}
              {userAge && userAge >= 18 && !ageVerified && (
                <TouchableOpacity
                  style={[styles.riskAssessmentButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => setShowRiskAssessment(true)}
                >
                  <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
                  <Text style={styles.riskAssessmentText}>Complete Risk Assessment</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>

        {/* Risk Assessment Modal */}
        <RiskAssessmentModal
          visible={showRiskAssessment}
          onClose={() => setShowRiskAssessment(false)}
          onComplete={(result) => {
            setShowRiskAssessment(false);
            if (result.passed) {
              setAgeVerified(true);
            }
          }}
        />
      </Modal>

      {/* Age Verification Modal */}
      <AgeVerificationLoginModal
        visible={showAgeVerification}
        onClose={handleAgeVerificationClose}
        onSuccess={handleAgeVerificationSuccess}
        userId={pendingUser?.userId || pendingUser?.id || ''}
      />
    </>
  );
};

export default OAuthLoginModal;
