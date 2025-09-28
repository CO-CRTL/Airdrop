import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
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
  const [selectedLanguage, setSelectedLanguage] = useState('EN');
  const [showWalletModal, setShowWalletModal] = useState(false);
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

  const authOptions = [
    {
      id: 'email',
      name: 'Email & Password',
      icon: '📧',
      color: '#3B82F6',
      description: 'Sign up with email and get a secure wallet',
      isAvailable: true,
      type: 'email'
    },
    {
      id: 'google',
      name: 'Google',
      icon: '🔍',
      color: '#4285F4',
      description: 'Sign in with Google account',
      isAvailable: true,
      type: 'oauth'
    },
    {
      id: 'apple',
      name: 'Apple',
      icon: '🍎',
      color: '#000000',
      description: 'Sign in with Apple ID',
      isAvailable: true,
      type: 'oauth'
    },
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

      if (selectedOption.type === 'email') {
        // Navigate to email sign up screen
        Alert.alert(
          'Email Sign Up',
          'Redirecting to email sign up...',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Continue', 
              onPress: () => {
                // TODO: Navigate to email sign up screen
                console.log('Navigate to email sign up');
              }
            }
          ]
        );
      } else if (selectedOption.type === 'oauth') {
        // Handle OAuth sign in
        const result = await authService.signInWithOAuth(optionId as 'google' | 'apple');
        
        if (result.success) {
          Alert.alert('Success', 'Signed in successfully!');
          onLoginPress();
        } else {
          Alert.alert('Sign In Failed', result.message);
        }
      } else if (selectedOption.type === 'wallet') {
        // Handle wallet connection
        const result = await authService.connectWallet(optionId);
        
        if (result.success) {
          if (result.requiresAccountCreation) {
            // Show account creation modal
            Alert.alert(
              'Create Account',
              `Wallet connected successfully! Please create an account to continue.`,
              [
                { text: 'Cancel', style: 'cancel' },
                { 
                  text: 'Create Account', 
                  onPress: () => {
                    // TODO: Navigate to account creation screen
                    console.log('Navigate to account creation');
                  }
                }
              ]
            );
          } else {
            // User exists, they're now signed in
            Alert.alert('Success', 'Wallet connected successfully!');
            onLoginPress();
          }
        } else {
          Alert.alert('Connection Failed', result.message);
        }
      }
    } catch (error) {
      console.error('Authentication error:', error);
      Alert.alert('Error', 'Authentication failed. Please try again.');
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

          {/* Login Button */}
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
              name={isAuthenticated ? 'person' : 'log-in'} 
              size={18} 
              color="#FFFFFF" 
            />
            <Text style={styles.loginButtonText}>
              {isAuthenticated ? (userDisplayName || 'Account') : 'Login'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Wallet Selection Modal */}
      <Modal
        visible={showWalletModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowWalletModal(false)}
      >
        <View style={[
          styles.modalContainer,
          { backgroundColor: theme === 'dark' ? '#111827' : '#F9FAFB' }
        ]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity 
              onPress={() => setShowWalletModal(false)} 
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={theme === 'dark' ? '#FFFFFF' : '#1F2937'} />
            </TouchableOpacity>
            <Text style={[
              styles.modalTitle,
              { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }
            ]}>
              Sign In
            </Text>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.modalContent}>
            <Text style={[
              styles.modalDescription,
              { color: theme === 'dark' ? '#9CA3AF' : '#6B7280' }
            ]}>
              Choose how you'd like to sign in and access mining features.
            </Text>

            <ScrollView style={styles.authList} showsVerticalScrollIndicator={false}>
              {authOptions.map(renderAuthOption)}
            </ScrollView>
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
  modalContainer: {
    flex: 1,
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
  modalDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  authList: {
    flex: 1,
  },
  authOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  authIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  authIcon: {
    fontSize: 24,
  },
  authInfo: {
    flex: 1,
  },
  authName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  authDescription: {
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
