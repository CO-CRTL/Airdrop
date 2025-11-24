/**
 * Creative OAuth Header Component
 * Shows in header when logged in but missing required OAuth connections
 * Displays what OAuth needs to be connected for creative boards
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { useOAuthProviderManager } from '../../hooks/useOAuthProviderManager';
import CreativeOAuthRequirements from './CreativeOAuthRequirements';

const CreativeOAuthHeader: React.FC = () => {
  const { theme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const { providerSetup } = useOAuthProviderManager();
  const [showModal, setShowModal] = useState(false);
  const [missingConnections, setMissingConnections] = useState<string[]>([]);

  useEffect(() => {
    if (isAuthenticated && user?.userId) {
      checkMissingConnections();
    }
  }, [isAuthenticated, user?.userId, providerSetup]);

  const checkMissingConnections = () => {
    // Core OAuth providers needed for creative boards
    const requiredProviders = ['google', 'github'];
    const connected = providerSetup?.oauthConnections || [];
    const missing = requiredProviders.filter(p => !connected.includes(p));
    setMissingConnections(missing);
  };

  if (!isAuthenticated || !user || missingConnections.length === 0) {
    return null;
  }

  return (
    <>
      <TouchableOpacity
        style={[styles.headerBanner, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        onPress={() => setShowModal(true)}
      >
        <Ionicons name="alert-circle-outline" size={20} color={theme.colors.primary} />
        <Text style={[styles.bannerText, { color: theme.colors.text }]}>
          Connect {missingConnections.length} OAuth provider{missingConnections.length > 1 ? 's' : ''} to unlock Creative boards
        </Text>
        <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              OAuth Connections Required
            </Text>
            <TouchableOpacity
              onPress={() => setShowModal(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.modalInfo}>
              <Ionicons name="information-circle" size={24} color={theme.colors.primary} />
              <Text style={[styles.modalInfoText, { color: theme.colors.textSecondary }]}>
                Creative boards require OAuth connections to access features like AI model building, data pipelines, and marketplace. Connect the providers below to get started.
              </Text>
            </View>

            <CreativeOAuthRequirements />
          </ScrollView>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  bannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
  },
  modalInfo: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalInfoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});

export default CreativeOAuthHeader;

