import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AuthenticationService from '../../services/AuthenticationService';

interface WalletConnectionModalProps {
  visible: boolean;
  onClose: () => void;
}

const WalletConnectionModal: React.FC<WalletConnectionModalProps> = ({ visible, onClose }) => {
  const handleWalletSelect = async (walletId: string) => {
    try {
      const authService = AuthenticationService.getInstance();
      const CardanoBlockchainService = require('../../services/CardanoBlockchainService').default;
      const connected = await CardanoBlockchainService.connectWallet(walletId);
      if (connected?.address) {
        await authService.connectWallet(connected.address);
        onClose();
      }
    } catch (e) {
      console.error('Wallet connect error:', e);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Connect Wallet</Text>
          {['eternl', 'nami', 'vespr', 'yoroi', 'flint'].map(w => (
            <TouchableOpacity key={w} style={styles.walletOption} onPress={() => handleWalletSelect(w)}>
              <Ionicons name="wallet-outline" size={20} color="#3154A5" />
              <Text style={styles.walletText}>{w.charAt(0).toUpperCase() + w.slice(1)}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>Cancel</Text>
          </TouchableOpacity>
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
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  walletOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12 as any,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  walletText: {
    fontSize: 16,
    color: '#111827',
  },
  closeButton: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeText: {
    fontSize: 16,
    color: '#6B7280',
  },
});

export default WalletConnectionModal;
