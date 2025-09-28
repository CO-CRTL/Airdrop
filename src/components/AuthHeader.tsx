import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import LanguageSelector from './LanguageSelector';

interface AuthHeaderProps {
  title?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
}

const AuthHeader: React.FC<AuthHeaderProps> = ({
  title,
  showBackButton = false,
  onBackPress,
}) => {
  const { theme, setTheme } = useTheme();
  const [selectedLanguage, setSelectedLanguage] = useState('EN');

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'bright' : 'dark';
    setTheme(next);
  };

  const handleLanguageChange = (languageCode: string) => {
    setSelectedLanguage(languageCode);
    // TODO: Implement language change logic
    console.log('Language changed to:', languageCode);
  };

  return (
    <View style={styles.container}>
      <View style={styles.leftSection}>
        {showBackButton && (
          <TouchableOpacity onPress={onBackPress} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme === 'dark' ? '#FFFFFF' : '#374151'} />
          </TouchableOpacity>
        )}
        {title && (
          <Text style={[styles.title, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>
            {title}
          </Text>
        )}
      </View>

      <View style={styles.rightSection}>
        {/* Language Selector */}
        <View style={styles.languageContainer}>
          <LanguageSelector
            selectedLanguage={selectedLanguage}
            onLanguageChange={handleLanguageChange}
          />
        </View>

        {/* Theme Toggle */}
        <BlurView 
          intensity={theme === 'dark' ? 30 : 25} 
          tint={theme === 'dark' ? 'dark' : 'light'} 
          style={styles.blurBadge}
        >
          <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme}>
            <Ionicons 
              name={theme === 'dark' ? 'sunny' : 'moon'} 
              size={18} 
              color={theme === 'dark' ? '#F59E0B' : '#6B7280'} 
            />
          </TouchableOpacity>
        </BlurView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageContainer: {
    // Container for language selector
  },
  themeToggle: {
    padding: 8,
    borderRadius: 12,
  },
  blurBadge: {
    borderRadius: 14,
    overflow: 'hidden',
  },
});

export default AuthHeader;
