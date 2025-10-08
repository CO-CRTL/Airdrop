import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';

interface CustomiseModalProps {
  visible: boolean;
  onClose: () => void;
}

interface DeveloperProfile {
  userId: string;
  customWalletAddress: string;
  hasCustomWallet: boolean;
  widgetUsage: number;
  discordBotUsage: number;
  lastPayout: string;
  nextPayout: string;
  totalEarnings: number;
}

const CustomiseModal: React.FC<CustomiseModalProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const [developerProfile, setDeveloperProfile] = useState<DeveloperProfile | null>(null);
  const [customWalletAddress, setCustomWalletAddress] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (visible && user) {
      loadDeveloperProfile();
    }
  }, [visible, user]);

  const loadDeveloperProfile = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const ProfitSharingService = (await import('../services/ProfitSharingService')).default;
      const profitHistory = await ProfitSharingService.getDeveloperProfitHistory(user.id);
      
      // Get developer profile from database
      const { Amplify } = await import('aws-amplify');
      const { generateClient } = await import('aws-amplify/api');
      const amplifyconfig = await import('../aws-config');
      
      Amplify.configure(amplifyconfig.default);
      const client = generateClient();
      
      const { data: profile } = await client.models.DeveloperProfile.get({ userId: user.id });
      
      if (profile) {
        setDeveloperProfile(profile as any);
        setCustomWalletAddress(profile.customWalletAddress || '');
      } else {
        // Create new profile
        setDeveloperProfile({
          userId: user.id,
          customWalletAddress: '',
          hasCustomWallet: false,
          widgetUsage: 0,
          discordBotUsage: 0,
          lastPayout: '',
          nextPayout: '',
          totalEarnings: 0
        });
      }
    } catch (error) {
      console.error('Error loading developer profile:', error);
      Alert.alert('Error', 'Failed to load developer profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveWalletAddress = async () => {
    if (!user || !customWalletAddress.trim()) {
      Alert.alert('Error', 'Please enter a valid wallet address');
      return;
    }

    // Basic Cardano address validation
    if (!customWalletAddress.startsWith('addr1') && !customWalletAddress.startsWith('addr_')) {
      Alert.alert('Error', 'Please enter a valid Cardano wallet address');
      return;
    }

    setIsSaving(true);
    try {
      const { Amplify } = await import('aws-amplify');
      const { generateClient } = await import('aws-amplify/api');
      const amplifyconfig = await import('../aws-config');
      
      Amplify.configure(amplifyconfig.default);
      const client = generateClient();
      
      await client.models.DeveloperProfile.create({
        userId: user.id,
        customWalletAddress: customWalletAddress.trim(),
        hasCustomWallet: true,
        widgetUsage: 0,
        discordBotUsage: 0,
        lastPayout: '',
        nextPayout: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // Next month
      });

      Alert.alert('Success', 'Wallet address saved! You will receive 50% of widget and Discord bot profits on the 7th of each month.');
      onClose();
    } catch (error) {
      console.error('Error saving wallet address:', error);
      Alert.alert('Error', 'Failed to save wallet address');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString();
  };

  const formatAda = (amount: number) => {
    if (amount >= 1e6) return `${(amount / 1e6).toFixed(2)}M ADA`;
    if (amount >= 1e3) return `${(amount / 1e3).toFixed(2)}K ADA`;
    return `${amount.toFixed(2)} ADA`;
  };

  if (isLoading) {
    return (
      <Modal visible={visible} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#3154A5" />
              <Text style={styles.loadingText}>Loading developer profile...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.title}>Developer Customise</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Profit Sharing Info */}
            <View style={styles.infoSection}>
              <View style={styles.infoHeader}>
                <Ionicons name="cash" size={24} color="#10B981" />
                <Text style={styles.infoTitle}>Profit Sharing</Text>
              </View>
              <Text style={styles.infoDescription}>
                Earn 50% of widget and Discord bot DON profits! 
                Payouts are automatic on the 7th of each month.
              </Text>
              
              <View style={styles.profitSplit}>
                <View style={styles.splitItem}>
                  <Text style={styles.splitLabel}>Snek (25%)</Text>
                  <Text style={styles.splitValue}>25%</Text>
                </View>
                <View style={styles.splitItem}>
                  <Text style={styles.splitLabel}>Platform (25%)</Text>
                  <Text style={styles.splitValue}>25%</Text>
                </View>
                <View style={styles.splitItem}>
                  <Text style={styles.splitLabel}>You (50%)</Text>
                  <Text style={styles.splitValue}>50%</Text>
                </View>
              </View>
            </View>

            {/* Wallet Address Input */}
            <View style={styles.walletSection}>
              <Text style={styles.sectionTitle}>Developer Wallet Address</Text>
              <Text style={styles.sectionDescription}>
                Enter your Cardano wallet address to receive profit shares
              </Text>
              
              <TextInput
                style={styles.walletInput}
                value={customWalletAddress}
                onChangeText={setCustomWalletAddress}
                placeholder="addr1q9..."
                multiline
                autoCapitalize="none"
                autoCorrect={false}
              />
              
              <TouchableOpacity
                style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                onPress={handleSaveWalletAddress}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Wallet Address</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Current Stats */}
            {developerProfile && (
              <View style={styles.statsSection}>
                <Text style={styles.sectionTitle}>Your Developer Stats</Text>
                
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Total Earnings</Text>
                  <Text style={styles.statValue}>{formatAda(developerProfile.totalEarnings)}</Text>
                </View>
                
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Last Payout</Text>
                  <Text style={styles.statValue}>{formatDate(developerProfile.lastPayout)}</Text>
                </View>
                
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Next Payout</Text>
                  <Text style={styles.statValue}>{formatDate(developerProfile.nextPayout)}</Text>
                </View>
                
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Widget Usage</Text>
                  <Text style={styles.statValue}>{developerProfile.widgetUsage}</Text>
                </View>
                
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Discord Bot Usage</Text>
                  <Text style={styles.statValue}>{developerProfile.discordBotUsage}</Text>
                </View>
              </View>
            )}

            {/* Legal Disclaimer */}
            <View style={styles.disclaimerSection}>
              <Text style={styles.disclaimerTitle}>Important Notes</Text>
              <Text style={styles.disclaimerText}>
                • Payouts are automatic on the 7th of each month{'\n'}
                • You must have an active widget or Discord bot to earn{'\n'}
                • All profits are calculated from DON fees only{'\n'}
                • Wanchain and BTC integration is legally compliant{'\n'}
                • You are responsible for tax reporting on earnings
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  infoSection: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 8,
  },
  infoDescription: {
    fontSize: 14,
    color: '#059669',
    marginBottom: 12,
  },
  profitSplit: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  splitItem: {
    alignItems: 'center',
  },
  splitLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  splitValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
  walletSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  walletInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
    minHeight: 60,
  },
  saveButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  statsSection: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  disclaimerSection: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 16,
  },
  disclaimerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#D97706',
    marginBottom: 8,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 18,
  },
});

export default CustomiseModal;
