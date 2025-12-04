/**
 * WifiSymbol - Network connection and contribution management
 * 
 * Features:
 * - Connection and Contribution toggles
 * - Airdrop button with wifi signal icon
 * - Threads share functionality
 * - In-person sharing to help people get Threads and download app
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
  Share,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import ThreadsService from '../services/ThreadsService';

interface WifiSymbolProps {
  visible: boolean;
  onClose: () => void;
  userId?: string;
}

const WifiSymbol: React.FC<WifiSymbolProps> = ({
  visible,
  onClose,
  userId,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [connectionEnabled, setConnectionEnabled] = useState(false);
  const [contributionEnabled, setContributionEnabled] = useState(false);
  const [threadsConnected, setThreadsConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  const threadsService = ThreadsService.getInstance();

  useEffect(() => {
    if (visible && userId) {
      loadThreadsStatus();
    }
  }, [visible, userId]);

  const loadThreadsStatus = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const status = await threadsService.getThreadsStatus(userId);
      setConnectionEnabled(status.connectionEnabled);
      setContributionEnabled(status.contributionEnabled);
      setThreadsConnected(status.threadsConnected);
    } catch (error) {
      console.error('Error loading threads status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleConnection = async (value: boolean) => {
    if (!userId) return;
    setConnectionEnabled(value);
    await threadsService.toggleConnection(userId, value);
  };

  const handleToggleContribution = async (value: boolean) => {
    if (!userId) return;
    setContributionEnabled(value);
    await threadsService.toggleContribution(userId, value);
  };

  const handleConnectThreads = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const result = await threadsService.connectThreads(userId);
      if (result.success) {
        setThreadsConnected(true);
        Alert.alert('Success', 'Threads connected successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to connect Threads');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect Threads');
    } finally {
      setLoading(false);
    }
  };

  const handleShareThreads = async () => {
    try {
      const shareMessage = 'Join the Threads network! Download the app and connect to earn rewards.';
      await Share.share({
        message: shareMessage,
        title: 'Join Threads Network',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleAirdrop = () => {
    // Navigate to airdrop or show airdrop modal
    Alert.alert('Airdrop', 'Airdrop functionality coming soon!');
  };

  const styles = createStyles(theme);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
          style={styles.modalContent}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="wifi" size={24} color={theme.colors.primary} />
              <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
                Network
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Connection Toggle */}
            <View style={styles.section}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <Ionicons
                    name="link"
                    size={20}
                    color={theme.colors.primary}
                  />
                  <Text style={[styles.toggleLabel, { color: theme.colors.text }]}>
                    Connection
                  </Text>
                </View>
                <Switch
                  value={connectionEnabled}
                  onValueChange={handleToggleConnection}
                  trackColor={{
                    false: theme.colors.border,
                    true: theme.colors.primary,
                  }}
                  thumbColor={connectionEnabled ? '#FFFFFF' : theme.colors.textSecondary}
                />
              </View>
              <Text
                style={[
                  styles.toggleDescription,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Connect to the network for boosted signal
              </Text>
            </View>

            {/* Contribution Toggle */}
            <View style={styles.section}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <Ionicons
                    name="share-social"
                    size={20}
                    color={theme.colors.primary}
                  />
                  <Text style={[styles.toggleLabel, { color: theme.colors.text }]}>
                    Contribution
                  </Text>
                </View>
                <Switch
                  value={contributionEnabled}
                  onValueChange={handleToggleContribution}
                  trackColor={{
                    false: theme.colors.border,
                    true: theme.colors.primary,
                  }}
                  thumbColor={contributionEnabled ? '#FFFFFF' : theme.colors.textSecondary}
                />
              </View>
              <Text
                style={[
                  styles.toggleDescription,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Contribute compute and network resources
              </Text>
            </View>

            {/* Threads Section */}
            <View style={styles.section}>
              <View style={styles.threadsHeader}>
                <Ionicons
                  name="share-outline"
                  size={20}
                  color={theme.colors.primary}
                />
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Thread <Ionicons name="share" size={16} color={theme.colors.primary} />
                </Text>
              </View>
              
              {!threadsConnected ? (
                <TouchableOpacity
                  style={[styles.connectButton, { backgroundColor: theme.colors.primary }]}
                  onPress={handleConnectThreads}
                >
                  <Text style={styles.connectButtonText}>Connect Threads</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.connectedBadge}>
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  <Text style={[styles.connectedText, { color: '#10B981' }]}>
                    Threads Connected
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.shareButton}
                onPress={handleShareThreads}
              >
                <Ionicons name="share-social" size={20} color={theme.colors.primary} />
                <Text style={[styles.shareButtonText, { color: theme.colors.primary }]}>
                  Share Threads Network
                </Text>
              </TouchableOpacity>

              <Text
                style={[
                  styles.threadsDescription,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Help someone who doesn't have the app or signal get Threads and download
              </Text>
            </View>

            {/* Airdrop Button */}
            <TouchableOpacity
              style={[styles.airdropButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleAirdrop}
            >
              <Ionicons name="wifi" size={20} color="#FFFFFF" />
              <Text style={styles.airdropButtonText}>Airdrop</Text>
            </TouchableOpacity>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: theme.colors.background,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '80%',
      paddingBottom: 20,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '700',
    },
    closeButton: {
      padding: 4,
    },
    content: {
      padding: 16,
    },
    section: {
      marginBottom: 24,
    },
    toggleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    toggleLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    toggleLabel: {
      fontSize: 16,
      fontWeight: '600',
    },
    toggleDescription: {
      fontSize: 12,
      marginTop: 4,
    },
    threadsHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
    },
    connectButton: {
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
      marginBottom: 12,
    },
    connectButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    connectedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 8,
      paddingHorizontal: 12,
      backgroundColor: '#D1FAE5',
      borderRadius: 8,
      marginBottom: 12,
    },
    connectedText: {
      fontSize: 14,
      fontWeight: '600',
    },
    shareButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: theme.colors.primary,
      borderRadius: 8,
      marginBottom: 8,
    },
    shareButtonText: {
      fontSize: 16,
      fontWeight: '600',
    },
    threadsDescription: {
      fontSize: 12,
      fontStyle: 'italic',
    },
    airdropButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 16,
      borderRadius: 12,
      marginTop: 8,
    },
    airdropButtonText: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '700',
    },
  });

export default WifiSymbol;





