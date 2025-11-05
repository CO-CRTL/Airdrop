import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import CryptoRiskWarning from './CryptoRiskWarning';

interface ExternalWalletModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (walletAddress: string) => void;
  title: string;
  description: string;
}

const ExternalWalletModal: React.FC<ExternalWalletModalProps> = ({
  visible,
  onClose,
  onConfirm,
  title,
  description
}) => {
  const [walletAddress, setWalletAddress] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [showRiskWarning, setShowRiskWarning] = useState(false);
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);

  const validateCardanoAddress = (address: string): boolean => {
    // Basic Cardano address validation
    const cardanoAddressRegex = /^(addr1|addr_test1)[a-zA-Z0-9]{50,100}$/;
    return cardanoAddressRegex.test(address);
  };

  const handleConfirm = async () => {
    if (!walletAddress.trim()) {
      Alert.alert('Error', 'Please enter a wallet address');
      return;
    }

    if (!validateCardanoAddress(walletAddress.trim())) {
      Alert.alert('Error', 'Please enter a valid Cardano wallet address');
      return;
    }

    if (!riskAcknowledged) {
      setShowRiskWarning(true);
      return;
    }

    setIsValidating(true);
    
    // Simulate validation delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsValidating(false);
    onConfirm(walletAddress.trim());
  };

  const handleClose = () => {
    setWalletAddress('');
    setLegalAccepted(false);
    onClose();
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
          <Text style={styles.title}>{title}</Text>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.iconContainer}>
            <Ionicons name="wallet" size={64} color="#007AFF" />
          </View>

          <Text style={styles.description}>{description}</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Cardano Wallet Address</Text>
            <TextInput
              style={styles.textInput}
              value={walletAddress}
              onChangeText={setWalletAddress}
              placeholder="addr1..."
              multiline
              numberOfLines={3}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.inputHint}>
              Enter the Cardano wallet address where you want to receive the tokens
            </Text>
          </View>

          <View style={styles.infoContainer}>
            <Ionicons name="information-circle" size={20} color="#007AFF" />
            <Text style={styles.infoText}>
              This address will be used to send your claimed tokens. Make sure you control this wallet.
            </Text>
          </View>

          <View style={styles.warningContainer}>
            <Ionicons name="warning" size={20} color="#FF9500" />
            <Text style={styles.warningText}>
              Only send to Cardano addresses. Other cryptocurrency addresses will result in lost tokens.
            </Text>
          </View>

          <View style={styles.exampleContainer}>
            <Text style={styles.exampleTitle}>Example addresses:</Text>
            <Text style={styles.exampleText}>
              • Mainnet: addr1q9... (starts with addr1)
            </Text>
            <Text style={styles.exampleText}>
              • Testnet: addr_test1q... (starts with addr_test1)
            </Text>
          </View>

          {/* Crypto Risk Warning Button */}
          {!riskAcknowledged && (
            <TouchableOpacity
              style={styles.riskWarningButton}
              onPress={() => setShowRiskWarning(true)}
            >
              <Ionicons name="warning" size={20} color="#FF6B6B" />
              <Text style={styles.riskWarningText}>
                Acknowledge Cryptocurrency Risks
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="Cancel"
            onPress={handleClose}
            variant="outline"
            style={styles.cancelButton}
          />
          <Button
            title={isValidating ? 'Validating...' : 'Confirm'}
            onPress={handleConfirm}
            loading={isValidating}
            disabled={!walletAddress.trim() || !riskAcknowledged}
            style={styles.confirmButton}
          />
        </View>
      </View>
    </Modal>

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
    paddingTop: 20
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30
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
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    fontFamily: 'monospace',
    minHeight: 80,
    textAlignVertical: 'top'
  },
  inputHint: {
    fontSize: 12,
    color: '#666',
    marginTop: 8
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f0f8ff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    marginBottom: 16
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
    marginBottom: 20
  },
  warningText: {
    fontSize: 14,
    color: '#CC5500',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20
  },
  exampleContainer: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  exampleText: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
    marginBottom: 4
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    gap: 12
  },
  cancelButton: {
    flex: 1
  },
  confirmButton: {
    flex: 1
  },
  riskWarningButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FF6B6B',
    backgroundColor: '#FFF5F5',
    marginTop: 12,
    marginBottom: 12,
    gap: 8,
  },
  riskWarningText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF6B6B',
  },
});

export default ExternalWalletModal;
