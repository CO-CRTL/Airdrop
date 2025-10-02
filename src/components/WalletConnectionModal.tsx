import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OAuthService from '../services/OAuthService';
import OAuthWalletBackupModal from './OAuthWalletBackupModal';
import { useOAuthWalletBackup } from '../hooks/useOAuthWalletBackup';
import { useAuth } from '../context/UnifiedAuthContext';
import CardanoBlockchainService from '../services/CardanoBlockchainService';

interface WalletConnectionModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface Wallet {
  id: string;
  name: string;
  icon: string;
  isAvailable: boolean;
  platform: 'mobile' | 'web' | 'both';
  description: string;
}

const WalletConnectionModal: React.FC<WalletConnectionModalProps> = ({
  visible,
  onClose,
  onSuccess
}) => {
  const { connectWallet } = useAuth();
  const [availableWallets, setAvailableWallets] = useState<Wallet[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  
  // OAuth wallet backup hook
  const {
    showBackupModal,
    oauthUser,
    handleOAuthSignIn,
    handleBackupComplete,
    handleBackupCancel,
  } = useOAuthWalletBackup();

  // OAuth Options (Magic Password Wallets)
  const allWallets: Wallet[] = [
    { id: 'google', name: 'Google', icon: '🔵', isAvailable: true, platform: 'both', description: 'Sign in with Google (Magic Wallet)' },
    { id: 'apple', name: 'Apple', icon: '⚫', isAvailable: true, platform: 'both', description: 'Sign in with Apple (Magic Wallet)' },
    
    // Cardano Wallets (User-Controlled)
    { id: 'vespr', name: 'Vespr', icon: '🟣', isAvailable: false, platform: 'both', description: 'Mobile-first Cardano wallet' },
    { id: 'tokeo', name: 'Tokeo', icon: '🟡', isAvailable: false, platform: 'both', description: 'Multi-platform Cardano wallet' },
    { id: 'eternl', name: 'Eternl', icon: '🔶', isAvailable: false, platform: 'both', description: 'Feature-rich Cardano wallet' },
    { id: 'yoroi', name: 'Yoroi', icon: '🟠', isAvailable: false, platform: 'both', description: 'Emurgo\'s official wallet' },
    { id: 'begin', name: 'Begin', icon: '🟢', isAvailable: false, platform: 'both', description: 'User-friendly Cardano wallet' }
  ];

  useEffect(() => {
    if (visible) {
      loadAvailableWallets();
    }
  }, [visible]);

  const loadAvailableWallets = async () => {
    try {
      // Get available Cardano wallets
      const availableCardanoWallets = await CardanoBlockchainService.getAvailableWallets();
      
      const enhancedWallets = allWallets.map(wallet => {
        if (wallet.id === 'google' || wallet.id === 'apple') {
          // OAuth options are always available
          return { ...wallet, isAvailable: true };
        } else {
          // Check if Cardano wallet is available
          const available = availableCardanoWallets.find(aw => aw.id === wallet.id);
          return { ...wallet, isAvailable: available?.isAvailable || false };
        }
      });

      setAvailableWallets(enhancedWallets);
    } catch (error) {
      console.error('Error loading available wallets:', error);
    }
  };

  const handleWalletSelect = (walletId: string) => {
    setSelectedWallet(walletId);
    setShowTerms(true);
  };

  const handleConnectWallet = async () => {
    if (!selectedWallet || !termsAccepted) {
      Alert.alert('Error', 'Please select a wallet and accept the terms and conditions.');
      return;
    }

    setIsConnecting(true);
    try {
      // Handle OAuth connections (Google/Apple)
      if (selectedWallet === 'google' || selectedWallet === 'apple') {
        const result = await handleOAuthConnection(selectedWallet);
        
        if (result.success) {
          const providerName = selectedWallet === 'google' ? 'Google' : 'Apple';
          Alert.alert(
            'Success!', 
            `Signed in with ${providerName}. Magic wallet created!`,
            [
              {
                text: 'Start Mining',
                onPress: () => {
                  onSuccess?.();
                  onClose();
                }
              }
            ]
          );
        } else {
          throw new Error(result.error || 'Failed to authenticate with OAuth');
        }
      } else {
        // Handle Cardano wallet connections
        const connected = await CardanoBlockchainService.connectWallet(selectedWallet);
        
        if (connected?.address) {
          // Connect wallet through unified authentication
          const result = await connectWallet(connected.address);
          
          if (result.success) {
            Alert.alert(
              'Success!', 
              'Wallet connected successfully. You can now access mining features!',
              [
                {
                  text: 'Start Mining',
                  onPress: () => {
                    onSuccess?.();
                    onClose();
                  }
                }
              ]
            );
          } else {
            throw new Error(result.error || 'Failed to authenticate wallet');
          }
        } else {
          throw new Error('Failed to connect wallet');
        }
      }
    } catch (error) {
      console.error('Wallet connection error:', error);
      Alert.alert(
        'Connection Failed',
        error instanceof Error ? error.message : 'Failed to connect wallet. Please try again.'
      );
    } finally {
      setIsConnecting(false);
      setShowTerms(false);
      setSelectedWallet(null);
      setTermsAccepted(false);
    }
  };

  const handleOAuthConnection = async (provider: 'google' | 'apple') => {
    try {
      let oauthResult;
      
      const oauthService = OAuthService.getInstance();
      if (provider === 'google') {
        oauthResult = await oauthService.signInWithGoogle();
      } else {
        oauthResult = await oauthService.signInWithApple();
      }
      
      // Use the OAuth backup hook to handle the result
      handleOAuthSignIn(oauthResult);
      
      // Return success to prevent the old flow from continuing
      return { success: true };
    } catch (error) {
      console.error('OAuth connection error:', error);
      return { success: false, error: error instanceof Error ? error.message : 'OAuth authentication failed' };
    }
  };

  const handleTermsToggle = () => {
    setTermsAccepted(!termsAccepted);
  };

  const renderWalletSection = (title: string, wallets: Wallet[], platform: 'both' | 'web') => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.walletGrid}>
        {wallets.map((wallet) => (
          <TouchableOpacity
            key={wallet.id}
            style={[
              styles.walletOption,
              !wallet.isAvailable && styles.walletOptionDisabled,
              selectedWallet === wallet.id && styles.walletOptionSelected
            ]}
            onPress={() => wallet.isAvailable && handleWalletSelect(wallet.id)}
            disabled={!wallet.isAvailable}
          >
            <View style={styles.walletIconContainer}>
              <Text style={styles.walletIcon}>{wallet.icon}</Text>
              {wallet.platform === 'both' && (
                <View style={styles.platformBadge}>
                  <Text style={styles.platformBadgeText}>Web & Mobile</Text>
                </View>
              )}
            </View>
            <Text style={[
              styles.walletName,
              !wallet.isAvailable && styles.walletNameDisabled
            ]}>
              {wallet.name}
            </Text>
            <Text style={[
              styles.walletDescription,
              !wallet.isAvailable && styles.walletDescriptionDisabled
            ]}>
              {wallet.description}
            </Text>
            {!wallet.isAvailable && (
              <Text style={styles.unavailableText}>Not Available</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderTermsModal = () => (
    <Modal visible={showTerms} transparent animationType="fade">
      <View style={styles.termsOverlay}>
        <View style={styles.termsModal}>
          <View style={styles.termsHeader}>
            <Text style={styles.termsTitle}>Terms and Conditions</Text>
            <TouchableOpacity onPress={() => setShowTerms(false)}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.termsContent}>
            <Text style={styles.termsText}>
              By connecting your wallet, you agree to the following terms and conditions:
            </Text>
            
            <View style={styles.termsList}>
              <Text style={styles.termsListItem}>
                • You are connecting your Cardano wallet to the CO mining platform
              </Text>
              <Text style={styles.termsListItem}>
                • Your wallet address will be used for mining verification and rewards
              </Text>
              <Text style={styles.termsListItem}>
                • You understand that mining requires on-chain transactions
              </Text>
              <Text style={styles.termsListItem}>
                • You agree to pay network fees for mining verification
              </Text>
              <Text style={styles.termsListItem}>
                • Your wallet data will be stored securely and used only for mining purposes
              </Text>
              <Text style={styles.termsListItem}>
                • You can disconnect your wallet at any time from your profile settings
              </Text>
            </View>
            
            <View style={styles.termsAgreement}>
              <TouchableOpacity 
                style={styles.checkboxContainer}
                onPress={handleTermsToggle}
              >
                <View style={[
                  styles.checkbox,
                  termsAccepted && styles.checkboxChecked
                ]}>
                  {termsAccepted && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>
                <Text style={styles.checkboxText}>
                  I agree to the terms and conditions
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
          
          <View style={styles.termsActions}>
            <TouchableOpacity
              style={styles.termsCancelButton}
              onPress={() => setShowTerms(false)}
            >
              <Text style={styles.termsCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.termsConnectButton,
                !termsAccepted && styles.termsConnectButtonDisabled
              ]}
              onPress={handleConnectWallet}
              disabled={!termsAccepted || isConnecting}
            >
              <Text style={[
                styles.termsConnectText,
                !termsAccepted && styles.termsConnectTextDisabled
              ]}>
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // All wallets are OAuth options now

  return (
    <>
      <Modal visible={visible} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.header}>
              <Text style={styles.title}>Connect Wallet</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
              <Text style={styles.subtitle}>
                Choose your authentication method to start mining CO tokens
              </Text>
              
              {renderWalletSection(
                "OAuth (Magic Wallets)",
                availableWallets.filter(w => w.id === 'google' || w.id === 'apple'),
                'both'
              )}
              
              {renderWalletSection(
                "Cardano Wallets",
                availableWallets.filter(w => w.id !== 'google' && w.id !== 'apple'),
                'both'
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      
      {renderTermsModal()}

      {/* OAuth Wallet Backup Modal */}
      {oauthUser?.walletCredentials && (
        <OAuthWalletBackupModal
          visible={showBackupModal}
          onClose={handleBackupCancel}
          onBackupComplete={() => {
            handleBackupComplete();
            // Connect the wallet after successful backup
            if (oauthUser.walletAddress) {
              connectWallet(oauthUser.walletAddress).then((result) => {
                if (result.success && onSuccess) {
                  onSuccess();
                }
              });
            }
          }}
          credentials={oauthUser.walletCredentials}
          provider={oauthUser.provider}
          providerId={oauthUser.id}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    minHeight: '60%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  walletGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  walletOption: {
    width: '48%',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  walletOptionDisabled: {
    backgroundColor: '#F3F4F6',
    opacity: 0.6,
  },
  walletOptionSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  walletIconContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  walletIcon: {
    fontSize: 32,
  },
  platformBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  platformBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  walletName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  walletNameDisabled: {
    color: '#9CA3AF',
  },
  walletDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 16,
  },
  walletDescriptionDisabled: {
    color: '#9CA3AF',
  },
  unavailableText: {
    fontSize: 10,
    color: '#EF4444',
    fontWeight: '600',
    marginTop: 4,
  },
  termsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  termsModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    maxHeight: '80%',
  },
  termsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  termsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  termsContent: {
    padding: 20,
    maxHeight: 300,
  },
  termsText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 16,
    lineHeight: 20,
  },
  termsList: {
    marginBottom: 20,
  },
  termsListItem: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
    lineHeight: 20,
  },
  termsAgreement: {
    marginTop: 16,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  checkboxText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  termsActions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  termsCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  termsCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  termsConnectButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
  },
  termsConnectButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  termsConnectText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  termsConnectTextDisabled: {
    color: '#9CA3AF',
  },
});

export default WalletConnectionModal;
