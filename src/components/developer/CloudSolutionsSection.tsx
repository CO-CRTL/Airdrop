/**
 * Cloud Solutions Section
 * Shows cloud solutions from OAuth providers
 * Can swap cloud compute like any other OAuth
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
import CloudNetworkService from '../../services/CloudNetworkService';
import { useOAuthProviderManager } from '../../hooks/useOAuthProviderManager';

const CloudSolutionsSection: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { swapProvider } = useOAuthProviderManager();
  const [clouds, setClouds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCloudSolutions();
  }, []);

  const loadCloudSolutions = async () => {
    try {
      setLoading(true);
      const service = CloudNetworkService.getInstance();
      const allClouds = await service.getAllCloudNetworks('revenue');
      setClouds(allClouds);
    } catch (error) {
      console.error('Error loading cloud solutions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSwapCloud = async (cloudId: string) => {
    // Swap cloud compute like any other OAuth
    try {
      const result = await swapProvider(cloudId as any);
      if (result.success) {
        Alert.alert('Success', `Swapped to ${cloudId}`);
        loadCloudSolutions();
      } else {
        Alert.alert('Error', result.error || 'Failed to swap cloud');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to swap cloud compute');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Cloud Solutions</Text>
      <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
        Manage cloud compute solutions. Swap cloud compute the same way you swap any other OAuth.
      </Text>

      {clouds.map(cloud => (
        <View
          key={cloud.cloudId}
          style={[styles.cloudCard, { backgroundColor: theme.colors.surface }]}
        >
          <View style={styles.cloudHeader}>
            <Text style={[styles.cloudName, { color: theme.colors.text }]}>{cloud.name}</Text>
            <TouchableOpacity
              style={[styles.swapButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => handleSwapCloud(cloud.cloudId)}
            >
              <Ionicons name="swap-horizontal" size={18} color="#FFFFFF" />
              <Text style={styles.swapButtonText}>Swap</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.cloudStats}>
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Network Size</Text>
              <Text style={[styles.statValue, { color: theme.colors.text }]}>
                {cloud.networkSize.toFixed(2)} PB
              </Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Revenue</Text>
              <Text style={[styles.statValue, { color: theme.colors.text }]}>
                ${cloud.revenueGenerated.toLocaleString()}
              </Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Downtime</Text>
              <Text style={[styles.statValue, { color: theme.colors.text }]}>
                {cloud.downtime.toFixed(2)}%
              </Text>
            </View>
          </View>
        </View>
      ))}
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
  cloudCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cloudHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cloudName: {
    fontSize: 18,
    fontWeight: '600',
  },
  swapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  swapButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  cloudStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default CloudSolutionsSection;


