import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import { useScreenCaptureProtection } from '../hooks/useScreenCaptureProtection';
import WalletProviderService from '../services/WalletProviderService';
import OnChainMessagingService, { OnChainMessage, WalletBalance } from '../services/OnChainMessagingService';

interface WalletCreateModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateWallet: (displayName: string, createAllWallets?: boolean) => void;
  loading?: boolean;
}

const WalletCreateModal: React.FC<WalletCreateModalProps> = ({
  visible,
  onClose,
  onCreateWallet,
  loading = false
}) => {
  const [displayName, setDisplayName] = useState('');
  const [step, setStep] = useState<'form' | 'warning' | 'confirm' | 'messaging'>('form');
  const [mnemonic, setMnemonic] = useState('');
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [coldStorageEducated, setColdStorageEducated] = useState(false);
  const [createAllWallets, setCreateAllWallets] = useState(false);
  
  // Messaging state
  const [chatMessages, setChatMessages] = useState<OnChainMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [walletBalance, setWalletBalance] = useState<WalletBalance | null>(null);
  const [checkingBalance, setCheckingBalance] = useState(false);
  const messagingService = OnChainMessagingService.getInstance();

  // Protect screen when seed phrase is visible
  useScreenCaptureProtection(showMnemonic);

  const handleCreateWallet = () => {
    if (!displayName.trim()) {
      Alert.alert('Error', 'Please enter a display name');
      return;
    }
    setStep('warning');
  };

  const handleConfirmCreate = () => {
    setStep('confirm');
    // In a real implementation, you'd generate the mnemonic here
    setMnemonic('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art');
    
    // Generate or get wallet address (this would come from actual wallet creation)
    // For now, using a placeholder
    const generatedAddress = 'addr_' + Math.random().toString(36).substr(2, 40);
    setWalletAddress(generatedAddress);
  };

  const handleBackupComplete = () => {
    // Show messaging step instead of completing immediately
    setStep('messaging');
  };

  const handleMessagingComplete = () => {
    onCreateWallet(displayName.trim(), createAllWallets);
  };

  const handleClose = () => {
    setStep('form');
    setDisplayName('');
    setMnemonic('');
    setShowMnemonic(false);
    setColdStorageEducated(false);
    setCreateAllWallets(false);
    setChatMessages([]);
    setNewMessage('');
    setWalletAddress('');
    setWalletBalance(null);
    onClose();
  };

  // Load messages when messaging step is shown
  useEffect(() => {
    if (step === 'messaging' && walletAddress) {
      loadMessages();
      checkBalance();
    }
  }, [step, walletAddress]);

  const loadMessages = async () => {
    await messagingService.loadChatLog();
    const messages = await messagingService.getMessages();
    setChatMessages(messages);
  };

  const checkBalance = async () => {
    if (!walletAddress) return;
    setCheckingBalance(true);
    try {
      const balance = await messagingService.checkWalletBalance(walletAddress);
      setWalletBalance(balance);
    } catch (error) {
      console.error('Error checking balance:', error);
    } finally {
      setCheckingBalance(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !walletAddress) return;
    
    setSendingMessage(true);
    try {
      const result = await messagingService.sendMessage(
        walletAddress,
        newMessage.trim()
      );
      
      if (result.success) {
        setNewMessage('');
        await loadMessages(); // Reload to show new message
        await checkBalance(); // Refresh balance
      } else {
        if (result.requiresTopUp) {
          Alert.alert(
            'Top Up Required',
            `${result.error}\n\nYou need to add FIL tokens to your wallet to send on-chain messages.`,
            [
              { text: 'OK', style: 'default' },
              { text: 'Check Balance', onPress: checkBalance }
            ]
          );
        } else {
          Alert.alert('Error', result.error || 'Failed to send message');
        }
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const renderForm = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Create New Wallet</Text>
      <Text style={styles.stepDescription}>
        Create a new non-custodial Cardano wallet. You'll be the only one with access to your private keys.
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
        />
      </View>

      {/* Educational Checkbox about Cold Storage */}
      <View style={styles.educationBox}>
        <View style={styles.educationHeader}>
          <Ionicons name="shield-checkmark" size={24} color="#6366F1" />
          <Text style={styles.educationTitle}>Control Your Data</Text>
        </View>
        <Text style={styles.educationText}>
          <Text style={styles.educationBold}>Cold Storage (Hardware Wallets):</Text> Your private keys never leave the device. Maximum security - you have full control of your data and assets.{'\n\n'}
          <Text style={styles.educationBold}>Hot Wallets:</Text> Connected to the internet for convenience but require careful security practices.
        </Text>
        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() => setColdStorageEducated(!coldStorageEducated)}
        >
          <View style={[styles.checkbox, coldStorageEducated && styles.checkboxChecked]}>
            {coldStorageEducated && <Ionicons name="checkmark" size={16} color="#fff" />}
          </View>
          <Text style={styles.checkboxLabel}>
            I understand the difference between cold storage and hot wallets, and how I can control my data
          </Text>
        </TouchableOpacity>
      </View>

      {/* Create All Wallets Option */}
      <View style={styles.createAllBox}>
        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() => setCreateAllWallets(!createAllWallets)}
        >
          <View style={[styles.checkbox, createAllWallets && styles.checkboxChecked]}>
            {createAllWallets && <Ionicons name="checkmark" size={16} color="#fff" />}
          </View>
          <View style={styles.checkboxLabelContainer}>
            <Text style={styles.checkboxLabel}>
              Create wallets for all providers (Brave, MetaMask, Ledger, Phantom, Trezor)
            </Text>
            <Text style={styles.checkboxSubtext}>
              This will set up wallet connections for all primary wallets. You'll need to complete the connection process for each.
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.warningBox}>
        <Ionicons name="warning" size={20} color="#ff9500" />
        <Text style={styles.warningText}>
          This will create a new wallet. Make sure to securely backup your seed phrase!
        </Text>
      </View>

      <Button
        title="Create Wallet"
        onPress={handleCreateWallet}
        loading={loading}
        disabled={!coldStorageEducated}
        style={[styles.createButton, !coldStorageEducated && styles.createButtonDisabled]}
      />
    </View>
  );

  const renderWarning = () => (
    <View style={styles.stepContainer}>
      <View style={styles.warningIconContainer}>
        <Ionicons name="warning" size={48} color="#ff9500" />
      </View>
      <Text style={styles.stepTitle}>Important Security Notice</Text>
      <Text style={styles.stepDescription}>
        You are about to create a non-custodial wallet. This means:
      </Text>

      <View style={styles.warningList}>
        <View style={styles.warningItem}>
          <Ionicons name="checkmark-circle" size={20} color="#34c759" />
          <Text style={styles.warningItemText}>
            You control your private keys
          </Text>
        </View>
        <View style={styles.warningItem}>
          <Ionicons name="checkmark-circle" size={20} color="#34c759" />
          <Text style={styles.warningItemText}>
            No one else can access your funds
          </Text>
        </View>
        <View style={styles.warningItem}>
          <Ionicons name="alert-circle" size={20} color="#ff9500" />
          <Text style={styles.warningItemText}>
            You must backup your seed phrase
          </Text>
        </View>
        <View style={styles.warningItem}>
          <Ionicons name="alert-circle" size={20} color="#ff9500" />
          <Text style={styles.warningItemText}>
            If you lose your seed phrase, you lose access forever
          </Text>
        </View>
      </View>

      <View style={styles.buttonRow}>
        <Button
          title="Cancel"
          onPress={handleClose}
          variant="outline"
          style={styles.cancelButton}
        />
        <Button
          title="I Understand"
          onPress={handleConfirmCreate}
          style={styles.confirmButton}
        />
      </View>
    </View>
  );

  const renderConfirm = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Backup Your Seed Phrase</Text>
      <Text style={styles.stepDescription}>
        Write down these 24 words in the exact order shown. Store them in a safe place.
      </Text>

      <View style={styles.mnemonicContainer}>
        <View style={styles.mnemonicHeader}>
          <Text style={styles.mnemonicTitle}>Your Seed Phrase</Text>
          <TouchableOpacity
            onPress={() => setShowMnemonic(!showMnemonic)}
            style={styles.toggleButton}
          >
            <Ionicons 
              name={showMnemonic ? "eye-off" : "eye"} 
              size={20} 
              color="#007AFF" 
            />
            <Text style={styles.toggleText}>
              {showMnemonic ? 'Hide' : 'Show'}
            </Text>
          </TouchableOpacity>
        </View>

        {showMnemonic ? (
          <View style={styles.mnemonicWords}>
            {mnemonic.split(' ').map((word, index) => (
              <View key={index} style={styles.mnemonicWord}>
                <Text style={styles.mnemonicWordNumber}>{index + 1}</Text>
                <Text style={styles.mnemonicWordText}>{word}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.mnemonicHidden}>
            <Ionicons name="lock-closed" size={32} color="#ccc" />
            <Text style={styles.mnemonicHiddenText}>
              Tap "Show" to reveal your seed phrase
            </Text>
          </View>
        )}
      </View>

      <View style={styles.confirmationBox}>
        <Ionicons name="checkmark-circle" size={20} color="#34c759" />
        <Text style={styles.confirmationText}>
          I have securely backed up my seed phrase
        </Text>
      </View>

      <Button
        title="I've Backed It Up"
        onPress={handleBackupComplete}
        loading={loading}
        style={styles.backupButton}
      />
    </View>
  );

  const renderMessaging = () => (
    <View style={styles.stepContainer}>
      <View style={styles.messagingHeader}>
        <Ionicons name="chatbubbles" size={32} color="#6366F1" />
        <Text style={styles.stepTitle}>On-Chain Community Chat</Text>
      </View>
      
      <View style={styles.messagingInfoBox}>
        <Text style={styles.messagingInfoText}>
          <Text style={styles.messagingBold}>Get on it</Text> - We can support Filecoin on-chain messages here.{'\n\n'}
          Chat anonymously using your wallet address (like early Bitcoin days). 
          All messages are logged permanently on-chain, creating a historical archive.
        </Text>
      </View>

      {/* On-Chain Immutability Warning */}
      <View style={styles.immutabilityWarning}>
        <Ionicons name="lock-closed" size={24} color="#ff9500" />
        <View style={styles.immutabilityContent}>
          <Text style={styles.immutabilityTitle}>On-Chain Immutability Warning</Text>
          <Text style={styles.immutabilityText}>
            All messages sent here are permanently stored on-chain and cannot be deleted or modified. 
            This creates an immutable, permanent record similar to early Bitcoin forum archives. 
            Think carefully before sending - your messages will be visible forever.
          </Text>
        </View>
      </View>

      {/* Wallet Balance Status */}
      {walletBalance && (
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceTitle}>Wallet Balance Status</Text>
          <View style={styles.balanceRow}>
            <View style={styles.balanceItem}>
              <Ionicons 
                name={walletBalance.hasFilecoin ? "checkmark-circle" : "close-circle"} 
                size={20} 
                color={walletBalance.hasFilecoin ? "#34c759" : "#ff3b30"} 
              />
              <Text style={styles.balanceLabel}>Filecoin (FIL):</Text>
              <Text style={styles.balanceAmount}>{walletBalance.fil.toFixed(4)} FIL</Text>
            </View>
          </View>
          {!walletBalance.hasFilecoin && (
            <View style={styles.topUpWarning}>
              <Ionicons name="alert-circle" size={16} color="#ff9500" />
              <Text style={styles.topUpText}>
                You need to top up your wallet with FIL tokens to send messages.
                Minimum required: 0.001 FIL
              </Text>
            </View>
          )}
        </View>
      )}


      <ScrollView 
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
      >
        {chatMessages.length === 0 ? (
          <View style={styles.emptyMessages}>
            <Ionicons name="chatbubbles-outline" size={48} color="#ccc" />
            <Text style={styles.emptyMessagesText}>
              No messages yet. Be the first to chat!
            </Text>
          </View>
        ) : (
          chatMessages.map((msg) => (
            <View key={msg.id} style={styles.messageBubble}>
              <View style={styles.messageHeader}>
                <Text style={styles.messageAddress}>
                  {msg.walletAddress.slice(0, 8)}...{msg.walletAddress.slice(-6)}
                </Text>
                <Text style={styles.messageTime}>
                  {msg.timestamp.toLocaleTimeString()}
                </Text>
              </View>
              <Text style={styles.messageText}>{msg.message}</Text>
              {msg.isLogged && (
                <View style={styles.onChainBadge}>
                  <Ionicons name="checkmark-circle" size={12} color="#34c759" />
                  <Text style={styles.onChainBadgeText}>
                    Logged on {msg.platform} (immutable)
                  </Text>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.messageInputContainer}>
        <TextInput
          style={styles.messageInput}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder="Type your message... (permanent on-chain)"
          placeholderTextColor="#999"
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[
            styles.sendButton, 
            (sendingMessage || !newMessage.trim() || (walletBalance && !walletBalance.hasFilecoin)) && styles.sendButtonDisabled
          ]}
          onPress={sendMessage}
          disabled={sendingMessage || !newMessage.trim() || (walletBalance && !walletBalance.hasFilecoin)}
        >
          {sendingMessage ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      <Button
        title="Continue"
        onPress={handleMessagingComplete}
        loading={loading}
        style={styles.continueButton}
      />
    </View>
  );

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
          <Text style={styles.title}>Create Wallet</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {step === 'form' && renderForm()}
          {step === 'warning' && renderWarning()}
          {step === 'confirm' && renderConfirm()}
          {step === 'messaging' && renderMessaging()}
        </ScrollView>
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
    paddingHorizontal: 20
  },
  stepContainer: {
    paddingTop: 20
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center'
  },
  stepDescription: {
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
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff3cd',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#ffeaa7'
  },
  warningText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#856404',
    lineHeight: 20
  },
  createButton: {
    marginTop: 8
  },
  warningIconContainer: {
    alignItems: 'center',
    marginBottom: 16
  },
  warningList: {
    marginBottom: 24
  },
  warningItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
  },
  warningItemText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#333',
    lineHeight: 22
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12
  },
  cancelButton: {
    flex: 1
  },
  confirmButton: {
    flex: 1
  },
  mnemonicContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  mnemonicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  mnemonicTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333'
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  toggleText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500'
  },
  mnemonicWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  mnemonicWord: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    width: '48%'
  },
  mnemonicWordNumber: {
    fontSize: 12,
    color: '#666',
    marginRight: 8,
    minWidth: 20
  },
  mnemonicWordText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500'
  },
  mnemonicHidden: {
    alignItems: 'center',
    paddingVertical: 32
  },
  mnemonicHiddenText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
    textAlign: 'center'
  },
  confirmationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d4edda',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#c3e6cb'
  },
  confirmationText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#155724',
    fontWeight: '500'
  },
  backupButton: {
    marginTop: 8
  },
  educationBox: {
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#C7D2FE'
  },
  educationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8
  },
  educationTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4F46E5'
  },
  educationText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 16
  },
  educationBold: {
    fontWeight: '600',
    color: '#1F2937'
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2
  },
  checkboxChecked: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1'
  },
  checkboxLabelContainer: {
    flex: 1
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    fontWeight: '500'
  },
  checkboxSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    lineHeight: 16
  },
  createAllBox: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BAE6FD'
  },
  createButtonDisabled: {
    opacity: 0.5
  },
  messagingHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  messagingInfoBox: {
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#C7D2FE'
  },
  messagingInfoText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20
  },
  messagingBold: {
    fontWeight: '700',
    color: '#4F46E5'
  },
  immutabilityWarning: {
    flexDirection: 'row',
    backgroundColor: '#FFF3CD',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFEAA7'
  },
  immutabilityContent: {
    flex: 1,
    marginLeft: 12
  },
  immutabilityTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#856404',
    marginBottom: 8
  },
  immutabilityText: {
    fontSize: 14,
    color: '#856404',
    lineHeight: 20
  },
  balanceContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF'
  },
  balanceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12
  },
  balanceRow: {
    gap: 12
  },
  balanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  balanceLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500'
  },
  balanceAmount: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
    fontFamily: 'monospace'
  },
  topUpWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 12,
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    gap: 8
  },
  topUpText: {
    flex: 1,
    fontSize: 12,
    color: '#856404',
    lineHeight: 16
  },
  messagesContainer: {
    flex: 1,
    maxHeight: 300,
    marginBottom: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  messagesContent: {
    padding: 12
  },
  emptyMessages: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32
  },
  emptyMessagesText: {
    marginTop: 12,
    fontSize: 14,
    color: '#999',
    textAlign: 'center'
  },
  messageBubble: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  messageAddress: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6366F1',
    fontFamily: 'monospace'
  },
  messageTime: {
    fontSize: 11,
    color: '#999'
  },
  messageText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20
  },
  onChainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4
  },
  onChainBadgeText: {
    fontSize: 10,
    color: '#34c759',
    fontWeight: '500'
  },
  messageInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 8,
    backgroundColor: '#fff'
  },
  messageInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    maxHeight: 100,
    paddingHorizontal: 8
  },
  sendButton: {
    backgroundColor: '#6366F1',
    borderRadius: 8,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center'
  },
  sendButtonDisabled: {
    opacity: 0.5
  },
  continueButton: {
    marginTop: 8
  }
});

export default WalletCreateModal;
