import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import { OAUTH_PROVIDERS } from '../config/OAuthProviderConfig';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CryptoRiskWarning from './CryptoRiskWarning';
import OnboarderService from '../services/OnboarderService';
import WalletStatsService from '../services/WalletStatsService';
import PlatformAnalyticsService from '../services/PlatformAnalyticsService';
import BrowserPreferenceVotingService from '../services/BrowserPreferenceVotingService';
import BulkKeysModal from './BulkKeysModal';
import QRReferralLeaderboard from './oauth/QRReferralLeaderboard';
import OnChainTokenDiscoveryService from '../services/OnChainTokenDiscoveryService';
// Removed compliance and geo-blocking for decentralized operation

interface OAuthLoginModalProps {
  visible: boolean;
  onClose: () => void;
  onOAuthSuccess: (user: any) => void;
  onRecoveryPhrase: () => void;
  onCreateWallet: () => void;
  onNumberLogin: () => void;
  onEmailLogin: () => void;
  excludeProviders?: string[]; // Provider IDs to exclude from the modal
  allowVPNForLogin?: boolean; // Allow VPN providers for login (Key) even if excluded from settings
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
  { code: 'IN', name: 'India', flag: '🇮🇳', currency: 'INR' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷', currency: 'BRL' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽', currency: 'MXN' },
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
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'MXN', name: 'Mexican Peso', symbol: '$' },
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
  excludeProviders = [],
  allowVPNForLogin = false,
}) => {
  const { theme } = useTheme();
  const { t, currentLanguage, setLanguage, getAvailableLanguages } = useLanguage();
  const [loginCycleIndex, setLoginCycleIndex] = useState(0);
  const [geoLang, setGeoLang] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [showRiskWarning, setShowRiskWarning] = useState(false);
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState('US');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [showCountrySelector, setShowCountrySelector] = useState(false);
  const [showCurrencySelector, setShowCurrencySelector] = useState(false);
  const [showBulkKeysModal, setShowBulkKeysModal] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [showQRCodeModal, setShowQRCodeModal] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<string>('');
  const [showReferralSection, setShowReferralSection] = useState(false);
  const [discoveredTokens, setDiscoveredTokens] = useState<any[]>([]);
  const [connectedProviders, setConnectedProviders] = useState<string[]>([]);
  // Determine geolocated language (from browser) and set currency default based on region if possible
  useEffect(() => {
    try {
      const navLang = (navigator as any)?.language || (navigator as any)?.languages?.[0] || null;
      if (navLang) setGeoLang(navLang);
      const region = /-([A-Z]{2})$/.exec(String(navLang || ''))?.[1];
      if (region) {
        const countryMatch = COUNTRIES.find(c => c.code === region);
        if (countryMatch) {
          setSelectedCurrency(countryMatch.currency);
          setSelectedCountry(countryMatch.code);
        }
      }
    } catch {}
  }, []);

  // Get current user ID for bulk keys modal
  useEffect(() => {
    const getUserId = async () => {
      try {
        const { user } = await import('aws-amplify/auth');
        const currentUser = await user.getCurrentUser();
        setCurrentUserId(currentUser.userId);
      } catch (error) {
        console.error('Error getting user ID:', error);
      }
    };
    if (visible) {
      getUserId();
    }
  }, [visible]);

  // Build cycling language list: start with geolocated, then en-US, then all others
  const cyclingLanguages = useMemo(() => {
    const all = getAvailableLanguages().map(l => l.code);
    const set = new Set<string>();
    const result: string[] = [];
    if (geoLang) {
      const base = geoLang.split('-')[0];
      const full = all.find(c => c.toLowerCase() === String(geoLang).toLowerCase()) || all.find(c => c.startsWith(base)) || null;
      if (full && !set.has(full)) { set.add(full); result.push(full); }
    }
    if (!set.has('en-US') && all.includes('en-US')) { set.add('en-US'); result.push('en-US'); }
    for (const code of all) { if (!set.has(code)) { result.push(code); set.add(code); } }
    return result;
  }, [geoLang, getAvailableLanguages]);

  // Cycle the small language badge next to the Login title
  useEffect(() => {
    const id = setInterval(() => {
      setLoginCycleIndex(prev => (prev + 1) % Math.max(1, cyclingLanguages.length));
    }, 2000);
    return () => clearInterval(id);
  }, [cyclingLanguages.length]);

  const cycleLabel = useMemo(() => {
    const code = cyclingLanguages[loginCycleIndex] || 'en-US';
    try {
      const dn = (Intl as any)?.DisplayNames ? new (Intl as any).DisplayNames([code], { type: 'language' }) : null;
      const native = dn ? dn.of(String(code).split('-')[0]) : code;
      return native;
    } catch {
      return code;
    }
  }, [cyclingLanguages, loginCycleIndex]);
  const [geoDecision, setGeoDecision] = useState<GeoDecision | null>(null);
  const [isCheckingGeo, setIsCheckingGeo] = useState(false);
  const [totalWalletsCount, setTotalWalletsCount] = useState(0);
  const [walletStats, setWalletStats] = useState<{
    allTime: number;
    last24h: number;
  } | null>(null);
  const [oauthAnalytics, setOauthAnalytics] = useState<{
    top5: Array<{ providerId: string; name: string; connections: number; percentage: number }>;
    allTimeConnections: number;
    epochConnections: number;
    currentEpoch: number;
  } | null>(null);
  const [browserStats, setBrowserStats] = useState<{
    top5: Array<{ browserId: string; votes: number; percentage: number }>;
    userPreference?: string;
  } | null>(null);

  // Load wallet statistics
  useEffect(() => {
    const loadWalletStats = async () => {
      try {
        const stats = await WalletStatsService.getInstance().getWalletStats();
        setWalletStats({
          allTime: stats.allTimeWalletsCreated,
          last24h: stats.walletsConnectedLast24h,
        });
        setTotalWalletsCount(stats.allTimeWalletsCreated);
      } catch (error) {
        console.error('Error loading wallet stats:', error);
        // Fallback to placeholder
        setTotalWalletsCount(125000);
      }
    };
    
    if (visible) {
      loadWalletStats();
      // Refresh every 15 seconds while modal is open
      const interval = setInterval(loadWalletStats, 15000);
      return () => clearInterval(interval);
    }
  }, [visible]);

  // Load OAuth analytics (Top 5 Popular Providers)
  useEffect(() => {
    const loadOAuthAnalytics = async () => {
      try {
        const analytics = await PlatformAnalyticsService.getInstance().getAnalytics();
        const oauthData = analytics.providers.oauth;
        setOauthAnalytics({
          top5: oauthData.top5 || [],
          allTimeConnections: oauthData.allTimeConnections || 0,
          epochConnections: oauthData.epochStats?.epochConnections || 0,
          currentEpoch: oauthData.epochStats?.currentEpoch || 0,
        });
      } catch (error) {
        console.error('Error loading OAuth analytics:', error);
      }
    };
    
    if (visible) {
      loadOAuthAnalytics();
      // Refresh every 30 seconds
      const interval = setInterval(loadOAuthAnalytics, 30000);
      return () => clearInterval(interval);
    }
  }, [visible]);

  // Load browser voting stats
  useEffect(() => {
    const loadBrowserStats = async () => {
      try {
        const { user } = await import('aws-amplify/auth');
        const currentUser = await user.getCurrentUser();
        const stats = await BrowserPreferenceVotingService.getInstance().getBrowserVotingStats(currentUser.userId);
        setBrowserStats({
          top5: stats.top5 || [],
          userPreference: stats.userPreference || undefined,
        });
      } catch (error) {
        console.error('Error loading browser stats:', error);
        // Try without user ID
        try {
          const stats = await BrowserPreferenceVotingService.getInstance().getBrowserVotingStats();
          setBrowserStats({
            top5: stats.top5 || [],
            userPreference: stats.userPreference || undefined,
          });
        } catch (e) {
          // Ignore
        }
      }
    };
    
    if (visible) {
      loadBrowserStats();
      // Refresh every 30 seconds
      const interval = setInterval(loadBrowserStats, 30000);
      return () => clearInterval(interval);
    }
  }, [visible]);

  // OAuth providers that actually support OAuth login
  // Google, Discord, and Pinterest are the main options for QR referrals
  const oauthProviders = [
    // Primary OAuth Providers (QR Referral Options)
    ['google', 'discord', 'pinterest'],
    // Secondary OAuth Providers  
    ['unity', 'microsoft', 'twitch', 'github'],
    // Gaming Platforms
    ['blizzard', 'kick'],
    // Meta Ecosystem (Facebook OAuth)
    ['instagram', 'threads', 'messenger', 'whatsapp'],
    // Social Media Platforms
    ['snapchat', 'twitter'],
    // E-Commerce & Marketplace
    ['amazon', 'shopify'],
    // Image Sharing Platforms
    ['flickr', 'imgur'],
    // Crypto Exchanges
    ['toolbit'],
    // Web Browsers
    ['bing', 'edge', 'chrome', 'firefox', 'safari', 'brave'],
    // Additional OAuth Providers
    ['slack', 'reddit', 'stripe'],
  ];

  // Additional options (bottom section)
  const additionalOptions = [
    'number', 'email', 'recovery_phrase', 'create_wallet'
  ];

  // Stripe OAuth (corner placement)
  const stripeProviders = ['stripe'];

  const handleOAuthSignIn = async (providerId: string) => {
    if (isLoading) return;
    
    // Show risk warning if not acknowledged
    if (!riskAcknowledged) {
      setShowRiskWarning(true);
      return;
    }
    
    // Removed geo-compliance checks for decentralized operation
    
    setIsLoading(providerId);
    try {
      const oauthService = OAuthService.getInstance();
      let result;

      switch (providerId) {
        case 'cursor':
          result = await oauthService.signInWithCursor();
          break;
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
        case 'gitbook':
          result = await oauthService.signInWithGitBook();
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
        // 👕 CLOTHING & FASHION MARKETPLACES
        case 'depop':
          result = await oauthService.signInWithDepop();
          break;
        case 'vinted':
          result = await oauthService.signInWithVinted();
          break;
        case 'stockx':
          result = await oauthService.signInWithStockX();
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
        
        // 🎮 GAMING PLATFORMS
        case 'blizzard':
          result = await oauthService.signInWithBlizzard();
          break;
        case 'kick':
          result = await oauthService.signInWithKick();
          break;
        
        // 🛒 E-COMMERCE & MARKETPLACE
        case 'amazon':
          result = await oauthService.signInWithAmazon();
          break;
        
        // 📷 IMAGE SHARING PLATFORMS
        case 'flickr':
          result = await oauthService.signInWithFlickr();
          break;
        case 'imgur':
          result = await oauthService.signInWithImgur();
          break;
        
        // 💱 CRYPTO EXCHANGES
        case 'toolbit':
          result = await oauthService.signInWithToolbit();
          break;
        
        // 📹 VIDEO PLATFORMS WITH MUSIC CONTENT
        case 'vimeo':
          result = await oauthService.signInWithVimeo();
          break;
        case 'youtube':
          result = await oauthService.signInWithYouTube();
          break;
        // Google Ecosystem Brands
        case 'gmail':
          result = await oauthService.signInWithGmail();
          break;
        case 'google-drive':
          result = await oauthService.signInWithGoogleDrive();
          break;
        case 'google-maps':
          result = await oauthService.signInWithGoogleMaps();
          break;
        case 'google-home':
          result = await oauthService.signInWithGoogleHome();
          break;
        case 'google-calendar':
          result = await oauthService.signInWithGoogleCalendar();
          break;
        case 'gemini':
          result = await oauthService.signInWithGemini();
          break;
        // Microsoft Ecosystem Brands
        case 'outlook-email':
          result = await oauthService.signInWithOutlook();
          break;
        case 'onedrive':
          result = await oauthService.signInWithOneDrive();
          break;
        case 'copilot':
          result = await oauthService.signInWithCopilot();
          break;
        case 'azure-openai':
          result = await oauthService.signInWithAzureOpenAI();
          break;
        case 'bing-ai':
          result = await oauthService.signInWithBingAI();
          break;
        // Apple Ecosystem Brands
        case 'apple-mail':
          result = await oauthService.signInWithAppleMail();
          break;
        case 'icloud':
          result = await oauthService.signInWithiCloud();
          break;
        case 'apple-maps':
          result = await oauthService.signInWithAppleMaps();
          break;
        case 'apple-calendar':
          result = await oauthService.signInWithAppleCalendar();
          break;
        case 'homekit':
          result = await oauthService.signInWithHomeKit();
          break;
        
        // 🇨🇳 HUAWEI ECOSYSTEM - Parent Provider (Key and OAuth)
        case 'huawei':
          result = await oauthService.signInWithHuawei();
          break;
        case 'huawei-email':
          result = await oauthService.signInWithHuaweiEmail();
          break;
        case 'huawei-cloud':
          result = await oauthService.signInWithHuaweiCloud();
          break;
        case 'huawei-watch':
          result = await oauthService.signInWithHuaweiWatch();
          break;
        case 'huawei-wearable':
          result = await oauthService.signInWithHuaweiWearable();
          break;
        case 'huawei-gadget':
          result = await oauthService.signInWithHuaweiGadget();
          break;
        
        // Trading Platforms
        case 'etoro':
          result = await oauthService.signInWithEToro();
          break;
        case 'plus500':
          result = await oauthService.signInWithPlus500();
          break;
        case 'ig':
          result = await oauthService.signInWithIG();
          break;
        case 'interactive-brokers':
          result = await oauthService.signInWithInteractiveBrokers();
          break;
        case 'td-ameritrade':
          result = await oauthService.signInWithTDAmeritrade();
          break;
        case 'charles-schwab':
          result = await oauthService.signInWithCharlesSchwab();
          break;
        case 'fidelity':
          result = await oauthService.signInWithFidelity();
          break;
        case 'etrade':
          result = await oauthService.signInWithETrade();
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
        // Meta Ecosystem (Facebook OAuth)
        case 'instagram':
          result = await oauthService.signInWithInstagram();
          break;
        case 'threads':
          result = await oauthService.signInWithThreads();
          break;
        case 'messenger':
          result = await oauthService.signInWithMessenger();
          break;
        case 'whatsapp':
          result = await oauthService.signInWithWhatsApp();
          break;
        // Web Browsers
        case 'bing':
          result = await oauthService.signInWithBing();
          break;
        case 'edge':
          result = await oauthService.signInWithEdge();
          break;
        case 'chrome':
          result = await oauthService.signInWithChrome();
          break;
        case 'safari':
          result = await oauthService.signInWithSafari();
          break;
        case 'firefox':
          result = await oauthService.signInWithFirefox();
          break;
        case 'brave':
          result = await oauthService.signInWithBrave();
          break;
        case 'opera':
          result = await oauthService.signInWithOpera();
          break;
        case 'vivaldi':
          result = await oauthService.signInWithVivaldi();
          break;
        // ✈️ AIRLINES
        case 'united-airlines':
          result = await oauthService.signInWithUnitedAirlines();
          break;
        case 'american-airlines':
          result = await oauthService.signInWithAmericanAirlines();
          break;
        case 'delta':
          result = await oauthService.signInWithDelta();
          break;
        case 'southwest':
          result = await oauthService.signInWithSouthwest();
          break;
        case 'british-airways':
          result = await oauthService.signInWithBritishAirways();
          break;
        case 'lufthansa':
          result = await oauthService.signInWithLufthansa();
          break;
        case 'air-france-klm':
          result = await oauthService.signInWithAirFranceKLM();
          break;
        case 'emirates':
          result = await oauthService.signInWithEmirates();
          break;
        case 'singapore-airlines':
          result = await oauthService.signInWithSingaporeAirlines();
          break;
        case 'qantas':
          result = await oauthService.signInWithQantas();
          break;
        // 🔒 VPN PROVIDERS - Allowed for login (Key) but excluded from settings
        case 'nordvpn':
          if (excludeProviders.includes('nordvpn') && !allowVPNForLogin) {
            Alert.alert('Not Available', 'VPN providers are available in Apps and Shop sections');
            return;
          }
          result = await oauthService.signInWithNordVPN();
          break;
        case 'expressvpn':
          if (excludeProviders.includes('expressvpn') && !allowVPNForLogin) {
            Alert.alert('Not Available', 'VPN providers are available in Apps and Shop sections');
            return;
          }
          result = await oauthService.signInWithExpressVPN();
          break;
        case 'protonvpn':
          if (excludeProviders.includes('protonvpn') && !allowVPNForLogin) {
            Alert.alert('Not Available', 'VPN providers are available in Apps and Shop sections');
            return;
          }
          result = await oauthService.signInWithProtonVPN();
          break;
        case 'surfshark':
          if (excludeProviders.includes('surfshark') && !allowVPNForLogin) {
            Alert.alert('Not Available', 'VPN providers are available in Apps and Shop sections');
            return;
          }
          result = await oauthService.signInWithSurfshark();
          break;
        case 'mullvad':
          if (excludeProviders.includes('mullvad') && !allowVPNForLogin) {
            Alert.alert('Not Available', 'VPN providers are available in Apps and Shop sections');
            return;
          }
          result = await oauthService.signInWithMullvad();
          break;
        case 'cyberghost':
          if (excludeProviders.includes('cyberghost') && !allowVPNForLogin) {
            Alert.alert('Not Available', 'VPN providers are available in Apps and Shop sections');
            return;
          }
          result = await oauthService.signInWithCyberghost();
          break;
        // 🛒 SUPERMARKETS
        case 'tesco':
          result = await oauthService.signInWithTesco();
          break;
        case 'sainsburys':
          result = await oauthService.signInWithSainsburys();
          break;
        case 'asda':
          result = await oauthService.signInWithASDA();
          break;
        case 'morrisons':
          result = await oauthService.signInWithMorrisons();
          break;
        case 'waitrose':
          result = await oauthService.signInWithWaitrose();
          break;
        default:
          Alert.alert('Coming Soon', `${providerId} integration coming soon!`);
          return;
      }

      if (result.success && result.user) {
        // Track connected provider for token discovery
        const provider = result.user.provider;
        if (provider && !connectedProviders.includes(provider)) {
          setConnectedProviders([...connectedProviders, provider]);
          
          // Discover tokens for this OAuth provider
          const tokenDiscoveryService = OnChainTokenDiscoveryService.getInstance();
          tokenDiscoveryService.getAllDiscoveredTokens(
            undefined,
            undefined,
            [...connectedProviders, provider]
          ).then(discoveryResult => {
            if (discoveryResult.success) {
              setDiscoveredTokens(discoveryResult.tokens);
            }
          });
        }
        
        // Proceed with login - risk warning already checked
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

  // Filter out excluded providers from oauthProviders array
  const filteredOAuthProviders = oauthProviders.map(row => 
    row.filter(providerId => !excludeProviders.includes(providerId))
  ).filter(row => row.length > 0);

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

  const generateQRCodeForLogin = async (provider?: 'google' | 'discord' | 'pinterest') => {
    try {
      if (!user?.userId) {
        Alert.alert('Error', 'You must be logged in to generate a referral QR code');
        return;
      }

      // Use QRReferralService to generate QR with referral tracking
      const QRReferralService = require('../services/QRReferralService').default;
      const qrService = QRReferralService.getInstance();
      
      // Default to Google if no provider specified
      const selectedProvider = provider || 'google';
      
      const result = await qrService.generateQRCode(
        user.userId,
        selectedProvider,
        undefined // walletAddress can be added later
      );

      setQrCodeData(result.qrCodeUrl);
      setShowQRCodeModal(true);
      
      Alert.alert('Success', `QR code generated for ${selectedProvider}! Share it to earn referrals.`);
    } catch (error) {
      console.error('Error generating QR code:', error);
      Alert.alert('Error', 'Failed to generate QR code');
    }
  };

  const renderProviderRow = (providers: string[], index: number) => {
    // Check if this row contains Discord - if so, add QR button next to it
    const hasDiscord = providers.includes('discord');
    
    return (
      <View key={index} style={styles.providerRow}>
        {providers.map((providerId) => {
          if (providerId === 'discord') {
            return (
              <View key={providerId} style={styles.discordWithQR}>
                {renderProviderButton(providerId)}
                <TouchableOpacity
                  style={[styles.qrButton, { backgroundColor: theme.colors.primary }]}
                  onPress={generateQRCodeForLogin}
                >
                  <Ionicons name="qr-code" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            );
          }
          return renderProviderButton(providerId);
        })}
      </View>
    );
  };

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
                <Text style={{ color: theme.colors.primary }}> · {cycleLabel}</Text>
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
                  setShowBulkKeysModal(true);
                }}
              >
                <Ionicons name="key" size={18} color={theme.colors.primary} />
                <Text style={[styles.topNavText, { color: theme.colors.primary }]}>KEYS</Text>
              </TouchableOpacity>
            </View>

            {/* OAuth Providers Grid - Real OAuth Providers Only */}
            <View style={styles.providersContainer}>
              {filteredOAuthProviders.map(renderProviderRow)}
            </View>

            {/* Discovered Tokens/Coins Section - Auto-appearing from OAuth and on-chain */}
            {discoveredTokens.length > 0 && (
              <View style={[styles.discoveredTokensSection, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.discoveredTokensHeader}>
                  <Ionicons name="sparkles" size={20} color={theme.colors.primary} />
                  <Text style={[styles.discoveredTokensTitle, { color: theme.colors.text }]}>
                    Discovered Tokens & Coins
                  </Text>
                </View>
                <View style={styles.discoveredTokensList}>
                  {discoveredTokens.map((token, index) => (
                    <View key={`${token.symbol}-${index}`} style={[styles.discoveredTokenItem, { backgroundColor: theme.colors.card }]}>
                      <View style={styles.discoveredTokenInfo}>
                        <Text style={[styles.discoveredTokenSymbol, { color: theme.colors.primary }]}>
                          {token.symbol}
                        </Text>
                        <Text style={[styles.discoveredTokenName, { color: theme.colors.textSecondary }]}>
                          {token.name}
                        </Text>
                        <Text style={[styles.discoveredTokenChain, { color: theme.colors.textSecondary }]}>
                          {token.chain.toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.discoveredTokenBadge}>
                        <Ionicons 
                          name={token.source === 'oauth' ? 'link' : 'cube'} 
                          size={16} 
                          color={token.source === 'oauth' ? '#10B981' : '#6366F1'} 
                        />
                        <Text style={[styles.discoveredTokenSource, { color: theme.colors.textSecondary }]}>
                          {token.source === 'oauth' ? 'OAuth' : 'On-Chain'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Referrals and QR Section */}
            <View style={styles.referralSection}>
              <TouchableOpacity
                style={[styles.referralToggle, { backgroundColor: theme.colors.surface }]}
                onPress={() => setShowReferralSection(!showReferralSection)}
              >
                <Ionicons 
                  name={showReferralSection ? "chevron-down" : "chevron-forward"} 
                  size={20} 
                  color={theme.colors.primary} 
                />
                <Text style={[styles.referralToggleText, { color: theme.colors.text }]}>
                  Referrals & QR Codes
                </Text>
              </TouchableOpacity>
              
              {showReferralSection && (
                <View style={[styles.referralContent, { backgroundColor: theme.colors.surface, maxHeight: 400 }]}>
                  <QRReferralLeaderboard visible={true} />
                </View>
              )}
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

        {/* Crypto Risk Warning Modal */}
        <CryptoRiskWarning
          visible={showRiskWarning}
          onAcknowledge={() => {
            setRiskAcknowledged(true);
            setShowRiskWarning(false);
          }}
          required={true}
        />

        {/* Bulk Keys Modal */}
        <BulkKeysModal
          visible={showBulkKeysModal}
          onClose={() => setShowBulkKeysModal(false)}
          userId={currentUserId}
        />

        {/* QR Code Modal */}
        <Modal
          visible={showQRCodeModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowQRCodeModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.qrModal, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.qrModalHeader}>
                <Text style={[styles.qrModalTitle, { color: theme.colors.text }]}>QR Code Login</Text>
                <TouchableOpacity onPress={() => setShowQRCodeModal(false)}>
                  <Ionicons name="close" size={24} color={theme.colors.text} />
                </TouchableOpacity>
              </View>
              {qrCodeData ? (
                <View style={styles.qrCodeContainer}>
                  <Image source={{ uri: qrCodeData }} style={styles.qrCodeImage} />
                  <Text style={[styles.qrCodeText, { color: theme.colors.textSecondary }]}>
                    Scan this QR code to login
                  </Text>
                </View>
              ) : (
                <Text style={[styles.qrCodeText, { color: theme.colors.textSecondary }]}>
                  Generating QR code...
                </Text>
              )}
            </View>
          </View>
        </Modal>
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
  popularSection: {
    marginVertical: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  popularHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  popularTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  popularList: {
    gap: 12,
    marginBottom: 12,
  },
  popularItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  popularRank: {
    width: 32,
    alignItems: 'center',
  },
  popularRankText: {
    fontSize: 14,
    fontWeight: '600',
  },
  popularIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  popularContent: {
    flex: 1,
  },
  popularName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  popularStats: {
    fontSize: 12,
  },
  popularPercentageBar: {
    width: 60,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  popularPercentageFill: {
    height: '100%',
    borderRadius: 2,
  },
  epochStats: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 4,
  },
  epochText: {
    fontSize: 11,
    textAlign: 'center',
  },
  allTimeText: {
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
  },
  queueSection: {
    marginVertical: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  queueTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 12,
    textAlign: 'center',
  },
  queueStats: {
    gap: 16,
  },
  queueStatItem: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  queueStatValue: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  last24hValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  queueStatLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  last24hRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22c55e20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
    marginRight: 4,
  },
  liveText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#22c55e',
    letterSpacing: 0.5,
  },
  riskWarningButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    marginTop: 12,
    marginBottom: 12,
    gap: 8,
  },
  riskWarningText: {
    fontSize: 14,
    fontWeight: '600',
  },
  discordWithQR: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrButton: {
    padding: 8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 40,
    minHeight: 40,
  },
  referralSection: {
    marginVertical: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  referralToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  referralToggleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  referralContent: {
    marginTop: 12,
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  referralTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  referralButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  referralButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  referralNote: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrModal: {
    width: '80%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
    gap: 16,
  },
  qrModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  qrModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  qrCodeContainer: {
    alignItems: 'center',
    gap: 12,
  },
  qrCodeImage: {
    width: 300,
    height: 300,
    borderRadius: 8,
  },
  qrCodeText: {
    fontSize: 14,
    textAlign: 'center',
  },
});

export default OAuthLoginModal;
