import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import OAuthService from '../services/OAuthService';
import ReferralCodeService from '../services/ReferralCodeService';

interface OAuthProvider {
  id: string;
  name: string;
  icon: string;
  color: string;
  isConnected: boolean;
  isAvailable: boolean;
  method: () => Promise<any>;
}

interface OAuthSettingsSectionProps {
  onProviderConnect?: (provider: string) => void;
  onProviderDisconnect?: (provider: string) => void;
}

const OAuthSettingsSection: React.FC<OAuthSettingsSectionProps> = ({
  onProviderConnect,
  onProviderDisconnect,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set(['google', 'discord']));
  const [showReferralModal, setShowReferralModal] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState('');
  const oauthService = OAuthService.getInstance();
  const referralCodeService = ReferralCodeService.getInstance();

  useEffect(() => {
    if (user?.userId && showReferralModal) {
      loadReferralCode(showReferralModal);
    }
  }, [showReferralModal, user?.userId]);

  const loadReferralCode = async (providerId: string) => {
    if (!user?.userId) return;
    const code = await referralCodeService.getReferralCode(user.userId, providerId);
    if (code) {
      setReferralCode(code.referralCode);
    }
  };

  const handleSaveReferralCode = async (providerId: string, providerName: string) => {
    if (!user?.userId || !referralCode.trim()) {
      Alert.alert('Error', 'Please enter a referral code');
      return;
    }

    const saved = await referralCodeService.saveReferralCode(user.userId, {
      providerId,
      providerName,
      referralCode: referralCode.trim(),
      category: 'oauth',
      isFavorite: false,
      earnings: {
        total: 0,
        currency: 'USD',
        lastUpdated: new Date().toISOString(),
      },
      addedAt: new Date().toISOString(),
    });

    if (saved) {
      Alert.alert('Success', 'Referral code saved!');
      setShowReferralModal(null);
      setReferralCode('');
    }
  };

  // All OAuth providers available in settings
  const oauthProviders: OAuthProvider[] = [
    {
      id: 'google',
      name: 'Google',
      icon: 'logo-google',
      color: '#4285F4',
      isConnected: connectedProviders.has('google'),
      isAvailable: true,
      method: () => oauthService.signInWithGoogle(),
    },
    {
      id: 'discord',
      name: 'Discord',
      icon: 'logo-discord',
      color: '#5865F2',
      isConnected: connectedProviders.has('discord'),
      isAvailable: true,
      method: () => oauthService.signInWithDiscord(),
    },
    {
      id: 'unity',
      name: 'Unity',
      icon: 'game-controller',
      color: '#000000',
      isConnected: connectedProviders.has('unity'),
      isAvailable: false,
      method: () => oauthService.signInWithUnity(),
    },
    {
      id: 'twitch',
      name: 'Twitch',
      icon: 'logo-twitch',
      color: '#9146FF',
      isConnected: connectedProviders.has('twitch'),
      isAvailable: true,
      method: () => oauthService.signInWithTwitch(),
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: 'logo-facebook',
      color: '#1877F2',
      isConnected: connectedProviders.has('facebook'),
      isAvailable: true,
      method: () => oauthService.signInWithFacebook(),
    },
    {
      id: 'claude',
      name: 'Claude',
      icon: 'chatbubbles',
      color: '#FF6B6B',
      isConnected: connectedProviders.has('claude'),
      isAvailable: false,
      method: () => oauthService.signInWithClaude(),
    },
    {
      id: 'outlook',
      name: 'Outlook',
      icon: 'mail',
      color: '#0078D4',
      isConnected: connectedProviders.has('outlook'),
      isAvailable: true,
      method: () => oauthService.signInWithOutlook(),
    },
    {
      id: 'shopify',
      name: 'Shopify',
      icon: 'storefront',
      color: '#96BF48',
      isConnected: connectedProviders.has('shopify'),
      isAvailable: true,
      method: () => oauthService.signInWithShopify(),
    },
    {
      id: 'github',
      name: 'GitHub',
      icon: 'logo-github',
      color: '#333333',
      isConnected: connectedProviders.has('github'),
      isAvailable: true,
      method: () => oauthService.signInWithGitHub(),
    },
    {
      id: 'itch',
      name: 'itch.io',
      icon: 'game-controller',
      color: '#FA5C5C',
      isConnected: connectedProviders.has('itch'),
      isAvailable: true,
      method: () => oauthService.signInWithItch(),
    },
    {
      id: 'gitlab',
      name: 'GitLab',
      icon: 'git-branch',
      color: '#FC6D26',
      isConnected: connectedProviders.has('gitlab'),
      isAvailable: true,
      method: () => oauthService.signInWithGitLab(),
    },
    {
      id: 'slack',
      name: 'Slack',
      icon: 'logo-slack',
      color: '#4A154B',
      isConnected: connectedProviders.has('slack'),
      isAvailable: true,
      method: () => oauthService.signInWithSlack(),
    },
    {
      id: 'stripe',
      name: 'Stripe',
      icon: 'card',
      color: '#635BFF',
      isConnected: connectedProviders.has('stripe'),
      isAvailable: true,
      method: () => oauthService.signInWithStripe(),
    },
    {
      id: 'huawei',
      name: 'Huawei',
      icon: 'phone-portrait',
      color: '#FF6900',
      isConnected: connectedProviders.has('huawei'),
      isAvailable: true,
      method: () => oauthService.signInWithHuawei(),
    },
  ];

  const handleProviderToggle = async (provider: OAuthProvider) => {
    if (!provider.isAvailable) {
      Alert.alert(
        'Coming Soon',
        `${provider.name} integration is coming soon!`,
        [{ text: 'OK' }]
      );
      return;
    }

    if (provider.isConnected) {
      // Disconnect provider
      Alert.alert(
        'Disconnect Account',
        `Are you sure you want to disconnect your ${provider.name} account?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disconnect',
            style: 'destructive',
            onPress: () => {
              setConnectedProviders(prev => {
                const newSet = new Set(prev);
                newSet.delete(provider.id);
                return newSet;
              });
              onProviderDisconnect?.(provider.id);
              Alert.alert('Success', `${provider.name} account disconnected`);
            },
          },
        ]
      );
    } else {
      // Connect provider
      try {
        const result = await provider.method();
        if (result.success) {
          setConnectedProviders(prev => new Set(prev).add(provider.id));
          onProviderConnect?.(provider.id);
          Alert.alert('Success', `${provider.name} account connected successfully!`);
        } else {
          Alert.alert('Error', result.error || `Failed to connect ${provider.name} account`);
        }
      } catch (error: any) {
        Alert.alert('Error', error.message || `Failed to connect ${provider.name} account`);
      }
    }
  };

  const renderProviderItem = (provider: OAuthProvider) => (
    <View key={provider.id} style={[styles.providerItem, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.providerInfo}>
        <View style={[styles.providerIcon, { backgroundColor: provider.color }]}>
          <Ionicons name={provider.icon as any} size={24} color="white" />
        </View>
        <View style={styles.providerDetails}>
          <Text style={[styles.providerName, { color: theme.colors.text }]}>
            {provider.name}
          </Text>
          <Text style={[styles.providerStatus, { color: theme.colors.textSecondary }]}>
            {provider.isConnected ? 'Connected' : 'Not connected'}
          </Text>
        </View>
      </View>
      
      <View style={styles.providerActions}>
        {provider.isAvailable ? (
          <>
            <TouchableOpacity
              onPress={() => setShowReferralModal(provider.id)}
              style={styles.referralButton}
            >
              <Ionicons name="link" size={18} color={theme.colors.primary} />
            </TouchableOpacity>
          <Switch
            value={provider.isConnected}
            onValueChange={() => handleProviderToggle(provider)}
            trackColor={{ false: '#767577', true: provider.color }}
            thumbColor={provider.isConnected ? '#fff' : '#f4f3f4'}
          />
          </>
        ) : (
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonText}>Soon</Text>
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Sign-in Methods
      </Text>
      <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
        Connect additional accounts for easy sign-in. You can use any connected method to access your account.
      </Text>
      
      <ScrollView style={styles.providersList} showsVerticalScrollIndicator={false}>
        {oauthProviders.map(renderProviderItem)}
      </ScrollView>
      
      <View style={[styles.infoBox, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
        <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
          Connected accounts are used for authentication only. We don't access your personal data from these services.
        </Text>
      </View>

      {/* Referral Code Modal */}
      <Modal
        visible={showReferralModal !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setShowReferralModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Set Referral Code
              </Text>
              <TouchableOpacity onPress={() => setShowReferralModal(null)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
              Enter your referral code for {oauthProviders.find(p => p.id === showReferralModal)?.name || 'this provider'}. 
              This will be used when connecting via OAuth.
            </Text>
            <TextInput
              style={[styles.referralInput, { 
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border 
              }]}
              value={referralCode}
              onChangeText={setReferralCode}
              placeholder="Enter referral code"
              placeholderTextColor={theme.colors.textSecondary}
              autoCapitalize="none"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setShowReferralModal(null)}
              >
                <Text style={styles.modalButtonTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSave]}
                onPress={() => {
                  const provider = oauthProviders.find(p => p.id === showReferralModal);
                  if (provider) {
                    handleSaveReferralCode(provider.id, provider.name);
                  }
                }}
              >
                <Text style={styles.modalButtonTextSave}>Save</Text>
              </TouchableOpacity>
            </View>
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  providersList: {
    flex: 1,
  },
  providerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  providerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  providerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  providerDetails: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  providerStatus: {
    fontSize: 14,
  },
  providerActions: {
    marginLeft: 12,
  },
  comingSoonBadge: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  comingSoonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    marginLeft: 8,
  },
  referralButton: {
    padding: 8,
    marginRight: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  referralInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#F3F4F6',
  },
  modalButtonSave: {
    backgroundColor: '#3154A5',
  },
  modalButtonTextCancel: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonTextSave: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default OAuthSettingsSection;




