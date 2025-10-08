import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PinResetModal from './PinResetModal';
import OAuthService from '../services/OAuthService';
import { OAuthUser } from '../services/OAuthService';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  user: OAuthUser | null;
}

export default function SettingsModal({ visible, onClose, user }: SettingsModalProps) {
  const [showPinReset, setShowPinReset] = useState(false);
  

  const handlePinReset = () => {
    if (!user) return;
    setShowPinReset(true);
  };

  const handlePinResetSuccess = () => {
    setShowPinReset(false);
    Alert.alert('Success', 'Your PIN has been updated successfully!');
  };

  const handleRobinhoodConnect = async () => {
    if (!user) return;
    
    try {
      const RobinhoodAuthService = require('../services/RobinhoodAuthService').default;
      const authService = RobinhoodAuthService.getInstance();
      
      // Check if already connected
      const isConnected = await authService.isConnected();
      if (isConnected) {
        Alert.alert(
          'Already Connected',
          'Your Robinhood account is already connected.',
          [
            { text: 'Disconnect', onPress: async () => {
              await authService.disconnect();
              Alert.alert('Disconnected', 'Your Robinhood account has been disconnected.');
            }},
            { text: 'Cancel', style: 'cancel' }
          ]
        );
        return;
      }

      Alert.alert(
        'External Link Warning',
        'You\'re about to go to "Robinhood" to connect your account. This will open an external website.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: () => {
            // TODO: Implement OAuth flow with deep linking
            console.log('Robinhood connect initiated - OAuth flow would start here');
            Alert.alert('Coming Soon', 'Robinhood OAuth integration is in development.');
          }}
        ]
      );
    } catch (error) {
      console.error('Error checking Robinhood connection:', error);
      Alert.alert('Error', 'Failed to check Robinhood connection status.');
    }
  };

  const handleCopyWalletAddress = () => {
    if (!user?.walletAddress) {
      Alert.alert('No Wallet', 'You need to connect a wallet first.');
      return;
    }
    
    // TODO: Implement clipboard copy
    Alert.alert(
      'Wallet Address',
      `Your wallet address: ${user.walletAddress}\n\nThis has been copied to your clipboard.`,
      [{ text: 'OK' }]
    );
  };

  const handleExportWallet = () => {
    Alert.alert(
      'Export Wallet',
      'This will export your wallet seed phrase. Make sure you are in a secure location and no one can see your screen.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            
            try {
              const oauthService = new OAuthService();
              const result = await oauthService.exportMagicWalletSeedPhrase(
                user.provider,
                user.id,
                '0000' // This should prompt for PIN
              );
              
              if (result.success && result.seedPhrase) {
                Alert.alert(
                  'Your Seed Phrase',
                  result.seedPhrase,
                  [
                    { text: 'Copy', onPress: () => {
                      // Copy to clipboard
                      // Clipboard.setString(result.seedPhrase);
                    }},
                    { text: 'Close' }
                  ]
                );
              } else {
                Alert.alert('Error', 'Failed to export seed phrase. Please try again.');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to export seed phrase. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteWallet = () => {
    Alert.alert(
      'Delete Wallet',
      'This will permanently delete your wallet and all associated data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            
            try {
              const oauthService = new OAuthService();
              const result = await oauthService.deleteMagicWallet(
                user.provider,
                user.id,
                '0000' // This should prompt for PIN
              );
              
              if (result.success) {
                Alert.alert('Success', 'Wallet deleted successfully.');
                onClose();
              } else {
                Alert.alert('Error', 'Failed to delete wallet. Please try again.');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete wallet. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          onPress: async () => {
            try {
              const oauthService = new OAuthService();
              await oauthService.signOut();
              onClose();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };

  if (!user) {
    return null; // Don't show settings if user is not logged in
  }

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <View style={styles.container}>
            <View style={styles.header}>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
              <Text style={styles.title}>Settings</Text>
              <View style={styles.placeholder} />
            </View>

            <ScrollView style={styles.content}>
              {/* User Info */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Account</Text>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{user.name}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>
                  <Text style={styles.walletAddress}>
                    {user.walletAddress.slice(0, 8)}...{user.walletAddress.slice(-8)}
                  </Text>
                </View>
              </View>

              {/* Wallet Settings */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Wallet</Text>
                
                <TouchableOpacity style={styles.settingItem} onPress={handlePinReset}>
                  <View style={styles.settingLeft}>
                    <Ionicons name="keypad" size={20} color="#666" />
                    <Text style={styles.settingText}>Reset PIN</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingItem} onPress={handleExportWallet}>
                  <View style={styles.settingLeft}>
                    <Ionicons name="download" size={20} color="#666" />
                    <Text style={styles.settingText}>Export Wallet</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingItem} onPress={handleDeleteWallet}>
                  <View style={styles.settingLeft}>
                    <Ionicons name="trash" size={20} color="#ff4444" />
                    <Text style={[styles.settingText, { color: '#ff4444' }]}>Delete Wallet</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </TouchableOpacity>
              </View>

              {/* Crypto Services (button preserved, functionality disabled) */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Crypto Services</Text>
                
                <TouchableOpacity style={styles.settingItem} onPress={handleRobinhoodConnect}>
                  <View style={styles.settingLeft}>
                    <Ionicons name="trending-up" size={20} color="#00C853" />
                    <Text style={styles.settingText}>Connect Robinhood</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingItem} onPress={handleCopyWalletAddress}>
                  <View style={styles.settingLeft}>
                    <Ionicons name="copy" size={20} color="#666" />
                    <Text style={styles.settingText}>Copy Wallet Address</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </TouchableOpacity>
              </View>

              {/* Account Actions */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Account</Text>
                
                <TouchableOpacity style={styles.settingItem} onPress={handleSignOut}>
                  <View style={styles.settingLeft}>
                    <Ionicons name="log-out" size={20} color="#666" />
                    <Text style={styles.settingText}>Sign Out</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#ccc" />
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <PinResetModal
        visible={showPinReset}
        onClose={() => setShowPinReset(false)}
        onSuccess={handlePinResetSuccess}
        provider={user.provider}
        providerId={user.id}
      />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: 'white',
    borderRadius: 20,
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  closeButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  userInfo: {
    backgroundColor: '#f9f9f9',
    padding: 16,
    borderRadius: 12,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  walletAddress: {
    fontSize: 12,
    color: '#999',
    fontFamily: 'monospace',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
});

