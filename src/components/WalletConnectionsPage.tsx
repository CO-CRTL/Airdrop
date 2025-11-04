import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
  Platform,
} from 'react-native';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import WalletProviderService, { ConnectedWallet, WalletProviderConfig, WalletId } from '../services/WalletProviderService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import MetaMaskService from '../services/MetaMaskService';
import GGFriendsTotalsWindow from './GGFriendsTotalsWindow';

interface WalletConnectionsPageProps {
  visible: boolean;
  onClose: () => void;
  onWalletChanged?: () => void; // Callback when wallet is connected/disconnected
}

const WalletConnectionsPage: React.FC<WalletConnectionsPageProps> = ({
  visible,
  onClose,
  onWalletChanged,
}) => {
  const { theme } = useTheme();
  const [connectedWallets, setConnectedWallets] = useState<ConnectedWallet[]>([]);
  const [isConnecting, setIsConnecting] = useState<string | null>(null);
  const [showGGFriends, setShowGGFriends] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  useEffect(() => {
    if (visible) {
      loadWalletStatus();
      // Get current user ID (would come from auth context in production)
      setCurrentUserId('current-user-id');
    }
  }, [visible]);

  const loadWalletStatus = async () => {
    try {
      const wallets = await WalletProviderService.getConnectedWallets();
      setConnectedWallets(wallets);
    } catch (error) {
      console.error('Error loading wallet status:', error);
    }
  };

  const handleConnectWallet = async (walletId: WalletId) => {
    setIsConnecting(walletId);
    try {
      let addresses: { ethereum?: string; cardano?: string; solana?: string } = {};

      if (walletId === 'metamask') {
        // Connect MetaMask
        const metaMaskService = MetaMaskService.getInstance();
        const isInstalled = await metaMaskService.isMetaMaskInstalled();
        
        if (!isInstalled) {
          Alert.alert('MetaMask Not Installed', 'Please install MetaMask to continue.');
          setIsConnecting(null);
          return;
        }

        const result = await metaMaskService.connectWithCardanoSnap();
        
        if (result.success && result.account) {
          if (result.account.address) {
            addresses.ethereum = result.account.address;
          }
          if (result.account.cardanoAddress) {
            addresses.cardano = result.account.cardanoAddress;
          } else {
            addresses.cardano = result.account.address;
          }
        } else {
          throw new Error(result.error || 'Failed to connect MetaMask');
        }
      } else if (walletId === 'brave') {
        // Connect Brave Wallet
        const connected = await CardanoBlockchainService.connectWallet('brave');
        
        if (connected?.address) {
          addresses.cardano = connected.address;
        } else {
          throw new Error('Failed to connect Brave Wallet');
        }
      } else if (walletId === 'phantom') {
        // Connect Phantom Wallet
        if (typeof window !== 'undefined' && (window as any).solana) {
          const provider = (window as any).solana;
          if (provider.isPhantom) {
            const resp = await provider.connect();
            if (resp.publicKey) {
              addresses.solana = resp.publicKey.toString();
              
              // Phantom also supports Ethereum
              if ((window as any).ethereum && provider.ethereum) {
                try {
                  const ethAccounts = await provider.ethereum.request({ method: 'eth_requestAccounts' });
                  if (ethAccounts && ethAccounts.length > 0) {
                    addresses.ethereum = ethAccounts[0];
                  }
                } catch (e) {
                  console.log('Phantom Ethereum connection skipped:', e);
                }
              }
            }
          } else {
            throw new Error('Phantom wallet not detected');
          }
        } else {
          throw new Error('Phantom wallet not installed. Please install Phantom extension.');
        }
      } else if (walletId === 'ledger') {
        // Redirect to Ledger signup/download
        if (Platform.OS === 'web') {
          Alert.alert(
            'Ledger Wallet',
            'Choose an option:',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => setIsConnecting(null) },
              {
                text: 'Create Account',
                onPress: () => Linking.openURL('https://www.ledger.com/start'),
              },
              {
                text: 'Download Desktop',
                onPress: () => Linking.openURL('https://www.ledger.com/ledger-live/download'),
              },
            ]
          );
        } else {
          Alert.alert(
            'Ledger Wallet',
            'Visit Ledger website to create an account or download desktop app:',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => setIsConnecting(null) },
              {
                text: 'Open Website',
                onPress: () => Linking.openURL('https://www.ledger.com'),
              },
            ]
          );
        }
        setIsConnecting(null);
        return;
      } else if (walletId === 'trezor') {
        // Redirect to Trezor signup/download
        if (Platform.OS === 'web') {
          Alert.alert(
            'Trezor Wallet',
            'Choose an option:',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => setIsConnecting(null) },
              {
                text: 'Create Account',
                onPress: () => Linking.openURL('https://trezor.io/'),
              },
              {
                text: 'Download Desktop',
                onPress: () => Linking.openURL('https://trezor.io/trezor-suite'),
              },
            ]
          );
        } else {
          Alert.alert(
            'Trezor Wallet',
            'Visit Trezor website to create an account or download desktop app:',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => setIsConnecting(null) },
              {
                text: 'Open Website',
                onPress: () => Linking.openURL('https://trezor.io'),
              },
            ]
          );
        }
        setIsConnecting(null);
        return;
      } else {
        // Other Cardano wallets (Nautilus, Eternl, Tokeo, etc.)
        try {
          const connected = await CardanoBlockchainService.connectWallet(walletId);
          if (connected?.address) {
            addresses.cardano = connected.address;
          } else {
            throw new Error(`Failed to connect ${walletId}`);
          }
        } catch (error: any) {
          throw new Error(`${walletId} wallet not detected. Please install and unlock the wallet.`);
        }
      }

      // Save wallet connection
      const result = await WalletProviderService.connectWallet(walletId, addresses);
      
      if (result.success) {
        await loadWalletStatus();
        onWalletChanged?.();
        const walletNameMap: Record<string, string> = {
          metamask: 'MetaMask',
          brave: 'Brave Wallet',
          phantom: 'Phantom',
          ledger: 'Ledger',
          trezor: 'Trezor',
          eternl: 'Eternl',
          tokeo: 'Tokeo',
          nautilus: 'Nautilus',
          vespr: 'Vespr',
          yoroi: 'Yoroi',
          typhon: 'Typhon',
          begin: 'Begin',
        };
        const walletName = walletNameMap[walletId] || walletId;
        Alert.alert('Success', `${walletName} connected successfully!`);
      } else {
        Alert.alert('Error', result.error || `Failed to connect ${walletId}`);
      }
    } catch (error: any) {
      console.error('Wallet connection error:', error);
      Alert.alert('Connection Failed', error.message || `Failed to connect ${walletId}`);
    } finally {
      setIsConnecting(null);
    }
  };

  const handleDisconnectWallet = async (walletId: string) => {
    Alert.alert(
      'Disconnect Wallet',
      `Are you sure you want to disconnect ${walletId}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await WalletProviderService.disconnectWallet(walletId);
              if (result.success) {
                await loadWalletStatus();
                onWalletChanged?.();
                Alert.alert('Success', `${walletId} disconnected successfully!`);
              } else {
                Alert.alert('Error', result.error || `Failed to disconnect ${walletId}`);
              }
            } catch (error) {
              Alert.alert('Error', `Failed to disconnect ${walletId}`);
            }
          },
        },
      ]
    );
  };

  const walletProviders = WalletProviderService.getPrimaryProviders();
  const extendedProviders = WalletProviderService.getExtendedProviders();

  const renderWalletCard = (provider: WalletProviderConfig) => {
    const connectedWallet = connectedWallets.find(w => w.walletId === provider.id);
    const isConnected = connectedWallet?.isActive || false;
    const isConnectingWallet = isConnecting === provider.id;

    return (
      <View
        key={provider.id}
        style={[
          styles.walletCard,
          { backgroundColor: theme.colors.surface },
          isConnected && styles.connectedCard,
        ]}
      >
        <View style={styles.walletHeader}>
          <View style={styles.walletInfo}>
            <Ionicons
              name={provider.icon as any}
              size={32}
              color={provider.color}
            />
            <View style={styles.walletDetails}>
              <Text style={[styles.walletName, { color: theme.colors.text }]}>
                {provider.name}
              </Text>
              <Text
                style={[styles.walletDescription, { color: theme.colors.textSecondary }]}
              >
                {provider.description}
              </Text>
              {isConnected && connectedWallet && (
                <View style={styles.addressContainer}>
                  {connectedWallet.addresses.cardano && (
                    <Text style={[styles.addressText, { color: theme.colors.textSecondary }]}>
                      Cardano: {connectedWallet.addresses.cardano.slice(0, 10)}...{connectedWallet.addresses.cardano.slice(-8)}
                    </Text>
                  )}
                  {connectedWallet.addresses.ethereum && (
                    <Text style={[styles.addressText, { color: theme.colors.textSecondary }]}>
                      Ethereum: {connectedWallet.addresses.ethereum.slice(0, 10)}...{connectedWallet.addresses.ethereum.slice(-8)}
                    </Text>
                  )}
                </View>
              )}
            </View>
          </View>
          <View style={styles.walletStatus}>
            {isConnected ? (
              <View style={styles.connectedStatus}>
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                <Text style={styles.connectedText}>Connected</Text>
              </View>
            ) : (
              <View style={styles.disconnectedStatus}>
                <Ionicons name="close-circle" size={20} color="#6B7280" />
                <Text style={styles.disconnectedText}>Not Connected</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.walletActions}>
          {isConnected ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.disconnectButton]}
              onPress={() => handleDisconnectWallet(provider.id)}
            >
              <Ionicons name="close" size={16} color="#EF4444" />
              <Text style={styles.disconnectButtonText}>Disconnect</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.connectButton,
                isConnectingWallet && styles.disabledButton,
              ]}
              onPress={() => handleConnectWallet(provider.id)}
              disabled={isConnectingWallet}
            >
              {isConnectingWallet ? (
                <Ionicons name="hourglass" size={16} color="#9CA3AF" />
              ) : (
                <Ionicons name="add" size={16} color="#FFFFFF" />
              )}
              <Text
                style={[
                  styles.connectButtonText,
                  isConnectingWallet && styles.disabledButtonText,
                ]}
              >
                {isConnectingWallet ? 'Connecting...' : 'Connect'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Wallet Connections
            </Text>
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => setShowGGFriends(true)}
                style={styles.ggFriendsButton}
              >
                <Ionicons name="people" size={20} color={theme.colors.primary} />
                <Text style={[styles.ggFriendsButtonText, { color: theme.colors.primary }]}>
                  GG Friends
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.content}>
            {/* Info Banner */}
            <View style={[styles.infoBanner, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="information-circle" size={20} color="#1E40AF" />
              <Text style={[styles.infoText, { color: '#1E40AF' }]}>
                Connect wallets to manage multi-chain addresses. Each wallet supports different chains (Ethereum, Cardano).
              </Text>
            </View>

            {/* Primary Wallet List */}
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Primary Wallets
            </Text>
            <View style={styles.walletsList}>
              {walletProviders.map(renderWalletCard)}
            </View>

            {/* Extended Wallet List */}
            {extendedProviders.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: theme.colors.text, marginTop: 24 }]}>
                  Additional Wallets
                </Text>
                <View style={styles.walletsList}>
                  {extendedProviders.map(renderWalletCard)}
                </View>
              </>
            )}

            {/* Info Section */}
            <View style={[styles.infoSection, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
                About Wallet Connections
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • Connect wallets to access all supported chains (Ethereum, Cardano, Solana)
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • MetaMask supports Ethereum and Cardano (via Snap)
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • Brave Wallet supports Cardano via CIP-30 (detected on Web page)
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • Phantom supports Solana and Ethereum
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • Hardware wallets (Ledger, Trezor) provide cold storage for maximum security
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • Wallets persist across sessions - no daily login required
              </Text>
              <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                • You can disconnect wallets at any time
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>

      {/* GG Friends Totals Window */}
      <GGFriendsTotalsWindow
        visible={showGGFriends}
        onClose={() => setShowGGFriends(false)}
        currentUserId={currentUserId}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
    borderRadius: 16,
    padding: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ggFriendsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    gap: 6,
  },
  ggFriendsButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  walletsList: {
    gap: 12,
    marginBottom: 20,
  },
  walletCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  connectedCard: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    gap: 12,
  },
  walletDetails: {
    flex: 1,
  },
  walletName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  walletDescription: {
    fontSize: 14,
    marginBottom: 8,
  },
  addressContainer: {
    marginTop: 4,
    gap: 4,
  },
  addressText: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  walletStatus: {
    alignItems: 'flex-end',
  },
  connectedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  connectedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  disconnectedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  disconnectedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  walletActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  connectButton: {
    backgroundColor: '#3154A5',
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  disconnectButton: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  disconnectButtonText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#F3F4F6',
  },
  disabledButtonText: {
    color: '#9CA3AF',
  },
  infoSection: {
    padding: 16,
    borderRadius: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
  },
});

export default WalletConnectionsPage;
