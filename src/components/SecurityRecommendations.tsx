import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import SecureSeedService from '../services/SecureSeedService';
import AssetDiscoveryService from '../services/AssetDiscoveryService';
import MigrationWizard from './MigrationWizard';

interface SecurityRecommendationsProps {
  userId: string;
  mnemonic?: string;
  oauthToken?: string;
  pin?: string;
  adaHandle?: string;
}

interface Recommendation {
  id: string;
  type: 'migration' | 'passkey' | 'twofactor' | 'encryption';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  action: string;
  onPress: () => void;
}

const SecurityRecommendations: React.FC<SecurityRecommendationsProps> = ({
  userId,
  mnemonic,
  oauthToken,
  pin,
  adaHandle,
}) => {
  const { theme } = useTheme();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [showMigration, setShowMigration] = useState(false);
  const [hasLegacyAssets, setHasLegacyAssets] = useState(false);

  const secureSeed = SecureSeedService.getInstance();
  const assetDiscovery = AssetDiscoveryService.getInstance();

  useEffect(() => {
    loadRecommendations();
  }, [userId, mnemonic]);

  const loadRecommendations = async () => {
    const recs: Recommendation[] = [];
    const prefs = await secureSeed.getSecurityPreferences();

    // Check for legacy assets if mnemonic is available
    if (mnemonic) {
      try {
        const discovery = await assetDiscovery.discoverAllAssets(mnemonic);
        const hasNonCardanoAssets = discovery.chains.some(
          chain => chain.chain !== 'cardano' && chain.assets.length > 0
        );
        
        if (hasNonCardanoAssets) {
          setHasLegacyAssets(true);
          recs.push({
            id: 'migration',
            type: 'migration',
            priority: 'high',
            title: 'Migrate Legacy Wallets',
            description: 'You have assets on other chains. Migrate to Cardano for unified EUTXO security.',
            action: 'Start Migration',
            onPress: () => setShowMigration(true),
          });
        }
      } catch (error) {
        console.error('Error checking legacy assets:', error);
      }
    }

    // Check passkey status
    if (!prefs.passkey.enabled) {
      recs.push({
        id: 'passkey',
        type: 'passkey',
        priority: 'medium',
        title: 'Enable Passkey',
        description: 'Add passkey authentication for easier and more secure access.',
        action: 'Enable Passkey',
        onPress: () => {
          // Open passkey setup
        },
      });
    }

    // Check 2FA status
    if (!prefs.twoFactor.enabled) {
      recs.push({
        id: 'twofactor',
        type: 'twofactor',
        priority: 'high',
        title: 'Enable 2FA',
        description: 'Add two-factor authentication to protect against attackers.',
        action: 'Enable 2FA',
        onPress: () => {
          // Open 2FA setup
        },
      });
    }

    // Check encryption status
    const hasEncryptedSeed = await secureSeed.hasEncryptedSeed();
    if (!hasEncryptedSeed && mnemonic) {
      recs.push({
        id: 'encryption',
        type: 'encryption',
        priority: 'high',
        title: 'Encrypt Seed',
        description: 'Encrypt your seed with OAuth token + PIN for quantum-resistant security.',
        action: 'Encrypt Now',
        onPress: async () => {
          if (oauthToken && pin && mnemonic) {
            await secureSeed.encryptSeedWithOAuth(
              mnemonic,
              oauthToken,
              pin,
              'oauth'
            );
          }
        },
      });
    }

    setRecommendations(recs.sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return theme.colors.error;
      case 'medium':
        return theme.colors.warning;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'alert-circle';
      case 'medium':
        return 'warning';
      default:
        return 'information-circle';
    }
  };

  if (recommendations.length === 0) {
    return (
      <View style={styles.container}>
        <View style={[styles.successBox, { backgroundColor: theme.colors.success + '20' }]}>
          <Ionicons name="checkmark-circle" size={24} color={theme.colors.success} />
          <Text style={[styles.successText, { color: theme.colors.success }]}>
            All security recommendations implemented!
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="shield-checkmark" size={24} color={theme.colors.primary} />
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Security Recommendations
        </Text>
      </View>

      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Review and strengthen your security settings
      </Text>

      <ScrollView style={styles.recommendationsList}>
        {recommendations.map((rec) => (
          <View
            key={rec.id}
            style={[
              styles.recommendationCard,
              {
                backgroundColor: theme.colors.background,
                borderLeftColor: getPriorityColor(rec.priority),
              },
            ]}
          >
            <View style={styles.recommendationHeader}>
              <Ionicons
                name={getPriorityIcon(rec.priority)}
                size={20}
                color={getPriorityColor(rec.priority)}
              />
              <Text style={[styles.recommendationTitle, { color: theme.colors.text }]}>
                {rec.title}
              </Text>
            </View>

            <Text style={[styles.recommendationDescription, { color: theme.colors.textSecondary }]}>
              {rec.description}
            </Text>

            <TouchableOpacity
              style={[
                styles.actionButton,
                { backgroundColor: getPriorityColor(rec.priority) },
              ]}
              onPress={rec.onPress}
            >
              <Text style={styles.actionButtonText}>{rec.action}</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      {showMigration && mnemonic && oauthToken && pin && adaHandle && (
        <MigrationWizard
          visible={showMigration}
          onClose={() => setShowMigration(false)}
          onSuccess={(result) => {
            setShowMigration(false);
            loadRecommendations(); // Refresh recommendations
          }}
          mnemonic={mnemonic}
          oauthToken={oauthToken}
          pin={pin}
          adaHandle={adaHandle}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  recommendationsList: {
    maxHeight: 400,
  },
  recommendationCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  recommendationDescription: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  actionButton: {
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
  },
  successText: {
    fontSize: 14,
    marginLeft: 8,
    fontWeight: '500',
  },
});

export default SecurityRecommendations;

