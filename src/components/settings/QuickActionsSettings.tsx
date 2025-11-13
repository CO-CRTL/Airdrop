/**
 * Quick Actions Settings
 * Allows users to customize which quick actions to show/hide in Universal Component Header
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import QuickActionsPreferencesService, { QuickActionId } from '../../services/QuickActionsPreferencesService';

interface QuickActionsSettingsProps {
  visible: boolean;
  onClose: () => void;
}

const ACTION_LABELS: Record<QuickActionId, { label: string; icon: string; description: string }> = {
  ai_reference: {
    label: 'I (with circle) - AI Reference',
    icon: 'information-circle',
    description: 'Information/README reference',
  },
  share: {
    label: 'Share Icon',
    icon: 'share-outline',
    description: 'Universal share button',
  },
  copy: {
    label: '© Copy Button',
    icon: 'copy-outline',
    description: 'Copy to clipboard',
  },
  prediction: {
    label: '™ Prediction Market',
    icon: 'trending-up-outline',
    description: 'Create predictions',
  },
  minting: {
    label: '® Real Minting',
    icon: 'diamond-outline',
    description: 'Mint new assets',
  },
  information: {
    label: 'ℹ Information',
    icon: 'information-circle-outline',
    description: 'Information on minted back ups',
  },
  donate: {
    label: '$ (with circle) Donate',
    icon: 'heart-outline',
    description: 'Donate button',
  },
  send_message: {
    label: '℠ Send Message',
    icon: 'send-outline',
    description: 'QR, Airdrop, Link',
  },
};

const QuickActionsSettings: React.FC<QuickActionsSettingsProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<Record<QuickActionId, boolean>>({
    ai_reference: true,
    share: true,
    copy: true,
    prediction: true,
    minting: true,
    information: true,
    donate: true,
    send_message: true,
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (visible && user?.userId) {
      loadPreferences();
    }
  }, [visible, user?.userId]);

  const loadPreferences = async () => {
    if (!user?.userId) return;
    try {
      setIsLoading(true);
      const prefs = await QuickActionsPreferencesService.getPreferences(user.userId);
      setPreferences(prefs.actions);
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = async (actionId: QuickActionId) => {
    if (!user?.userId) return;

    const newValue = !preferences[actionId];
    setPreferences(prev => ({ ...prev, [actionId]: newValue }));

    try {
      await QuickActionsPreferencesService.toggleAction(user.userId, actionId);
    } catch (error) {
      console.error('Error toggling action:', error);
      // Revert on error
      setPreferences(prev => ({ ...prev, [actionId]: !newValue }));
      Alert.alert('Error', 'Failed to update preference');
    }
  };

  const handleResetToDefaults = async () => {
    if (!user?.userId) return;

    Alert.alert(
      'Reset to Defaults',
      'Reset all quick actions to default settings?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await QuickActionsPreferencesService.resetToDefaults(user.userId);
              await loadPreferences();
              Alert.alert('Success', 'Reset to defaults');
            } catch (error) {
              Alert.alert('Error', 'Failed to reset preferences');
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Quick Actions Settings
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
            Customize which quick actions appear in component headers across the app.
          </Text>

          <ScrollView style={styles.content}>
            {/* Main Actions (Always Visible) */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Main Actions
              </Text>
              {(['ai_reference', 'share', 'copy'] as QuickActionId[]).map((actionId) => {
                const action = ACTION_LABELS[actionId];
                return (
                  <View
                    key={actionId}
                    style={[styles.actionRow, { backgroundColor: theme.colors.background }]}
                  >
                    <View style={styles.actionInfo}>
                      <Ionicons name={action.icon as any} size={20} color={theme.colors.primary} />
                      <View style={styles.actionDetails}>
                        <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                          {action.label}
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                          {action.description}
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={preferences[actionId]}
                      onValueChange={() => handleToggle(actionId)}
                      trackColor={{ false: '#767577', true: theme.colors.primary }}
                      thumbColor={preferences[actionId] ? '#fff' : '#f4f3f4'}
                    />
                  </View>
                );
              })}
            </View>

            {/* Dropdown Actions */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Dropdown Actions
              </Text>
              {(['prediction', 'minting', 'information', 'donate', 'send_message'] as QuickActionId[]).map((actionId) => {
                const action = ACTION_LABELS[actionId];
                return (
                  <View
                    key={actionId}
                    style={[styles.actionRow, { backgroundColor: theme.colors.background }]}
                  >
                    <View style={styles.actionInfo}>
                      <Ionicons name={action.icon as any} size={20} color={theme.colors.primary} />
                      <View style={styles.actionDetails}>
                        <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                          {action.label}
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                          {action.description}
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={preferences[actionId]}
                      onValueChange={() => handleToggle(actionId)}
                      trackColor={{ false: '#767577', true: theme.colors.primary }}
                      thumbColor={preferences[actionId] ? '#fff' : '#f4f3f4'}
                    />
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.resetButton, { backgroundColor: theme.colors.error + '20' }]}
              onPress={handleResetToDefaults}
            >
              <Text style={[styles.resetButtonText, { color: theme.colors.error }]}>
                Reset to Defaults
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '90%',
    borderRadius: 12,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  content: {
    maxHeight: 500,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  actionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  actionDetails: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 12,
  },
  footer: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  resetButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default QuickActionsSettings;


