/**
 * OAuth Tokens List Component
 * Similar to Collab sites list - shows OAuth tokens/coins under header
 * People can make OAuth tokens/coins under their header and list here for signups
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import OAuthTokensService, { OAuthToken } from '../../services/OAuthTokensService';

interface OAuthTokensListProps {
  visible?: boolean;
  onClose?: () => void;
}

const OAuthTokensList: React.FC<OAuthTokensListProps> = ({ visible = true, onClose }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [tokens, setTokens] = useState<OAuthToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [sortBy, setSortBy] = useState<'signups' | 'date' | 'name'>('signups');
  const [newToken, setNewToken] = useState({
    providerId: '',
    providerName: '',
    tokenName: '',
    tokenSymbol: '',
    signupUrl: '',
    referralCode: '',
    description: '',
  });

  const tokensService = OAuthTokensService.getInstance();

  useEffect(() => {
    if (visible && user?.userId) {
      loadTokens();
    }
  }, [visible, user?.userId, sortBy]);

  const loadTokens = async () => {
    try {
      setLoading(true);
      const allTokens = await tokensService.getTokens({
        userId: user?.userId,
        sortBy,
        sortOrder: 'desc',
      });
      setTokens(allTokens);
    } catch (error) {
      console.error('Error loading OAuth tokens:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateToken = async () => {
    if (!user?.userId) {
      Alert.alert('Error', 'You must be logged in to create tokens');
      return;
    }

    if (!newToken.providerId || !newToken.tokenName || !newToken.signupUrl) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      await tokensService.createToken(
        user.userId,
        newToken.providerId,
        newToken.providerName || newToken.providerId,
        newToken.tokenName,
        newToken.tokenSymbol || newToken.tokenName.substring(0, 4).toUpperCase(),
        newToken.signupUrl,
        newToken.referralCode,
        newToken.description
      );
      setShowCreateModal(false);
      setNewToken({
        providerId: '',
        providerName: '',
        tokenName: '',
        tokenSymbol: '',
        signupUrl: '',
        referralCode: '',
        description: '',
      });
      loadTokens();
      Alert.alert('Success', 'OAuth token created successfully');
    } catch (error) {
      console.error('Error creating token:', error);
      Alert.alert('Error', 'Failed to create OAuth token');
    }
  };

  const handleMassPush = async (tokenIds: string[]) => {
    if (!user?.userId) return;

    Alert.alert(
      'Mass Push Referrals',
      `Push referrals for ${tokenIds.length} token(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Push (No Host)',
          onPress: async () => {
            const result = await tokensService.massPushReferrals(user.userId, tokenIds, 100, false);
            Alert.alert(
              result.success ? 'Success' : 'Partial Success',
              `Pushed ${result.pushed} referrals. ${result.errors.length > 0 ? `Errors: ${result.errors.length}` : ''}`
            );
            loadTokens();
          },
        },
        {
          text: 'Push & Host',
          onPress: async () => {
            const result = await tokensService.massPushReferrals(user.userId, tokenIds, 100, true);
            Alert.alert(
              result.success ? 'Success' : 'Partial Success',
              `Pushed ${result.pushed} referrals with hosting. ${result.errors.length > 0 ? `Errors: ${result.errors.length}` : ''}`
            );
            loadTokens();
          },
        },
      ]
    );
  };

  if (!visible) return null;

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>OAuth Tokens & Coins</Text>
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowCreateModal(true)}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.createButtonText}>Create</Text>
        </TouchableOpacity>
      </View>

      {/* Sort Toggles */}
      <View style={[styles.sortContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'signups' && styles.sortButtonActive]}
          onPress={() => setSortBy('signups')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'signups' && styles.sortButtonTextActive]}>
            Signups
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'date' && styles.sortButtonActive]}
          onPress={() => setSortBy('date')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'date' && styles.sortButtonTextActive]}>
            Date
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'name' && styles.sortButtonActive]}
          onPress={() => setSortBy('name')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'name' && styles.sortButtonTextActive]}>
            Name
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tokens List */}
      <ScrollView style={styles.scrollView}>
        {tokens.map((token) => (
          <View
            key={token.id}
            style={[styles.tokenCard, { backgroundColor: theme.colors.surface }]}
          >
            <View style={styles.tokenHeader}>
              <View style={styles.tokenInfo}>
                <Text style={[styles.tokenName, { color: theme.colors.text }]}>{token.tokenName}</Text>
                <Text style={[styles.tokenSymbol, { color: theme.colors.textSecondary }]}>
                  {token.tokenSymbol}
                </Text>
                <Text style={[styles.providerName, { color: theme.colors.textSecondary }]}>
                  {token.providerName}
                </Text>
              </View>
              <View style={styles.tokenStats}>
                <Text style={[styles.signupCount, { color: theme.colors.primary }]}>
                  {token.signupCount} signups
                </Text>
                <TouchableOpacity
                  style={[styles.pushButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => handleMassPush([token.id])}
                >
                  <Ionicons name="send" size={16} color="#FFFFFF" />
                  <Text style={styles.pushButtonText}>Push</Text>
                </TouchableOpacity>
              </View>
            </View>
            {token.description && (
              <Text style={[styles.tokenDescription, { color: theme.colors.textSecondary }]}>
                {token.description}
              </Text>
            )}
            {token.referralCode && (
              <Text style={[styles.referralCode, { color: theme.colors.textSecondary }]}>
                Referral: {token.referralCode}
              </Text>
            )}
          </View>
        ))}

        {tokens.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="key-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No OAuth tokens yet. Create one to get started!
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Create Token Modal */}
      <Modal
        visible={showCreateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Create OAuth Token</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalForm}>
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Provider ID *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                value={newToken.providerId}
                onChangeText={(text) => setNewToken({ ...newToken, providerId: text })}
                placeholder="e.g., discord"
              />
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Provider Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                value={newToken.providerName}
                onChangeText={(text) => setNewToken({ ...newToken, providerName: text })}
                placeholder="e.g., Discord"
              />
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Token Name *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                value={newToken.tokenName}
                onChangeText={(text) => setNewToken({ ...newToken, tokenName: text })}
                placeholder="e.g., Discord Token"
              />
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Token Symbol</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                value={newToken.tokenSymbol}
                onChangeText={(text) => setNewToken({ ...newToken, tokenSymbol: text })}
                placeholder="e.g., DISC"
              />
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Signup URL *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                value={newToken.signupUrl}
                onChangeText={(text) => setNewToken({ ...newToken, signupUrl: text })}
                placeholder="https://..."
              />
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Referral Code</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                value={newToken.referralCode}
                onChangeText={(text) => setNewToken({ ...newToken, referralCode: text })}
                placeholder="Optional"
              />
              <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                value={newToken.description}
                onChangeText={(text) => setNewToken({ ...newToken, description: text })}
                placeholder="Optional description"
                multiline
                numberOfLines={3}
              />
              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleCreateToken}
              >
                <Text style={styles.submitButtonText}>Create Token</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 6,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  sortContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
  },
  sortButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  sortButtonActive: {
    backgroundColor: '#3154A5',
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  sortButtonTextActive: {
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  tokenCard: {
    padding: 16,
    margin: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  tokenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tokenInfo: {
    flex: 1,
  },
  tokenName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  tokenSymbol: {
    fontSize: 12,
    marginBottom: 4,
  },
  providerName: {
    fontSize: 12,
  },
  tokenStats: {
    alignItems: 'flex-end',
    gap: 8,
  },
  signupCount: {
    fontSize: 14,
    fontWeight: '600',
  },
  pushButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: 6,
    gap: 4,
  },
  pushButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  tokenDescription: {
    fontSize: 12,
    marginTop: 8,
  },
  referralCode: {
    fontSize: 11,
    marginTop: 4,
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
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
  modalForm: {
    gap: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    marginBottom: 12,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  submitButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default OAuthTokensList;

