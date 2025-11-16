import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const CrossPlatformDownloadsSection: React.FC = () => {
  const { theme } = useTheme();

  const downloadPlatforms = [
    {
      id: 'ios',
      name: 'iOS App Store',
      icon: 'logo-apple' as const,
      url: 'https://apps.apple.com/app/cohw',
      available: Platform.OS === 'ios',
    },
    {
      id: 'android',
      name: 'Google Play Store',
      icon: 'logo-google-playstore' as const,
      url: 'https://play.google.com/store/apps/details?id=cohw',
      available: Platform.OS === 'android',
    },
    },
    {
      id: 'desktop',
      name: 'Desktop Downloads',
      icon: 'desktop' as const,
      url: 'https://cohw.com/download',
      available: Platform.OS === 'web',
    },
  ];

  const handleDownload = (url: string) => {
    Linking.openURL(url).catch((err) => {
      console.error('Failed to open download URL:', err);
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Downloads
      </Text>
      <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
        Download COHW on other platforms
      </Text>

      <View style={styles.platformsContainer}>
        {downloadPlatforms.map((platform) => (
          <TouchableOpacity
            key={platform.id}
            style={[
              styles.platformCard,
              { backgroundColor: theme.colors.background },
              platform.available && styles.currentPlatform,
            ]}
            onPress={() => handleDownload(platform.url)}
          >
            <Ionicons
              name={platform.icon}
              size={24}
              color={platform.available ? theme.colors.primary : theme.colors.textSecondary}
            />
            <View style={styles.platformInfo}>
              <Text style={[styles.platformName, { color: theme.colors.text }]}>
                {platform.name}
              </Text>
              {platform.available && (
                <Text style={[styles.currentText, { color: theme.colors.primary }]}>
                  Current Platform
                </Text>
              )}
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={theme.colors.textSecondary}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  platformsContainer: {
    gap: 12,
  },
  platformCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  currentPlatform: {
    borderWidth: 1,
    borderColor: '#3154A5',
  },
  platformInfo: {
    flex: 1,
  },
  platformName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  currentText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default CrossPlatformDownloadsSection;

