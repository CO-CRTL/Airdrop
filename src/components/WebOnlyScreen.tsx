import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import MobileRedirectService from '../services/MobileRedirectService';

interface WebOnlyScreenProps {
  feature: string;
  title: string;
  description: string;
  webUrl?: string;
  params?: Record<string, string>;
}

const WebOnlyScreen: React.FC<WebOnlyScreenProps> = ({
  feature,
  title,
  description,
  webUrl,
  params
}) => {
  const { theme } = useTheme();

  const handleRedirect = async () => {
    if (webUrl) {
      await MobileRedirectService.handleWebOnlyFeature(feature, params);
    } else {
      await MobileRedirectService.handleWebOnlyFeature(feature, params);
    }
  };

  if (Platform.OS === 'web') {
    // On web, show a placeholder or redirect to actual feature
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.content, { backgroundColor: theme.colors.card }]}>
          <Ionicons name="globe" size={64} color={theme.colors.primary} />
          <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
          <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
            {description}
          </Text>
          <Text style={[styles.note, { color: theme.colors.textSecondary }]}>
            This feature is available on web platform.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.content, { backgroundColor: theme.colors.card }]}>
        <View style={[styles.iconContainer, { backgroundColor: theme.colors.primary + '20' }]}>
          <Ionicons name="globe" size={48} color={theme.colors.primary} />
        </View>
        
        <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
        
        <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
          {description}
        </Text>

        <View style={[styles.warningBox, { backgroundColor: theme.colors.background, borderColor: theme.colors.primary }]}>
          <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
          <Text style={[styles.warningText, { color: theme.colors.text }]}>
            This feature is only available on web platform for compliance and security reasons.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.redirectButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleRedirect}
        >
          <Ionicons name="open-outline" size={20} color="#FFFFFF" />
          <Text style={styles.redirectButtonText}>Open Web Version</Text>
        </TouchableOpacity>

        <View style={styles.featuresList}>
          <Text style={[styles.featuresTitle, { color: theme.colors.text }]}>
            Available on Web:
          </Text>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
              Full wallet functionality
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
              ZAP system and liquidity pools
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
              Airdrop and dispenser features
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
              Advanced trading and swaps
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    width: '100%',
    maxWidth: 400,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 20,
  },
  note: {
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 24,
    width: '100%',
  },
  warningText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  redirectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 24,
  },
  redirectButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  featuresList: {
    width: '100%',
    alignItems: 'flex-start',
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    marginLeft: 8,
  },
});

export default WebOnlyScreen;
