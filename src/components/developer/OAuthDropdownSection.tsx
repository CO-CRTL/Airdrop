/**
 * OAuth Dropdown Section
 * Shows OAuth providers with Github and REPOs
 * Everything from settings based on OAuth
 * Advanced settings and logistics behind each OAuth's Cloud services
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import OAuthService from '../../services/OAuthService';
import CloudNetworkService from '../../services/CloudNetworkService';

interface OAuthProvider {
  id: string;
  name: string;
  icon: string;
  isConnected: boolean;
  cloudServices?: string[];
}

const OAuthDropdownSection: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [providers, setProviders] = useState<OAuthProvider[]>([]);
  const [expandedProvider, setExpandedProvider] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOAuthProviders();
  }, []);

  const loadOAuthProviders = async () => {
    try {
      setLoading(true);
      // Load OAuth providers from settings
      const oauthService = OAuthService.getInstance();
      const cloudService = CloudNetworkService.getInstance();

      // Get connected OAuth providers
      const connectedProviders: OAuthProvider[] = [
        {
          id: 'github',
          name: 'GitHub',
          icon: 'logo-github',
          isConnected: true,
          cloudServices: ['AWS', 'GCP'],
        },
        {
          id: 'google',
          name: 'Google',
          icon: 'logo-google',
          isConnected: true,
          cloudServices: ['GCP', 'Google Drive'],
        },
        {
          id: 'microsoft',
          name: 'Microsoft',
          icon: 'logo-microsoft',
          isConnected: false,
          cloudServices: ['Azure'],
        },
      ];

      setProviders(connectedProviders);
    } catch (error) {
      console.error('Error loading OAuth providers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProviderToggle = (providerId: string) => {
    setExpandedProvider(expandedProvider === providerId ? null : providerId);
  };

  const handleConnectProvider = async (providerId: string) => {
    try {
      const oauthService = OAuthService.getInstance();
      // Connect OAuth provider
      Alert.alert('Connect', `Connecting to ${providerId}...`);
      // TODO: Implement OAuth connection
    } catch (error) {
      Alert.alert('Error', 'Failed to connect provider');
    }
  };

  const handleSwapCloud = async (providerId: string, cloudService: string) => {
    // Swap cloud compute like any other OAuth
    Alert.alert('Swap Cloud', `Swapping to ${cloudService} for ${providerId}`);
    // TODO: Implement cloud swap
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>OAuth Providers</Text>
      <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
        Manage OAuth connections and their cloud services. Everything from settings based on OAuth.
      </Text>

      {providers.map(provider => (
        <View
          key={provider.id}
          style={[styles.providerCard, { backgroundColor: theme.colors.surface }]}
        >
          <TouchableOpacity
            style={styles.providerHeader}
            onPress={() => handleProviderToggle(provider.id)}
          >
            <View style={styles.providerInfo}>
              <Ionicons name={provider.icon as any} size={24} color={theme.colors.primary} />
              <Text style={[styles.providerName, { color: theme.colors.text }]}>{provider.name}</Text>
              {provider.isConnected && (
                <View style={styles.connectedBadge}>
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  <Text style={styles.connectedText}>Connected</Text>
                </View>
              )}
            </View>
            <Ionicons
              name={expandedProvider === provider.id ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={theme.colors.textSecondary}
            />
          </TouchableOpacity>

          {expandedProvider === provider.id && (
            <View style={styles.providerDetails}>
              {/* Cloud Services */}
              {provider.cloudServices && provider.cloudServices.length > 0 && (
                <View style={styles.cloudServicesSection}>
                  <Text style={[styles.subsectionTitle, { color: theme.colors.text }]}>
                    Cloud Services
                  </Text>
                  {provider.cloudServices.map(service => (
                    <TouchableOpacity
                      key={service}
                      style={[styles.cloudServiceItem, { backgroundColor: theme.colors.background }]}
                      onPress={() => handleSwapCloud(provider.id, service)}
                    >
                      <Ionicons name="server" size={18} color={theme.colors.primary} />
                      <Text style={[styles.cloudServiceText, { color: theme.colors.text }]}>
                        {service}
                      </Text>
                      <Ionicons name="swap-horizontal" size={18} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Advanced Settings */}
              <View style={styles.advancedSection}>
                <Text style={[styles.subsectionTitle, { color: theme.colors.text }]}>
                  Advanced Settings
                </Text>
                <Text style={[styles.advancedText, { color: theme.colors.textSecondary }]}>
                  Advanced settings and logistics behind {provider.name}'s Cloud services
                </Text>
                <TouchableOpacity
                  style={[styles.settingsButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => {
                    // Navigate to advanced settings
                    Alert.alert('Advanced Settings', `Settings for ${provider.name}`);
                  }}
                >
                  <Text style={styles.settingsButtonText}>View Advanced Settings</Text>
                </TouchableOpacity>
              </View>

              {!provider.isConnected && (
                <TouchableOpacity
                  style={[styles.connectButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => handleConnectProvider(provider.id)}
                >
                  <Text style={styles.connectButtonText}>Connect {provider.name}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      ))}

      {/* REPOs Section */}
      <View style={[styles.reposSection, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>REPOs</Text>
        <TouchableOpacity
          style={[styles.repoButton, { backgroundColor: theme.colors.background }]}
          onPress={() => {
            Alert.alert('REPOs', 'Manage your repositories');
          }}
        >
          <Ionicons name="folder" size={20} color={theme.colors.primary} />
          <Text style={[styles.repoButtonText, { color: theme.colors.text }]}>Manage REPOs</Text>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
  },
  providerCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  providerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  providerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  connectedText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  providerDetails: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cloudServicesSection: {
    marginBottom: 16,
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  cloudServiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  cloudServiceText: {
    flex: 1,
    fontSize: 14,
  },
  advancedSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  advancedText: {
    fontSize: 12,
    marginBottom: 12,
  },
  settingsButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  settingsButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  connectButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  reposSection: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  repoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  repoButtonText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default OAuthDropdownSection;


