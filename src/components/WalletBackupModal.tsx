import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  Share,
  Clipboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';

interface WalletBackupModalProps {
  visible: boolean;
  mnemonic: string;
  privateKey: string;
  onBackupComplete: () => void;
  onClose: () => void;
}

const WalletBackupModal: React.FC<WalletBackupModalProps> = ({
  visible,
  mnemonic,
  privateKey,
  onBackupComplete,
  onClose
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [isBackedUp, setIsBackedUp] = useState(false);

  const steps = [
    {
      title: 'Important Security Information',
      content: 'Your wallet contains sensitive information that gives full access to your funds. Please read the following carefully.'
    },
    {
      title: 'Backup Your Mnemonic Phrase',
      content: 'Write down these 12 words in the exact order shown. Anyone with access to this phrase can control your wallet.'
    },
    {
      title: 'Store Securely',
      content: 'Keep your backup in a secure location offline. Never share it with anyone or store it digitally.'
    },
    {
      title: 'Verify Your Backup',
      content: 'Test your backup by recovering your wallet on a different device to ensure it works correctly.'
    }
  ];

  const handleCopyMnemonic = async () => {
    try {
      await Clipboard.setString(mnemonic);
      Alert.alert('Copied', 'Mnemonic phrase copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy mnemonic phrase');
    }
  };

  const handleShareMnemonic = async () => {
    try {
      await Share.share({
        message: `My Cardano wallet mnemonic phrase:\n\n${mnemonic}\n\n⚠️ WARNING: Never share this with anyone!`,
        title: 'Wallet Mnemonic (SECURE)'
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share mnemonic phrase');
    }
  };

  const handleCopyPrivateKey = async () => {
    try {
      await Clipboard.setString(privateKey);
      Alert.alert('Copied', 'Private key copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy private key');
    }
  };

  const handleBackupComplete = () => {
    setIsBackedUp(true);
    onBackupComplete();
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleBackupComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <View style={styles.stepContent}>
            <View style={styles.warningContainer}>
              <Ionicons name="warning" size={48} color="#FF9500" />
              <Text style={styles.warningTitle}>Security Warning</Text>
              <Text style={styles.warningText}>
                Your wallet contains sensitive information that gives full access to your funds.
                Please read the following carefully and never share your backup information.
              </Text>
            </View>
          </View>
        );

      case 1:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepDescription}>
              Write down these 12 words in the exact order shown. Anyone with access to this phrase can control your wallet.
            </Text>
            
            <View style={styles.mnemonicContainer}>
              <Text style={styles.mnemonicText}>{mnemonic}</Text>
            </View>

            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.actionButton} onPress={handleCopyMnemonic}>
                <Ionicons name="copy" size={20} color="#007AFF" />
                <Text style={styles.actionButtonText}>Copy</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionButton} onPress={handleShareMnemonic}>
                <Ionicons name="share" size={20} color="#007AFF" />
                <Text style={styles.actionButtonText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        );

      case 2:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepDescription}>
              Keep your backup in a secure location offline. Never share it with anyone or store it digitally.
            </Text>
            
            <View style={styles.tipsContainer}>
              <Text style={styles.tipsTitle}>Storage Tips:</Text>
              <Text style={styles.tipText}>• Write on paper and store in a safe place</Text>
              <Text style={styles.tipText}>• Consider a fireproof safe</Text>
              <Text style={styles.tipText}>• Make multiple copies in different locations</Text>
              <Text style={styles.tipText}>• Never store digitally or take photos</Text>
            </View>
          </View>
        );

      case 3:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepDescription}>
              Test your backup by recovering your wallet on a different device to ensure it works correctly.
            </Text>
            
            <View style={styles.verificationContainer}>
              <Ionicons name="checkmark-circle" size={48} color="#34C759" />
              <Text style={styles.verificationTitle}>Ready to Verify</Text>
              <Text style={styles.verificationText}>
                You can test your backup anytime by using the "Recover Wallet" option in settings.
              </Text>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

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
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.title}>Backup Your Wallet</Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${((currentStep + 1) / steps.length) * 100}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>
            Step {currentStep + 1} of {steps.length}
          </Text>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.stepTitle}>{steps[currentStep].title}</Text>
          {renderStepContent()}
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.buttonContainer}>
            {currentStep > 0 && (
              <Button
                title="Previous"
                onPress={handlePrevious}
                variant="outline"
                style={styles.button}
              />
            )}
            
            <Button
              title={currentStep === steps.length - 1 ? 'Complete Backup' : 'Next'}
              onPress={handleNext}
              style={[styles.button, currentStep === 0 && styles.fullWidthButton]}
            />
          </View>

          {currentStep === steps.length - 1 && (
            <TouchableOpacity 
              style={styles.advancedButton}
              onPress={() => setShowPrivateKey(!showPrivateKey)}
            >
              <Text style={styles.advancedButtonText}>
                {showPrivateKey ? 'Hide' : 'Show'} Private Key (Advanced)
              </Text>
              <Ionicons 
                name={showPrivateKey ? "chevron-up" : "chevron-down"} 
                size={16} 
                color="#007AFF" 
              />
            </TouchableOpacity>
          )}

          {showPrivateKey && (
            <View style={styles.privateKeyContainer}>
              <Text style={styles.privateKeyLabel}>Private Key:</Text>
              <Text style={styles.privateKeyText}>{privateKey}</Text>
              <TouchableOpacity style={styles.copyButton} onPress={handleCopyPrivateKey}>
                <Ionicons name="copy" size={16} color="#007AFF" />
                <Text style={styles.copyButtonText}>Copy Private Key</Text>
              </TouchableOpacity>
            </View>
          )}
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
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    marginBottom: 8
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center'
  },
  content: {
    flex: 1,
    paddingHorizontal: 20
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center'
  },
  stepContent: {
    flex: 1
  },
  stepDescription: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 20,
    textAlign: 'center'
  },
  warningContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFF8F0',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFE5CC'
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FF9500',
    marginTop: 12,
    marginBottom: 8
  },
  warningText: {
    fontSize: 14,
    color: '#CC5500',
    textAlign: 'center',
    lineHeight: 20
  },
  mnemonicContainer: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginBottom: 20
  },
  mnemonicText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    lineHeight: 24,
    textAlign: 'center'
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f0f8ff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF'
  },
  actionButtonText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500'
  },
  tipsContainer: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  tipText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
    lineHeight: 20
  },
  verificationContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F0FFF4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C6F6D5'
  },
  verificationTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#34C759',
    marginTop: 12,
    marginBottom: 8
  },
  verificationText: {
    fontSize: 14,
    color: '#2F855A',
    textAlign: 'center',
    lineHeight: 20
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0'
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12
  },
  button: {
    flex: 1
  },
  fullWidthButton: {
    flex: 1
  },
  advancedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 12
  },
  advancedButtonText: {
    fontSize: 14,
    color: '#007AFF',
    marginRight: 4
  },
  privateKeyContainer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  privateKeyLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  privateKeyText: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
    marginBottom: 12,
    lineHeight: 16
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start'
  },
  copyButtonText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#007AFF'
  }
});

export default WalletBackupModal;
