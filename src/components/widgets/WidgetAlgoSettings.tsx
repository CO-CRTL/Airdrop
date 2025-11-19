/**
 * Widget ALGO Settings Component
 * Allows setting ALGO weighting for custom widget screens
 * Can be placed on public widget screens (outside danger zone)
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import Slider from '@react-native-community/slider';
import AlgoPresetService, { OAuthWeight } from '../../services/AlgoPresetService';

interface WidgetAlgoSettingsProps {
  pageId?: string;
  onWeightsChange?: (weights: OAuthWeight[]) => void;
  compact?: boolean; // Compact mode for widget screens
}

const WidgetAlgoSettings: React.FC<WidgetAlgoSettingsProps> = ({
  pageId,
  onWeightsChange,
  compact = false,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [oauthWeights, setOAuthWeights] = useState<OAuthWeight[]>([]);
  const [algoEnabled, setAlgoEnabled] = useState(true);
  const [totalWeight, setTotalWeight] = useState(100);
  const [showPresets, setShowPresets] = useState(false);
  const algoPresetService = AlgoPresetService.getInstance();

  useEffect(() => {
    loadOAuthWeights();
  }, [user?.oauthConnections, pageId]);

  const loadOAuthWeights = async () => {
    if (!user?.oauthConnections) return;

    // Check if there's a page-specific preset
    if (pageId) {
      const pagePreset = algoPresetService.getPagePreset(pageId);
      if (pagePreset) {
        setOAuthWeights(pagePreset.weights);
        updateTotalWeight(pagePreset.weights);
        return;
      }
    }

    // Load from settings or use defaults
    const weights: OAuthWeight[] = user.oauthConnections.map(conn => ({
      providerId: conn,
      providerName: conn.charAt(0).toUpperCase() + conn.slice(1),
      weight: 10, // Default weight
    }));

    // Distribute remaining weight evenly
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
    onWeightsChange?.(updated);
  };

  const handleApplyPreset = (presetId: string) => {
    if (!user?.oauthConnections) return;

    const providers = user.oauthConnections;
    const weights = algoPresetService.calculatePresetWeights(presetId, providers);
    setOAuthWeights(weights);
    updateTotalWeight(weights);
    onWeightsChange?.(weights);
    setShowPresets(false);

    // Save as page preset if pageId is provided
    if (pageId) {
      algoPresetService.setPagePreset(pageId, presetId, providers);
    }
  };

  if (compact) {
    return (
      <View style={[styles.compactContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={styles.compactHeader}
          onPress={() => setShowPresets(!showPresets)}
        >
          <Ionicons name="options" size={16} color={theme.colors.primary} />
          <Text style={[styles.compactTitle, { color: theme.colors.text }]}>ALGO</Text>
          <Ionicons
            name={showPresets ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={theme.colors.textSecondary}
          />
        </TouchableOpacity>

        {showPresets && (
          <View style={styles.compactPresets}>
            {['balanced', 'focused', 'diversified'].map(presetId => {
              const preset = algoPresetService.getPreset(presetId);
              if (!preset) return null;

              return (
                <TouchableOpacity
                  key={presetId}
                  style={[styles.compactPresetItem, { backgroundColor: theme.colors.background }]}
                  onPress={() => handleApplyPreset(presetId)}
                >
                  <Text style={[styles.compactPresetText, { color: theme.colors.text }]}>
                    {preset.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Widget ALGO Settings</Text>
        <Switch
          value={algoEnabled}
          onValueChange={setAlgoEnabled}
          trackColor={{ false: '#767577', true: theme.colors.primary }}
        />
      </View>

      {algoEnabled && (
        <>
          {/* Quick Presets */}
          <View style={styles.presetsContainer}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
              Quick Presets
            </Text>
            <View style={styles.presetsRow}>
              {['balanced', 'focused', 'diversified'].map(presetId => {
                const preset = algoPresetService.getPreset(presetId);
                if (!preset) return null;

                return (
                  <TouchableOpacity
                    key={presetId}
                    style={[styles.presetButton, { backgroundColor: theme.colors.background }]}
                    onPress={() => handleApplyPreset(presetId)}
                  >
                    <Text style={[styles.presetButtonText, { color: theme.colors.text }]}>
                      {preset.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Weight Sliders */}
          <ScrollView style={styles.weightsContainer}>
            {oauthWeights.map(weight => (
              <View
                key={weight.providerId}
                style={[styles.weightItem, { backgroundColor: theme.colors.background }]}
              >
                <View style={styles.weightHeader}>
                  <Text style={[styles.providerName, { color: theme.colors.text }]}>
                    {weight.providerName}
                  </Text>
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
              </View>
            ))}
          </ScrollView>

          {/* Total Weight Display */}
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
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  presetsContainer: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  presetButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  weightsContainer: {
    maxHeight: 300,
  },
  weightItem: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  weightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  providerName: {
    fontSize: 14,
    fontWeight: '500',
  },
  weightValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  compactContainer: {
    padding: 8,
    borderRadius: 8,
  },
  compactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  compactPresets: {
    marginTop: 8,
    gap: 4,
  },
  compactPresetItem: {
    padding: 8,
    borderRadius: 6,
  },
  compactPresetText: {
    fontSize: 12,
  },
});

export default WidgetAlgoSettings;

