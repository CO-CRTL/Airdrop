/**
 * Referral Code Settings Component
 * 
 * Allows users to set referral codes for everything (like API keys)
 * Similar interface to ProviderManagerModal
 * Tracks earnings across all brands
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import ReferralCodeService, { ReferralCode } from '../../services/ReferralCodeService';
import ReferralRedirectService from '../../services/ReferralRedirectService';

interface ReferralCodeSettingsProps {
  visible: boolean;
  onClose: () => void;
}

const ReferralCodeSettings: React.FC<ReferralCodeSettingsProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const referralCodeService = ReferralCodeService.getInstance();
  const referralRedirectService = ReferralRedirectService.getInstance();

  const [referralCodes, setReferralCodes] = useState<ReferralCode[]>([]);
  const [editingProvider, setEditingProvider] = useState<string | null>(null);
  const [newCode, setNewCode] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('exchange');
  const [selectedProvider, setSelectedProvider] = useState<string>('');

  useEffect(() => {
    if (visible && user?.userId) {
      loadReferralCodes();
    }
  }, [visible, user?.userId]);

  const loadReferralCodes = async () => {
    if (!user?.userId) return;
    const codes = await referralCodeService.getReferralCodes(user.userId);
    setReferralCodes(codes);
  };

  const handleSaveCode = async () => {
    if (!user?.userId || !selectedProvider || !newCode.trim()) {
      Alert.alert('Error', 'Please select a provider and enter a referral code');
      return;
    }

    // Get provider info from ReferralRedirectService
    const referralLink = referralRedirectService.getReferralLink(selectedProvider);
    
    const referralCode: ReferralCode = {
      providerId: selectedProvider,
      providerName: referralLink?.name || selectedProvider,
      referralCode: newCode.trim(),
      category: selectedCategory as any,
      isFavorite: false,
      earnings: {
        total: 0,
        currency: 'USD',
        lastUpdated: new Date().toISOString(),
      },
      addedAt: new Date().toISOString(),
    };

    const success = await referralCodeService.saveReferralCode(user.userId, referralCode);
    if (success) {
      Alert.alert('Success', 'Referral code saved!');
      setNewCode('');
      setSelectedProvider('');
      setEditingProvider(null);
      await loadReferralCodes();
    } else {
      Alert.alert('Error', 'Failed to save referral code');
    }
  };

  const handleDeleteCode = async (providerId: string) => {
    if (!user?.userId) return;

    Alert.alert(
      'Delete Referral Code',
      'Are you sure you want to delete this referral code?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await referralCodeService.deleteReferralCode(user.userId, providerId);
            if (success) {
              await loadReferralCodes();
            }
          },
        },
      ]
    );
  };

  const handleToggleFavorite = async (providerId: string, currentFavorite: boolean) => {
    if (!user?.userId) return;
    await referralCodeService.setFavorite(user.userId, providerId, !currentFavorite);
    await loadReferralCodes();
  };

  const categories = [
    'exchange',
    'cloud',
    'shopping',
    'payment',
    'education',
    'gaming',
    'travel',
    'insurance',
    'trading',
    'telecom',
    'subscription',
    'oauth',
  ];

  // Get providers from ReferralRedirectService
  const getAllProviders = () => {
    const providers: Array<{ id: string; name: string; category: string }> = [];
    // This would get all providers from ReferralRedirectService
    // For now, using common providers
    return [
      { id: 'coinbase', name: 'Coinbase', category: 'exchange' },
      { id: 'binance', name: 'Binance', category: 'exchange' },
      { id: 'kraken', name: 'Kraken', category: 'exchange' },
      { id: 'google', name: 'Google', category: 'oauth' },
      { id: 'discord', name: 'Discord', category: 'oauth' },
      { id: 'spotify', name: 'Spotify', category: 'subscription' },
      { id: 'netflix', name: 'Netflix', category: 'subscription' },
    ];
  };

  const availableProviders = getAllProviders().filter(
    p => p.category === selectedCategory
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Referral Codes</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#111827" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <Text style={styles.sectionTitle}>Set Referral Codes</Text>
          <Text style={styles.description}>
            Set referral codes for providers (like API keys). Track earnings across all brands.
          </Text>

          {/* Category Selector */}
          <View style={styles.categorySelector}>
            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {categories.map(category => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryChip,
                    selectedCategory === category && styles.categoryChipActive,
                  ]}
                  onPress={() => {
                    setSelectedCategory(category);
                    setSelectedProvider('');
                  }}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      selectedCategory === category && styles.categoryChipTextActive,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Provider Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Provider</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {availableProviders.map(provider => (
                <TouchableOpacity
                  key={provider.id}
                  style={[
                    styles.providerChip,
                    selectedProvider === provider.id && styles.providerChipActive,
                  ]}
                  onPress={() => setSelectedProvider(provider.id)}
                >
                  <Text
                    style={[
                      styles.providerChipText,
                      selectedProvider === provider.id && styles.providerChipTextActive,
                    ]}
                  >
                    {provider.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Referral Code Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Referral Code</Text>
            <TextInput
              style={styles.input}
              value={newCode}
              onChangeText={setNewCode}
              placeholder="Enter your referral code"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={handleSaveCode}>
            <Ionicons name="save" size={20} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>Save Referral Code</Text>
          </TouchableOpacity>

          {/* Existing Referral Codes */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Referral Codes</Text>
            {referralCodes.length === 0 ? (
              <Text style={styles.emptyText}>No referral codes set yet</Text>
            ) : (
              referralCodes.map(code => (
                <View key={code.providerId} style={styles.codeCard}>
                  <View style={styles.codeHeader}>
                    <View>
                      <Text style={styles.codeProvider}>{code.providerName}</Text>
                      <Text style={styles.codeValue}>{code.referralCode}</Text>
                      <Text style={styles.codeEarnings}>
                        Earnings: ${code.earnings.total.toFixed(2)} {code.earnings.currency}
                      </Text>
                    </View>
                    <View style={styles.codeActions}>
                      <TouchableOpacity
                        onPress={() => handleToggleFavorite(code.providerId, code.isFavorite)}
                      >
                        <Ionicons
                          name={code.isFavorite ? 'star' : 'star-outline'}
                          size={24}
                          color={code.isFavorite ? '#F59E0B' : '#6B7280'}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteCode(code.providerId)}
                        style={styles.deleteButton}
                      >
                        <Ionicons name="trash-outline" size={20} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  categorySelector: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#3154A5',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#6B7280',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  inputGroup: {
    marginBottom: 16,
  },
  providerChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  providerChipActive: {
    backgroundColor: '#10B981',
  },
  providerChipText: {
    fontSize: 14,
    color: '#6B7280',
  },
  providerChipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
  },
  saveButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginTop: 24,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    padding: 24,
  },
  codeCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  codeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  codeProvider: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  codeValue: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  codeEarnings: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  codeActions: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  deleteButton: {
    padding: 4,
  },
});

export default ReferralCodeSettings;

