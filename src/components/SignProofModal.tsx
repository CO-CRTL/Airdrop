import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CardanoBlockchainService from '../services/CardanoBlockchainService';

interface SignProofModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  walletAddress: string;
}

const SignProofModal: React.FC<SignProofModalProps> = ({
  visible,
  onClose,
  onSuccess,
  walletAddress
}) => {
  const [isSigning, setIsSigning] = useState(false);

  const handleSignMessage = async () => {
    setIsSigning(true);
    try {
      // Create a message to sign for proof of ownership
      const message = `I am signing this message to prove ownership of my Cardano wallet for CO mining rewards.\n\nWallet: ${walletAddress}\nTimestamp: ${new Date().toISOString()}`;
      
      // Sign the message using the wallet
      const signature = await CardanoBlockchainService.signMessage(message);
      
      if (signature) {
        // Store the proof of ownership
        await CardanoBlockchainService.storeProofOfOwnership(walletAddress, signature, message);
        
        Alert.alert(
          'Proof Signed!',
          'You have successfully signed the proof of ownership. You can now proceed to the second mining step.',
          [
            {
              text: 'Continue Mining',
              onPress: () => {
                onSuccess();
                onClose();
              }
            }
          ]
        );
      } else {
        throw new Error('Failed to sign message');
      }
    } catch (error) {
      console.error('Error signing message:', error);
      Alert.alert(
        'Signing Failed',
        error instanceof Error ? error.message : 'Failed to sign message. Please try again.'
      );
    } finally {
      setIsSigning(false);
    }
  };

  const formatWalletAddress = (address: string) => {
    if (address.length <= 20) return address;
    return `${address.slice(0, 10)}...${address.slice(-10)}`;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Ionicons name="shield-checkmark" size={48} color="#10B981" />
            </View>
            <Text style={styles.title}>Sign Proof of Ownership</Text>
            <Text style={styles.subtitle}>
              Prove you control this wallet to unlock mining rewards
            </Text>
          </View>

          <View style={styles.content}>
            <View style={styles.walletInfo}>
              <Text style={styles.walletLabel}>Your Wallet:</Text>
              <Text style={styles.walletAddress}>{formatWalletAddress(walletAddress)}</Text>
            </View>

            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={20} color="#3B82F6" />
              <Text style={styles.infoText}>
                This will sign a message with your wallet to prove ownership. No transaction will be sent and no fees will be charged.
              </Text>
            </View>

            <View style={styles.stepsContainer}>
              <Text style={styles.stepsTitle}>What happens next:</Text>
              <View style={styles.step}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>1</Text>
                </View>
                <Text style={styles.stepText}>Sign message to prove wallet ownership (10 CO)</Text>
              </View>
              <View style={styles.step}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>2</Text>
                </View>
                <Text style={styles.stepText}>Click Mine again to sign transaction (10 CO)</Text>
              </View>
            </View>

            <View style={styles.rewardBox}>
              <Ionicons name="diamond" size={24} color="#F59E0B" />
              <Text style={styles.rewardText}>
                Total Reward: 20 CO (Base) + Boosters + Bonuses
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              disabled={isSigning}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.signButton, isSigning && styles.signButtonDisabled]}
              onPress={handleSignMessage}
              disabled={isSigning}
            >
              {isSigning ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="create" size={20} color="#FFFFFF" />
              )}
              <Text style={styles.signButtonText}>
                {isSigning ? 'Signing...' : 'Sign Message'}
              </Text>
            </TouchableOpacity>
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
    padding: 20,
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  header: {
    alignItems: 'center',
    padding: 24,
    paddingBottom: 16,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  walletInfo: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  walletLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  walletAddress: {
    fontSize: 16,
    fontFamily: 'monospace',
    color: '#111827',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#1E40AF',
    lineHeight: 20,
  },
  stepsContainer: {
    marginBottom: 20,
  },
  stepsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  rewardBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  rewardText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '600',
    color: '#92400E',
  },
  actions: {
    flexDirection: 'row',
    padding: 24,
    paddingTop: 16,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  signButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#10B981',
    gap: 8,
  },
  signButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  signButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default SignProofModal;
