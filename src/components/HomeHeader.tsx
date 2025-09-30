import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
  Alert,
  TextInput,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import BlockfrostService from '../services/BlockfrostService';
import MiningSystemService from '../services/MiningSystemService';
import { useAuth } from '../context/AWSAuthContext';
import LanguageSelector from './LanguageSelector';

interface HomeHeaderProps {
  onLoginPress: () => void;
  isAuthenticated: boolean;
  userDisplayName?: string;
  userCOBalance?: number;
  onInfoPress: () => void;
}

interface WalletOption {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  isAvailable: boolean;
}

const HomeHeader: React.FC<HomeHeaderProps> = ({
  onLoginPress,
  isAuthenticated,
  userDisplayName,
  userCOBalance = 0,
  onInfoPress
}) => {
  const { theme, setTheme } = useTheme();
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [epochProgress, setEpochProgress] = useState<number>(0);
  const [showWalletAddressForm, setShowWalletAddressForm] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [walletConnecting, setWalletConnecting] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('EN');
  const [showWalletModal, setShowWalletModal] = useState(false);
  // Wallet-only login
  // Email/OAuth removed: wallet-only
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [priceType, setPriceType] = useState<'GBP' | 'ADA'>('GBP');

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'bright' : 'dark';
    setTheme(next);
  };

  const handleLanguageChange = (languageCode: string) => {
    setSelectedLanguage(languageCode);
    // TODO: Implement language change logic
    console.log('Language changed to:', languageCode);
  };

  const togglePriceType = () => {
    setPriceType(prev => prev === 'GBP' ? 'ADA' : 'GBP');
  };

  const getCurrentPrice = () => {
    // Mock prices - in production, these would come from an API
    return priceType === 'GBP' ? '£0.35' : '₳0.45';
  };

  const handleInfoPress = () => {
    setShowInfoModal(true);
  };

  const handleLoginPress = () => {
    if (isAuthenticated) {
      // If already authenticated, show user menu or sign out
      onLoginPress();
    } else {
      // Show wallet selection modal
      setShowWalletModal(true);
    }
  };

  useEffect(() => {
    let interval: any;
    const loadEpoch = async () => {
      try {
        const bf = (BlockfrostService as any).getInstance ? (BlockfrostService as any).getInstance() : new (BlockfrostService as any)();
        const latest = await bf.getLatestEpoch();
        if (latest) {
          setEpochNumber(latest.epoch);
          const startMs = latest.start_time * 1000;
          const endMs = latest.end_time * 1000;
          const total = endMs - startMs;
          const update = () => {
            const now = Date.now();
            const remaining = Math.max(0, endMs - now);
            const progress = total > 0 ? remaining / total : 0;
            setEpochProgress(progress);
            if (remaining === 0) {
              loadEpoch();
            }
          };
          update();
          clearInterval(interval);
          interval = setInterval(update, 1000);
        }
      } catch (e) {
        // ignore epoch errors in header
      }
    };
    if (isAuthenticated) {
      loadEpoch();
    }
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const getHeaderButtonLabel = () => {
    if (!isAuthenticated) return 'Login';
    const needsReconnect = (MiningSystemService as any).needsReconnection ? (MiningSystemService as any).needsReconnection() : false;
    const isConnected = (MiningSystemService as any).getMiningRates ? (MiningSystemService as any).getMiningRates().boosters.connect.connected : false;
    if (!isConnected || needsReconnect) return 'Connect';
    return `Epoch ${epochNumber ?? '-'}`;
  };

  const getWalletOptions = () => {
    try {
      const CardanoBlockchainService = require('../services/CardanoBlockchainService').default;
      const wallets = CardanoBlockchainService.getAvailableWallets();
      // Map to auth option shape
      return wallets.map((w: any) => ({
        id: w.id,
        name: w.name,
        icon: w.icon,
        color: '#3154A5',
        description: `Connect with ${w.name} wallet`,
      isAvailable: true,
        type: 'wallet' as const,
      }));
    } catch {
      return [] as any[];
    }
  };
  const authOptions = getWalletOptions();

  const handleAuthSelect = async (optionId: string) => {
    setShowWalletModal(false);
    
    try {
      // Import AuthenticationService dynamically to avoid circular dependencies
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      
      const selectedOption = authOptions.find(opt => opt.id === optionId);
      if (!selectedOption) return;

      if (selectedOption.type === 'wallet') {
        if (Platform.OS === 'web') {
          // Web: connect via CIP-30
        const result = await authService.connectWallet(optionId);
        if (result.success) {
          if (result.requiresAccountCreation) {
            Alert.alert(
              'Create Account',
              `Wallet connected successfully! Please create an account to continue.`,
              [
                { text: 'Cancel', style: 'cancel' },
                  { text: 'Create Account', onPress: () => console.log('Navigate to account creation') }
              ]
            );
          } else {
            Alert.alert('Success', 'Wallet connected successfully!');
            onLoginPress();
          }
        } else {
          Alert.alert('Connection Failed', result.message);
          }
        } else {
          // Mobile: attempt deep link into wallet app, fallback to manual address entry
          const deepLinks: Record<string, string> = {
            nami: 'nami://',
            eternl: 'eternl://',
            lace: 'lace://',
            vespr: 'vespr://',
            begin: 'begin://',
          };
          const target = deepLinks[optionId] || '';
          let opened = false;
          try {
            if (target) {
              const canOpen = await Linking.canOpenURL(target);
              if (canOpen) {
                await Linking.openURL(target);
                opened = true;
              }
            }
          } catch {}

          if (!opened) {
            setShowWalletModal(true);
            setShowWalletAddressForm(true);
          }
        }
      }
    } catch (error) {
      console.error('Authentication error:', error);
      Alert.alert('Error', 'Authentication failed. Please try again.');
    }
  };

  const handleMobileWalletSignIn = async () => {
    try {
      if (!walletAddress || walletAddress.length < 10) {
        Alert.alert('Invalid Address', 'Please enter a valid Cardano wallet address.');
        return;
      }
      setWalletConnecting(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.signInWithWallet(walletAddress.trim());
      if (result.success) {
        setShowWalletAddressForm(false);
        setShowWalletModal(false);
        setWalletAddress('');
        Alert.alert('Success', 'Wallet added and you are signed in.');
        onLoginPress();
      } else {
        Alert.alert('Error', result.message || 'Failed to sign in with wallet');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to sign in with wallet');
    } finally {
      setWalletConnecting(false);
    }
  };

  const handleEmailSignIn = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.signInWithEmail(email.trim(), password);
      if (result.success) {
        setShowEmailForm(false);
        setShowWalletModal(false);
        setEmail('');
        setPassword('');
        Alert.alert('Success', 'Signed in successfully!');
        onLoginPress();
      } else {
        Alert.alert('Sign In Failed', result.message);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to sign in. Please try again.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleSendVerification = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      // Begin email sign-up flow (send code)
      const signUpResult = await authService.signUpWithEmail({ method: 'email', email: email.trim(), password, username: email.trim() });
      if (signUpResult.success && signUpResult.verificationId) {
        setShowVerify(true);
      } else {
        Alert.alert('Error', signUpResult.message || 'Failed to send verification code');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to start verification.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      // Complete sign-up after verifying code
      const result = await authService.verifyEmailAndCompleteSignUp(
        // Using verificationId from signUpWithEmail requires storing it; for now, reuse EmailVerificationService internally
        // If authService expects verificationId, adjust to persist and pass it here.
        // Placeholder: using code directly handled by service implementation
        // @ts-ignore
        undefined,
        verifyCode.trim(),
        email.trim(),
        password,
        email.trim()
      );
      if (result.success) {
        setShowVerify(false);
        Alert.alert('Verified', 'Email verified. You can now sign in.');
      } else {
        Alert.alert('Error', result.message || 'Verification failed');
      }
    } catch (e) {
      Alert.alert('Error', 'Verification failed.');
    } finally {
      setEmailLoading(false);
    }
  };

  const renderAuthOption = (option: any) => (
    <TouchableOpacity
      key={option.id}
      style={[
        styles.authOption,
        { 
          backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
          borderColor: theme === 'dark' ? '#374151' : '#E5E7EB'
        }
      ]}
      onPress={() => handleAuthSelect(option.id)}
      disabled={!option.isAvailable}
    >
      <View style={styles.authIconContainer}>
        <Text style={styles.authIcon}>{option.icon}</Text>
      </View>
      <View style={styles.authInfo}>
        <Text style={[
          styles.authName,
          { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
        ]}>
          {option.name}
        </Text>
        <Text style={[
          styles.authDescription,
          { color: theme === 'dark' ? '#9CA3AF' : '#6B7280' }
        ]}>
          {option.description}
        </Text>
      </View>
      <Ionicons 
        name="chevron-forward" 
        size={20} 
        color={theme === 'dark' ? '#9CA3AF' : '#6B7280'} 
      />
    </TouchableOpacity>
  );

  return (
    <>
      <View style={[
        styles.container,
        { backgroundColor: theme === 'dark' ? '#111827' : '#F9FAFB' }
      ]}>
        <View style={styles.leftSection}>
          {/* Price Toggle */}
          <TouchableOpacity 
            style={styles.priceContainer}
            onPress={togglePriceType}
          >
          <Text style={[
              styles.priceText,
            { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
          ]}>
              {priceType}: {getCurrentPrice()}
          </Text>
            <Ionicons 
              name="swap-horizontal" 
              size={16} 
              color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} 
            />
          </TouchableOpacity>
        </View>

        <View style={styles.rightSection}>
          {/* Language Selector */}
          <View style={styles.languageContainer}>
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={handleLanguageChange}
            />
          </View>

          {/* Theme Toggle */}
          <BlurView 
            intensity={theme === 'dark' ? 30 : 25} 
            tint={theme === 'dark' ? 'dark' : 'light'} 
            style={styles.blurBadge}
          >
            <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme}>
              <Ionicons 
                name={theme === 'dark' ? 'sunny' : 'moon'} 
                size={18} 
                color={theme === 'dark' ? '#F59E0B' : '#6B7280'} 
              />
            </TouchableOpacity>
          </BlurView>

          {/* User CO Balance */}
          {isAuthenticated && (
            <View style={styles.coBalanceContainer}>
              <Text style={[
                styles.coBalanceText,
                { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
              ]}>
                {userCOBalance.toFixed(2)} CO
              </Text>
            </View>
          )}

          {/* Info Button */}
          <TouchableOpacity 
            style={styles.infoButton}
            onPress={handleInfoPress}
          >
            <Ionicons 
              name="information-circle-outline" 
              size={20} 
              color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} 
            />
          </TouchableOpacity>

          {/* Login/Connect/Epoch Button */}
          <TouchableOpacity
            style={[
              styles.loginButton,
              { 
                backgroundColor: isAuthenticated ? '#10B981' : '#3B82F6',
                borderColor: isAuthenticated ? '#059669' : '#2563EB'
              }
            ]}
            onPress={handleLoginPress}
          >
            <Ionicons 
              name={!isAuthenticated ? 'log-in' : getHeaderButtonLabel().startsWith('Connect') ? 'link' : 'time-outline'} 
              size={18} 
              color="#FFFFFF" 
            />
            <View style={{ marginLeft: 6 }}>
            <Text style={styles.loginButtonText}>
                {getHeaderButtonLabel()}
            </Text>
              {isAuthenticated && getHeaderButtonLabel().startsWith('Epoch') && (
                <View style={styles.progressBarTrack}>
                  <View style={[styles.progressBarFill, { width: `${Math.round((1 - epochProgress) * 100)}%` }]} />
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Wallet Selection Modal */}
      <Modal
        visible={showWalletModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowWalletModal(false)}
      >
        <View style={styles.modalOverlay}>
        <View style={[
            styles.centeredModal,
            { backgroundColor: theme === 'dark' ? '#111827' : '#FFFFFF' }
        ]}>
          <View style={styles.modalHeader}>
            <Text style={[
              styles.modalTitle,
              { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
            ]}>
              Sign In
            </Text>
              <TouchableOpacity 
                onPress={() => setShowWalletModal(false)} 
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
          </View>

            <>
            <Text style={[
                styles.legalText,
                { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
            ]}>
                By logging in with one of the following wallet options, you're agreeing to the <Text style={styles.linkText} onPress={() => (require('react-native').Linking.openURL('https://cardano-online.com/terms'))}>Terms and Conditions</Text> and <Text style={styles.linkText} onPress={() => (require('react-native').Linking.openURL('https://cardano-online.com/privacy'))}>Privacy Policy</Text>.
            </Text>
              <Text style={[styles.sectionLabel, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>Wallets</Text>
            <ScrollView style={styles.authList} showsVerticalScrollIndicator={false}>
                {authOptions.filter(o => o.type === 'wallet').map(renderAuthOption)}
            </ScrollView>
            </>

            {showWalletAddressForm && (
              <View style={styles.emailFormContainer}>
                <Text style={[styles.emailFormTitle, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>Add Wallet Address</Text>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Cardano Address</Text>
                  <View style={[styles.inputField, { flexDirection: 'row', alignItems: 'center' }] as any}>
                    <Text style={{ flex: 1, fontSize: 12, color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }}>{walletAddress || 'addr1...'}</Text>
                  </View>
                </View>
                <View style={styles.emailActions}>
                  <TouchableOpacity style={[styles.compactButton, styles.secondaryBtn]} onPress={() => { setShowWalletAddressForm(false); }} disabled={walletConnecting}>
                    <Text style={styles.secondaryBtnText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.compactButton, styles.primaryBtn]} onPress={handleMobileWalletSignIn} disabled={walletConnecting || !walletAddress}>
                    {walletConnecting ? <ActivityIndicator color="#FFFFFF" size={16} /> : <Text style={styles.primaryBtnText}>Continue</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Information Modal */}
      <Modal
        visible={showInfoModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowInfoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.infoModal,
            { backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF' }
          ]}>
            <View style={styles.infoModalHeader}>
              <Text style={[
                styles.infoModalTitle,
                { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
              ]}>
                How CO Mining Works
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowInfoModal(false)}
              >
                <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.infoModalContent}>
              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  🎯 What is CO Mining?
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  CO Mining is a reward system that allows you to earn CO tokens by being active on the platform. 
                  The more you engage, the more you earn!
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  ⚡ How to Start Mining
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  1. Connect your wallet to verify your identity{'\n'}
                  2. Click the "Start Mining" button{'\n'}
                  3. Stay active by clicking or walking{'\n'}
                  4. Watch your CO balance grow!
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  🚀 Boost Your Earnings
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • Connect multiple wallets for Circle of Trust bonus{'\n'}
                  • Maintain daily streaks for up to 100% bonus{'\n'}
                  • Hold bonds for additional multipliers{'\n'}
                  • Stay online for base rate bonuses
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  📊 Understanding Stats
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • On-chain stats show settled rewards only{'\n'}
                  • Online stats include all mining activity{'\n'}
                  • Top tokens show most distributed rewards{'\n'}
                  • All values are calculated in ADA equivalent
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  ⚠️ Important Notes
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • Mining rate is limited to 1 click per second{'\n'}
                  • Verification required for withdrawals{'\n'}
                  • Rewards are settled daily{'\n'}
                  • Anti-abuse measures are in place
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  leftSection: {
    flex: 1,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600',
  },
  coBalanceContainer: {
    backgroundColor: 'rgba(49, 84, 165, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(49, 84, 165, 0.2)',
  },
  coBalanceText: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageContainer: {
    // Language selector styles are handled by the component itself
  },
  blurBadge: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  themeToggle: {
    padding: 8,
    borderRadius: 20,
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  progressBarTrack: {
    marginTop: 2,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    width: 80,
  },
  progressBarFill: {
    height: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  modalContainer: {
    flex: 1,
  },
  centeredModal: {
    width: '90%',
    maxWidth: 420,
    borderRadius: 16,
    paddingVertical: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 32,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  legalText: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  linkText: {
    color: '#3154A5',
    textDecorationLine: 'underline',
  },
  modalDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  oauthRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  oauthButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  oauthIcon: {
    fontSize: 16,
  },
  oauthLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  emailEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 12,
  },
  emailIcon: {
    fontSize: 18,
  },
  emailTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emailSubtitle: {
    fontSize: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  smallInfo: {
    fontSize: 12,
    marginTop: 4,
  },
  passwordHint: {
    fontWeight: '600',
  },
  authList: {
    flex: 1,
  },
  authOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  authIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  authIcon: {
    fontSize: 18,
  },
  authInfo: {
    flex: 1,
  },
  authName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  authDescription: {
    fontSize: 12,
  },
  emailFormContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  emailFormTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  inputField: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
  },
  emailActions: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  compactButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryBtn: {
    backgroundColor: '#3154A5',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  secondaryBtnText: {
    color: '#1F2937',
    fontWeight: '600',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoModal: {
    margin: 20,
    borderRadius: 16,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  infoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  infoModalContent: {
    flex: 1,
    padding: 20,
  },
  infoSection: {
    marginBottom: 24,
  },
  infoSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default HomeHeader;

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
  Alert,
  TextInput,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import BlockfrostService from '../services/BlockfrostService';
import MiningSystemService from '../services/MiningSystemService';
import { useAuth } from '../context/AWSAuthContext';
import LanguageSelector from './LanguageSelector';

interface HomeHeaderProps {
  onLoginPress: () => void;
  isAuthenticated: boolean;
  userDisplayName?: string;
  userCOBalance?: number;
  onInfoPress: () => void;
}

interface WalletOption {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  isAvailable: boolean;
}

const HomeHeader: React.FC<HomeHeaderProps> = ({
  onLoginPress,
  isAuthenticated,
  userDisplayName,
  userCOBalance = 0,
  onInfoPress
}) => {
  const { theme, setTheme } = useTheme();
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [epochProgress, setEpochProgress] = useState<number>(0);
  const [showWalletAddressForm, setShowWalletAddressForm] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [walletConnecting, setWalletConnecting] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('EN');
  const [showWalletModal, setShowWalletModal] = useState(false);
  // Wallet-only login
  // Email/OAuth removed: wallet-only
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [priceType, setPriceType] = useState<'GBP' | 'ADA'>('GBP');

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'bright' : 'dark';
    setTheme(next);
  };

  const handleLanguageChange = (languageCode: string) => {
    setSelectedLanguage(languageCode);
    // TODO: Implement language change logic
    console.log('Language changed to:', languageCode);
  };

  const togglePriceType = () => {
    setPriceType(prev => prev === 'GBP' ? 'ADA' : 'GBP');
  };

  const getCurrentPrice = () => {
    // Mock prices - in production, these would come from an API
    return priceType === 'GBP' ? '£0.35' : '₳0.45';
  };

  const handleInfoPress = () => {
    setShowInfoModal(true);
  };

  const handleLoginPress = () => {
    if (isAuthenticated) {
      // If already authenticated, show user menu or sign out
      onLoginPress();
    } else {
      // Show wallet selection modal
      setShowWalletModal(true);
    }
  };

  useEffect(() => {
    let interval: any;
    const loadEpoch = async () => {
      try {
        const bf = (BlockfrostService as any).getInstance ? (BlockfrostService as any).getInstance() : new (BlockfrostService as any)();
        const latest = await bf.getLatestEpoch();
        if (latest) {
          setEpochNumber(latest.epoch);
          const startMs = latest.start_time * 1000;
          const endMs = latest.end_time * 1000;
          const total = endMs - startMs;
          const update = () => {
            const now = Date.now();
            const remaining = Math.max(0, endMs - now);
            const progress = total > 0 ? remaining / total : 0;
            setEpochProgress(progress);
            if (remaining === 0) {
              loadEpoch();
            }
          };
          update();
          clearInterval(interval);
          interval = setInterval(update, 1000);
        }
      } catch (e) {
        // ignore epoch errors in header
      }
    };
    if (isAuthenticated) {
      loadEpoch();
    }
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const getHeaderButtonLabel = () => {
    if (!isAuthenticated) return 'Login';
    const needsReconnect = (MiningSystemService as any).needsReconnection ? (MiningSystemService as any).needsReconnection() : false;
    const isConnected = (MiningSystemService as any).getMiningRates ? (MiningSystemService as any).getMiningRates().boosters.connect.connected : false;
    if (!isConnected || needsReconnect) return 'Connect';
    return `Epoch ${epochNumber ?? '-'}`;
  };

  const authOptions = [
    {
      id: 'vespr',
      name: 'Vespr',
      icon: '🔷',
      color: '#06B6D4',
      description: 'Connect with Vespr wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'begin',
      name: 'Begin',
      icon: '🌅',
      color: '#F59E0B',
      description: 'Connect with Begin wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'eternl',
      name: 'Eternl',
      icon: '♾️',
      color: '#10B981',
      description: 'Connect with Eternl wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'lace',
      name: 'Lace',
      icon: '🎀',
      color: '#EC4899',
      description: 'Connect with Lace wallet',
      isAvailable: true,
      type: 'wallet'
    }
  ];

  const handleAuthSelect = async (optionId: string) => {
    setShowWalletModal(false);
    
    try {
      // Import AuthenticationService dynamically to avoid circular dependencies
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      
      const selectedOption = authOptions.find(opt => opt.id === optionId);
      if (!selectedOption) return;

      if (selectedOption.type === 'wallet') {
        if (Platform.OS === 'web') {
          // Web: connect via CIP-30
        const result = await authService.connectWallet(optionId);
        if (result.success) {
          if (result.requiresAccountCreation) {
            Alert.alert(
              'Create Account',
              `Wallet connected successfully! Please create an account to continue.`,
              [
                { text: 'Cancel', style: 'cancel' },
                  { text: 'Create Account', onPress: () => console.log('Navigate to account creation') }
              ]
            );
          } else {
            Alert.alert('Success', 'Wallet connected successfully!');
            onLoginPress();
          }
        } else {
          Alert.alert('Connection Failed', result.message);
          }
        } else {
          // Mobile: attempt deep link into wallet app, fallback to manual address entry
          const deepLinks: Record<string, string> = {
            nami: 'nami://',
            eternl: 'eternl://',
            lace: 'lace://',
            vespr: 'vespr://',
            begin: 'begin://',
          };
          const target = deepLinks[optionId] || '';
          let opened = false;
          try {
            if (target) {
              const canOpen = await Linking.canOpenURL(target);
              if (canOpen) {
                await Linking.openURL(target);
                opened = true;
              }
            }
          } catch {}

          if (!opened) {
            setShowWalletModal(true);
            setShowWalletAddressForm(true);
          }
        }
      }
    } catch (error) {
      console.error('Authentication error:', error);
      Alert.alert('Error', 'Authentication failed. Please try again.');
    }
  };

  const handleMobileWalletSignIn = async () => {
    try {
      if (!walletAddress || walletAddress.length < 10) {
        Alert.alert('Invalid Address', 'Please enter a valid Cardano wallet address.');
        return;
      }
      setWalletConnecting(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.signInWithWallet(walletAddress.trim());
      if (result.success) {
        setShowWalletAddressForm(false);
        setShowWalletModal(false);
        setWalletAddress('');
        Alert.alert('Success', 'Wallet added and you are signed in.');
        onLoginPress();
      } else {
        Alert.alert('Error', result.message || 'Failed to sign in with wallet');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to sign in with wallet');
    } finally {
      setWalletConnecting(false);
    }
  };

  const handleEmailSignIn = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.signInWithEmail(email.trim(), password);
      if (result.success) {
        setShowEmailForm(false);
        setShowWalletModal(false);
        setEmail('');
        setPassword('');
        Alert.alert('Success', 'Signed in successfully!');
        onLoginPress();
      } else {
        Alert.alert('Sign In Failed', result.message);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to sign in. Please try again.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleSendVerification = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      // Begin email sign-up flow (send code)
      const signUpResult = await authService.signUpWithEmail({ method: 'email', email: email.trim(), password, username: email.trim() });
      if (signUpResult.success && signUpResult.verificationId) {
        setShowVerify(true);
      } else {
        Alert.alert('Error', signUpResult.message || 'Failed to send verification code');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to start verification.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      // Complete sign-up after verifying code
      const result = await authService.verifyEmailAndCompleteSignUp(
        // Using verificationId from signUpWithEmail requires storing it; for now, reuse EmailVerificationService internally
        // If authService expects verificationId, adjust to persist and pass it here.
        // Placeholder: using code directly handled by service implementation
        // @ts-ignore
        undefined,
        verifyCode.trim(),
        email.trim(),
        password,
        email.trim()
      );
      if (result.success) {
        setShowVerify(false);
        Alert.alert('Verified', 'Email verified. You can now sign in.');
      } else {
        Alert.alert('Error', result.message || 'Verification failed');
      }
    } catch (e) {
      Alert.alert('Error', 'Verification failed.');
    } finally {
      setEmailLoading(false);
    }
  };

  const renderAuthOption = (option: any) => (
    <TouchableOpacity
      key={option.id}
      style={[
        styles.authOption,
        { 
          backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
          borderColor: theme === 'dark' ? '#374151' : '#E5E7EB'
        }
      ]}
      onPress={() => handleAuthSelect(option.id)}
      disabled={!option.isAvailable}
    >
      <View style={styles.authIconContainer}>
        <Text style={styles.authIcon}>{option.icon}</Text>
      </View>
      <View style={styles.authInfo}>
        <Text style={[
          styles.authName,
          { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
        ]}>
          {option.name}
        </Text>
        <Text style={[
          styles.authDescription,
          { color: theme === 'dark' ? '#9CA3AF' : '#6B7280' }
        ]}>
          {option.description}
        </Text>
      </View>
      <Ionicons 
        name="chevron-forward" 
        size={20} 
        color={theme === 'dark' ? '#9CA3AF' : '#6B7280'} 
      />
    </TouchableOpacity>
  );

  return (
    <>
      <View style={[
        styles.container,
        { backgroundColor: theme === 'dark' ? '#111827' : '#F9FAFB' }
      ]}>
        <View style={styles.leftSection}>
          {/* Price Toggle */}
          <TouchableOpacity 
            style={styles.priceContainer}
            onPress={togglePriceType}
          >
          <Text style={[
              styles.priceText,
            { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
          ]}>
              {priceType}: {getCurrentPrice()}
          </Text>
            <Ionicons 
              name="swap-horizontal" 
              size={16} 
              color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} 
            />
          </TouchableOpacity>
        </View>

        <View style={styles.rightSection}>
          {/* Language Selector */}
          <View style={styles.languageContainer}>
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={handleLanguageChange}
            />
          </View>

          {/* Theme Toggle */}
          <BlurView 
            intensity={theme === 'dark' ? 30 : 25} 
            tint={theme === 'dark' ? 'dark' : 'light'} 
            style={styles.blurBadge}
          >
            <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme}>
              <Ionicons 
                name={theme === 'dark' ? 'sunny' : 'moon'} 
                size={18} 
                color={theme === 'dark' ? '#F59E0B' : '#6B7280'} 
              />
            </TouchableOpacity>
          </BlurView>

          {/* User CO Balance */}
          {isAuthenticated && (
            <View style={styles.coBalanceContainer}>
              <Text style={[
                styles.coBalanceText,
                { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
              ]}>
                {userCOBalance.toFixed(2)} CO
              </Text>
            </View>
          )}

          {/* Info Button */}
          <TouchableOpacity 
            style={styles.infoButton}
            onPress={handleInfoPress}
          >
            <Ionicons 
              name="information-circle-outline" 
              size={20} 
              color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} 
            />
          </TouchableOpacity>

          {/* Login/Connect/Epoch Button */}
          <TouchableOpacity
            style={[
              styles.loginButton,
              { 
                backgroundColor: isAuthenticated ? '#10B981' : '#3B82F6',
                borderColor: isAuthenticated ? '#059669' : '#2563EB'
              }
            ]}
            onPress={handleLoginPress}
          >
            <Ionicons 
              name={!isAuthenticated ? 'log-in' : getHeaderButtonLabel().startsWith('Connect') ? 'link' : 'time-outline'} 
              size={18} 
              color="#FFFFFF" 
            />
            <View style={{ marginLeft: 6 }}>
            <Text style={styles.loginButtonText}>
                {getHeaderButtonLabel()}
            </Text>
              {isAuthenticated && getHeaderButtonLabel().startsWith('Epoch') && (
                <View style={styles.progressBarTrack}>
                  <View style={[styles.progressBarFill, { width: `${Math.round((1 - epochProgress) * 100)}%` }]} />
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Wallet Selection Modal */}
      <Modal
        visible={showWalletModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowWalletModal(false)}
      >
        <View style={styles.modalOverlay}>
        <View style={[
            styles.centeredModal,
            { backgroundColor: theme === 'dark' ? '#111827' : '#FFFFFF' }
        ]}>
          <View style={styles.modalHeader}>
            <Text style={[
              styles.modalTitle,
              { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
            ]}>
              Sign In
            </Text>
              <TouchableOpacity 
                onPress={() => setShowWalletModal(false)} 
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
          </View>

            <>
            <Text style={[
                styles.legalText,
                { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
            ]}>
                By logging in with one of the following wallet options, you're agreeing to the <Text style={styles.linkText} onPress={() => (require('react-native').Linking.openURL('https://cardano-online.com/terms'))}>Terms and Conditions</Text> and <Text style={styles.linkText} onPress={() => (require('react-native').Linking.openURL('https://cardano-online.com/privacy'))}>Privacy Policy</Text>.
            </Text>
              <Text style={[styles.sectionLabel, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>Wallets</Text>
            <ScrollView style={styles.authList} showsVerticalScrollIndicator={false}>
                {authOptions.filter(o => o.type === 'wallet').map(renderAuthOption)}
            </ScrollView>
            </>

            {showWalletAddressForm && (
              <View style={styles.emailFormContainer}>
                <Text style={[styles.emailFormTitle, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>Add Wallet Address</Text>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Cardano Address</Text>
                  <View style={[styles.inputField, { flexDirection: 'row', alignItems: 'center' }] as any}>
                    <Text style={{ flex: 1, fontSize: 12, color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }}>{walletAddress || 'addr1...'}</Text>
                  </View>
                </View>
                <View style={styles.emailActions}>
                  <TouchableOpacity style={[styles.compactButton, styles.secondaryBtn]} onPress={() => { setShowWalletAddressForm(false); }} disabled={walletConnecting}>
                    <Text style={styles.secondaryBtnText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.compactButton, styles.primaryBtn]} onPress={handleMobileWalletSignIn} disabled={walletConnecting || !walletAddress}>
                    {walletConnecting ? <ActivityIndicator color="#FFFFFF" size={16} /> : <Text style={styles.primaryBtnText}>Continue</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Information Modal */}
      <Modal
        visible={showInfoModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowInfoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.infoModal,
            { backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF' }
          ]}>
            <View style={styles.infoModalHeader}>
              <Text style={[
                styles.infoModalTitle,
                { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
              ]}>
                How CO Mining Works
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowInfoModal(false)}
              >
                <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.infoModalContent}>
              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  🎯 What is CO Mining?
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  CO Mining is a reward system that allows you to earn CO tokens by being active on the platform. 
                  The more you engage, the more you earn!
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  ⚡ How to Start Mining
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  1. Connect your wallet to verify your identity{'\n'}
                  2. Click the "Start Mining" button{'\n'}
                  3. Stay active by clicking or walking{'\n'}
                  4. Watch your CO balance grow!
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  🚀 Boost Your Earnings
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • Connect multiple wallets for Circle of Trust bonus{'\n'}
                  • Maintain daily streaks for up to 100% bonus{'\n'}
                  • Hold bonds for additional multipliers{'\n'}
                  • Stay online for base rate bonuses
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  📊 Understanding Stats
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • On-chain stats show settled rewards only{'\n'}
                  • Online stats include all mining activity{'\n'}
                  • Top tokens show most distributed rewards{'\n'}
                  • All values are calculated in ADA equivalent
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  ⚠️ Important Notes
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • Mining rate is limited to 1 click per second{'\n'}
                  • Verification required for withdrawals{'\n'}
                  • Rewards are settled daily{'\n'}
                  • Anti-abuse measures are in place
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  leftSection: {
    flex: 1,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600',
  },
  coBalanceContainer: {
    backgroundColor: 'rgba(49, 84, 165, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(49, 84, 165, 0.2)',
  },
  coBalanceText: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageContainer: {
    // Language selector styles are handled by the component itself
  },
  blurBadge: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  themeToggle: {
    padding: 8,
    borderRadius: 20,
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  progressBarTrack: {
    marginTop: 2,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    width: 80,
  },
  progressBarFill: {
    height: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  modalContainer: {
    flex: 1,
  },
  centeredModal: {
    width: '90%',
    maxWidth: 420,
    borderRadius: 16,
    paddingVertical: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 32,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  legalText: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  linkText: {
    color: '#3154A5',
    textDecorationLine: 'underline',
  },
  modalDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  oauthRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  oauthButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  oauthIcon: {
    fontSize: 16,
  },
  oauthLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  emailEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 12,
  },
  emailIcon: {
    fontSize: 18,
  },
  emailTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emailSubtitle: {
    fontSize: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  smallInfo: {
    fontSize: 12,
    marginTop: 4,
  },
  passwordHint: {
    fontWeight: '600',
  },
  authList: {
    flex: 1,
  },
  authOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  authIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  authIcon: {
    fontSize: 18,
  },
  authInfo: {
    flex: 1,
  },
  authName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  authDescription: {
    fontSize: 12,
  },
  emailFormContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  emailFormTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  inputField: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
  },
  emailActions: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  compactButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryBtn: {
    backgroundColor: '#3154A5',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  secondaryBtnText: {
    color: '#1F2937',
    fontWeight: '600',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoModal: {
    margin: 20,
    borderRadius: 16,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  infoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  infoModalContent: {
    flex: 1,
    padding: 20,
  },
  infoSection: {
    marginBottom: 24,
  },
  infoSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default HomeHeader;

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
  Alert,
  TextInput,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import BlockfrostService from '../services/BlockfrostService';
import MiningSystemService from '../services/MiningSystemService';
import { useAuth } from '../context/AWSAuthContext';
import LanguageSelector from './LanguageSelector';

interface HomeHeaderProps {
  onLoginPress: () => void;
  isAuthenticated: boolean;
  userDisplayName?: string;
  userCOBalance?: number;
  onInfoPress: () => void;
}

interface WalletOption {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  isAvailable: boolean;
}

const HomeHeader: React.FC<HomeHeaderProps> = ({
  onLoginPress,
  isAuthenticated,
  userDisplayName,
  userCOBalance = 0,
  onInfoPress
}) => {
  const { theme, setTheme } = useTheme();
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [epochProgress, setEpochProgress] = useState<number>(0);
  const [showWalletAddressForm, setShowWalletAddressForm] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [walletConnecting, setWalletConnecting] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('EN');
  const [showWalletModal, setShowWalletModal] = useState(false);
  // Wallet-only login
  // Email/OAuth removed: wallet-only
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [priceType, setPriceType] = useState<'GBP' | 'ADA'>('GBP');

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'bright' : 'dark';
    setTheme(next);
  };

  const handleLanguageChange = (languageCode: string) => {
    setSelectedLanguage(languageCode);
    // TODO: Implement language change logic
    console.log('Language changed to:', languageCode);
  };

  const togglePriceType = () => {
    setPriceType(prev => prev === 'GBP' ? 'ADA' : 'GBP');
  };

  const getCurrentPrice = () => {
    // Mock prices - in production, these would come from an API
    return priceType === 'GBP' ? '£0.35' : '₳0.45';
  };

  const handleInfoPress = () => {
    setShowInfoModal(true);
  };

  const handleLoginPress = () => {
    if (isAuthenticated) {
      // If already authenticated, show user menu or sign out
      onLoginPress();
    } else {
      // Show wallet selection modal
      setShowWalletModal(true);
    }
  };

  useEffect(() => {
    let interval: any;
    const loadEpoch = async () => {
      try {
        const bf = (BlockfrostService as any).getInstance ? (BlockfrostService as any).getInstance() : new (BlockfrostService as any)();
        const latest = await bf.getLatestEpoch();
        if (latest) {
          setEpochNumber(latest.epoch);
          const startMs = latest.start_time * 1000;
          const endMs = latest.end_time * 1000;
          const total = endMs - startMs;
          const update = () => {
            const now = Date.now();
            const remaining = Math.max(0, endMs - now);
            const progress = total > 0 ? remaining / total : 0;
            setEpochProgress(progress);
            if (remaining === 0) {
              loadEpoch();
            }
          };
          update();
          clearInterval(interval);
          interval = setInterval(update, 1000);
        }
      } catch (e) {
        // ignore epoch errors in header
      }
    };
    if (isAuthenticated) {
      loadEpoch();
    }
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const getHeaderButtonLabel = () => {
    if (!isAuthenticated) return 'Login';
    const needsReconnect = (MiningSystemService as any).needsReconnection ? (MiningSystemService as any).needsReconnection() : false;
    const isConnected = (MiningSystemService as any).getMiningRates ? (MiningSystemService as any).getMiningRates().boosters.connect.connected : false;
    if (!isConnected || needsReconnect) return 'Connect';
    return `Epoch ${epochNumber ?? '-'}`;
  };

  const authOptions = [
    {
      id: 'vespr',
      name: 'Vespr',
      icon: '🔷',
      color: '#06B6D4',
      description: 'Connect with Vespr wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'begin',
      name: 'Begin',
      icon: '🌅',
      color: '#F59E0B',
      description: 'Connect with Begin wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'eternl',
      name: 'Eternl',
      icon: '♾️',
      color: '#10B981',
      description: 'Connect with Eternl wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'lace',
      name: 'Lace',
      icon: '🎀',
      color: '#EC4899',
      description: 'Connect with Lace wallet',
      isAvailable: true,
      type: 'wallet'
    }
  ];

  const handleAuthSelect = async (optionId: string) => {
    setShowWalletModal(false);
    
    try {
      // Import AuthenticationService dynamically to avoid circular dependencies
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      
      const selectedOption = authOptions.find(opt => opt.id === optionId);
      if (!selectedOption) return;

      if (selectedOption.type === 'wallet') {
        if (Platform.OS === 'web') {
          // Web: connect via CIP-30
        const result = await authService.connectWallet(optionId);
        if (result.success) {
          if (result.requiresAccountCreation) {
            Alert.alert(
              'Create Account',
              `Wallet connected successfully! Please create an account to continue.`,
              [
                { text: 'Cancel', style: 'cancel' },
                  { text: 'Create Account', onPress: () => console.log('Navigate to account creation') }
              ]
            );
          } else {
            Alert.alert('Success', 'Wallet connected successfully!');
            onLoginPress();
          }
        } else {
          Alert.alert('Connection Failed', result.message);
          }
        } else {
          // Mobile: attempt deep link into wallet app, fallback to manual address entry
          const deepLinks: Record<string, string> = {
            nami: 'nami://',
            eternl: 'eternl://',
            lace: 'lace://',
            vespr: 'vespr://',
            begin: 'begin://',
          };
          const target = deepLinks[optionId] || '';
          let opened = false;
          try {
            if (target) {
              const canOpen = await Linking.canOpenURL(target);
              if (canOpen) {
                await Linking.openURL(target);
                opened = true;
              }
            }
          } catch {}

          if (!opened) {
            setShowWalletModal(true);
            setShowWalletAddressForm(true);
          }
        }
      }
    } catch (error) {
      console.error('Authentication error:', error);
      Alert.alert('Error', 'Authentication failed. Please try again.');
    }
  };

  const handleMobileWalletSignIn = async () => {
    try {
      if (!walletAddress || walletAddress.length < 10) {
        Alert.alert('Invalid Address', 'Please enter a valid Cardano wallet address.');
        return;
      }
      setWalletConnecting(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.signInWithWallet(walletAddress.trim());
      if (result.success) {
        setShowWalletAddressForm(false);
        setShowWalletModal(false);
        setWalletAddress('');
        Alert.alert('Success', 'Wallet added and you are signed in.');
        onLoginPress();
      } else {
        Alert.alert('Error', result.message || 'Failed to sign in with wallet');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to sign in with wallet');
    } finally {
      setWalletConnecting(false);
    }
  };

  const handleEmailSignIn = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.signInWithEmail(email.trim(), password);
      if (result.success) {
        setShowEmailForm(false);
        setShowWalletModal(false);
        setEmail('');
        setPassword('');
        Alert.alert('Success', 'Signed in successfully!');
        onLoginPress();
      } else {
        Alert.alert('Sign In Failed', result.message);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to sign in. Please try again.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleSendVerification = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      // Begin email sign-up flow (send code)
      const signUpResult = await authService.signUpWithEmail({ method: 'email', email: email.trim(), password, username: email.trim() });
      if (signUpResult.success && signUpResult.verificationId) {
        setShowVerify(true);
      } else {
        Alert.alert('Error', signUpResult.message || 'Failed to send verification code');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to start verification.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      // Complete sign-up after verifying code
      const result = await authService.verifyEmailAndCompleteSignUp(
        // Using verificationId from signUpWithEmail requires storing it; for now, reuse EmailVerificationService internally
        // If authService expects verificationId, adjust to persist and pass it here.
        // Placeholder: using code directly handled by service implementation
        // @ts-ignore
        undefined,
        verifyCode.trim(),
        email.trim(),
        password,
        email.trim()
      );
      if (result.success) {
        setShowVerify(false);
        Alert.alert('Verified', 'Email verified. You can now sign in.');
      } else {
        Alert.alert('Error', result.message || 'Verification failed');
      }
    } catch (e) {
      Alert.alert('Error', 'Verification failed.');
    } finally {
      setEmailLoading(false);
    }
  };

  const renderAuthOption = (option: any) => (
    <TouchableOpacity
      key={option.id}
      style={[
        styles.authOption,
        { 
          backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
          borderColor: theme === 'dark' ? '#374151' : '#E5E7EB'
        }
      ]}
      onPress={() => handleAuthSelect(option.id)}
      disabled={!option.isAvailable}
    >
      <View style={styles.authIconContainer}>
        <Text style={styles.authIcon}>{option.icon}</Text>
      </View>
      <View style={styles.authInfo}>
        <Text style={[
          styles.authName,
          { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
        ]}>
          {option.name}
        </Text>
        <Text style={[
          styles.authDescription,
          { color: theme === 'dark' ? '#9CA3AF' : '#6B7280' }
        ]}>
          {option.description}
        </Text>
      </View>
      <Ionicons 
        name="chevron-forward" 
        size={20} 
        color={theme === 'dark' ? '#9CA3AF' : '#6B7280'} 
      />
    </TouchableOpacity>
  );

  return (
    <>
      <View style={[
        styles.container,
        { backgroundColor: theme === 'dark' ? '#111827' : '#F9FAFB' }
      ]}>
        <View style={styles.leftSection}>
          {/* Price Toggle */}
          <TouchableOpacity 
            style={styles.priceContainer}
            onPress={togglePriceType}
          >
          <Text style={[
              styles.priceText,
            { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
          ]}>
              {priceType}: {getCurrentPrice()}
          </Text>
            <Ionicons 
              name="swap-horizontal" 
              size={16} 
              color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} 
            />
          </TouchableOpacity>
        </View>

        <View style={styles.rightSection}>
          {/* Language Selector */}
          <View style={styles.languageContainer}>
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={handleLanguageChange}
            />
          </View>

          {/* Theme Toggle */}
          <BlurView 
            intensity={theme === 'dark' ? 30 : 25} 
            tint={theme === 'dark' ? 'dark' : 'light'} 
            style={styles.blurBadge}
          >
            <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme}>
              <Ionicons 
                name={theme === 'dark' ? 'sunny' : 'moon'} 
                size={18} 
                color={theme === 'dark' ? '#F59E0B' : '#6B7280'} 
              />
            </TouchableOpacity>
          </BlurView>

          {/* User CO Balance */}
          {isAuthenticated && (
            <View style={styles.coBalanceContainer}>
              <Text style={[
                styles.coBalanceText,
                { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
              ]}>
                {userCOBalance.toFixed(2)} CO
              </Text>
            </View>
          )}

          {/* Info Button */}
          <TouchableOpacity 
            style={styles.infoButton}
            onPress={handleInfoPress}
          >
            <Ionicons 
              name="information-circle-outline" 
              size={20} 
              color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} 
            />
          </TouchableOpacity>

          {/* Login/Connect/Epoch Button */}
          <TouchableOpacity
            style={[
              styles.loginButton,
              { 
                backgroundColor: isAuthenticated ? '#10B981' : '#3B82F6',
                borderColor: isAuthenticated ? '#059669' : '#2563EB'
              }
            ]}
            onPress={handleLoginPress}
          >
            <Ionicons 
              name={!isAuthenticated ? 'log-in' : getHeaderButtonLabel().startsWith('Connect') ? 'link' : 'time-outline'} 
              size={18} 
              color="#FFFFFF" 
            />
            <View style={{ marginLeft: 6 }}>
            <Text style={styles.loginButtonText}>
                {getHeaderButtonLabel()}
            </Text>
              {isAuthenticated && getHeaderButtonLabel().startsWith('Epoch') && (
                <View style={styles.progressBarTrack}>
                  <View style={[styles.progressBarFill, { width: `${Math.round((1 - epochProgress) * 100)}%` }]} />
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Wallet Selection Modal */}
      <Modal
        visible={showWalletModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowWalletModal(false)}
      >
        <View style={styles.modalOverlay}>
        <View style={[
            styles.centeredModal,
            { backgroundColor: theme === 'dark' ? '#111827' : '#FFFFFF' }
        ]}>
          <View style={styles.modalHeader}>
            <Text style={[
              styles.modalTitle,
              { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
            ]}>
              Sign In
            </Text>
              <TouchableOpacity 
                onPress={() => setShowWalletModal(false)} 
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
          </View>

            <>
            <Text style={[
                styles.legalText,
                { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
            ]}>
                By logging in with one of the following wallet options, you're agreeing to the <Text style={styles.linkText} onPress={() => (require('react-native').Linking.openURL('https://cardano-online.com/terms'))}>Terms and Conditions</Text> and <Text style={styles.linkText} onPress={() => (require('react-native').Linking.openURL('https://cardano-online.com/privacy'))}>Privacy Policy</Text>.
            </Text>
              <Text style={[styles.sectionLabel, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>Wallets</Text>
            <ScrollView style={styles.authList} showsVerticalScrollIndicator={false}>
                {authOptions.filter(o => o.type === 'wallet').map(renderAuthOption)}
            </ScrollView>
            </>

            {showWalletAddressForm && (
              <View style={styles.emailFormContainer}>
                <Text style={[styles.emailFormTitle, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>Add Wallet Address</Text>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Cardano Address</Text>
                  <View style={[styles.inputField, { flexDirection: 'row', alignItems: 'center' }] as any}>
                    <Text style={{ flex: 1, fontSize: 12, color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }}>{walletAddress || 'addr1...'}</Text>
                  </View>
                </View>
                <View style={styles.emailActions}>
                  <TouchableOpacity style={[styles.compactButton, styles.secondaryBtn]} onPress={() => { setShowWalletAddressForm(false); }} disabled={walletConnecting}>
                    <Text style={styles.secondaryBtnText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.compactButton, styles.primaryBtn]} onPress={handleMobileWalletSignIn} disabled={walletConnecting || !walletAddress}>
                    {walletConnecting ? <ActivityIndicator color="#FFFFFF" size={16} /> : <Text style={styles.primaryBtnText}>Continue</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Information Modal */}
      <Modal
        visible={showInfoModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowInfoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.infoModal,
            { backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF' }
          ]}>
            <View style={styles.infoModalHeader}>
              <Text style={[
                styles.infoModalTitle,
                { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
              ]}>
                How CO Mining Works
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowInfoModal(false)}
              >
                <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.infoModalContent}>
              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  🎯 What is CO Mining?
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  CO Mining is a reward system that allows you to earn CO tokens by being active on the platform. 
                  The more you engage, the more you earn!
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  ⚡ How to Start Mining
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  1. Connect your wallet to verify your identity{'\n'}
                  2. Click the "Start Mining" button{'\n'}
                  3. Stay active by clicking or walking{'\n'}
                  4. Watch your CO balance grow!
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  🚀 Boost Your Earnings
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • Connect multiple wallets for Circle of Trust bonus{'\n'}
                  • Maintain daily streaks for up to 100% bonus{'\n'}
                  • Hold bonds for additional multipliers{'\n'}
                  • Stay online for base rate bonuses
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  📊 Understanding Stats
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • On-chain stats show settled rewards only{'\n'}
                  • Online stats include all mining activity{'\n'}
                  • Top tokens show most distributed rewards{'\n'}
                  • All values are calculated in ADA equivalent
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  ⚠️ Important Notes
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • Mining rate is limited to 1 click per second{'\n'}
                  • Verification required for withdrawals{'\n'}
                  • Rewards are settled daily{'\n'}
                  • Anti-abuse measures are in place
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  leftSection: {
    flex: 1,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600',
  },
  coBalanceContainer: {
    backgroundColor: 'rgba(49, 84, 165, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(49, 84, 165, 0.2)',
  },
  coBalanceText: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageContainer: {
    // Language selector styles are handled by the component itself
  },
  blurBadge: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  themeToggle: {
    padding: 8,
    borderRadius: 20,
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  progressBarTrack: {
    marginTop: 2,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    width: 80,
  },
  progressBarFill: {
    height: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  modalContainer: {
    flex: 1,
  },
  centeredModal: {
    width: '90%',
    maxWidth: 420,
    borderRadius: 16,
    paddingVertical: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 32,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  legalText: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  linkText: {
    color: '#3154A5',
    textDecorationLine: 'underline',
  },
  modalDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  oauthRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  oauthButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  oauthIcon: {
    fontSize: 16,
  },
  oauthLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  emailEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 12,
  },
  emailIcon: {
    fontSize: 18,
  },
  emailTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emailSubtitle: {
    fontSize: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  smallInfo: {
    fontSize: 12,
    marginTop: 4,
  },
  passwordHint: {
    fontWeight: '600',
  },
  authList: {
    flex: 1,
  },
  authOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  authIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  authIcon: {
    fontSize: 18,
  },
  authInfo: {
    flex: 1,
  },
  authName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  authDescription: {
    fontSize: 12,
  },
  emailFormContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  emailFormTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  inputField: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
  },
  emailActions: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  compactButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryBtn: {
    backgroundColor: '#3154A5',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  secondaryBtnText: {
    color: '#1F2937',
    fontWeight: '600',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoModal: {
    margin: 20,
    borderRadius: 16,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  infoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  infoModalContent: {
    flex: 1,
    padding: 20,
  },
  infoSection: {
    marginBottom: 24,
  },
  infoSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default HomeHeader;

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
  Alert,
  TextInput,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import BlockfrostService from '../services/BlockfrostService';
import MiningSystemService from '../services/MiningSystemService';
import { useAuth } from '../context/AWSAuthContext';
import LanguageSelector from './LanguageSelector';

interface HomeHeaderProps {
  onLoginPress: () => void;
  isAuthenticated: boolean;
  userDisplayName?: string;
  userCOBalance?: number;
  onInfoPress: () => void;
}

interface WalletOption {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  isAvailable: boolean;
}

const HomeHeader: React.FC<HomeHeaderProps> = ({
  onLoginPress,
  isAuthenticated,
  userDisplayName,
  userCOBalance = 0,
  onInfoPress
}) => {
  const { theme, setTheme } = useTheme();
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [epochProgress, setEpochProgress] = useState<number>(0);
  const [showWalletAddressForm, setShowWalletAddressForm] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [walletConnecting, setWalletConnecting] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('EN');
  const [showWalletModal, setShowWalletModal] = useState(false);
  // Wallet-only login
  // Email/OAuth removed: wallet-only
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [priceType, setPriceType] = useState<'GBP' | 'ADA'>('GBP');

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'bright' : 'dark';
    setTheme(next);
  };

  const handleLanguageChange = (languageCode: string) => {
    setSelectedLanguage(languageCode);
    // TODO: Implement language change logic
    console.log('Language changed to:', languageCode);
  };

  const togglePriceType = () => {
    setPriceType(prev => prev === 'GBP' ? 'ADA' : 'GBP');
  };

  const getCurrentPrice = () => {
    // Mock prices - in production, these would come from an API
    return priceType === 'GBP' ? '£0.35' : '₳0.45';
  };

  const handleInfoPress = () => {
    setShowInfoModal(true);
  };

  const handleLoginPress = () => {
    if (isAuthenticated) {
      // If already authenticated, show user menu or sign out
      onLoginPress();
    } else {
      // Show wallet selection modal
      setShowWalletModal(true);
    }
  };

  useEffect(() => {
    let interval: any;
    const loadEpoch = async () => {
      try {
        const bf = (BlockfrostService as any).getInstance ? (BlockfrostService as any).getInstance() : new (BlockfrostService as any)();
        const latest = await bf.getLatestEpoch();
        if (latest) {
          setEpochNumber(latest.epoch);
          const startMs = latest.start_time * 1000;
          const endMs = latest.end_time * 1000;
          const total = endMs - startMs;
          const update = () => {
            const now = Date.now();
            const remaining = Math.max(0, endMs - now);
            const progress = total > 0 ? remaining / total : 0;
            setEpochProgress(progress);
            if (remaining === 0) {
              loadEpoch();
            }
          };
          update();
          clearInterval(interval);
          interval = setInterval(update, 1000);
        }
      } catch (e) {
        // ignore epoch errors in header
      }
    };
    if (isAuthenticated) {
      loadEpoch();
    }
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const getHeaderButtonLabel = () => {
    if (!isAuthenticated) return 'Login';
    const needsReconnect = (MiningSystemService as any).needsReconnection ? (MiningSystemService as any).needsReconnection() : false;
    const isConnected = (MiningSystemService as any).getMiningRates ? (MiningSystemService as any).getMiningRates().boosters.connect.connected : false;
    if (!isConnected || needsReconnect) return 'Connect';
    return `Epoch ${epochNumber ?? '-'}`;
  };

  const authOptions = [
    {
      id: 'vespr',
      name: 'Vespr',
      icon: '🔷',
      color: '#06B6D4',
      description: 'Connect with Vespr wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'begin',
      name: 'Begin',
      icon: '🌅',
      color: '#F59E0B',
      description: 'Connect with Begin wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'eternl',
      name: 'Eternl',
      icon: '♾️',
      color: '#10B981',
      description: 'Connect with Eternl wallet',
      isAvailable: true,
      type: 'wallet'
    },
    {
      id: 'lace',
      name: 'Lace',
      icon: '🎀',
      color: '#EC4899',
      description: 'Connect with Lace wallet',
      isAvailable: true,
      type: 'wallet'
    }
  ];

  const handleAuthSelect = async (optionId: string) => {
    setShowWalletModal(false);
    
    try {
      // Import AuthenticationService dynamically to avoid circular dependencies
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      
      const selectedOption = authOptions.find(opt => opt.id === optionId);
      if (!selectedOption) return;

      if (selectedOption.type === 'wallet') {
        if (Platform.OS === 'web') {
          // Web: connect via CIP-30
        const result = await authService.connectWallet(optionId);
        if (result.success) {
          if (result.requiresAccountCreation) {
            Alert.alert(
              'Create Account',
              `Wallet connected successfully! Please create an account to continue.`,
              [
                { text: 'Cancel', style: 'cancel' },
                  { text: 'Create Account', onPress: () => console.log('Navigate to account creation') }
              ]
            );
          } else {
            Alert.alert('Success', 'Wallet connected successfully!');
            onLoginPress();
          }
        } else {
          Alert.alert('Connection Failed', result.message);
          }
        } else {
          // Mobile: attempt deep link into wallet app, fallback to manual address entry
          const deepLinks: Record<string, string> = {
            nami: 'nami://',
            eternl: 'eternl://',
            lace: 'lace://',
            vespr: 'vespr://',
            begin: 'begin://',
          };
          const target = deepLinks[optionId] || '';
          let opened = false;
          try {
            if (target) {
              const canOpen = await Linking.canOpenURL(target);
              if (canOpen) {
                await Linking.openURL(target);
                opened = true;
              }
            }
          } catch {}

          if (!opened) {
            setShowWalletModal(true);
            setShowWalletAddressForm(true);
          }
        }
      }
    } catch (error) {
      console.error('Authentication error:', error);
      Alert.alert('Error', 'Authentication failed. Please try again.');
    }
  };

  const handleMobileWalletSignIn = async () => {
    try {
      if (!walletAddress || walletAddress.length < 10) {
        Alert.alert('Invalid Address', 'Please enter a valid Cardano wallet address.');
        return;
      }
      setWalletConnecting(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.signInWithWallet(walletAddress.trim());
      if (result.success) {
        setShowWalletAddressForm(false);
        setShowWalletModal(false);
        setWalletAddress('');
        Alert.alert('Success', 'Wallet added and you are signed in.');
        onLoginPress();
      } else {
        Alert.alert('Error', result.message || 'Failed to sign in with wallet');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to sign in with wallet');
    } finally {
      setWalletConnecting(false);
    }
  };

  const handleEmailSignIn = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      const result = await authService.signInWithEmail(email.trim(), password);
      if (result.success) {
        setShowEmailForm(false);
        setShowWalletModal(false);
        setEmail('');
        setPassword('');
        Alert.alert('Success', 'Signed in successfully!');
        onLoginPress();
      } else {
        Alert.alert('Sign In Failed', result.message);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to sign in. Please try again.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleSendVerification = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      // Begin email sign-up flow (send code)
      const signUpResult = await authService.signUpWithEmail({ method: 'email', email: email.trim(), password, username: email.trim() });
      if (signUpResult.success && signUpResult.verificationId) {
        setShowVerify(true);
      } else {
        Alert.alert('Error', signUpResult.message || 'Failed to send verification code');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to start verification.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    try {
      setEmailLoading(true);
      const AuthenticationService = require('../services/AuthenticationService').default;
      const authService = AuthenticationService.getInstance();
      // Complete sign-up after verifying code
      const result = await authService.verifyEmailAndCompleteSignUp(
        // Using verificationId from signUpWithEmail requires storing it; for now, reuse EmailVerificationService internally
        // If authService expects verificationId, adjust to persist and pass it here.
        // Placeholder: using code directly handled by service implementation
        // @ts-ignore
        undefined,
        verifyCode.trim(),
        email.trim(),
        password,
        email.trim()
      );
      if (result.success) {
        setShowVerify(false);
        Alert.alert('Verified', 'Email verified. You can now sign in.');
      } else {
        Alert.alert('Error', result.message || 'Verification failed');
      }
    } catch (e) {
      Alert.alert('Error', 'Verification failed.');
    } finally {
      setEmailLoading(false);
    }
  };

  const renderAuthOption = (option: any) => (
    <TouchableOpacity
      key={option.id}
      style={[
        styles.authOption,
        { 
          backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
          borderColor: theme === 'dark' ? '#374151' : '#E5E7EB'
        }
      ]}
      onPress={() => handleAuthSelect(option.id)}
      disabled={!option.isAvailable}
    >
      <View style={styles.authIconContainer}>
        <Text style={styles.authIcon}>{option.icon}</Text>
      </View>
      <View style={styles.authInfo}>
        <Text style={[
          styles.authName,
          { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
        ]}>
          {option.name}
        </Text>
        <Text style={[
          styles.authDescription,
          { color: theme === 'dark' ? '#9CA3AF' : '#6B7280' }
        ]}>
          {option.description}
        </Text>
      </View>
      <Ionicons 
        name="chevron-forward" 
        size={20} 
        color={theme === 'dark' ? '#9CA3AF' : '#6B7280'} 
      />
    </TouchableOpacity>
  );

  return (
    <>
      <View style={[
        styles.container,
        { backgroundColor: theme === 'dark' ? '#111827' : '#F9FAFB' }
      ]}>
        <View style={styles.leftSection}>
          {/* Price Toggle */}
          <TouchableOpacity 
            style={styles.priceContainer}
            onPress={togglePriceType}
          >
          <Text style={[
              styles.priceText,
            { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
          ]}>
              {priceType}: {getCurrentPrice()}
          </Text>
            <Ionicons 
              name="swap-horizontal" 
              size={16} 
              color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} 
            />
          </TouchableOpacity>
        </View>

        <View style={styles.rightSection}>
          {/* Language Selector */}
          <View style={styles.languageContainer}>
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={handleLanguageChange}
            />
          </View>

          {/* Theme Toggle */}
          <BlurView 
            intensity={theme === 'dark' ? 30 : 25} 
            tint={theme === 'dark' ? 'dark' : 'light'} 
            style={styles.blurBadge}
          >
            <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme}>
              <Ionicons 
                name={theme === 'dark' ? 'sunny' : 'moon'} 
                size={18} 
                color={theme === 'dark' ? '#F59E0B' : '#6B7280'} 
              />
            </TouchableOpacity>
          </BlurView>

          {/* User CO Balance */}
          {isAuthenticated && (
            <View style={styles.coBalanceContainer}>
              <Text style={[
                styles.coBalanceText,
                { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
              ]}>
                {userCOBalance.toFixed(2)} CO
              </Text>
            </View>
          )}

          {/* Info Button */}
          <TouchableOpacity 
            style={styles.infoButton}
            onPress={handleInfoPress}
          >
            <Ionicons 
              name="information-circle-outline" 
              size={20} 
              color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} 
            />
          </TouchableOpacity>

          {/* Login/Connect/Epoch Button */}
          <TouchableOpacity
            style={[
              styles.loginButton,
              { 
                backgroundColor: isAuthenticated ? '#10B981' : '#3B82F6',
                borderColor: isAuthenticated ? '#059669' : '#2563EB'
              }
            ]}
            onPress={handleLoginPress}
          >
            <Ionicons 
              name={!isAuthenticated ? 'log-in' : getHeaderButtonLabel().startsWith('Connect') ? 'link' : 'time-outline'} 
              size={18} 
              color="#FFFFFF" 
            />
            <View style={{ marginLeft: 6 }}>
            <Text style={styles.loginButtonText}>
                {getHeaderButtonLabel()}
            </Text>
              {isAuthenticated && getHeaderButtonLabel().startsWith('Epoch') && (
                <View style={styles.progressBarTrack}>
                  <View style={[styles.progressBarFill, { width: `${Math.round((1 - epochProgress) * 100)}%` }]} />
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Wallet Selection Modal */}
      <Modal
        visible={showWalletModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowWalletModal(false)}
      >
        <View style={styles.modalOverlay}>
        <View style={[
            styles.centeredModal,
            { backgroundColor: theme === 'dark' ? '#111827' : '#FFFFFF' }
        ]}>
          <View style={styles.modalHeader}>
            <Text style={[
              styles.modalTitle,
              { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
            ]}>
              Sign In
            </Text>
              <TouchableOpacity 
                onPress={() => setShowWalletModal(false)} 
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
          </View>

            <>
            <Text style={[
                styles.legalText,
                { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
            ]}>
                By logging in with one of the following wallet options, you're agreeing to the <Text style={styles.linkText} onPress={() => (require('react-native').Linking.openURL('https://cardano-online.com/terms'))}>Terms and Conditions</Text> and <Text style={styles.linkText} onPress={() => (require('react-native').Linking.openURL('https://cardano-online.com/privacy'))}>Privacy Policy</Text>.
            </Text>
              <Text style={[styles.sectionLabel, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>Wallets</Text>
            <ScrollView style={styles.authList} showsVerticalScrollIndicator={false}>
                {authOptions.filter(o => o.type === 'wallet').map(renderAuthOption)}
            </ScrollView>
            </>

            {showWalletAddressForm && (
              <View style={styles.emailFormContainer}>
                <Text style={[styles.emailFormTitle, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>Add Wallet Address</Text>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Cardano Address</Text>
                  <View style={[styles.inputField, { flexDirection: 'row', alignItems: 'center' }] as any}>
                    <Text style={{ flex: 1, fontSize: 12, color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }}>{walletAddress || 'addr1...'}</Text>
                  </View>
                </View>
                <View style={styles.emailActions}>
                  <TouchableOpacity style={[styles.compactButton, styles.secondaryBtn]} onPress={() => { setShowWalletAddressForm(false); }} disabled={walletConnecting}>
                    <Text style={styles.secondaryBtnText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.compactButton, styles.primaryBtn]} onPress={handleMobileWalletSignIn} disabled={walletConnecting || !walletAddress}>
                    {walletConnecting ? <ActivityIndicator color="#FFFFFF" size={16} /> : <Text style={styles.primaryBtnText}>Continue</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Information Modal */}
      <Modal
        visible={showInfoModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowInfoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.infoModal,
            { backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF' }
          ]}>
            <View style={styles.infoModalHeader}>
              <Text style={[
                styles.infoModalTitle,
                { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
              ]}>
                How CO Mining Works
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowInfoModal(false)}
              >
                <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.infoModalContent}>
              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  🎯 What is CO Mining?
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  CO Mining is a reward system that allows you to earn CO tokens by being active on the platform. 
                  The more you engage, the more you earn!
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  ⚡ How to Start Mining
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  1. Connect your wallet to verify your identity{'\n'}
                  2. Click the "Start Mining" button{'\n'}
                  3. Stay active by clicking or walking{'\n'}
                  4. Watch your CO balance grow!
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  🚀 Boost Your Earnings
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • Connect multiple wallets for Circle of Trust bonus{'\n'}
                  • Maintain daily streaks for up to 100% bonus{'\n'}
                  • Hold bonds for additional multipliers{'\n'}
                  • Stay online for base rate bonuses
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  📊 Understanding Stats
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • On-chain stats show settled rewards only{'\n'}
                  • Online stats include all mining activity{'\n'}
                  • Top tokens show most distributed rewards{'\n'}
                  • All values are calculated in ADA equivalent
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[
                  styles.infoSectionTitle,
                  { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
                ]}>
                  ⚠️ Important Notes
                </Text>
                <Text style={[
                  styles.infoText,
                  { color: theme === 'dark' ? '#D1D5DB' : '#6B7280' }
                ]}>
                  • Mining rate is limited to 1 click per second{'\n'}
                  • Verification required for withdrawals{'\n'}
                  • Rewards are settled daily{'\n'}
                  • Anti-abuse measures are in place
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  leftSection: {
    flex: 1,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600',
  },
  coBalanceContainer: {
    backgroundColor: 'rgba(49, 84, 165, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(49, 84, 165, 0.2)',
  },
  coBalanceText: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageContainer: {
    // Language selector styles are handled by the component itself
  },
  blurBadge: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  themeToggle: {
    padding: 8,
    borderRadius: 20,
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  progressBarTrack: {
    marginTop: 2,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    width: 80,
  },
  progressBarFill: {
    height: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  modalContainer: {
    flex: 1,
  },
  centeredModal: {
    width: '90%',
    maxWidth: 420,
    borderRadius: 16,
    paddingVertical: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 32,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  legalText: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  linkText: {
    color: '#3154A5',
    textDecorationLine: 'underline',
  },
  modalDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  oauthRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  oauthButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  oauthIcon: {
    fontSize: 16,
  },
  oauthLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  emailEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 12,
  },
  emailIcon: {
    fontSize: 18,
  },
  emailTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emailSubtitle: {
    fontSize: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  smallInfo: {
    fontSize: 12,
    marginTop: 4,
  },
  passwordHint: {
    fontWeight: '600',
  },
  authList: {
    flex: 1,
  },
  authOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  authIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  authIcon: {
    fontSize: 18,
  },
  authInfo: {
    flex: 1,
  },
  authName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  authDescription: {
    fontSize: 12,
  },
  emailFormContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  emailFormTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  inputField: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
  },
  emailActions: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  compactButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryBtn: {
    backgroundColor: '#3154A5',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  secondaryBtnText: {
    color: '#1F2937',
    fontWeight: '600',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoModal: {
    margin: 20,
    borderRadius: 16,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  infoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  infoModalContent: {
    flex: 1,
    padding: 20,
  },
  infoSection: {
    marginBottom: 24,
  },
  infoSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default HomeHeader;
