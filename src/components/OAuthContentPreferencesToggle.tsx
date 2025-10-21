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
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import OAuthContentPreferencesService from '../services/OAuthContentPreferencesService';
import type { OAuthContentPreferences, PlatformContentData } from '../services/OAuthContentPreferencesService';

interface OAuthContentPreferencesToggleProps {
  visible: boolean;
  onClose: () => void;
}

const OAuthContentPreferencesToggle: React.FC<OAuthContentPreferencesToggleProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<OAuthContentPreferences | null>(null);
  const [platformData, setPlatformData] = useState<PlatformContentData[]>([]);
  const [loading, setLoading] = useState(true);

  const oauthService = OAuthContentPreferencesService.getInstance();

  useEffect(() => {
    if (visible && user?.userId) {
      loadPreferences();
    }
  }, [visible, user?.userId]);

  const loadPreferences = async () => {
    try {
      setLoading(true);
      const [prefs, platforms] = await Promise.all([
        oauthService.getOAuthContentPreferences(user!.userId),
        oauthService.getPlatformContentData(user!.userId),
      ]);
      setPreferences(prefs);
      setPlatformData(platforms);
    } catch (error) {
      console.error('Error loading OAuth preferences:', error);
      Alert.alert('Error', 'Failed to load preferences');
    } finally {
      setLoading(false);
    }
  };

  const togglePlatformPreference = async (platformId: string, enabled: boolean) => {
    try {
      const success = await oauthService.togglePlatformPreference(
        user!.userId,
        platformId,
        enabled
      );
      
      if (success) {
        await loadPreferences(); // Reload to get updated data
      } else {
        Alert.alert('Error', 'Failed to update platform preference');
      }
    } catch (error) {
      console.error('Error toggling platform preference:', error);
      Alert.alert('Error', 'Failed to update platform preference');
    }
  };

  const updatePlatformWeight = async (platformId: string, weight: number) => {
    try {
      const success = await oauthService.togglePlatformPreference(
        user!.userId,
        platformId,
        true,
        weight
      );
      
      if (success) {
        await loadPreferences();
      } else {
        Alert.alert('Error', 'Failed to update platform weight');
      }
    } catch (error) {
      console.error('Error updating platform weight:', error);
      Alert.alert('Error', 'Failed to update platform weight');
    }
  };

  const toggleAlgorithmSetting = async (setting: keyof OAuthContentPreferences['algorithmSettings']) => {
    if (!preferences) return;

    try {
      const updatedPreferences = {
        ...preferences,
        algorithmSettings: {
          ...preferences.algorithmSettings,
          [setting]: !preferences.algorithmSettings[setting],
        },
        lastUpdated: new Date(),
      };

      const success = await oauthService.updateOAuthContentPreferences(
        user!.userId,
        updatedPreferences
      );

      if (success) {
        setPreferences(updatedPreferences);
      } else {
        Alert.alert('Error', 'Failed to update algorithm settings');
      }
    } catch (error) {
      console.error('Error updating algorithm settings:', error);
      Alert.alert('Error', 'Failed to update algorithm settings');
    }
  };

  const updatePlatformWeightMultiplier = async (multiplier: number) => {
    if (!preferences) return;

    try {
      const updatedPreferences = {
        ...preferences,
        algorithmSettings: {
          ...preferences.algorithmSettings,
          platformWeightMultiplier: multiplier,
        },
        lastUpdated: new Date(),
      };

      const success = await oauthService.updateOAuthContentPreferences(
        user!.userId,
        updatedPreferences
      );

      if (success) {
        setPreferences(updatedPreferences);
      } else {
        Alert.alert('Error', 'Failed to update algorithm multiplier');
      }
    } catch (error) {
      console.error('Error updating algorithm multiplier:', error);
      Alert.alert('Error', 'Failed to update algorithm multiplier');
    }
  };

  const renderPlatformItem = (platform: PlatformContentData) => {
    const platformPref = preferences?.platformPreferences[platform.platformId];
    if (!platformPref) return null;

    return (
      <View
        key={platform.platformId}
        style={[styles.platformItem, { backgroundColor: theme.colors.surface }]}
      >
        <View style={styles.platformHeader}>
          <View style={styles.platformInfo}>
            <Text style={[styles.platformName, { color: theme.colors.text }]}>
              {platform.platformName}
            </Text>
            <Text style={[styles.platformActivity, { color: theme.colors.textSecondary }]}>
              Activity: {platform.userActivity} actions
            </Text>
          </View>
          <Switch
            value={platformPref.enabled}
            onValueChange={(enabled) => togglePlatformPreference(platform.platformId, enabled)}
            trackColor={{ false: '#767577', true: '#81b0ff' }}
            thumbColor={platformPref.enabled ? '#f5dd4b' : '#f4f3f4'}
          />
        </View>

        {platformPref.enabled && (
          <View style={styles.platformDetails}>
            <View style={styles.weightContainer}>
              <Text style={[styles.weightLabel, { color: theme.colors.text }]}>
                Algorithm Weight: {platformPref.weight.toFixed(1)}x
              </Text>
              <View style={styles.weightButtons}>
                {[0.5, 1.0, 1.5, 2.0].map((weight) => (
                  <TouchableOpacity
                    key={weight}
                    style={[
                      styles.weightButton,
                      platformPref.weight === weight && styles.activeWeightButton,
                      { backgroundColor: theme.colors.surface },
                    ]}
                    onPress={() => updatePlatformWeight(platform.platformId, weight)}
                  >
                    <Text
                      style={[
                        styles.weightButtonText,
                        { color: theme.colors.text },
                        platformPref.weight === weight && styles.activeWeightButtonText,
                      ]}
                    >
                      {weight}x
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.engagementContainer}>
              <Text style={[styles.engagementLabel, { color: theme.colors.text }]}>
                Engagement Score: {(platform.engagementScore * 100).toFixed(0)}%
              </Text>
              <View style={styles.engagementBar}>
                <View
                  style={[
                    styles.engagementFill,
                    { width: `${platform.engagementScore * 100}%` },
                  ]}
                />
              </View>
            </View>
          </View>
        )}
      </View>
    );
  };

  if (!visible) return null;

  return (
    <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
      <View style={[styles.modal, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            OAuth Content Preferences
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: theme.colors.text }]}>
                Loading preferences...
              </Text>
            </View>
          ) : (
            <>
              {/* Algorithm Settings */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Algorithm Settings
                </Text>
                
                <View style={styles.settingItem}>
                  <View style={styles.settingInfo}>
                    <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                      Use OAuth Data
                    </Text>
                    <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                      Include connected platforms in algorithm ranking
                    </Text>
                  </View>
                  <Switch
                    value={preferences?.algorithmSettings.useOAuthData || false}
                    onValueChange={() => toggleAlgorithmSetting('useOAuthData')}
                    trackColor={{ false: '#767577', true: '#81b0ff' }}
                    thumbColor={preferences?.algorithmSettings.useOAuthData ? '#f5dd4b' : '#f4f3f4'}
                  />
                </View>

                <View style={styles.settingItem}>
                  <View style={styles.settingInfo}>
                    <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                      Platform Weight Multiplier
                    </Text>
                    <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                      Boost factor for OAuth platforms: {preferences?.algorithmSettings.platformWeightMultiplier || 1.0}x
                    </Text>
                  </View>
                  <View style={styles.multiplierButtons}>
                    {[1.0, 1.2, 1.5, 2.0].map((multiplier) => (
                      <TouchableOpacity
                        key={multiplier}
                        style={[
                          styles.multiplierButton,
                          preferences?.algorithmSettings.platformWeightMultiplier === multiplier && styles.activeMultiplierButton,
                          { backgroundColor: theme.colors.surface },
                        ]}
                        onPress={() => updatePlatformWeightMultiplier(multiplier)}
                      >
                        <Text
                          style={[
                            styles.multiplierButtonText,
                            { color: theme.colors.text },
                            preferences?.algorithmSettings.platformWeightMultiplier === multiplier && styles.activeMultiplierButtonText,
                          ]}
                        >
                          {multiplier}x
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              {/* Connected Platforms */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Connected Platforms ({platformData.length})
                </Text>
                {platformData.map(renderPlatformItem)}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modal: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
  },
  multiplierButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  multiplierButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activeMultiplierButton: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  multiplierButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  activeMultiplierButtonText: {
    color: '#FFFFFF',
  },
  platformItem: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  platformHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  platformInfo: {
    flex: 1,
  },
  platformName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  platformActivity: {
    fontSize: 14,
  },
  platformDetails: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  weightContainer: {
    marginBottom: 12,
  },
  weightLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  weightButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  weightButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activeWeightButton: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  weightButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  activeWeightButtonText: {
    color: '#FFFFFF',
  },
  engagementContainer: {
    marginTop: 8,
  },
  engagementLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  engagementBar: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  engagementFill: {
    height: '100%',
    backgroundColor: '#10B981',
  },
});

export default OAuthContentPreferencesToggle;
