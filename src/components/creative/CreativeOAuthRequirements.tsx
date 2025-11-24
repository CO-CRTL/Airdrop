/**
 * Creative OAuth Requirements Component
 * Shows OAuth providers needed for Creative boards and features
 * Organizes connections by feature/flow and integrates with to-do list
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { useOAuthProviderManager } from '../../hooks/useOAuthProviderManager';
import { getProviderConfig, OAUTH_PROVIDERS } from '../../config/OAuthProviderConfig';
import OAuthService from '../../services/OAuthService';
import RemindersService from '../../services/RemindersService';

export interface CreativeFeature {
  id: string;
  name: string;
  description: string;
  requiredProviders: string[];
  recommendedProviders: string[];
  icon: string;
}

const CREATIVE_FEATURES: CreativeFeature[] = [
  {
    id: 'ai_models',
    name: 'AI Model Building',
    description: 'Build and deploy on-chain AI models',
    requiredProviders: ['google', 'github'],
    recommendedProviders: ['microsoft', 'cursor'],
    icon: 'sparkles',
  },
  {
    id: 'data_pipelines',
    name: 'Data Pipelines & Training',
    description: 'Connect to Palantir for data pipelines and model training',
    requiredProviders: ['google'],
    recommendedProviders: ['microsoft'],
    icon: 'analytics',
  },
  {
    id: 'marketplace',
    name: 'Model Marketplace',
    description: 'List and sell your AI models',
    requiredProviders: [],
    recommendedProviders: ['stripe', 'paypal'],
    icon: 'storefront',
  },
  {
    id: 'animations',
    name: 'Animations & Design',
    description: 'Access Adobe suite and Lottie file management',
    requiredProviders: [],
    recommendedProviders: ['adobe', 'google-drive'],
    icon: 'brush',
  },
  {
    id: 'collaboration',
    name: 'Collaboration & Sharing',
    description: 'Share models and collaborate with teams',
    requiredProviders: [],
    recommendedProviders: ['discord', 'slack', 'github'],
    icon: 'people',
  },
  {
    id: 'cloud_storage',
    name: 'Cloud Storage',
    description: 'Store datasets, models, and assets',
    requiredProviders: [],
    recommendedProviders: ['google-drive', 'onedrive', 'icloud'],
    icon: 'cloud',
  },
];

const CreativeOAuthRequirements: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { connectOAuth, providerSetup } = useOAuthProviderManager();
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<string | null>(null);
  const [todosCreated, setTodosCreated] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (user?.userId && providerSetup) {
      loadConnectedProviders();
    }
  }, [user?.userId, providerSetup]);

  const loadConnectedProviders = async () => {
    if (!user?.userId) return;

    try {
      // Try to get from providerSetup first
      if (providerSetup?.oauthConnections && providerSetup.oauthConnections.length > 0) {
        setConnectedProviders(new Set(providerSetup.oauthConnections));
        return;
      }

      // Fallback: try OAuthService
      try {
        const oauthService = OAuthService.getInstance();
        if ((oauthService as any).getConnectedProviders) {
          const connected = await (oauthService as any).getConnectedProviders(user.userId);
          if (connected && connected.length > 0) {
            setConnectedProviders(new Set(connected));
            return;
          }
        }
      } catch (e) {
        // If method doesn't exist, use empty set
        console.log('getConnectedProviders not available, using providerSetup');
      }

      // Default to empty set if nothing found
      setConnectedProviders(new Set());
    } catch (error) {
      console.error('Error loading connected providers:', error);
      setConnectedProviders(new Set());
    }
  };

  const isProviderConnected = (providerId: string): boolean => {
    // Check both connectedProviders set and providerSetup
    if (connectedProviders.has(providerId)) return true;
    if (providerSetup?.oauthConnections?.includes(providerId)) return true;
    return false;
  };

  const getFeatureStatus = (feature: CreativeFeature): {
    status: 'complete' | 'partial' | 'missing';
    connectedCount: number;
    totalCount: number;
    missingProviders: string[];
  } => {
    const allRequired = [...feature.requiredProviders, ...feature.recommendedProviders];
    const connected = allRequired.filter(p => isProviderConnected(p));
    const missing = allRequired.filter(p => !isProviderConnected(p));

    if (connected.length === allRequired.length) {
      return { status: 'complete', connectedCount: connected.length, totalCount: allRequired.length, missingProviders: [] };
    } else if (connected.length > 0) {
      return { status: 'partial', connectedCount: connected.length, totalCount: allRequired.length, missingProviders: missing };
    } else {
      return { status: 'missing', connectedCount: 0, totalCount: allRequired.length, missingProviders: missing };
    }
  };

  const handleConnectProvider = async (providerId: string) => {
    if (!user?.userId) return;

    setLoading(providerId);
    try {
      // Use OAuthService directly for connection
      const oauthService = OAuthService.getInstance();
      let result;
      
      // Try the hook's connectOAuth first
      if (connectOAuth) {
        result = await connectOAuth(providerId as any);
      } else {
        // Fallback to direct OAuthService methods
        const methodMap: Record<string, () => Promise<any>> = {
          google: () => oauthService.signInWithGoogle(),
          discord: () => oauthService.signInWithDiscord(),
          github: () => oauthService.signInWithGitHub(),
          microsoft: () => oauthService.signInWithMicrosoft(),
          // Add more as needed
        };
        
        const method = methodMap[providerId];
        if (method) {
          const oauthResult = await method();
          result = { success: oauthResult.success, error: oauthResult.error };
        } else {
          result = { success: false, error: `OAuth method not available for ${providerId}` };
        }
      }
      
      if (result.success) {
        await loadConnectedProviders();
        // Remove from todos if it was there
        await removeOAuthTodo(providerId);
        
        // Check if any features are now unlocked and create a completion todo
        await checkUnlockedFeatures(providerId);
      }
    } catch (error) {
      console.error('Error connecting provider:', error);
    } finally {
      setLoading(null);
    }
  };

  const checkUnlockedFeatures = async (providerId: string) => {
    if (!user?.userId) return;

    try {
      // Find features that are now complete after this connection
      const nowUnlocked = CREATIVE_FEATURES.filter(feature => {
        const status = getFeatureStatus(feature);
        return status.status === 'complete' && 
               [...feature.requiredProviders, ...feature.recommendedProviders].includes(providerId);
      });

      if (nowUnlocked.length > 0) {
        const remindersService = RemindersService.getInstance();
        const featureNames = nowUnlocked.map(f => f.name).join(', ');
        
        await remindersService.create(user.userId, {
          title: `✅ Creative feature unlocked: ${featureNames}`,
          notes: `You can now use ${featureNames} in Creative boards after connecting ${getProviderConfig(providerId)?.displayName || providerId}`,
        });
      }
    } catch (error) {
      console.error('Error checking unlocked features:', error);
    }
  };

  const addOAuthTodo = async (providerId: string, featureName: string) => {
    if (!user?.userId || todosCreated.has(providerId)) return;

    try {
      const providerConfig = getProviderConfig(providerId);
      const remindersService = RemindersService.getInstance();
      
      await remindersService.create(user.userId, {
        title: `Connect ${providerConfig?.displayName || providerId} for ${featureName}`,
        notes: `Required OAuth connection to unlock ${featureName} features in Creative boards`,
      });

      setTodosCreated(prev => new Set([...prev, providerId]));
    } catch (error) {
      console.error('Error creating OAuth todo:', error);
    }
  };

  const removeOAuthTodo = async (providerId: string) => {
    if (!user?.userId) return;

    try {
      const remindersService = RemindersService.getInstance();
      const todos = await remindersService.list(user.userId);
      
      const todo = todos.find(t => 
        t.title.toLowerCase().includes(providerId.toLowerCase()) ||
        t.title.toLowerCase().includes('oauth')
      );

      if (todo) {
        await remindersService.delete(user.userId, todo.id);
        setTodosCreated(prev => {
          const newSet = new Set(prev);
          newSet.delete(providerId);
          return newSet;
        });
      }
    } catch (error) {
      console.error('Error removing OAuth todo:', error);
    }
  };

  const renderProviderButton = (providerId: string, featureName: string) => {
    const providerConfig = getProviderConfig(providerId);
    if (!providerConfig) return null;

    const isConnected = isProviderConnected(providerId);
    const isLoading = loading === providerId;

    return (
      <TouchableOpacity
        key={providerId}
        style={[
          styles.providerButton,
          {
            backgroundColor: isConnected 
              ? theme.colors.primary + '20' 
              : theme.colors.surface,
            borderColor: isConnected ? theme.colors.primary : theme.colors.border,
          },
        ]}
        onPress={() => {
          if (!isConnected) {
            handleConnectProvider(providerId);
          }
        }}
        disabled={isConnected || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <>
            <Ionicons
              name={providerConfig.icon as any}
              size={20}
              color={isConnected ? theme.colors.primary : theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.providerName,
                {
                  color: isConnected ? theme.colors.primary : theme.colors.text,
                },
              ]}
            >
              {providerConfig.displayName}
            </Text>
            {isConnected ? (
              <Ionicons name="checkmark-circle" size={16} color={theme.colors.primary} />
            ) : (
              <TouchableOpacity
                onPress={() => addOAuthTodo(providerId, featureName)}
                style={styles.todoButton}
              >
                <Ionicons name="add-circle-outline" size={16} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            )}
          </>
        )}
      </TouchableOpacity>
    );
  };

  const renderFeature = (feature: CreativeFeature) => {
    const status = getFeatureStatus(feature);
    const allProviders = [...feature.requiredProviders, ...feature.recommendedProviders];

    return (
      <View
        key={feature.id}
        style={[styles.featureCard, { backgroundColor: theme.colors.surface }]}
      >
        <View style={styles.featureHeader}>
          <Ionicons name={feature.icon as any} size={24} color={theme.colors.primary} />
          <View style={styles.featureTitleContainer}>
            <Text style={[styles.featureName, { color: theme.colors.text }]}>
              {feature.name}
            </Text>
            <Text style={[styles.featureDescription, { color: theme.colors.textSecondary }]}>
              {feature.description}
            </Text>
          </View>
          <View style={styles.statusBadge}>
            {status.status === 'complete' && (
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            )}
            {status.status === 'partial' && (
              <View style={styles.partialBadge}>
                <Text style={styles.partialText}>
                  {status.connectedCount}/{status.totalCount}
                </Text>
              </View>
            )}
            {status.status === 'missing' && (
              <Ionicons name="alert-circle" size={20} color={theme.colors.error} />
            )}
          </View>
        </View>

        {allProviders.length > 0 && (
          <View style={styles.providersContainer}>
            {feature.requiredProviders.length > 0 && (
              <View style={styles.providerGroup}>
                <Text style={[styles.providerGroupLabel, { color: theme.colors.textSecondary }]}>
                  Required:
                </Text>
                <View style={styles.providerRow}>
                  {feature.requiredProviders.map(providerId =>
                    renderProviderButton(providerId, feature.name)
                  )}
                </View>
              </View>
            )}

            {feature.recommendedProviders.length > 0 && (
              <View style={styles.providerGroup}>
                <Text style={[styles.providerGroupLabel, { color: theme.colors.textSecondary }]}>
                  Recommended:
                </Text>
                <View style={styles.providerRow}>
                  {feature.recommendedProviders.map(providerId =>
                    renderProviderButton(providerId, feature.name)
                  )}
                </View>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          OAuth Connections for Creative Boards
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Connect OAuth providers to unlock features. Add missing connections to your to-do list.
        </Text>
      </View>

      {CREATIVE_FEATURES.map(renderFeature)}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  featureCard: {
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  featureHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  featureTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  featureName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  statusBadge: {
    marginLeft: 8,
  },
  partialBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  partialText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  providersContainer: {
    marginTop: 8,
  },
  providerGroup: {
    marginBottom: 12,
  },
  providerGroupLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  providerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  providerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  providerName: {
    fontSize: 14,
    fontWeight: '500',
  },
  todoButton: {
    marginLeft: 4,
  },
});

export default CreativeOAuthRequirements;

