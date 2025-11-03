import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import WalletProviderService, { WalletProviderConfig, WalletId } from '../services/WalletProviderService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import MetaMaskService from '../services/MetaMaskService';

interface ExtendedWalletSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  onWalletSelected?: (walletId: WalletId) => void;
}

const ExtendedWalletSelectionModal: React.FC<ExtendedWalletSelectionModalProps> = ({
  visible,
  onClose,
  onWalletSelected,
}) => {
  const { theme } = useTheme();
  const [connectedWallets, setConnectedWallets] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (visible) {
      loadConnectedWallets();
    }
  }, [visible]);

  const loadConnectedWallets = async () => {
    try {
      const wallets = await WalletProviderService.getConnectedWallets();
      const activeWallets = wallets.filter(w => w.isActive).map(w => w.walletId);
      setConnectedWallets(new Set(activeWallets));
    } catch (error) {
      console.error('Error loading connected wallets:', error);
    }
  };

  const handleWalletSelect = (walletId: WalletId) => {
    onWalletSelected?.(walletId);
    onClose();
  };

  const extendedProviders = WalletProviderService.getExtendedProviders();
  const primaryProviders = WalletProviderService.getPrimaryProviders();
  const allExtended = [...primaryProviders, ...extendedProviders];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Select Wallet
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Cardano Wallets
            </Text>
            <View style={styles.walletGrid}>
              {allExtended
                .filter(w => w.supportedChains.includes('cardano'))
                .map((wallet) => {
                  const isConnected = connectedWallets.has(wallet.id);
                  return (
                    <TouchableOpacity
                      key={wallet.id}
                      style={[
                        styles.walletCard,
                        { backgroundColor: theme.colors.surface },
                        isConnected && styles.connectedCard,
                        wallet.isHardware && styles.hardwareCard,
                      ]}
                      onPress={() => handleWalletSelect(wallet.id)}
                    >
                      <Ionicons
                        name={wallet.icon as any}
                        size={32}
                        color={wallet.color}
                      />
                      <Text style={[styles.walletName, { color: theme.colors.text }]}>
                        {wallet.name}
                      </Text>
                      <Text style={[styles.walletDesc, { color: theme.colors.textSecondary }]}>
                        {wallet.description}
                      </Text>
                      {isConnected && (
                        <View style={styles.connectedBadge}>
                          <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                          <Text style={styles.connectedText}>Connected</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
            </View>

            <Text style={[styles.sectionTitle, { color: theme.colors.text, marginTop: 24 }]}>
              Cross-Chain Wallets
            </Text>
            <View style={styles.walletGrid}>
              {allExtended
                .filter(w => !w.supportedChains.includes('cardano') || w.supportedChains.length > 1)
                .map((wallet) => {
                  const isConnected = connectedWallets.has(wallet.id);
                  return (
                    <TouchableOpacity
                      key={wallet.id}
                      style={[
                        styles.walletCard,
                        { backgroundColor: theme.colors.surface },
                        isConnected && styles.connectedCard,
                      ]}
                      onPress={() => handleWalletSelect(wallet.id)}
                    >
                      <Ionicons
                        name={wallet.icon as any}
                        size={32}
                        color={wallet.color}
                      />
                      <Text style={[styles.walletName, { color: theme.colors.text }]}>
                        {wallet.name}
                      </Text>
                      <Text style={[styles.walletDesc, { color: theme.colors.textSecondary }]}>
                        {wallet.description}
                      </Text>
                      {isConnected && (
                        <View style={styles.connectedBadge}>
                          <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                          <Text style={styles.connectedText}>Connected</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
            </View>

            {/* Educational Info */}
            <View style={[styles.infoBox, { backgroundColor: theme.colors.surface }]}>
              <Ionicons name="information-circle" size={24} color="#6366F1" />
              <View style={styles.infoContent}>
                <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
                  About Cold Storage
                </Text>
                <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                  Hardware wallets (Ledger, Trezor) keep your private keys offline for maximum security. Your keys never leave the device, giving you full control of your data and assets.
                </Text>
                <Text style={[styles.infoText, { color: theme.colors.textSecondary, marginTop: 8 }]}>
                  Hot wallets (Brave, MetaMask, etc.) are connected to the internet for convenience but require careful security practices.
                </Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  walletGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  walletCard: {
    width: '48%',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    minHeight: 140,
    justifyContent: 'space-between',
  },
  connectedCard: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  hardwareCard: {
    borderColor: '#6366F1',
    backgroundColor: '#EEF2FF',
  },
  walletName: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  walletDesc: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  connectedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  infoBox: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default ExtendedWalletSelectionModal;
