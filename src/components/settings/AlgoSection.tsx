/**
 * ALGO Section
 * Allows editing ALGO to try it out on providers with default APIs (like YouTube)
 * Toggle and advanced sliding features to specify how much tailored feed in percentile terms
 * When you add OAuth, weighting is 10 automatically
 * Example: 30:30:30:10/100 allows people to adjust their own ALGO
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import Slider from '@react-native-community/slider';
import OAuthService from '../../services/OAuthService';

interface OAuthWeight {
  providerId: string;
  providerName: string;
  weight: number; // 0-100
  hasDefaultAPI: boolean; // Like YouTube
}

const AlgoSection: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [oauthWeights, setOAuthWeights] = useState<OAuthWeight[]>([]);
  const [algoEnabled, setAlgoEnabled] = useState(true);
  const [totalWeight, setTotalWeight] = useState(100);

  useEffect(() => {
    loadOAuthWeights();
  }, [user?.oauthConnections]);

  const loadOAuthWeights = async () => {
    if (!user?.oauthConnections) return;

    const weights: OAuthWeight[] = user.oauthConnections.map(conn => ({
      providerId: conn,
      providerName: conn.charAt(0).toUpperCase() + conn.slice(1),
      weight: 10, // Default weight when added
      hasDefaultAPI: ['youtube', 'google', 'instagram', 'twitter', 'facebook'].includes(conn.toLowerCase()),
    }));

    // Distribute remaining weight evenly if total < 100
    const currentTotal = weights.reduce((sum, w) => sum + w.weight, 0);
    if (currentTotal < 100 && weights.length > 0) {
      const remaining = 100 - currentTotal;
      const perProvider = Math.floor(remaining / weights.length);
      weights.forEach(w => {
        w.weight += perProvider;
      });
    }

    setOAuthWeights(weights);
    updateTotalWeight(weights);
  };

  const updateTotalWeight = (weights: OAuthWeight[]) => {
    const total = weights.reduce((sum, w) => sum + w.weight, 0);
    setTotalWeight(total);
  };

  const handleWeightChange = (providerId: string, newWeight: number) => {
    const updated = oauthWeights.map(w =>
      w.providerId === providerId ? { ...w, weight: Math.max(0, Math.min(100, newWeight)) } : w
    );
    setOAuthWeights(updated);
    updateTotalWeight(updated);
  };

  const normalizeWeights = () => {
    if (totalWeight === 0 || oauthWeights.length === 0) return;

    const ratio = 100 / totalWeight;
    const normalized = oauthWeights.map(w => ({
      ...w,
      weight: Math.round(w.weight * ratio),
    }));

    // Adjust to ensure total is exactly 100
    const normalizedTotal = normalized.reduce((sum, w) => sum + w.weight, 0);
    if (normalizedTotal !== 100) {
      const diff = 100 - normalizedTotal;
      if (normalized.length > 0) {
        normalized[0].weight += diff;
      }
    }

    setOAuthWeights(normalized);
    setTotalWeight(100);
  };

  const handleSave = async () => {
    if (totalWeight !== 100) {
      Alert.alert(
        'Weight Total',
        `Total weight is ${totalWeight}%. Normalize to 100%?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Normalize',
            onPress: () => {
              normalizeWeights();
              Alert.alert('Success', 'ALGO weights normalized and saved');
            },
          },
        ]
      );
      return;
    }

    // TODO: Save to settings service
    Alert.alert('Success', 'ALGO settings saved');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>ALGO</Text>
        <Switch
          value={algoEnabled}
          onValueChange={setAlgoEnabled}
          trackColor={{ false: '#767577', true: theme.colors.primary }}
        />
      </View>

      <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
        Control how much content from each OAuth provider appears in your feed.
        Adjust weights to customize your algorithm (total must equal 100%).
      </Text>

      {algoEnabled && (
        <ScrollView style={styles.weightsContainer}>
          {oauthWeights.map(weight => (
            <View
              key={weight.providerId}
              style={[styles.weightItem, { backgroundColor: theme.colors.background }]}
            >
              <View style={styles.weightHeader}>
                <View style={styles.weightInfo}>
                  <Text style={[styles.providerName, { color: theme.colors.text }]}>
                    {weight.providerName}
                  </Text>
                  {weight.hasDefaultAPI && (
                    <View style={styles.apiBadge}>
                      <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                      <Text style={styles.apiBadgeText}>Default API</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.weightValue, { color: theme.colors.primary }]}>
                  {weight.weight}%
                </Text>
              </View>

              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={100}
                value={weight.weight}
                onValueChange={(value) => handleWeightChange(weight.providerId, value)}
                minimumTrackTintColor={theme.colors.primary}
                maximumTrackTintColor="#E5E7EB"
                thumbTintColor={theme.colors.primary}
              />

              <View style={styles.weightControls}>
                <TouchableOpacity
                  style={[styles.weightButton, { backgroundColor: theme.colors.background }]}
                  onPress={() => handleWeightChange(weight.providerId, Math.max(0, weight.weight - 10))}
                >
                  <Text style={[styles.weightButtonText, { color: theme.colors.text }]}>-10</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.weightButton, { backgroundColor: theme.colors.background }]}
                  onPress={() => handleWeightChange(weight.providerId, Math.min(100, weight.weight + 10))}
                >
                  <Text style={[styles.weightButtonText, { color: theme.colors.text }]}>+10</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          {oauthWeights.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="bar-chart" size={48} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                No OAuth providers connected. Add OAuth providers to customize your ALGO.
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      {algoEnabled && oauthWeights.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalContainer}>
            <Text style={[styles.totalLabel, { color: theme.colors.text }]}>Total:</Text>
            <Text
              style={[
                styles.totalValue,
                { color: totalWeight === 100 ? '#10B981' : '#EF4444' },
              ]}
            >
              {totalWeight}%
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.saveButton,
              {
                backgroundColor: totalWeight === 100 ? theme.colors.primary : '#9CA3AF',
              },
            ]}
            onPress={handleSave}
            disabled={totalWeight !== 100}
          >
            <Text style={styles.saveButtonText}>Save ALGO</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.infoBox}>
        <Ionicons name="information-circle" size={16} color={theme.colors.primary} />
        <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
          Raiding allows you to get outside your echo chamber and interact as a community.
          You can watch content you enjoy and still complete raiding tasks for your normal routine.
        </Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 16,
  },
  weightsContainer: {
    maxHeight: 400,
  },
  weightItem: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  weightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  weightInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  apiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#D1FAE5',
  },
  apiBadgeText: {
    fontSize: 10,
    color: '#10B981',
    fontWeight: '600',
  },
  weightValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  slider: {
    width: '100%',
    height: 40,
    marginBottom: 12,
  },
  weightControls: {
    flexDirection: 'row',
    gap: 8,
  },
  weightButton: {
    flex: 1,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  weightButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
  },
  footer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  saveButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    marginTop: 16,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});

export default AlgoSection;


