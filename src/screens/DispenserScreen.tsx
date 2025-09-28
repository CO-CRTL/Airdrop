import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AWSAuthContext';
import Button from '../components/Button';
import WalletConnectModal from '../components/WalletConnectModal';
import WalletCreateModal from '../components/WalletCreateModal';
import WalletAccountCreateModal from '../components/WalletAccountCreateModal';
import TrueCOLogo from '../../assets/BalanceDashboard/trueCOlogo.png';

const DispenserScreen: React.FC = () => {
  const navigation = useNavigation();
  const { connectWallet, createWallet, createAccountWithWallet } = useAuth();
  
  // State management
  const [loading, setLoading] = useState(false);
  
  // Modal states
  const [showWalletConnect, setShowWalletConnect] = useState(false);
  const [showWalletCreate, setShowWalletCreate] = useState(false);
  const [showAccountCreate, setShowAccountCreate] = useState(false);
  
  // Wallet data
  const [connectedWalletAddress, setConnectedWalletAddress] = useState('');

  const handleConnectWallet = () => {
    setShowWalletConnect(true);
  };

  const handleCreateWallet = () => {
    setShowWalletConnect(false);
    setShowWalletCreate(true);
  };

  const handleWalletSelected = async (walletId: string) => {
    setLoading(true);
    try {
      const result = await connectWallet(walletId);
      
      if (result.success) {
        setShowWalletConnect(false);
        // User is now authenticated, navigate to main app
        navigation.navigate('Main' as never);
      } else {
        Alert.alert('Error', result.error || 'Failed to connect wallet');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect wallet. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleWalletCreated = async (displayName: string) => {
    setLoading(true);
    try {
      const result = await createWallet(displayName);
      
      if (result.success) {
        setShowWalletCreate(false);
        // Navigate to main app
        navigation.navigate('Main' as never);
      } else {
        Alert.alert('Error', result.error || 'Failed to create wallet');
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
      const result = await createAccountWithWallet(
        connectedWalletAddress,
        displayName
      );
      
      if (result.success) {
        setShowAccountCreate(false);
        navigation.navigate('Main' as never);
      } else {
        Alert.alert('Error', result.error || 'Failed to create account');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderInitialScreen = () => (
    <View style={styles.initialContainer}>
      <View style={styles.logoContainer}>
        <Image
          source={TrueCOLogo}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
      
      <Text style={styles.title}>Welcome to CO</Text>
      <Text style={styles.subtitle}>
        Connect your wallet to start mining CO tokens and earning rewards
      </Text>

      <View style={styles.buttonContainer}>
        <Button
          title="Connect Wallet"
          onPress={handleConnectWallet}
          style={styles.connectButton}
          icon="wallet"
        />
        
        <Button
          title="Create New Wallet"
          onPress={handleCreateWallet}
          variant="outline"
          style={styles.createButton}
          icon="add-circle"
        />
      </View>
      
      <View style={styles.infoContainer}>
        <View style={styles.infoItem}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
          <Text style={styles.infoText}>Non-custodial wallets only</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="flash" size={20} color="#10B981" />
          <Text style={styles.infoText}>Start mining immediately</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="gift" size={20} color="#10B981" />
          <Text style={styles.infoText}>Earn CO tokens daily</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 40
  },
  initialContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40
  },
  logoContainer: {
    width: 120,
    height: 120,
    marginBottom: 32
  },
  logo: {
    width: '100%',
    height: '100%'
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 24,
    paddingHorizontal: 20
  },
  buttonContainer: {
    width: '100%',
    maxWidth: 300,
    gap: 16,
    marginBottom: 48
  },
  connectButton: {
    paddingVertical: 16
  },
  createButton: {
    paddingVertical: 16
  },
  infoContainer: {
    width: '100%',
    maxWidth: 300,
    gap: 16
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8
  },
  infoText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500'
  }
});

export default DispenserScreen;
