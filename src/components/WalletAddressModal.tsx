import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  Clipboard,
  Share
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';

interface WalletAddressModalProps {
  visible: boolean;
  walletAddress: string;
  onClose: () => void;
}

const WalletAddressModal: React.FC<WalletAddressModalProps> = ({
  visible,
  walletAddress,
  onClose
}) => {
  const [isRevealed, setIsRevealed] = useState(false);

  const handleCopyAddress = async () => {
    try {
      await Clipboard.setString(walletAddress);
      Alert.alert('Copied', 'Wallet address copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy wallet address');
    }
  };

  const handleShareAddress = async () => {
    try {
      await Share.share({
        message: `My Cardano wallet address:\n\n${walletAddress}\n\nThis is my receiving address for CO tokens and ADA.`,
        title: 'Cardano Wallet Address'
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share wallet address');
    }
  };

  const handleRevealAddress = () => {
    setIsRevealed(true);
  };

  const handleClose = () => {
    setIsRevealed(false);
    onClose();
  };

  const formatAddress = (address: string) => {
    if (address.length <= 20) return address;
    return `${address.substring(0, 10)}...${address.substring(address.length - 10)}`;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.title}>Wallet Address</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="wallet" size={64} color="#007AFF" />
          </View>

          <Text style={styles.description}>
            This is your Cardano wallet address where you'll receive:
          </Text>

          <View style={styles.benefitsList}>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color="#34C759" />
              <Text style={styles.benefitText}>CO tokens from mining rewards</Text>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color="#34C759" />
              <Text style={styles.benefitText}>ADA for claiming airdrops</Text>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color="#34C759" />
              <Text style={styles.benefitText}>Connect booster rewards</Text>
            </View>
          </View>

          {!isRevealed ? (
            <View style={styles.revealContainer}>
              <Text style={styles.revealDescription}>
                Tap the button below to reveal your wallet address
              </Text>
              <Button
                title="Reveal Wallet Address"
                onPress={handleRevealAddress}
                style={styles.revealButton}
                icon="eye"
              />
            </View>
          ) : (
            <View style={styles.addressContainer}>
              <Text style={styles.addressLabel}>Your Wallet Address:</Text>
              <View style={styles.addressBox}>
                <Text style={styles.addressText}>{walletAddress}</Text>
              </View>
              
              <View style={styles.buttonRow}>
                <Button
                  title="Copy"
                  onPress={handleCopyAddress}
                  variant="outline"
                  style={styles.actionButton}
                  icon="copy"
                />
                <Button
                  title="Share"
                  onPress={handleShareAddress}
                  variant="outline"
                  style={styles.actionButton}
                  icon="share"
                />
              </View>
            </View>
          )}

          <View style={styles.infoContainer}>
            <Ionicons name="information-circle" size={20} color="#007AFF" />
            <Text style={styles.infoText}>
              This address is managed by the system. You don't need to back up seed phrases.
            </Text>
          </View>

          <View style={styles.warningContainer}>
            <Ionicons name="warning" size={20} color="#FF9500" />
            <Text style={styles.warningText}>
              Only send ADA and Cardano native assets to this address. Other cryptocurrencies will be lost.
            </Text>
          </View>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  closeButton: {
    padding: 8,
    marginRight: 12
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333'
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
    alignItems: 'center'
  },
  iconContainer: {
    marginBottom: 30
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20
  },
  benefitsList: {
    width: '100%',
    marginBottom: 30
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 16
  },
  benefitText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
    flex: 1
  },
  revealContainer: {
    alignItems: 'center',
    width: '100%'
  },
  revealDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20
  },
  revealButton: {
    minWidth: 200
  },
  addressContainer: {
    width: '100%',
    alignItems: 'center'
  },
  addressLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12
  },
  addressBox: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    width: '100%',
    marginBottom: 20
  },
  addressText: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#333',
    textAlign: 'center',
    lineHeight: 20
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 30
  },
  actionButton: {
    flex: 1
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f0f8ff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    marginBottom: 16,
    width: '100%'
  },
  infoText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF8F0',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFE5CC',
    width: '100%'
  },
  warningText: {
    fontSize: 14,
    color: '#CC5500',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20
  }
});

export default WalletAddressModal;
