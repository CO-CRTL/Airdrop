import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';

interface WalletAccountCreateModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateAccount: (displayName: string) => void;
  walletAddress: string;
  loading?: boolean;
}

const WalletAccountCreateModal: React.FC<WalletAccountCreateModalProps> = ({
  visible,
  onClose,
  onCreateAccount,
  walletAddress,
  loading = false
}) => {
  const [displayName, setDisplayName] = useState('');

  const handleCreateAccount = () => {
    if (!displayName.trim()) {
      Alert.alert('Error', 'Please enter a display name');
      return;
    }
    onCreateAccount(displayName.trim());
  };

  const handleClose = () => {
    setDisplayName('');
    onClose();
  };

  const formatWalletAddress = (address: string) => {
    if (address.length <= 20) return address;
    return `${address.slice(0, 10)}...${address.slice(-10)}`;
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
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>Create Account</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.content}>
          <View style={styles.walletInfoContainer}>
            <View style={styles.walletIcon}>
              <Ionicons name="wallet" size={32} color="#007AFF" />
            </View>
            <Text style={styles.walletTitle}>Wallet Connected</Text>
            <Text style={styles.walletAddress}>
              {formatWalletAddress(walletAddress)}
            </Text>
          </View>

          <Text style={styles.description}>
            Create an account linked to your Cardano wallet. You'll use this wallet to sign in and manage your rewards.
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Display Name</Text>
            <TextInput
              style={styles.textInput}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Enter your display name"
              placeholderTextColor="#999"
              maxLength={50}
              autoFocus
            />
            <Text style={styles.inputHelper}>
              This will be shown to other users (optional)
            </Text>
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={20} color="#007AFF" />
            <Text style={styles.infoText}>
              Your wallet address will be used as your unique identifier. You can change your display name later in settings.
            </Text>
          </View>

          <Button
            title="Create Account"
            onPress={handleCreateAccount}
            loading={loading}
            style={styles.createButton}
          />

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleClose}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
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
  walletInfoContainer: {
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 24,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  walletIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12
  },
  walletTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  walletAddress: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'monospace',
    textAlign: 'center'
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22
  },
  inputContainer: {
    marginBottom: 20
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#f8f9fa'
  },
  inputHelper: {
    fontSize: 12,
    color: '#666',
    marginTop: 4
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#e3f2fd',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#bbdefb'
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#1565c0',
    lineHeight: 20
  },
  createButton: {
    marginBottom: 16
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 12
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666'
  }
});

export default WalletAccountCreateModal;
