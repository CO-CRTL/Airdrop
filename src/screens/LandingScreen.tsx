import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import OAuthLoginModal from '../components/OAuthLoginModal';
import CurrencyCyclingService from '../services/CurrencyCyclingService';
import { assertGeoAllowed, GeoDecision } from '../services/ComplianceService';
import GeoBlockedScreen from '../components/GeoBlockedScreen';

const { width, height } = Dimensions.get('window');

// Most commonly spoken languages in order of global usage
const LANGUAGES = [
  { code: 'en-US', name: 'English (US)', nativeName: 'English (US)', flag: '🇺🇸' },
  { code: 'en-GB', name: 'English (UK)', nativeName: 'English (UK)', flag: '🇬🇧' },
  { code: 'ko-KR', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', flag: '🇸🇪' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', flag: '🇳🇴' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', flag: '🇩🇰' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', flag: '🇫🇮' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', flag: '🇮🇱' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', flag: '🇨🇿' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', flag: '🇭🇺' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', flag: '🇷🇴' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', flag: '🇧🇬' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', flag: '🇭🇷' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', flag: '🇸🇰' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', flag: '🇸🇮' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti', flag: '🇪🇪' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', flag: '🇱🇻' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', flag: '🇱🇹' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', flag: '🇬🇷' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦' },
  { code: 'be', name: 'Belarusian', nativeName: 'Беларуская', flag: '🇧🇾' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული', flag: '🇬🇪' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն', flag: '🇦🇲' },
  { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan', flag: '🇦🇿' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақша', flag: '🇰🇿' },
  { code: 'ky', name: 'Kyrgyz', nativeName: 'Кыргызча', flag: '🇰🇬' },
  { code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbekcha', flag: '🇺🇿' },
  { code: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ', flag: '🇹🇯' },
  { code: 'mn', name: 'Mongolian', nativeName: 'Монгол', flag: '🇲🇳' },
  { code: 'my', name: 'Burmese', nativeName: 'မြန်မာ', flag: '🇲🇲' },
  { code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ', flag: '🇰🇭' },
  { code: 'lo', name: 'Lao', nativeName: 'ລາວ', flag: '🇱🇦' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', flag: '🇳🇵' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', flag: '🇱🇰' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇱🇰' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', flag: '🇵🇰' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', flag: '🇮🇷' },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', flag: '🇦🇫' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', flag: '🇵🇰' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flag: '🇹🇿' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', flag: '🇪🇹' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', flag: '🇳🇬' },
  { code: 'ig', name: 'Igbo', nativeName: 'Igbo', flag: '🇳🇬' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa', flag: '🇳🇬' },
  { code: 'zu', name: 'Zulu', nativeName: 'IsiZulu', flag: '🇿🇦' },
  { code: 'xh', name: 'Xhosa', nativeName: 'IsiXhosa', flag: '🇿🇦' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', flag: '🇿🇦' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', flag: '🇲🇾' },
  { code: 'tl', name: 'Filipino', nativeName: 'Filipino', flag: '🇵🇭' },
];

const LandingScreen: React.FC = () => {
  const { theme } = useTheme();
  const { t, setLanguage } = useLanguage();
  const [currentLanguageIndex, setCurrentLanguageIndex] = useState(0);
  const [isCycling, setIsCycling] = useState(true);
  const [showOAuthModal, setShowOAuthModal] = useState(false);
  const [geoDecision, setGeoDecision] = useState<GeoDecision | null>(null);
  const [isCheckingGeo, setIsCheckingGeo] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Currency cycling integration
  const [currencyCyclingService] = useState(() => CurrencyCyclingService.getInstance());

  // Check geo-compliance on component mount
  useEffect(() => {
    const checkGeoCompliance = async () => {
      try {
        setIsCheckingGeo(true);
        const decision = await assertGeoAllowed();
        setGeoDecision(decision);
      } catch (error) {
        console.error('Error checking geo compliance:', error);
        // Allow access if geo check fails (fail open for better UX)
        setGeoDecision({ allowed: true });
      } finally {
        setIsCheckingGeo(false);
      }
    };

    checkGeoCompliance();
  }, []);

  useEffect(() => {
    if (isCycling) {
      startCycling();
    } else {
      stopCycling();
    }

    return () => stopCycling();
  }, [isCycling]);

  const startCycling = () => {
    // Start currency cycling
    currencyCyclingService.startCycling();
    
    intervalRef.current = setInterval(() => {
      setCurrentLanguageIndex(prev => (prev + 1) % LANGUAGES.length);
      
      // Sync currency with language
      const currentLanguage = LANGUAGES[currentLanguageIndex];
      currencyCyclingService.setCurrencyForLanguage(currentLanguage.code);
      
      // Fade animation
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }, 10000); // 10 seconds
  };

  const stopCycling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    // Stop currency cycling
    currencyCyclingService.stopCycling();
  };

  const handleLanguageSelect = (languageCode: string) => {
    setIsCycling(false);
    stopCycling();
    setLanguage(languageCode);
  };

  const handleStartPress = () => {
    // Start button cycles through languages
    if (isCycling) {
      setIsCycling(false);
      stopCycling();
    } else {
      setIsCycling(true);
    }
  };

  const handleLoginPress = () => {
    setShowOAuthModal(true);
  };

  const handleOAuthSuccess = (user: any) => {
    setShowOAuthModal(false);
    // Handle successful OAuth login
    console.log('OAuth login successful:', user);
  };

  const handleRecoveryPhrase = () => {
    // Handle recovery phrase login
    console.log('Recovery phrase login');
  };

  const handleCreateWallet = () => {
    // Handle create wallet
    console.log('Create wallet');
  };

  const handleNumberLogin = () => {
    // Handle number login
    console.log('Number login');
  };

  const handleEmailLogin = () => {
    // Handle email login
    console.log('Email login');
  };

  const currentLanguage = LANGUAGES[currentLanguageIndex];

  // Show geo-blocked screen if access is not allowed
  if (geoDecision && !geoDecision.allowed) {
    return (
      <GeoBlockedScreen
        reason={geoDecision.reason}
        country={geoDecision.country}
        onRetry={() => {
          setGeoDecision(null);
          setIsCheckingGeo(true);
          // Re-check geo compliance
          assertGeoAllowed().then(setGeoDecision).finally(() => setIsCheckingGeo(false));
        }}
        onContactSupport={() => {
          // Open support contact
          console.log('Contact support');
        }}
      />
    );
  }

  // Show loading screen while checking geo compliance
  if (isCheckingGeo) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>
          Checking access...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      
      {/* Header with Login Button */}
      <View style={styles.header}>
        <View style={styles.headerLeft} />
        <View style={styles.headerCenter}>
          <Text style={[styles.appTitle, { color: theme.colors.text }]}>
            Cardano Wallet
          </Text>
        </View>
        <TouchableOpacity 
          style={[styles.loginButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleLoginPress}
        >
          <Ionicons name="log-in" size={20} color="#FFFFFF" />
          <Text style={styles.loginButtonText}>Login</Text>
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View style={styles.mainContent}>
        {/* App Logo/Icon */}
        <View style={styles.logoContainer}>
          <View style={[styles.logo, { backgroundColor: theme.colors.primary }]}>
            <Ionicons name="wallet" size={60} color="#FFFFFF" />
          </View>
        </View>

        {/* Language Display */}
        <View style={styles.languageContainer}>
          <Animated.View style={[styles.languageDisplay, { opacity: fadeAnim }]}>
            <Text style={styles.flag}>{currentLanguage.flag}</Text>
            <Text style={[styles.languageName, { color: theme.colors.text }]}>
              {currentLanguage.nativeName}
            </Text>
            <Text style={[styles.languageEnglish, { color: theme.colors.textSecondary }]}>
              {currentLanguage.name}
            </Text>
          </Animated.View>

          {/* Cycling Indicator */}
          {isCycling && (
            <View style={styles.cyclingIndicator}>
              <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} />
              <Text style={[styles.cyclingText, { color: theme.colors.textSecondary }]}>
                Auto-cycling every 10 seconds
              </Text>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.startButton, { backgroundColor: theme.colors.secondary }]}
            onPress={handleStartPress}
          >
            <Ionicons name={isCycling ? "pause" : "play"} size={24} color="#FFFFFF" />
            <Text style={styles.startButtonText}>
              {isCycling ? 'Pause Language Rotation' : 'Start Language Rotation'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.selectButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => handleLanguageSelect(currentLanguage.code)}
          >
            <Ionicons name="checkmark" size={20} color="#FFFFFF" />
            <Text style={styles.selectButtonText}>
              Select {currentLanguage.name}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Language Grid Preview */}
        <View style={styles.languageGrid}>
          <Text style={[styles.gridTitle, { color: theme.colors.text }]}>
            Available Languages ({LANGUAGES.length})
          </Text>
          <View style={styles.gridContainer}>
            {LANGUAGES.slice(0, 12).map((lang, index) => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.gridItem,
                  { backgroundColor: theme.colors.surface },
                  currentLanguageIndex === index && { backgroundColor: theme.colors.primary }
                ]}
                onPress={() => {
                  setCurrentLanguageIndex(index);
                  setIsCycling(false);
                  stopCycling();
                }}
              >
                <Text style={styles.gridFlag}>{lang.flag}</Text>
                <Text style={[
                  styles.gridText,
                  { color: currentLanguageIndex === index ? '#FFFFFF' : theme.colors.text }
                ]}>
                  {lang.code.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.gridNote, { color: theme.colors.textSecondary }]}>
            Tap any language to select it
          </Text>
        </View>
      </View>

      {/* OAuth Login Modal */}
      <OAuthLoginModal
        visible={showOAuthModal}
        onClose={() => setShowOAuthModal(false)}
        onOAuthSuccess={handleOAuthSuccess}
        onRecoveryPhrase={handleRecoveryPhrase}
        onCreateWallet={handleCreateWallet}
        onNumberLogin={handleNumberLogin}
        onEmailLogin={handleEmailLogin}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    height: 100,
  },
  headerLeft: {
    width: 80,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  appTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    gap: 8,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  mainContent: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  languageContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  languageDisplay: {
    alignItems: 'center',
    marginBottom: 16,
  },
  flag: {
    fontSize: 48,
    marginBottom: 8,
  },
  languageName: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  languageEnglish: {
    fontSize: 16,
    textAlign: 'center',
  },
  cyclingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  cyclingText: {
    fontSize: 12,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '500',
  },
  actionButtons: {
    gap: 16,
    marginBottom: 40,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
  },
  selectButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  languageGrid: {
    alignItems: 'center',
  },
  gridTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  gridItem: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 2,
  },
  gridFlag: {
    fontSize: 16,
  },
  gridText: {
    fontSize: 8,
    fontWeight: '600',
    marginTop: 2,
  },
  gridNote: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default LandingScreen;
