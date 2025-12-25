/**
 * Referrals Settings Section
 * Expandable section to view individual connected OAuth and toggle referrals per OAuth
 * Master switch at top
 * Referral generator above that
 * Temporary codes found on wallet
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import OAuthService from '../../services/OAuthService';
import QRReferralService from '../../services/QRReferralService';

interface ReferralsSettingsSectionProps {
  expanded?: boolean;
}

const ReferralsSettingsSection: React.FC<ReferralsSettingsSectionProps> = ({ expanded: initialExpanded = false }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(initialExpanded);
  const [connectedOAuth, setConnectedOAuth] = useState<string[]>([]);
  const [referralEnabled, setReferralEnabled] = useState<Map<string, boolean>>(new Map());
  const [masterSwitch, setMasterSwitch] = useState(true);
  const [tempCode, setTempCode] = useState<string>('');
  const [showTempCodeModal, setShowTempCodeModal] = useState(false);

  const oauthService = OAuthService.getInstance();
  const qrService = QRReferralService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadConnectedOAuth();
      loadReferralSettings();
    }
  }, [user?.userId]);

  const loadConnectedOAuth = async () => {
    if (!user?.userId) return;
    try {
      const providers = await oauthService.getConnectedProviders(user.userId);
      setConnectedOAuth(providers);
      
      // Initialize referral enabled state
      const enabled = new Map<string, boolean>();
      providers.forEach(provider => {
        enabled.set(provider, true); // Default to enabled
      });
      setReferralEnabled(enabled);
    } catch (error) {
      console.error('Error loading connected OAuth:', error);
    }
  };

  const loadReferralSettings = async () => {
    // Load saved referral settings from storage
    // For now, default all to enabled
  };

  const generateTempCode = async () => {
    if (!user?.userId) {
      Alert.alert('Error', 'You must be logged in');
      return;
    }

    try {
      // Generate temporary code that links all OAuth referrals
      const code = `TEMP_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      setTempCode(code);
      setShowTempCodeModal(true);
      
      // Save temp code to service
      // This code unlocks the initial OAuth referral linking them permanently
    } catch (error) {
      console.error('Error generating temp code:', error);
      Alert.alert('Error', 'Failed to generate temporary code');
    }
  };

  const handleToggleReferral = (provider: string, enabled: boolean) => {
    const newEnabled = new Map(referralEnabled);
    newEnabled.set(provider, enabled);
    setReferralEnabled(newEnabled);
    
    // Save setting
    // Save to storage/service
  };

  const handleMasterSwitch = (enabled: boolean) => {
    setMasterSwitch(enabled);
    const newEnabled = new Map<string, boolean>();
    connectedOAuth.forEach(provider => {
      newEnabled.set(provider, enabled);
    });
    setReferralEnabled(newEnabled);
    
    // Save all settings
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded(!expanded)}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="people" size={20} color={theme.colors.primary} />
          <Text style={[styles.title, { color: theme.colors.text }]}>Referrals</Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.colors.textSecondary}
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.content}>
          {/* Referral Generator */}
          <TouchableOpacity
            style={[styles.generatorButton, { backgroundColor: theme.colors.primary }]}
            onPress={generateTempCode}
          >
            <Ionicons name="qr-code" size={20} color="#FFFFFF" />
            <Text style={styles.generatorButtonText}>Generate Sharing Code</Text>
          </TouchableOpacity>
          <Text style={[styles.generatorNote, { color: theme.colors.textSecondary }]}>
            Generate a code to link all OAuth referrals. Found easily on wallet or settings.
          </Text>

          {/* Master Switch */}
          <View style={[styles.masterSwitchContainer, { backgroundColor: theme.colors.background }]}>
            <View style={styles.masterSwitchLeft}>
              <Ionicons name="toggle" size={20} color={theme.colors.primary} />
              <Text style={[styles.masterSwitchLabel, { color: theme.colors.text }]}>
                Master Switch
              </Text>
            </View>
            <Switch
              value={masterSwitch}
              onValueChange={handleMasterSwitch}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            />
          </View>

          {/* Individual OAuth Referrals */}
          <ScrollView style={styles.oauthList}>
            {connectedOAuth.map((provider) => (
              <View
                key={provider}
                style={[styles.oauthItem, { backgroundColor: theme.colors.background }]}
              >
                <View style={styles.oauthItemLeft}>
                  <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                  <Text style={[styles.oauthItemText, { color: theme.colors.text }]}>
                    {provider.charAt(0).toUpperCase() + provider.slice(1)}
                  </Text>
                </View>
                <Switch
                  value={referralEnabled.get(provider) || false}
                  onValueChange={(enabled) => handleToggleReferral(provider, enabled)}
                  trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  disabled={!masterSwitch}
                />
              </View>
            ))}
          </ScrollView>

          {connectedOAuth.length === 0 && (
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No OAuth providers connected. Connect OAuth to enable referrals.
            </Text>
          )}
        </View>
      )}

      {/* Temp Code Modal */}
      {showTempCodeModal && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Temporary Code</Text>
              <TouchableOpacity onPress={() => setShowTempCodeModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
              This temporary code unlocks the initial OAuth referral linking them permanently.
            </Text>
            <TextInput
              style={[styles.codeDisplay, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={tempCode}
              editable={false}
              selectTextOnFocus
            />
            <TouchableOpacity
              style={[styles.copyButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => {
                // Copy to clipboard
                Alert.alert('Copied', 'Temporary code copied to clipboard');
              }}
            >
              <Text style={styles.copyButtonText}>Copy Code</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    padding: 16,
    paddingTop: 0,
    gap: 16,
  },
  generatorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  generatorButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  generatorNote: {
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  masterSwitchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  masterSwitchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  masterSwitchLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  oauthList: {
    maxHeight: 300,
  },
  oauthItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  oauthItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  oauthItemText: {
    fontSize: 14,
  },
  emptyText: {
    fontSize: 12,
    textAlign: 'center',
    padding: 16,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '80%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalDescription: {
    fontSize: 12,
    marginBottom: 16,
  },
  codeDisplay: {
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    fontFamily: 'monospace',
    marginBottom: 16,
    textAlign: 'center',
  },
  copyButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  copyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ReferralsSettingsSection;


