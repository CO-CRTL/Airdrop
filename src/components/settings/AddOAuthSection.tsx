/**
 * Add OAuth Section
 * Button outside danger zone to add OAuth
 * Places them inside danger zone where you can manage OAuth connections and Account Backups
 * First OAuth is account backup OAuth (3+ recommended)
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import OAuthService from '../../services/OAuthService';
import OAuthLoginModal from '../OAuthLoginModal';

interface AddOAuthSectionProps {
  onOAuthAdded?: () => void;
}

const AddOAuthSection: React.FC<AddOAuthSectionProps> = ({ onOAuthAdded }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showOAuthModal, setShowOAuthModal] = useState(false);

  const handleAddOAuth = () => {
    if (!user) {
      Alert.alert('Authentication Required', 'Please log in to add OAuth providers');
      return;
    }
    setShowOAuthModal(true);
  };

  const handleOAuthSuccess = async (provider: string) => {
    setShowOAuthModal(false);
    Alert.alert(
      'OAuth Added',
      `${provider} has been added. ${user?.oauthConnections?.length === 0 ? 'This is your backup OAuth. We recommend adding 3+ OAuth providers for account recovery.' : 'You can manage OAuth connections in the Danger Zone.'}`,
      [{ text: 'OK' }]
    );
    onOAuthAdded?.();
  };

  return (
    <>
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleAddOAuth}
        >
          <Ionicons name="add-circle" size={24} color="#FFFFFF" />
          <Text style={styles.addButtonText}>ADD OAUTH</Text>
        </TouchableOpacity>
        <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
          Add OAuth providers for account backup and recovery. Recommended: 3+ providers.
          Manage connections in Danger Zone.
        </Text>
      </View>

      <OAuthLoginModal
        visible={showOAuthModal}
        onClose={() => setShowOAuthModal(false)}
        onOAuthSuccess={handleOAuthSuccess}
        excludeProviders={['nordvpn', 'expressvpn', 'protonvpn', 'surfshark', 'mullvad', 'cyberghost']}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 8,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});

export default AddOAuthSection;


