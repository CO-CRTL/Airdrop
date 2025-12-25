/**
 * Login Tabs Modal
 * 7 tabs: Search, OAuth, Coins, Keys, QR, Seed, Referral, Collab
 * Create wallet button on all tabs at top
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import QRReferralLeaderboard from '../oauth/QRReferralLeaderboard';
import CollabList from '../market/CollabList';

interface LoginTabsModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateWallet: () => void;
  onRecoveryPhrase: () => void;
}

type LoginTab = 'search' | 'oauth' | 'coins' | 'keys' | 'qr' | 'seed' | 'referral' | 'collab';

const LoginTabsModal: React.FC<LoginTabsModalProps> = ({
  visible,
  onClose,
  onCreateWallet,
  onRecoveryPhrase,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<LoginTab>('oauth');
  const [referralCode, setReferralCode] = useState('');
  const [parentOAuthCode, setParentOAuthCode] = useState('');

  const tabs: { id: LoginTab; label: string; icon: string }[] = [
    { id: 'search', label: 'Search', icon: 'search' },
    { id: 'oauth', label: 'OAuth', icon: 'log-in' },
    { id: 'coins', label: 'Coins', icon: 'logo-bitcoin' },
    { id: 'keys', label: 'Keys', icon: 'key' },
    { id: 'qr', label: 'QR', icon: 'qr-code' },
    { id: 'seed', label: 'Seed', icon: 'leaf' },
    { id: 'referral', label: 'Referral', icon: 'people' },
    { id: 'collab', label: 'Collab', icon: 'business' },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'search':
        return (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: theme.colors.text }]}>Search</Text>
            <TextInput
              style={[styles.searchInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              placeholder="Search..."
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>
        );
      case 'oauth':
        return (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: theme.colors.text }]}>OAuth Login</Text>
            {/* OAuth providers will be rendered here */}
            <View style={styles.parentOAuthSection}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Parent OAuth</Text>
              <TextInput
                style={[styles.codeInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                placeholder="Enter Parent OAuth code"
                placeholderTextColor={theme.colors.textSecondary}
                value={parentOAuthCode}
                onChangeText={setParentOAuthCode}
              />
              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Link parent OAuth
                  console.log('Link parent OAuth:', parentOAuthCode);
                }}
              >
                <Text style={styles.submitButtonText}>Link Parent OAuth</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'coins':
        return (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: theme.colors.text }]}>Coins</Text>
            <Text style={[styles.tabDescription, { color: theme.colors.textSecondary }]}>
              Discover and manage coins
            </Text>
          </View>
        );
      case 'keys':
        return (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: theme.colors.text }]}>Keys</Text>
            <Text style={[styles.tabDescription, { color: theme.colors.textSecondary }]}>
              Enter API keys and passkeys
            </Text>
            {/* Key input will be rendered here */}
          </View>
        );
      case 'qr':
        return (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: theme.colors.text }]}>QR Codes</Text>
            <Text style={[styles.tabDescription, { color: theme.colors.textSecondary }]}>
              Generate and scan QR codes
            </Text>
          </View>
        );
      case 'seed':
        return (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: theme.colors.text }]}>Seed Phrase</Text>
            <TouchableOpacity
              style={[styles.seedButton, { backgroundColor: theme.colors.primary }]}
              onPress={onRecoveryPhrase}
            >
              <Ionicons name="leaf" size={20} color="#FFFFFF" />
              <Text style={styles.seedButtonText}>Recovery Phrase</Text>
            </TouchableOpacity>
          </View>
        );
      case 'referral':
        return (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: theme.colors.text }]}>Referrals</Text>
            <View style={styles.referralCodeSection}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Enter Referral Code</Text>
              <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
                Link all OAuth referrals to your account
              </Text>
              <TextInput
                style={[styles.codeInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                placeholder="Enter referral code"
                placeholderTextColor={theme.colors.textSecondary}
                value={referralCode}
                onChangeText={setReferralCode}
              />
              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Link referral code
                  console.log('Link referral code:', referralCode);
                }}
              >
                <Text style={styles.submitButtonText}>Link Referral Code</Text>
              </TouchableOpacity>
            </View>
            <QRReferralLeaderboard visible={true} />
          </View>
        );
      case 'collab':
        return (
          <View style={styles.tabContent}>
            <Text style={[styles.tabTitle, { color: theme.colors.text }]}>Collab Sites</Text>
            <CollabList />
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
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>Login</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          {/* Create Wallet Button - On all tabs at top */}
          <TouchableOpacity
            style={[styles.createWalletButton, { backgroundColor: theme.colors.primary }]}
            onPress={onCreateWallet}
          >
            <Ionicons name="add-circle" size={20} color="#FFFFFF" />
            <Text style={styles.createWalletText}>CREATE WALLET</Text>
          </TouchableOpacity>

          {/* Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsContainer}
            contentContainerStyle={styles.tabsContent}
          >
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tab,
                  activeTab === tab.id && [styles.tabActive, { backgroundColor: theme.colors.primary }],
                ]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Ionicons
                  name={tab.icon as any}
                  size={18}
                  color={activeTab === tab.id ? '#FFFFFF' : theme.colors.textSecondary}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    { color: activeTab === tab.id ? '#FFFFFF' : theme.colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Tab Content */}
          <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            {renderTabContent()}
          </ScrollView>

          {/* Stats Footer */}
          <View style={[styles.footer, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
              All-time Wallets Created: <Text style={{ color: theme.colors.primary }}>X</Text>
            </Text>
            <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
              Wallets connected in the last Epoch: <Text style={{ color: theme.colors.primary }}>Y</Text>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '95%',
    maxWidth: 600,
    maxHeight: '90%',
    borderRadius: 16,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  createWalletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  createWalletText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  tabsContainer: {
    marginBottom: 16,
  },
  tabsContent: {
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  tabActive: {
    // backgroundColor set dynamically
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 16,
  },
  tabContent: {
    gap: 16,
  },
  tabTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  tabDescription: {
    fontSize: 14,
    marginBottom: 16,
  },
  parentOAuthSection: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  sectionDescription: {
    fontSize: 12,
  },
  codeInput: {
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
  },
  submitButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  referralCodeSection: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    gap: 12,
    marginBottom: 16,
  },
  seedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  seedButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  searchInput: {
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
  },
  footer: {
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
  },
});

export default LoginTabsModal;


