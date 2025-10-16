import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Dimensions,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface LanguageSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  onLanguageSelect: (language: string) => void;
  onLoginPress: () => void;
}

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
  { code: 'ceb', name: 'Cebuano', nativeName: 'Cebuano', flag: '🇵🇭' },
  { code: 'war', name: 'Waray', nativeName: 'Waray', flag: '🇵🇭' },
  { code: 'hil', name: 'Hiligaynon', nativeName: 'Hiligaynon', flag: '🇵🇭' },
  { code: 'ilo', name: 'Ilocano', nativeName: 'Ilocano', flag: '🇵🇭' },
  { code: 'pam', name: 'Kapampangan', nativeName: 'Kapampangan', flag: '🇵🇭' },
  { code: 'bcl', name: 'Bikol', nativeName: 'Bikol', flag: '🇵🇭' },
  { code: 'pag', name: 'Pangasinan', nativeName: 'Pangasinan', flag: '🇵🇭' },
  { code: 'mrw', name: 'Maranao', nativeName: 'Maranao', flag: '🇵🇭' },
  { code: 'mbb', name: 'Maguindanao', nativeName: 'Maguindanao', flag: '🇵🇭' },
  { code: 'tsg', name: 'Tausug', nativeName: 'Tausug', flag: '🇵🇭' },
  { code: 'akl', name: 'Aklanon', nativeName: 'Aklanon', flag: '🇵🇭' },
  { code: 'knh', name: 'Kinaray-a', nativeName: 'Kinaray-a', flag: '🇵🇭' },
  { code: 'krj', name: 'Kinaray-a', nativeName: 'Kinaray-a', flag: '🇵🇭' },
  { code: 'mno', name: 'Mansaka', nativeName: 'Mansaka', flag: '🇵🇭' },
  { code: 'mdh', name: 'Maguindanao', nativeName: 'Maguindanao', flag: '🇵🇭' },
  { code: 'tsg', name: 'Tausug', nativeName: 'Tausug', flag: '🇵🇭' },
  { code: 'akl', name: 'Aklanon', nativeName: 'Aklanon', flag: '🇵🇭' },
  { code: 'knh', name: 'Kinaray-a', nativeName: 'Kinaray-a', flag: '🇵🇭' },
  { code: 'krj', name: 'Kinaray-a', nativeName: 'Kinaray-a', flag: '🇵🇭' },
  { code: 'mno', name: 'Mansaka', nativeName: 'Mansaka', flag: '🇵🇭' },
  { code: 'mdh', name: 'Maguindanao', nativeName: 'Maguindanao', flag: '🇵🇭' },
];

const LanguageSelectionModal: React.FC<LanguageSelectionModalProps> = ({
  visible,
  onClose,
  onLanguageSelect,
  onLoginPress,
}) => {
  const { theme } = useTheme();
  const [currentLanguageIndex, setCurrentLanguageIndex] = useState(0);
  const [isCycling, setIsCycling] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (visible && isCycling) {
      startCycling();
    } else {
      stopCycling();
    }

    return () => stopCycling();
  }, [visible, isCycling]);

  const startCycling = () => {
    intervalRef.current = setInterval(() => {
      setCurrentLanguageIndex(prev => (prev + 1) % LANGUAGES.length);
      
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
  };

  const handleLanguageSelect = (language: string) => {
    setIsCycling(false);
    stopCycling();
    onLanguageSelect(language);
  };

  const handleLoginPress = () => {
    setIsCycling(false);
    stopCycling();
    onLoginPress();
  };

  const currentLanguage = LANGUAGES[currentLanguageIndex];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
          {/* Header with Close Button */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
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
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.selectButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => handleLanguageSelect(currentLanguage.code)}
            >
              <Ionicons name="checkmark" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Select {currentLanguage.name}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.loginButton, { backgroundColor: theme.colors.secondary }]}
              onPress={handleLoginPress}
            >
              <Ionicons name="log-in" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Login</Text>
            </TouchableOpacity>
          </View>

          {/* Language Grid (Small Preview) */}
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
                    { backgroundColor: theme.colors.card },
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

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
              Default: English • Tap to stop cycling
            </Text>
          </View>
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
    width: width * 0.9,
    maxHeight: height * 0.8,
    borderRadius: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
  },
  closeButton: {
    padding: 4,
  },
  languageContainer: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 24,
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
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 32,
    paddingVertical: 16,
    gap: 12,
  },
  selectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  loginButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  languageGrid: {
    paddingHorizontal: 32,
    paddingVertical: 16,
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
  footer: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
  },
});

export default LanguageSelectionModal;
