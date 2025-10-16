import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useLanguage } from '../context/LanguageContext';

interface RotatingLanguageButtonsProps {
  onLoginPress: () => void;
  onPlayPress: () => void;
  style?: any;
}

// 20 core languages in rotation order
const ROTATING_LANGUAGES = [
  { code: 'en-US', name: 'English (US)', flag: '🇺🇸', login: 'Login', play: 'Play' },
  { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧', login: 'Login', play: 'Play' },
  { code: 'ko-KR', name: 'Korean', flag: '🇰🇷', login: '로그인', play: '플레이' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳', login: '登录', play: '玩' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳', login: 'लॉगिन', play: 'खेलें' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸', login: 'Iniciar sesión', play: 'Jugar' },
  { code: 'fr', name: 'French', flag: '🇫🇷', login: 'Connexion', play: 'Jouer' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦', login: 'تسجيل الدخول', play: 'لعب' },
  { code: 'bn', name: 'Bengali', flag: '🇧🇩', login: 'লগইন', play: 'খেলুন' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹', login: 'Entrar', play: 'Jogar' },
  { code: 'ru', name: 'Russian', flag: '🇷🇺', login: 'Войти', play: 'Играть' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵', login: 'ログイン', play: 'プレイ' },
  { code: 'de', name: 'German', flag: '🇩🇪', login: 'Anmelden', play: 'Spielen' },
  { code: 'it', name: 'Italian', flag: '🇮🇹', login: 'Accedi', play: 'Gioca' },
  { code: 'tr', name: 'Turkish', flag: '🇹🇷', login: 'Giriş', play: 'Oyna' },
  { code: 'vi', name: 'Vietnamese', flag: '🇻🇳', login: 'Đăng nhập', play: 'Chơi' },
  { code: 'th', name: 'Thai', flag: '🇹🇭', login: 'เข้าสู่ระบบ', play: 'เล่น' },
  { code: 'pl', name: 'Polish', flag: '🇵🇱', login: 'Zaloguj', play: 'Graj' },
  { code: 'nl', name: 'Dutch', flag: '🇳🇱', login: 'Inloggen', play: 'Spelen' },
  { code: 'sv', name: 'Swedish', flag: '🇸🇪', login: 'Logga in', play: 'Spela' },
  { code: 'no', name: 'Norwegian', flag: '🇳🇴', login: 'Logg inn', play: 'Spill' }
];

const ROTATION_INTERVAL = 3000; // 3 seconds per language

const RotatingLanguageButtons: React.FC<RotatingLanguageButtonsProps> = ({
  onLoginPress,
  onPlayPress,
  style
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const { setLanguage } = useLanguage();

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isHovered) {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % ROTATING_LANGUAGES.length);
      }
    }, ROTATION_INTERVAL);

    return () => clearInterval(interval);
  }, [isHovered]);

  const currentLanguage = ROTATING_LANGUAGES[currentIndex];

  const handleLanguageSelect = (languageCode: string) => {
    setLanguage(languageCode);
    // Pause rotation briefly when user interacts
    setIsHovered(true);
    setTimeout(() => setIsHovered(false), 5000);
  };

  return (
    <View style={[styles.container, style]}>
      {/* Language Indicator */}
      <View style={styles.languageIndicator}>
        <Text style={styles.flag}>{currentLanguage.flag}</Text>
        <Text style={styles.languageName}>{currentLanguage.name}</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '100%' }]} />
        </View>
      </View>

      {/* Rotating Buttons */}
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.loginButton]}
          onPress={() => {
            handleLanguageSelect(currentLanguage.code);
            onLoginPress();
          }}
          onPressIn={() => setIsHovered(true)}
          onPressOut={() => setTimeout(() => setIsHovered(false), 2000)}
        >
          <Text style={styles.buttonText}>{currentLanguage.login}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.playButton]}
          onPress={() => {
            handleLanguageSelect(currentLanguage.code);
            onPlayPress();
          }}
          onPressIn={() => setIsHovered(true)}
          onPressOut={() => setTimeout(() => setIsHovered(false), 2000)}
        >
          <Text style={styles.buttonText}>{currentLanguage.play}</Text>
        </TouchableOpacity>
      </View>

      {/* Language Dots Indicator */}
      <View style={styles.dotsContainer}>
        {ROTATING_LANGUAGES.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              index === currentIndex && styles.activeDot
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  languageIndicator: {
    alignItems: 'center',
    marginBottom: 20,
  },
  flag: {
    fontSize: 32,
    marginBottom: 8,
  },
  languageName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
    marginBottom: 8,
  },
  progressBar: {
    width: 100,
    height: 3,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 2,
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  button: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 140,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  loginButton: {
    backgroundColor: '#3154A5',
  },
  playButton: {
    backgroundColor: '#10B981',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
  },
  activeDot: {
    backgroundColor: '#3154A5',
    width: 16,
  },
});

export default RotatingLanguageButtons;
