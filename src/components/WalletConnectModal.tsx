import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';

interface Wallet {
  id: string;
  name: string;
  icon: string;
  isAvailable: boolean;
  platform: 'mobile' | 'web' | 'both';
}

interface WalletConnectModalProps {
  visible: boolean;
  onClose: () => void;
  onWalletSelected: (walletId: string) => void;
  onCreateWallet: () => void;
  loading?: boolean;
}

const WalletConnectModal: React.FC<WalletConnectModalProps> = ({
  visible,
  onClose,
  onWalletSelected,
  onCreateWallet,
  loading = false
}) => {
  const [availableWallets, setAvailableWallets] = useState<Wallet[]>([]);
  const [loadingWallets, setLoadingWallets] = useState(true);

  useEffect(() => {
    if (visible) {
      loadAvailableWallets();
    }
  }, [visible]);

  const loadAvailableWallets = async () => {
    try {
      setLoadingWallets(true);
      // Import CardanoBlockchainService dynamically
      const CardanoBlockchainService = require('../services/CardanoBlockchainService').default;
      const blockchainService = CardanoBlockchainService.getInstance();
      const wallets = blockchainService.getAvailableWallets();
      setAvailableWallets(wallets);
    } catch (error) {
      console.error('Error loading wallets:', error);
      Alert.alert('Error', 'Failed to load available wallets');
    } finally {
      setLoadingWallets(false);
    }
  };

  const handleWalletPress = (wallet: Wallet) => {
    if (!wallet.isAvailable) {
      Alert.alert(
        'Wallet Not Available',
        `${wallet.name} is not installed or not available on this platform.`,
        [{ text: 'OK' }]
      );
      return;
    }

    onWalletSelected(wallet.id);
  };

  const renderWalletItem = (wallet: Wallet) => (
    <TouchableOpacity
      key={wallet.id}
      style={[
        styles.walletItem,
        !wallet.isAvailable && styles.walletItemDisabled
      ]}
      onPress={() => handleWalletPress(wallet)}
      disabled={!wallet.isAvailable || loading}
    >
      <View style={styles.walletIconContainer}>
        <Text style={styles.walletIcon}>{wallet.icon}</Text>
      </View>
      <View style={styles.walletInfo}>
        <Text style={[
          styles.walletName,
          !wallet.isAvailable && styles.walletNameDisabled
        ]}>
          {wallet.name}
        </Text>
        <Text style={[
          styles.walletPlatform,
          !wallet.isAvailable && styles.walletPlatformDisabled
        ]}>
          {wallet.platform === 'mobile' ? 'Mobile' : 
           wallet.platform === 'web' ? 'Web' : 'Mobile & Web'}
        </Text>
      </View>
      {!wallet.isAvailable && (
        <View style={styles.unavailableBadge}>
          <Text style={styles.unavailableText}>Not Available</Text>
        </View>
      )}
      {loading && (
        <ActivityIndicator size="small" color="#007AFF" style={styles.loadingIndicator} />
      )}
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>Connect Wallet</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.content}>
          <Text style={styles.description}>
            Choose your Cardano wallet to connect and sign in to your account.
          </Text>

          {loadingWallets ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Loading available wallets...</Text>
            </View>
          ) : (
            <ScrollView style={styles.walletList} showsVerticalScrollIndicator={false}>
              {availableWallets.map(renderWalletItem)}
            </ScrollView>
          )}

          {availableWallets.length === 0 && !loadingWallets && (
            <View style={styles.noWalletsContainer}>
              <Ionicons name="wallet-outline" size={48} color="#ccc" />
              <Text style={styles.noWalletsTitle}>No Wallets Available</Text>
              <Text style={styles.noWalletsDescription}>
                Please install a Cardano wallet to continue.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <Button
            title="Create New Wallet"
            onPress={onCreateWallet}
            variant="outline"
            style={styles.createWalletButton}
            icon="add-circle"
          />
          <Text style={styles.footerText}>
            Create a new non-custodial wallet
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef'
  },
  closeButton: {
    padding: 8
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333'
  },
  placeholder: {
    width: 40
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666'
  },
  walletList: {
    flex: 1
  },
  walletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  walletItemDisabled: {
    opacity: 0.5
  },
  walletIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  walletIcon: {
    fontSize: 24
  },
  walletInfo: {
    flex: 1
  },
  walletName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4
  },
  walletNameDisabled: {
    color: '#999'
  },
  walletPlatform: {
    fontSize: 14,
    color: '#666'
  },
  walletPlatformDisabled: {
    color: '#ccc'
  },
  unavailableBadge: {
    backgroundColor: '#ff6b6b',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12
  },
  unavailableText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600'
  },
  loadingIndicator: {
    marginLeft: 8
  },
  noWalletsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40
  },
  noWalletsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8
  },
  noWalletsDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef'
  },
  createWalletButton: {
    marginBottom: 12
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center'
  }
});

export default WalletConnectModal;
