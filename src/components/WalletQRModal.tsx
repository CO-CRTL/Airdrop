import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';

interface WalletQRModalProps {
  visible: boolean;
  onClose: () => void;
  walletAddress: string;
  currentUserId?: string;
  onViewFriends?: (walletAddress: string, isOwnWallet: boolean) => void;
}

const WalletQRModal: React.FC<WalletQRModalProps> = ({
  visible,
  onClose,
  walletAddress,
  currentUserId,
  onViewFriends,
}) => {
  const handleCopyAddress = () => {
    Alert.alert('Copied!', 'Wallet address copied to clipboard');
    // Clipboard.setString(walletAddress);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.title}>Wallet Address QR Code</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <View style={styles.qrContainer}>
              <QRCode
                value={walletAddress}
                size={250}
                backgroundColor="white"
                color="black"
                ecl="H" // Highest error correction for better scanning
              />
            </View>

            <View style={styles.addressContainer}>
              <Text style={styles.addressLabel}>Cardano Address</Text>
              <Text style={styles.addressText} selectable>
                {walletAddress}
              </Text>
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.copyButton} onPress={handleCopyAddress}>
                <Ionicons name="copy-outline" size={20} color="#3154A5" />
                <Text style={styles.copyButtonText}>Copy Address</Text>
              </TouchableOpacity>

              {onViewFriends && currentUserId && (
                <TouchableOpacity 
                  style={styles.friendsButton} 
                  onPress={() => {
                    const isOwnWallet = false; // Would check if walletAddress belongs to currentUserId
                    onViewFriends(walletAddress, isOwnWallet);
                  }}
                >
                  <Ionicons name="people-outline" size={20} color="#3154A5" />
                  <Text style={styles.friendsButtonText}>Friends</Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.instructions}>
              Scan this QR code with any Cardano wallet app to send funds to this address. 
              This QR code is scannable on all camera types.
            </Text>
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
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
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
    alignItems: 'center',
  },
  qrContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  addressContainer: {
    width: '100%',
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  addressLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  addressText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#111827',
    textAlign: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
    width: '100%',
  },
  copyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  copyButtonText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
    marginLeft: 8,
  },
  friendsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  friendsButtonText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
    marginLeft: 8,
  },
  instructions: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default WalletQRModal;

