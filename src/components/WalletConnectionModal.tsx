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
  Image,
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
  url: string;
  isOAuth?: boolean;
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
    { 
      id: 'google', 
      name: 'Google', 
      icon: 'google', 
      isAvailable: true, 
      platform: 'both', 
      description: 'Sign in with Google (Magic Wallet)',
      url: 'https://accounts.google.com',
      isOAuth: true
    },
    { 
      id: 'apple', 
      name: 'Apple', 
      icon: 'apple', 
      isAvailable: true, 
      platform: 'both', 
      description: 'Sign in with Apple (Magic Wallet)',
      url: 'https://appleid.apple.com',
      isOAuth: true
    },
    
    // Cardano Wallets (User-Controlled) - 5 wallets as shown in image
    { 
      id: 'vespr', 
      name: 'Vespr', 
      icon: 'vespr', 
      isAvailable: false, 
      platform: 'both', 
      description: 'Mobile-first Cardano wallet',
      url: 'https://vespr.xyz/'
    },
    { 
      id: 'begin', 
      name: 'Begin', 
      icon: 'begin', 
      isAvailable: false, 
      platform: 'both', 
      description: 'User-friendly Cardano wallet',
      url: 'https://begin.is/'
    },
    { 
      id: 'eternl', 
      name: 'Eternl', 
      icon: 'eternl', 
      isAvailable: false, 
      platform: 'both', 
      description: 'Feature-rich Cardano wallet',
      url: 'https://eternl.io/landing/setup'
    },
    { 
      id: 'tokeo', 
      name: 'Tokeo', 
      icon: 'tokeo', 
      isAvailable: false, 
      platform: 'both', 
      description: 'Multi-platform Cardano wallet',
      url: 'https://tokeo.io/'
    },
    { 
      id: 'yoroi', 
      name: 'Yoroi', 
      icon: 'yoroi', 
      isAvailable: false, 
      platform: 'both', 
      description: 'Emurgo\'s official wallet',
      url: 'https://yoroiwallet.com/'
    }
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
        if (wallet.isOAuth) {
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

  const openWalletURL = async (wallet: Wallet) => {
    try {
      // For now, show an alert with the URL
      // In a real app, you would use Linking.openURL(wallet.url)
      Alert.alert(
        'Open Wallet',
        `Please visit ${wallet.url} to download ${wallet.name} wallet`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Website', onPress: () => {
            // In a real implementation, this would open the URL
            console.log('Opening URL:', wallet.url);
          }}
        ]
      );
    } catch (error) {
      console.error('Error opening wallet URL:', error);
      Alert.alert('Error', 'Failed to open wallet website');
    }
  };

  const renderWalletIcon = (wallet: Wallet, size: number = 24) => {
    switch (wallet.icon) {
      case 'google':
        return <Ionicons name="logo-google" size={size} color="#4285F4" />;
      case 'apple':
        return <Ionicons name="logo-apple" size={size} color="#000000" />;
      case 'vespr':
        return <Ionicons name="wallet-outline" size={size} color="#8B5CF6" />;
      case 'begin':
        return <Ionicons name="leaf-outline" size={size} color="#10B981" />;
      case 'eternl':
        return <Ionicons name="diamond-outline" size={size} color="#F59E0B" />;
      case 'tokeo':
        return <Ionicons name="cube-outline" size={size} color="#EAB308" />;
      case 'yoroi':
        return <Ionicons name="shield-outline" size={size} color="#F97316" />;
      default:
        return <Ionicons name="wallet-outline" size={size} color="#6B7280" />;
    }
  };

  const handleWalletSelect = (walletId: string) => {
    const wallet = availableWallets.find(w => w.id === walletId);
    if (!wallet) return;

    setSelectedWallet(walletId);
    
    // For OAuth wallets, start the connection process directly
    if (wallet.isOAuth) {
      handleConnectWallet();
    } else if (!wallet.isAvailable) {
      // If wallet is not available, open the wallet website
      openWalletURL(wallet);
    }
    // For available Cardano wallets, just select them (user needs to accept terms and click connect)
  };

  const handleConnectWallet = async () => {
    if (!selectedWallet) {
      Alert.alert('Error', 'Please select a wallet.');
      return;
    }
    
    // For Cardano wallets, require terms acceptance
    const wallet = availableWallets.find(w => w.id === selectedWallet);
    if (!wallet?.isOAuth && !termsAccepted) {
      Alert.alert('Error', 'Please accept the terms and conditions.');
      return;
    }

    setIsConnecting(true);
    try {
      // Handle OAuth connections (Google/Apple)
      if (wallet?.isOAuth) {
        const result = await handleOAuthConnection(selectedWallet);
        
        if (result.success) {
          // The OAuth backup hook will handle showing the backup modal
          // and calling onSuccess when backup is complete
          // Don't close the modal yet, let the backup flow handle it
          return;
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
              'Wallet logged successfully. You can now access mining features!',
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
      setSelectedWallet(null);
      setTermsAccepted(false);
    }
  };

  const handleOAuthConnection = async (provider: string) => {
    try {
      let oauthResult;
      
      const oauthService = OAuthService.getInstance();
      if (provider === 'google') {
        oauthResult = await oauthService.signInWithGoogle();
      } else if (provider === 'apple') {
        oauthResult = await oauthService.signInWithApple();
      } else {
        throw new Error('Invalid OAuth provider');
      }
      
      // Use the OAuth backup hook to handle the result with success callback
      handleOAuthSignIn(oauthResult, () => {
        // This will be called when OAuth is complete (either immediately for returning users or after backup)
        onSuccess?.();
        onClose();
      });
      
      // Return success to prevent the old flow from continuing
      return { success: true };
    } catch (error) {
      console.error('OAuth connection error:', error);
      return { success: false, error: error instanceof Error ? error.message : 'OAuth authentication failed' };
    }
  };




  // All wallets are OAuth options now

  return (
    <>
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.header}>
              <Text style={styles.title}>Login</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.content}>
              <Text style={styles.subtitle}>
                Create or Connect your self-custody wallet
              </Text>
              
              {/* OAuth Buttons */}
              <View style={styles.oauthSection}>
                {availableWallets
                  .filter(w => w.isOAuth)
                  .map((wallet) => (
                    <TouchableOpacity
                      key={wallet.id}
                      style={[
                        styles.oauthButton,
                        selectedWallet === wallet.id && styles.oauthButtonSelected
                      ]}
                      onPress={() => handleWalletSelect(wallet.id)}
                    >
                      {renderWalletIcon(wallet, 20)}
                      <Text style={styles.oauthText}>{wallet.name}</Text>
                    </TouchableOpacity>
                  ))}
              </View>
              
              {/* Cardano Wallets */}
              <View style={styles.cardanoSection}>
                {availableWallets
                  .filter(w => !w.isOAuth)
                  .map((wallet) => (
                    <TouchableOpacity
                      key={wallet.id}
                      style={[
                        styles.cardanoButton,
                        !wallet.isAvailable && styles.cardanoButtonDisabled,
                        selectedWallet === wallet.id && styles.cardanoButtonSelected
                      ]}
                      onPress={() => handleWalletSelect(wallet.id)}
                    >
                      {renderWalletIcon(wallet, 24)}
                      <Text style={[
                        styles.cardanoText,
                        !wallet.isAvailable && styles.cardanoTextDisabled
                      ]}>
                        {wallet.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </View>
              
              {/* Terms Agreement */}
              <View style={styles.termsSection}>
                <Text style={styles.termsText}>
                  By creating or connecting a wallet you're agreeing the{' '}
                  <Text style={styles.termsLink} onPress={() => {/* TODO: Open Terms of Service */}}>
                    Terms of Service
                  </Text>
                  {' '}and{' '}
                  <Text style={styles.termsLink} onPress={() => {/* TODO: Open Privacy Policy */}}>
                    Privacy Policy
                  </Text>
                </Text>
                
                {/* Terms Checkbox for Available Cardano Wallets */}
                {selectedWallet && !availableWallets.find(w => w.id === selectedWallet)?.isOAuth && availableWallets.find(w => w.id === selectedWallet)?.isAvailable && (
                  <TouchableOpacity 
                    style={styles.checkboxContainer}
                    onPress={() => setTermsAccepted(!termsAccepted)}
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
                )}
                
                {/* Connect Button for Available Cardano Wallets */}
                {selectedWallet && !availableWallets.find(w => w.id === selectedWallet)?.isOAuth && availableWallets.find(w => w.id === selectedWallet)?.isAvailable && (
                  <TouchableOpacity
                    style={[
                      styles.connectButton,
                      !termsAccepted && styles.connectButtonDisabled
                    ]}
                    onPress={handleConnectWallet}
                    disabled={!termsAccepted || isConnecting}
                  >
                    <Text style={[
                      styles.connectButtonText,
                      !termsAccepted && styles.connectButtonTextDisabled
                    ]}>
                      {isConnecting ? 'Connecting...' : 'Connect Wallet'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </View>
      </Modal>
      

      {/* OAuth Wallet Backup Modal */}
      {oauthUser?.walletCredentials && (
        <OAuthWalletBackupModal
          visible={showBackupModal}
          onClose={handleBackupCancel}
          onBackupComplete={() => {
            handleBackupComplete(() => {
              // Connect the wallet after successful backup
              if (oauthUser.walletAddress) {
                connectWallet(oauthUser.walletAddress).then((result) => {
                  if (result.success && onSuccess) {
                    onSuccess();
                    onClose();
                  }
                });
              }
            });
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
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    padding: 20,
    paddingTop: 0,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  // OAuth Section
  oauthSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  oauthButton: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  oauthButtonSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  oauthText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  
  // Cardano Section
  cardanoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 8,
  },
  cardanoButton: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  cardanoButtonDisabled: {
    backgroundColor: '#F3F4F6',
    opacity: 0.5,
  },
  cardanoButtonSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  cardanoText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  cardanoTextDisabled: {
    color: '#9CA3AF',
  },
  
  // Terms Section
  termsSection: {
    marginTop: 16,
  },
  termsText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  termsLink: {
    color: '#3B82F6',
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    justifyContent: 'center',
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
  connectButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    alignItems: 'center',
  },
  connectButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  connectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  connectButtonTextDisabled: {
    color: '#9CA3AF',
  },
  // Terms Modal Styles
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
  termsModalText: {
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
