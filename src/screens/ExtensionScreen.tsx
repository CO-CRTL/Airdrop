import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';

const ExtensionScreen: React.FC = () => {
  const [isInstalled, setIsInstalled] = useState(false);
  const [browserType, setBrowserType] = useState<'chrome' | 'firefox' | 'edge' | 'safari' | 'unknown'>('unknown');

  useEffect(() => {
    // Check if extension is installed (mock implementation)
    checkExtensionStatus();
  }, []);

  const checkExtensionStatus = async () => {
    // In a real implementation, this would check if the extension is installed
    // For now, we'll simulate the check
    setTimeout(() => {
      setIsInstalled(false); // Mock: extension not installed
      setBrowserType('chrome'); // Mock: Chrome browser detected
    }, 1000);
  };

  const handleInstallExtension = () => {
    const extensionUrls = {
      chrome: 'https://chrome.google.com/webstore/detail/your-extension-id',
      firefox: 'https://addons.mozilla.org/en-US/firefox/addon/your-extension/',
      edge: 'https://microsoftedge.microsoft.com/addons/detail/your-extension-id',
      safari: 'https://apps.apple.com/app/your-extension/id123456789'
    };

    const url = extensionUrls[browserType] || extensionUrls.chrome;
    
    Alert.alert(
      'Install Browser Extension',
      `This will open the ${browserType} extension store. Continue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Install', 
          onPress: () => Linking.openURL(url).catch(err => {
            console.error('Error opening extension store:', err);
            Alert.alert('Error', 'Could not open extension store. Please try again.');
          })
        }
      ]
    );
  };

  const handleCopyWalletAddress = () => {
    // Mock wallet address
    const walletAddress = 'addr1q9r...xyz123';
    Alert.alert('Wallet Address Copied', `Address copied to clipboard: ${walletAddress}`);
  };

  const handleOpenWalletConnect = () => {
    Alert.alert('Wallet Connect', 'This would open WalletConnect for dApp connections.');
  };

  const renderBrowserDetection = () => (
    <View style={styles.browserCard}>
      <View style={styles.browserHeader}>
        <Ionicons name="browsers" size={24} color="#3154A5" />
        <Text style={styles.browserTitle}>Browser Detection</Text>
      </View>
      <Text style={styles.browserText}>
        Detected: {browserType.charAt(0).toUpperCase() + browserType.slice(1)} Browser
      </Text>
      <Text style={styles.browserSubtext}>
        Extension available for your browser
      </Text>
    </View>
  );

  const renderExtensionStatus = () => (
    <View style={styles.statusCard}>
      <View style={styles.statusHeader}>
        <Ionicons 
          name={isInstalled ? "checkmark-circle" : "close-circle"} 
          size={24} 
          color={isInstalled ? "#10B981" : "#EF4444"} 
        />
        <Text style={styles.statusTitle}>
          {isInstalled ? 'Extension Installed' : 'Extension Not Installed'}
        </Text>
      </View>
      <Text style={styles.statusText}>
        {isInstalled 
          ? 'Your browser extension is active and ready to use.'
          : 'Install the browser extension to access advanced features.'
        }
      </Text>
    </View>
  );

  const renderExtensionFeatures = () => (
    <View style={styles.featuresCard}>
      <Text style={styles.cardTitle}>Extension Features</Text>
      <View style={styles.featuresList}>
        <View style={styles.featureItem}>
          <Ionicons name="wallet" size={20} color="#10B981" />
          <Text style={styles.featureText}>Crypto payments on any website</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
          <Text style={styles.featureText}>Secure transaction signing</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="flash" size={20} color="#10B981" />
          <Text style={styles.featureText}>Instant wallet connections</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="eye" size={20} color="#10B981" />
          <Text style={styles.featureText}>Real-time balance display</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="key" size={20} color="#10B981" />
          <Text style={styles.featureText}>Private key management</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="link" size={20} color="#10B981" />
          <Text style={styles.featureText}>dApp integration</Text>
        </View>
      </View>
    </View>
  );

  const renderWalletIntegration = () => (
    <View style={styles.integrationCard}>
      <Text style={styles.cardTitle}>Wallet Integration</Text>
      <Text style={styles.cardDescription}>
        Connect your wallet to websites and dApps seamlessly
      </Text>
      
      <View style={styles.integrationSteps}>
        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>1</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Install Extension</Text>
            <Text style={styles.stepDescription}>
              Add the extension to your browser from the store
            </Text>
          </View>
        </View>

        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>2</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Connect Wallet</Text>
            <Text style={styles.stepDescription}>
              Link your existing wallet or create a new one
            </Text>
          </View>
        </View>

        <View style={styles.stepItem}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>3</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Start Using</Text>
            <Text style={styles.stepDescription}>
              Make payments and interact with dApps instantly
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderSupportedWebsites = () => (
    <View style={styles.websitesCard}>
      <Text style={styles.cardTitle}>Supported Websites</Text>
      <Text style={styles.cardDescription}>
        Use your wallet on these popular platforms
      </Text>
      
      <View style={styles.websiteGrid}>
        <View style={styles.websiteItem}>
          <View style={styles.websiteIcon}>
            <Text style={styles.websiteIconText}>🛒</Text>
          </View>
          <Text style={styles.websiteName}>E-commerce</Text>
          <Text style={styles.websiteDescription}>Online shopping</Text>
        </View>

        <View style={styles.websiteItem}>
          <View style={styles.websiteIcon}>
            <Text style={styles.websiteIconText}>🎮</Text>
          </View>
          <Text style={styles.websiteName}>Gaming</Text>
          <Text style={styles.websiteDescription}>In-game purchases</Text>
        </View>

        <View style={styles.websiteItem}>
          <View style={styles.websiteIcon}>
            <Text style={styles.websiteIconText}>🏦</Text>
          </View>
          <Text style={styles.websiteName}>DeFi</Text>
          <Text style={styles.websiteDescription}>Decentralized finance</Text>
        </View>

        <View style={styles.websiteItem}>
          <View style={styles.websiteIcon}>
            <Text style={styles.websiteIconText}>🎨</Text>
          </View>
          <Text style={styles.websiteName}>NFTs</Text>
          <Text style={styles.websiteDescription}>Digital collectibles</Text>
        </View>
      </View>
    </View>
  );

  const renderQuickActions = () => (
    <View style={styles.actionsCard}>
      <Text style={styles.cardTitle}>Quick Actions</Text>
      
      <TouchableOpacity 
        style={[styles.actionButton, !isInstalled && styles.actionButtonDisabled]}
        onPress={handleInstallExtension}
        disabled={isInstalled}
      >
        <Ionicons 
          name={isInstalled ? "checkmark-circle" : "download"} 
          size={24} 
          color={isInstalled ? "#10B981" : "#FFFFFF"} 
        />
        <Text style={styles.actionButtonText}>
          {isInstalled ? 'Extension Installed' : 'Install Extension'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionButton} onPress={handleCopyWalletAddress}>
        <Ionicons name="copy" size={24} color="#FFFFFF" />
        <Text style={styles.actionButtonText}>Copy Wallet Address</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionButton} onPress={handleOpenWalletConnect}>
        <Ionicons name="link" size={24} color="#FFFFFF" />
        <Text style={styles.actionButtonText}>Open WalletConnect</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Extension" />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderBrowserDetection()}
        {renderExtensionStatus()}
        {renderExtensionFeatures()}
        {renderWalletIntegration()}
        {renderSupportedWebsites()}
        {renderQuickActions()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  browserCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  browserHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  browserTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  browserText: {
    fontSize: 16,
    color: '#111827',
    marginBottom: 4,
  },
  browserSubtext: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  featuresCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  cardDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  featuresList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureText: {
    fontSize: 14,
    color: '#111827',
    marginLeft: 12,
  },
  integrationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  integrationSteps: {
    marginTop: 16,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  websitesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  websiteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
  },
  websiteItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  websiteIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  websiteIconText: {
    fontSize: 20,
  },
  websiteName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  websiteDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 12,
  },
  actionButtonDisabled: {
    backgroundColor: '#10B981',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
});

export default ExtensionScreen;
