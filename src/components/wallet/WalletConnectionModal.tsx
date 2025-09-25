import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as RN from 'react-native';
const Linking = (RN as any).Linking;

interface WalletProvider {
  id: string;
  name: string;
  icon: string;
  isAvailable: boolean;
  platform: 'mobile' | 'web' | 'both';
}

interface WalletConnectionModalProps {
  visible: boolean;
  onClose: () => void;
  onWalletConnect: (walletId: string) => void;
  availableWallets: WalletProvider[];
  loading: boolean;
}

const WalletConnectionModal: React.FC<WalletConnectionModalProps> = ({
  visible,
  onClose,
  onWalletConnect,
  availableWallets,
  loading,
}) => {
  const [hoveredWallet, setHoveredWallet] = useState<string>('');

  const getWalletColor = (walletId: string): string => {
    const colors: {[key: string]: string} = {
      'lace': '#EC4899',
      'vespr': '#06B6D4',
      'flint': '#F59E0B',
      'adalite': '#3B82F6',
      'yoroi': '#3B82F6',
      'exodus': '#7C3AED',
      'eternl': '#10B981',
      'atomic': '#EF4444',
      'nami': '#3154A5',
      'gero': '#8B5CF6',
      'typhon': '#EF4444',
      'nufi': '#84CC16',
      'begin': '#F59E0B',
      'nufi-mobile': '#84CC16',
      'lace-mobile': '#EC4899',
      'yoroi-mobile': '#3B82F6',
      'eternl-mobile': '#10B981',
      'flint-mobile': '#F59E0B',
      'vespr-mobile': '#06B6D4',
      'nami-mobile': '#3154A5',
      'gero-mobile': '#8B5CF6',
      'typhon-mobile': '#EF4444',
      'begin-mobile': '#F59E0B',
      'exodus-mobile': '#7C3AED',
      'atomic-mobile': '#EF4444',
    };
    return colors[walletId] || '#6B7280';
  };

  const isWebPlatform = () => {
    return Platform.OS === 'web';
  };

  const mobileWallets = availableWallets.filter(wallet => 
    wallet.platform === 'mobile' || wallet.platform === 'both'
  );

  const desktopWallets = availableWallets.filter(wallet => 
    wallet.platform === 'web' || wallet.platform === 'both'
  );

  const handleWalletPress = (wallet: WalletProvider) => {
    if (!wallet.isAvailable) {
      Alert.alert(
        'Wallet Not Available',
        `${wallet.name} is not available on this platform. Please install the wallet extension or app.`,
        [{ text: 'OK' }]
      );
      return;
    }

    onWalletConnect(wallet.id);
  };

  const openURL = (url: string) => {
    Linking.openURL(url).catch(err => 
      console.error('Failed to open URL:', err)
    );
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Connect Wallet</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.description}>
              {isWebPlatform() 
                ? 'Connect your Cardano wallet to access transaction features and manage your portfolio.'
                : 'Connect your Cardano wallet to access transaction features and manage your portfolio.'
              }
            </Text>

            {/* Mobile & Desktop Wallets */}
            {mobileWallets.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Mobile & Desktop</Text>
                <View style={styles.walletGrid}>
                  {mobileWallets.map((wallet) => (
                    <TouchableOpacity
                      key={wallet.id}
                      style={[
                        styles.walletItem,
                        { borderColor: getWalletColor(wallet.id) },
                        hoveredWallet === wallet.id && styles.walletItemHovered,
                        !wallet.isAvailable && styles.walletItemDisabled,
                      ]}
                      onPress={() => handleWalletPress(wallet)}
                      onPressIn={() => setHoveredWallet(wallet.id)}
                      onPressOut={() => setHoveredWallet('')}
                      disabled={loading}
                    >
                      <View style={[styles.walletIcon, { backgroundColor: getWalletColor(wallet.id) }]}>
                        <Ionicons name={wallet.icon as any} size={24} color="#FFFFFF" />
                      </View>
                      <Text style={[
                        styles.walletName,
                        !wallet.isAvailable && styles.walletNameDisabled
                      ]}>
                        {wallet.name}
                      </Text>
                      {!wallet.isAvailable && (
                        <Text style={styles.unavailableText}>Not Available</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Desktop Only Wallets */}
            {isWebPlatform() && desktopWallets.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Desktop Only</Text>
                <View style={styles.walletGrid}>
                  {desktopWallets.map((wallet) => (
                    <TouchableOpacity
                      key={wallet.id}
                      style={[
                        styles.walletItem,
                        { borderColor: getWalletColor(wallet.id) },
                        hoveredWallet === wallet.id && styles.walletItemHovered,
                        !wallet.isAvailable && styles.walletItemDisabled,
                      ]}
                      onPress={() => handleWalletPress(wallet)}
                      onPressIn={() => setHoveredWallet(wallet.id)}
                      onPressOut={() => setHoveredWallet('')}
                      disabled={loading}
                    >
                      <View style={[styles.walletIcon, { backgroundColor: getWalletColor(wallet.id) }]}>
                        <Ionicons name={wallet.icon as any} size={24} color="#FFFFFF" />
                      </View>
                      <Text style={[
                        styles.walletName,
                        !wallet.isAvailable && styles.walletNameDisabled
                      ]}>
                        {wallet.name}
                      </Text>
                      {!wallet.isAvailable && (
                        <Text style={styles.unavailableText}>Not Available</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Don't have a Cardano wallet? Download one from your app store or browser extension store.
              </Text>
            </View>
          </View>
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
    paddingHorizontal: 20,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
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
    fontWeight: 'bold',
    color: '#333333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
    marginTop: 8,
  },
  walletGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  walletItem: {
    width: '48%',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
  },
  walletItemHovered: {
    backgroundColor: '#F3F4F6',
    transform: [{ scale: 1.02 }],
  },
  walletItemDisabled: {
    opacity: 0.5,
  },
  walletIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  walletName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
    textAlign: 'center',
  },
  walletNameDisabled: {
    color: '#9CA3AF',
  },
  unavailableText: {
    fontSize: 10,
    color: '#EF4444',
    marginTop: 4,
  },
  footer: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default WalletConnectionModal;
