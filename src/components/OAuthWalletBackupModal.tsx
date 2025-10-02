import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Clipboard,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import OAuthWalletService, { OAuthWalletCredentials } from '../services/OAuthWalletService';

interface OAuthWalletBackupModalProps {
  visible: boolean;
  onClose: () => void;
  onBackupComplete: () => void;
  credentials: OAuthWalletCredentials;
  provider: 'google' | 'apple';
  providerId: string;
}

const OAuthWalletBackupModal: React.FC<OAuthWalletBackupModalProps> = ({
  visible,
  onClose,
  onBackupComplete,
  credentials,
  provider,
  providerId,
}) => {
  const [step, setStep] = useState<'warning' | 'mnemonic' | 'confirm'>('warning');
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [confirmedBackup, setConfirmedBackup] = useState(false);
  const [walletService] = useState(() => OAuthWalletService.getInstance());

  useEffect(() => {
    if (visible) {
      setStep('warning');
      setShowMnemonic(false);
      setConfirmedBackup(false);
    }
  }, [visible]);

  const handleShowMnemonic = () => {
    setStep('mnemonic');
    setShowMnemonic(true);
  };

  const handleCopyMnemonic = async () => {
    try {
      await Clipboard.setString(credentials.mnemonic);
      Alert.alert('Copied!', 'Seed phrase copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy seed phrase');
    }
  };

  const handleConfirmBackup = () => {
    setStep('confirm');
  };

  const handleCompleteBackup = async () => {
    if (!confirmedBackup) {
      Alert.alert('Confirmation Required', 'Please confirm you have backed up your seed phrase');
      return;
    }

    try {
      const success = await walletService.markWalletAsBackedUp(provider, providerId);
      if (success) {
        Alert.alert(
          'Backup Complete!',
          'Your wallet has been secured. You can now use your Cardano wallet.',
          [
            {
              text: 'Continue',
              onPress: () => {
                onBackupComplete();
                onClose();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to complete backup process');
      }
    } catch (error) {
      console.error('Error completing backup:', error);
      Alert.alert('Error', 'Failed to complete backup process');
    }
  };

  const handleSkipBackup = () => {
    Alert.alert(
      'Skip Backup?',
      'This is your only chance to backup your seed phrase. If you lose it, you will lose access to your wallet forever.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Skip Anyway',
          style: 'destructive',
          onPress: () => {
            onClose();
          },
        },
      ]
    );
  };

  const formatAddress = (address: string) => {
    if (address.length <= 20) return address;
    return `${address.substring(0, 10)}...${address.substring(address.length - 10)}`;
  };

  if (!visible) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.modal}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {step === 'warning' && 'Backup Your Wallet'}
            {step === 'mnemonic' && 'Your Seed Phrase'}
            {step === 'confirm' && 'Confirm Backup'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {step === 'warning' && (
            <View style={styles.stepContainer}>
              <View style={styles.warningContainer}>
                <Ionicons name="warning" size={32} color="#ff9500" />
                <Text style={styles.warningTitle}>Important: Backup Required</Text>
                <Text style={styles.warningText}>
                  Your wallet has been created! You must backup your seed phrase now to secure your funds.
                </Text>
              </View>

              <View style={styles.infoList}>
                <View style={styles.infoItem}>
                  <Ionicons name="shield-checkmark" size={20} color="#34c759" />
                  <Text style={styles.infoText}>
                    This is your only chance to see your seed phrase
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <Ionicons name="key" size={20} color="#ff9500" />
                  <Text style={styles.infoText}>
                    Write it down and store it safely offline
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <Ionicons name="lock-closed" size={20} color="#ff3b30" />
                  <Text style={styles.infoText}>
                    Never share it with anyone or store it online
                  </Text>
                </View>
              </View>

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleShowMnemonic}
                >
                  <Ionicons name="eye" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryButtonText}>Show My Seed Phrase</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={handleSkipBackup}
                >
                  <Text style={styles.secondaryButtonText}>Skip (Not Recommended)</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {step === 'mnemonic' && (
            <View style={styles.stepContainer}>
              <View style={styles.mnemonicContainer}>
                <View style={styles.mnemonicHeader}>
                  <Text style={styles.mnemonicTitle}>Your Seed Phrase</Text>
                  <TouchableOpacity
                    onPress={handleCopyMnemonic}
                    style={styles.copyButton}
                  >
                    <Ionicons name="copy" size={16} color="#007AFF" />
                    <Text style={styles.copyButtonText}>Copy</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.mnemonicWords}>
                  {credentials.mnemonic.split(' ').map((word, index) => (
                    <View key={index} style={styles.mnemonicWord}>
                      <Text style={styles.mnemonicWordNumber}>{index + 1}</Text>
                      <Text style={styles.mnemonicWordText}>{word}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.mnemonicWarning}>
                  <Ionicons name="alert-circle" size={16} color="#ff9500" />
                  <Text style={styles.mnemonicWarningText}>
                    Write these words down in the exact order shown
                  </Text>
                </View>
              </View>

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleConfirmBackup}
                >
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryButtonText}>I've Written It Down</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {step === 'confirm' && (
            <View style={styles.stepContainer}>
              <View style={styles.confirmContainer}>
                <Ionicons name="checkmark-circle" size={48} color="#34c759" />
                <Text style={styles.confirmTitle}>Almost Done!</Text>
                <Text style={styles.confirmText}>
                  Confirm that you have safely backed up your seed phrase. After this, it will be removed from your device for security.
                </Text>

                <View style={styles.walletInfo}>
                  <Text style={styles.walletInfoTitle}>Your Wallet Address:</Text>
                  <Text style={styles.walletAddress}>{formatAddress(credentials.address)}</Text>
                </View>

                <TouchableOpacity
                  style={[styles.checkboxContainer, confirmedBackup && styles.checkboxChecked]}
                  onPress={() => setConfirmedBackup(!confirmedBackup)}
                >
                  <Ionicons
                    name={confirmedBackup ? "checkmark-circle" : "ellipse-outline"}
                    size={24}
                    color={confirmedBackup ? "#34c759" : "#ccc"}
                  />
                  <Text style={styles.checkboxText}>
                    I have safely backed up my seed phrase and understand the risks
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.primaryButton, !confirmedBackup && styles.buttonDisabled]}
                  onPress={handleCompleteBackup}
                  disabled={!confirmedBackup}
                >
                  <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryButtonText}>Complete Setup</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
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
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  stepContainer: {
    padding: 20,
  },
  warningContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ff9500',
    marginTop: 12,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  infoList: {
    marginBottom: 32,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
    flex: 1,
  },
  mnemonicContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  mnemonicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  mnemonicTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f0f8ff',
    borderRadius: 6,
  },
  copyButtonText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 4,
    fontWeight: '500',
  },
  mnemonicWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  mnemonicWord: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    width: '48%',
  },
  mnemonicWordNumber: {
    fontSize: 12,
    color: '#666',
    marginRight: 8,
    minWidth: 20,
  },
  mnemonicWordText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  mnemonicWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
  },
  mnemonicWarningText: {
    fontSize: 14,
    color: '#856404',
    marginLeft: 8,
    flex: 1,
  },
  confirmContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 12,
  },
  confirmText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  walletInfo: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    width: '100%',
    marginBottom: 24,
  },
  walletInfoTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  walletAddress: {
    fontSize: 16,
    color: '#333',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  checkboxChecked: {
    backgroundColor: '#e8f5e8',
    borderColor: '#34c759',
  },
  checkboxText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
  buttonContainer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
});

export default OAuthWalletBackupModal;
