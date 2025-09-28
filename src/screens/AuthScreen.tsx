import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Button from '../components/Button';
import AuthHeader from '../components/AuthHeader';
import WalletConnectModal from '../components/WalletConnectModal';
import WalletCreateModal from '../components/WalletCreateModal';
import WalletAccountCreateModal from '../components/WalletAccountCreateModal';
import AuthenticationService, { AuthUser } from '../services/AuthenticationService';

type AuthMode = 'initial' | 'connect' | 'create' | 'account-create';

const AuthScreen: React.FC = () => {
  const navigation = useNavigation();
  const authService = AuthenticationService.getInstance();
  
  // State management
  const [authMode, setAuthMode] = useState<AuthMode>('initial');
  const [loading, setLoading] = useState(false);
  
  // Modal states
  const [showWalletConnect, setShowWalletConnect] = useState(false);
  const [showWalletCreate, setShowWalletCreate] = useState(false);
  const [showAccountCreate, setShowAccountCreate] = useState(false);
  
  // Wallet data
  const [connectedWalletAddress, setConnectedWalletAddress] = useState('');
  const [createdWalletData, setCreatedWalletData] = useState<{
    mnemonic: string;
    walletAddress: string;
  } | null>(null);

  const handleSignIn = () => {
    setShowWalletConnect(true);
  };

  const handleSkip = () => {
    // Navigate to main app without authentication
    navigation.navigate('Main' as never);
  };

  const handleWalletSelected = async (walletId: string) => {
    setLoading(true);
    try {
      const result = await authService.connectWallet(walletId);
      
      if (result.success) {
        setShowWalletConnect(false);
        
        if (result.requiresAccountCreation) {
          setConnectedWalletAddress(result.walletAddress!);
          setShowAccountCreate(true);
        } else if (result.user) {
          // User exists, sign them in
          navigation.navigate('Main' as never);
        }
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect wallet. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWallet = () => {
    setShowWalletConnect(false);
    setShowWalletCreate(true);
  };

  const handleWalletCreated = async (displayName: string) => {
    setLoading(true);
    try {
      const result = await authService.createNewWallet(displayName);
      
      if (result.success && result.user) {
        setShowWalletCreate(false);
        setCreatedWalletData({
          mnemonic: result.mnemonic!,
          walletAddress: result.walletAddress!
        });
        // Navigate to main app
        navigation.navigate('Main' as never);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to create wallet. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountCreated = async (displayName: string) => {
    setLoading(true);
    try {
      const result = await authService.createAccountWithWallet(
        connectedWalletAddress,
        displayName
      );
      
      if (result.success && result.user) {
        setShowAccountCreate(false);
        navigation.navigate('Main' as never);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderInitialScreen = () => (
    <View style={styles.initialContainer}>
      <View style={styles.buttonContainer}>
        <Button
          title="Sign In"
          onPress={handleSignIn}
          style={styles.signInButton}
          icon="wallet"
        />
        
        <Button
          title="Skip"
          onPress={handleSkip}
          variant="outline"
          style={styles.skipButton}
        />
      </View>
      
      <Text style={styles.helpText}>
        Sign in with your Cardano wallet to earn CO tokens
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <AuthHeader />
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.header}>
            <Text style={styles.logo}>CO</Text>
            <Text style={styles.tagline}>Cardano Online</Text>
            <Text style={styles.subtitle}>
              Earn CO tokens for being human
            </Text>
          </View>

          {renderInitialScreen()}
        </ScrollView>

        <WalletConnectModal
          visible={showWalletConnect}
          onClose={() => setShowWalletConnect(false)}
          onWalletSelected={handleWalletSelected}
          onCreateWallet={handleCreateWallet}
          loading={loading}
        />

        <WalletCreateModal
          visible={showWalletCreate}
          onClose={() => setShowWalletCreate(false)}
          onCreateWallet={handleWalletCreated}
          loading={loading}
        />

        <WalletAccountCreateModal
          visible={showAccountCreate}
          onClose={() => setShowAccountCreate(false)}
          onCreateAccount={handleAccountCreated}
          walletAddress={connectedWalletAddress}
          loading={loading}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  keyboardContainer: {
    flex: 1
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 40
  },
  header: {
    alignItems: 'center',
    marginBottom: 60
  },
  logo: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 8
  },
  tagline: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center'
  },
  initialContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40
  },
  buttonContainer: {
    width: '100%',
    maxWidth: 300,
    gap: 16,
    marginBottom: 32
  },
  signInButton: {
    paddingVertical: 16
  },
  skipButton: {
    paddingVertical: 16
  },
  helpText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20
  }
});

export default AuthScreen;
