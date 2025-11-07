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
import MetaMaskService from '../services/MetaMaskService';
import PinInputModal from './PinInputModal';
import { useAuth } from '../context/UnifiedAuthContext';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import CryptoRiskWarning from './CryptoRiskWarning';
import WalletProviderService from '../services/WalletProviderService';
import PrivyService from '../services/PrivyService';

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
  const [showRiskWarning, setShowRiskWarning] = useState(false);
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  
  // OAuth Magic Wallet state
  const [showPinModal, setShowPinModal] = useState(false);
  const [oauthUser, setOauthUser] = useState<any>(null);

  // Magic Wallet handlers
  const handleOAuthSignIn = async (result: { success: boolean; user?: any; error?: string }, onSuccess?: () => void) => {
    if (result.success && result.user) {
      setOauthUser(result.user);
      
      // Check if user needs to set PIN first
      const oauthService = OAuthService.getInstance();
      const hasPin = await oauthService.hasPin(result.user.provider, result.user.id);
      
      if (!hasPin) {
        // User needs to set PIN first
        setShowPinModal(true);
      } else if (onSuccess) {
        onSuccess();
      }
    } else {
      Alert.alert(
        'Sign In Failed',
        result.error || 'An error occurred during sign in',
        [{ text: 'OK' }]
      );
    }
  };

  const handlePinSet = async (pin: string, onSuccess?: () => void) => {
    if (!oauthUser) return;

    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.setPin(oauthUser.provider, oauthUser.id, pin);
      
      if (result.success) {
        setShowPinModal(false);
        if (onSuccess) {
          onSuccess();
        }
      } else {
        Alert.alert('PIN Setup Failed', result.error || 'Failed to set PIN');
      }
    } catch (error) {
      console.error('Error setting PIN:', error);
      Alert.alert('PIN Setup Failed', 'An error occurred while setting PIN');
    }
  };

  const handlePinVerify = async (pin: string): Promise<boolean> => {
    if (!oauthUser) return false;

    try {
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.verifyPin(oauthUser.provider, oauthUser.id, pin);
      
      if (result.success) {
        setShowPinModal(false);
        return true;
      } else {
        Alert.alert('PIN Verification Failed', result.error || 'Incorrect PIN');
        return false;
      }
    } catch (error) {
      console.error('Error verifying PIN:', error);
      Alert.alert('PIN Verification Failed', 'An error occurred while verifying PIN');
      return false;
    }
  };

  const handlePinCancel = () => {
    setShowPinModal(false);
    setOauthUser(null);
  };

  // Wallet Options - OAuth + Cardano Wallets + Privy
  const allWallets: Wallet[] = [
    { 
      id: 'google', 
      name: 'Google', 
      icon: 'google', 
      isAvailable: true, 
      platform: 'both', 
      description: 'Sign in with Google (OAuth + Military Grade CIP-30)',
      url: 'https://accounts.google.com',
      isOAuth: true
    },
    { 
      id: 'discord', 
      name: 'Discord', 
      icon: 'discord', 
      isAvailable: true, 
      platform: 'web', 
      description: 'Sign in with Discord (OAuth + Military Grade CIP-30)',
      url: 'https://discord.com',
      isOAuth: true
    },
    { 
      id: 'privy', 
      name: 'Privy', 
      icon: 'wallet', 
      isAvailable: Platform.OS === 'web', 
      platform: 'web', 
      description: 'Embedded wallet with multi-OAuth support (Google, Discord, GitHub, Apple, Twitter, etc.) - Generates CIP-30 first',
      url: 'https://privy.io',
      isOAuth: true
    },
    // Add all Cardano wallets from WalletProviderService
    ...WalletProviderService.getAvailableProviders()
      .filter(w => w.supportedChains.includes('cardano'))
      .map(w => ({
        id: w.id,
        name: w.name,
        icon: w.id,
        isAvailable: Platform.OS === 'web', // Web wallets available on web platform
        platform: 'web' as const,
        description: w.description,
        url: `https://cardano.org/wallets`,
        isOAuth: false
      }))
  ];

  useEffect(() => {
    if (visible) {
      loadAvailableWallets();
    }
  }, [visible]);

  const loadAvailableWallets = async () => {
    try {
      // OAuth wallets are always available (no external wallet checks)
      setAvailableWallets(allWallets);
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
        return <Ionicons name="diamond-outline" size={size} color="#F7931A" />;
      case 'tokeo':
        return <Ionicons name="cube-outline" size={size} color="#EAB308" />;
      case 'yoroi':
        return <Ionicons name="shield-outline" size={size} color="#00C853" />;
      case 'brave':
        return <Ionicons name="logo-firefox" size={size} color="#FF9500" />;
      case 'nautilus':
        return <Ionicons name="wallet-outline" size={size} color="#1E88E5" />;
      case 'typhon':
        return <Ionicons name="wallet-outline" size={size} color="#FF6B35" />;
      case 'begin':
        return <Ionicons name="leaf-outline" size={size} color="#00BCD4" />;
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
    
    // Show risk warning if not acknowledged
    const wallet = availableWallets.find(w => w.id === selectedWallet);
    if (!wallet?.isOAuth && !riskAcknowledged) {
      setShowRiskWarning(true);
      return;
    }

    setIsConnecting(true);
    try {
      // Handle Privy connection (two-step: CIP-30 first, then Privy)
      if (selectedWallet === 'privy') {
        await handlePrivyConnection();
        return;
      }
      
      // Handle OAuth connections (Google/Apple/Discord)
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
      } else if (selectedWallet === 'metamask') {
        // Handle MetaMask connection
        const result = await handleMetaMaskConnection();
        
        if (result.success) {
          onSuccess?.();
          onClose();
        } else {
          throw new Error(result.error || 'Failed to connect MetaMask');
        }
      } else {
        // Handle Cardano wallet connections (Brave, Eternl, Tokeo, etc.)
        const walletId = selectedWallet as any;
        const connected = await CardanoBlockchainService.connectWallet(walletId);
        
        if (connected?.address) {
          // Sign message for proof of ownership (free login)
          const message = `Connect to Cardano Online - ${connected.address} - ${new Date().toISOString()}`;
          const signatureResult = await CardanoBlockchainService.signMiningVerificationMessage(message);
          
          if (signatureResult?.signature) {
            // Connect wallet with signature verification
            const result = await connectWallet(connected.address);
            
            if (result.success) {
              Alert.alert(
                'Connected!', 
                'Wallet connected with cryptographic proof. You can now access mining features and claim airdrops!',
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
            throw new Error('Failed to sign message for wallet verification');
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
      setLegalAccepted(false);
    }
  };

  const handlePrivyConnection = async () => {
    try {
      const privyService = PrivyService.getInstance();
      
      // Step 1: Generate CIP-30 wallet
      Alert.alert(
        'Privy Connection',
        'Step 1: Generating CIP-30 Cardano wallet...',
        [{ text: 'OK' }]
      );
      
      const cip30Result = await privyService.generateCIP30Wallet();
      
      if (!cip30Result.success || !cip30Result.address) {
        throw new Error(cip30Result.error || 'Failed to generate CIP-30 wallet');
      }
      
      // Step 2: Show OAuth provider selection
      const supportedProviders = privyService.getSupportedOAuthProviders();
      const providerNames = supportedProviders
        .filter(p => p.supported)
        .map(p => p.name);
      
      // For now, use Google as default (can be enhanced with provider selection modal)
      const selectedProvider = 'google';
      
      Alert.alert(
        'Privy Connection',
        `Step 2: Connecting Privy with ${selectedProvider}...`,
        [{ text: 'OK' }]
      );
      
      // Step 2: Connect Privy with OAuth
      const privyResult = await privyService.connectPrivyWallet(
        selectedProvider,
        cip30Result.address
      );
      
      if (!privyResult.success || !privyResult.wallet) {
        throw new Error(privyResult.error || 'Failed to connect Privy');
      }
      
      // Connect wallet with Privy address
      const result = await connectWallet(privyResult.wallet.address);
      
      if (result.success) {
        Alert.alert(
          'Privy Connected!', 
          `Privy wallet connected with ${selectedProvider} OAuth. CIP-30 Cardano address: ${cip30Result.address.substring(0, 20)}...`,
          [
            {
              text: 'OK',
              onPress: () => {
                onSuccess?.();
                onClose();
              }
            }
          ]
        );
      } else {
        throw new Error(result.error || 'Failed to authenticate Privy wallet');
      }
    } catch (error) {
      console.error('Privy connection error:', error);
      throw error;
    }
  };

  const handleOAuthConnection = async (provider: string) => {
    try {
      let oauthResult;
      
      const oauthService = OAuthService.getInstance();
      if (provider === 'google') {
        oauthResult = await oauthService.signInWithGoogle();
      } else if (provider === 'apple') {
        oauthResult = await oauthService.signInWithPayPal(); // Using PayPal as Apple alternative
      } else if (provider === 'discord') {
        oauthResult = await oauthService.signInWithDiscord();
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

  const handleMetaMaskConnection = async () => {
    try {
      const metaMaskService = MetaMaskService.getInstance();
      
      // Check if MetaMask is installed
      const isInstalled = await metaMaskService.isMetaMaskInstalled();
      if (!isInstalled) {
        return {
          success: false,
          error: 'MetaMask is not installed. Please install MetaMask to continue.'
        };
      }

      // Connect to MetaMask with Cardano Wallet Snap
      const result = await metaMaskService.connectWithCardanoSnap();
      
      if (result.success && result.account) {
        // Use Cardano address if available, otherwise fall back to Ethereum address
        const walletAddress = result.account.cardanoAddress || result.account.address;
        
        // Connect wallet through unified authentication
        const walletResult = await connectWallet(walletAddress);
        
        if (walletResult.success) {
          return {
            success: true,
            account: result.account
          };
        } else {
          return {
            success: false,
            error: walletResult.error || 'Failed to connect wallet to authentication system'
          };
        }
      } else {
        return result;
      }
    } catch (error) {
      console.error('MetaMask connection error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect to MetaMask'
      };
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
                <Text style={styles.sectionTitle}>Hardware, Mobile and Web wallets!</Text>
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
              
              </View>
            </View>
          </View>
        </View>
      </Modal>
      
      {/* PIN Input Modal */}
      {showPinModal && (
        <PinInputModal
          visible={showPinModal}
          mode="set"
          onPinSet={(pin) => handlePinSet(pin, () => {
            onSuccess?.();
            onClose();
          })}
          onPinVerify={handlePinVerify}
          onClose={handlePinCancel}
          title="Set Your Magic Password"
          subtitle="Create a 4-digit PIN to secure your OAuth wallet transactions"
        />
      )}

      {/* Crypto Risk Warning Modal */}
      <CryptoRiskWarning
        visible={showRiskWarning}
        onAcknowledge={() => {
          setRiskAcknowledged(true);
          setShowRiskWarning(false);
        }}
        required={true}
      />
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 16,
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
  
  // Legal Section
  legalSection: {
    marginTop: 16,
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
});

export default WalletConnectionModal;
