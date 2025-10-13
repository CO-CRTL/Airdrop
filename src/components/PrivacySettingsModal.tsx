import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PrivacyService, { PrivacySettings } from '../services/PrivacyService';

interface PrivacySettingsModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
}

const PrivacySettingsModal: React.FC<PrivacySettingsModalProps> = ({
  visible,
  onClose,
  userId
}) => {
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const privacyService = PrivacyService.getInstance();

  useEffect(() => {
    if (visible && userId) {
      loadPrivacySettings();
    }
  }, [visible, userId]);

  const loadPrivacySettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const settings = await privacyService.getPrivacySettings(userId);
      setPrivacySettings(settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load privacy settings');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (key: keyof PrivacySettings, value: boolean) => {
    if (!privacySettings) return;

    try {
      setSaving(true);
      const updatedSettings = await privacyService.updatePrivacySettings(userId, {
        [key]: value
      });

      if (updatedSettings) {
        setPrivacySettings(updatedSettings);
      } else {
        throw new Error('Failed to update privacy settings');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to update privacy settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!privacySettings) return;

    try {
      setSaving(true);
      const updatedSettings = await privacyService.updatePrivacySettings(userId, privacySettings);
      
      if (updatedSettings) {
        Alert.alert('Success', 'Privacy settings updated successfully');
        onClose();
      } else {
        throw new Error('Failed to save privacy settings');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to save privacy settings');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setPrivacySettings(null);
    setError(null);
    onClose();
  };

  const renderPrivacyOption = (
    key: keyof PrivacySettings,
    title: string,
    description: string,
    icon: string
  ) => {
    if (!privacySettings) return null;

    return (
      <View style={styles.optionContainer}>
        <View style={styles.optionHeader}>
          <View style={styles.optionInfo}>
            <Ionicons name={icon as any} size={24} color="#10B981" />
            <View style={styles.optionDetails}>
              <Text style={styles.optionTitle}>{title}</Text>
              <Text style={styles.optionDescription}>{description}</Text>
            </View>
          </View>
          <Switch
            value={privacySettings[key] as boolean}
            onValueChange={(value) => handleToggle(key, value)}
            disabled={saving}
            trackColor={{ false: '#374151', true: '#10B981' }}
            thumbColor={privacySettings[key] ? '#FFFFFF' : '#9CA3AF'}
          />
        </View>
      </View>
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading privacy settings...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={24} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }

    if (!privacySettings) return null;

    const privacyLevel = privacyService.getPrivacyLevelDescription(privacySettings);
    const recommendations = privacyService.getPrivacyRecommendations();

    return (
      <View style={styles.content}>
        <View style={styles.headerSection}>
          <Text style={styles.sectionTitle}>Privacy Settings</Text>
          <Text style={styles.privacyLevel}>{privacyLevel}</Text>
        </View>

        <View style={styles.optionsSection}>
          {renderPrivacyOption(
            'useDisplayName',
            'Use Display Name Only',
            'Show only your display name instead of wallet address',
            'person'
          )}
          
          {renderPrivacyOption(
            'hideWalletAddress',
            'Hide Wallet Address',
            'Keep your wallet address private',
            'eye-off'
          )}
          
          {renderPrivacyOption(
            'hideAdaHandle',
            'Hide ADA Handle',
            'Keep your ADA handle private',
            'at'
          )}
          
          {renderPrivacyOption(
            'publicProfile',
            'Public Profile',
            'Allow others to view your profile',
            'globe'
          )}
          
          {renderPrivacyOption(
            'showTransactions',
            'Show Transactions',
            'Display your transaction history',
            'list'
          )}
          
          {renderPrivacyOption(
            'allowAirdrops',
            'Allow Airdrops',
            'Receive airdrops from other users',
            'gift'
          )}
        </View>

        <View style={styles.recommendationsSection}>
          <Text style={styles.sectionTitle}>Privacy Recommendations</Text>
          {recommendations.map((recommendation, index) => (
            <Text key={index} style={styles.recommendationText}>
              • {recommendation}
            </Text>
          ))}
        </View>

        <View style={styles.warningSection}>
          <Text style={styles.warningTitle}>⚠️ Privacy Notice</Text>
          <Text style={styles.warningText}>
            Your privacy settings affect how others see your profile and transactions. 
            Changes take effect immediately and apply to all future interactions.
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Privacy Settings</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView}>
          {renderContent()}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={loading || saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="checkmark" size={20} color="#FFFFFF" />
            )}
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving...' : 'Save Settings'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F2937',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    color: '#9CA3AF',
    marginTop: 16,
    fontSize: 16,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 8,
    margin: 20,
  },
  errorText: {
    color: '#EF4444',
    marginLeft: 8,
    flex: 1,
  },
  headerSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  privacyLevel: {
    fontSize: 14,
    color: '#10B981',
    fontStyle: 'italic',
  },
  optionsSection: {
    marginBottom: 24,
  },
  optionContainer: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionDetails: {
    marginLeft: 12,
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 18,
  },
  recommendationsSection: {
    marginBottom: 24,
  },
  recommendationText: {
    fontSize: 14,
    color: '#D1D5DB',
    marginBottom: 8,
    lineHeight: 18,
  },
  warningSection: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 16,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400E',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#92400E',
    lineHeight: 18,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  saveButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});

export default PrivacySettingsModal;
