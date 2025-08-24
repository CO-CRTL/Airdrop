import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthStackParamList, RootStackParamList } from '../navigation/types';
import { useAuth } from '../context/AWSAuthContext';
import Button from '../components/Button';
import LegalDocumentModal from '../components/LegalDocumentModal';
import { PRIVACY_POLICY, TERMS_OF_SERVICE, DOCUMENT_TITLES } from '../constants/legalDocuments';

type SignInScreenNavigationProp = StackNavigationProp<
  AuthStackParamList & RootStackParamList,
  'SignIn' | 'SignUp' | 'Main'
>;

const SignInScreen: React.FC = () => {
  const navigation = useNavigation<SignInScreenNavigationProp>();
  const { bypassLogin, signInWithWallet, createNewWallet } = useAuth();

  const [showSeedPhraseModal, setShowSeedPhraseModal] = useState(false);
  const [showNewWalletModal, setShowNewWalletModal] = useState(false);
  const [seedPhrase, setSeedPhrase] = useState('');
  const [newWalletSeedPhrase, setNewWalletSeedPhrase] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [showTermsOfService, setShowTermsOfService] = useState(false);

  const navigateToSignUp = () => {
    navigation.navigate('SignUp');
  };

  const handleCreateAccount = async () => {
    setLoading(true);
    try {
      console.log('🆕 Creating new wallet account...');
      const result = await createNewWallet();
      
      if (result) {
        setNewWalletSeedPhrase(result.seedPhrase);
        setShowNewWalletModal(true);
        // Don't navigate yet - user needs to backup seed phrase
      } else {
        Alert.alert('Error', 'Failed to create new wallet. Please try again.');
      }
    } catch (error: any) {
      console.error('Wallet creation error:', error);
      Alert.alert('Error', 'Failed to create new wallet. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTermsPress = () => {
    setShowTermsOfService(true);
  };

  const handlePrivacyPress = () => {
    setShowPrivacyPolicy(true);
  };

  const handleConnectWallet = () => {
    setShowSeedPhraseModal(true);
  };

  const handleSeedPhraseSubmit = async () => {
    if (!seedPhrase.trim()) {
      Alert.alert('Error', 'Please enter your seed phrase');
      return;
    }

    const words = seedPhrase.trim().split(/\s+/);
    if (words.length !== 12 && words.length !== 15 && words.length !== 18 && words.length !== 21 && words.length !== 24) {
      Alert.alert('Error', 'Please enter a valid seed phrase (12, 15, 18, 21, or 24 words)');
      return;
    }

    setLoading(true);
    try {
      console.log('🔐 Signing in with wallet...');
      const success = await signInWithWallet(seedPhrase);
      
      if (success) {
        console.log('✅ Wallet sign-in successful');
        setShowSeedPhraseModal(false);
        setSeedPhrase(''); // Clear seed phrase for security
        
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          })
        );
      } else {
        Alert.alert('Error', 'Invalid seed phrase or sign-in failed. Please try again.');
      }
    } catch (error: any) {
      console.error('Wallet sign-in error:', error);
      Alert.alert('Error', 'Failed to sign in with wallet. Please check your seed phrase and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleNewWalletConfirmed = () => {
    setShowNewWalletModal(false);
    setNewWalletSeedPhrase('');
    
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      })
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.mainContent}>
            <Text style={styles.title}>Welcome to Cardano Online</Text>
            
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                style={styles.authImage}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.subtitle}>
              Mining and Airdrops for everyone, everyday.
            </Text>

            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.primaryButton} 
                onPress={handleConnectWallet}
                disabled={loading}
              >
                <Text style={styles.primaryButtonText}>
                  {loading ? 'Connecting...' : 'Connect Wallet'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.secondaryButton, loading && styles.disabledSecondaryButton]} 
                onPress={handleCreateAccount}
                disabled={loading}
              >
                <Text style={[styles.secondaryButtonText, loading && styles.disabledButtonText]}>
                  {loading ? 'Creating Account...' : 'Create New Account'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <View style={styles.footerTextContainer}>
                <Text style={styles.footerText}>
                  By using our service, you agree to our{' '}
                </Text>
                <TouchableOpacity onPress={handleTermsPress} style={styles.linkButton}>
                  <Text style={styles.linkText}>Terms of Service</Text>
                </TouchableOpacity>
                <Text style={styles.footerText}> and </Text>
                <TouchableOpacity onPress={handlePrivacyPress} style={styles.linkButton}>
                  <Text style={styles.linkText}>Privacy Policy</Text>
                </TouchableOpacity>
                <Text style={styles.footerText}>.</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Seed Phrase Modal */}
        <Modal
          visible={showSeedPhraseModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowSeedPhraseModal(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                onPress={() => setShowSeedPhraseModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Connect Wallet</Text>
              <View style={styles.placeholder} />
            </View>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Enter your seed phrase to connect your existing wallet
              </Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Seed Phrase</Text>
                <TextInput
                  style={styles.seedPhraseInput}
                  value={seedPhrase}
                  onChangeText={setSeedPhrase}
                  placeholder="Enter your 12, 16, or 24 word seed phrase..."
                  multiline
                  numberOfLines={4}
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry={false}
                />
                <Text style={styles.helperText}>
                  Separate each word with a space.
                </Text>
              </View>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity 
                  style={[styles.primaryButton, !seedPhrase.trim() && styles.disabledButton]} 
                  onPress={handleSeedPhraseSubmit}
                  disabled={!seedPhrase.trim() || loading}
                >
                  <Text style={[styles.primaryButtonText, !seedPhrase.trim() && styles.disabledButtonText]}>
                    {loading ? 'Connecting...' : 'Connect Wallet'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Modal>

        {/* Legal Document Modals */}
        <LegalDocumentModal
          visible={showPrivacyPolicy}
          onClose={() => setShowPrivacyPolicy(false)}
          title={DOCUMENT_TITLES.PRIVACY_POLICY}
          content={PRIVACY_POLICY}
        />

        <LegalDocumentModal
          visible={showTermsOfService}
          onClose={() => setShowTermsOfService(false)}
          title={DOCUMENT_TITLES.TERMS_OF_SERVICE}
          content={TERMS_OF_SERVICE}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainContent: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1F2937',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  logoContainer: {
    width: 120,
    height: 120,
    marginBottom: 24,
  },
  authImage: {
    width: '100%',
    height: '100%',
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    minHeight: 56,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#3154A5',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    minHeight: 56,
  },
  secondaryButtonText: {
    color: '#3154A5',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#E5E7EB',
  },
  disabledButtonText: {
    color: '#9CA3AF',
  },
  disabledSecondaryButton: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  footer: {
    marginTop: 32,
    paddingHorizontal: 16,
  },
  footerTextContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  linkButton: {
    alignSelf: 'baseline',
  },
  linkText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  inputContainer: {
    marginBottom: 32,
  },
  inputLabel: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '500',
  },
  seedPhraseInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    lineHeight: 20,
  },
  modalButtonContainer: {
    paddingBottom: 32,
  },
});

export default SignInScreen; 