import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import ComprehensiveSettingsService, { UserSettings } from '../../services/ComprehensiveSettingsService';
import EnhancedAuthService from '../../services/EnhancedAuthService';
import TOTPSetup from '../TOTPSetup';

interface DangerZoneSectionProps {
  settings: UserSettings;
  onUpdate: () => void;
}

const DangerZoneSection: React.FC<DangerZoneSectionProps> = ({ settings, onUpdate }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [password, setPassword] = useState('');
  const [showSeedPhrase, setShowSeedPhrase] = useState(false);
  const [seedWords, setSeedWords] = useState<string[]>([]);
  const [revealedWordIndex, setRevealedWordIndex] = useState<number | null>(null);
  const [passwordPurpose, setPasswordPurpose] = useState<'seed' | 'ai' | 'compute' | 'keys' | 'authenticator' | 'password-pins' | 'oauth' | 'password-flows' | 'collabs' | 'iagon' | 'logout-timer' | null>(null);
  const [showTOTPSetup, setShowTOTPSetup] = useState(false);
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [checkingTOTP, setCheckingTOTP] = useState(true);
  const [showSecurityTips, setShowSecurityTips] = useState(false);
  const [showLogoutTimerModal, setShowLogoutTimerModal] = useState(false);
  const [logoutTimerSelection, setLogoutTimerSelection] = useState<number>(settings.accessibility.logoutTimer.duration);
  const [bouncingBlockEnabled, setBouncingBlockEnabled] = useState<boolean>(settings.accessibility.logoutTimer.bouncingBlock);
  const settingsService = ComprehensiveSettingsService.getInstance();

  useEffect(() => {
    checkTOTPStatus();
  }, []);

  useEffect(() => {
    setLogoutTimerSelection(settings.accessibility.logoutTimer.duration);
    setBouncingBlockEnabled(settings.accessibility.logoutTimer.bouncingBlock);
  }, [settings.accessibility.logoutTimer.duration, settings.accessibility.logoutTimer.bouncingBlock]);

  const logoutTimerOptions = [
    { label: '60 seconds', value: 60 },
    { label: '5 minutes', value: 300 },
    { label: '15 minutes', value: 900 },
    { label: '60 minutes', value: 3600 },
    { label: 'Never', value: 0 },
  ];

  const formatLogoutTimerLabel = (seconds: number) => {
    if (seconds <= 0) return 'Never';
    if (seconds < 60) return `${seconds}s`;
    const minutes = seconds / 60;
    if (minutes < 60) return `${minutes}m`;
    const hours = minutes / 60;
    return `${hours}h`;
  };

  const checkTOTPStatus = async () => {
    try {
      setCheckingTOTP(true);
      const result = await EnhancedAuthService.checkTOTPStatus();
      setTotpEnabled(result.enabled);
    } catch (error) {
      console.error('Error checking TOTP status:', error);
      setTotpEnabled(false);
    } finally {
      setCheckingTOTP(false);
    }
  };

  const handleExportSeed = async () => {
    Alert.alert(
      'Export Seed Phrase',
      '⚠️ WARNING\n\n"Not your keys, not your crypto."\n\nDon\'t share your seed phrase and store it in a safe place. Anyone with access to your seed phrase can control your wallet.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          onPress: () => {
            setPasswordPurpose('seed');
            setShowPasswordModal(true);
          },
        },
      ]
    );
  };

  const handleDangerZoneAction = (action: 'ai' | 'compute' | 'keys' | 'authenticator') => {
    setPasswordPurpose(action);
    setShowPasswordModal(true);
  };

  const handleSaveLogoutTimer = async () => {
    if (!user?.userId) return;
    await settingsService.updateSettings(user.userId, {
      accessibility: {
        ...settings.accessibility,
        logoutTimer: {
          ...settings.accessibility.logoutTimer,
          duration: logoutTimerSelection,
          bouncingBlock: bouncingBlockEnabled,
        },
      },
    });
    setShowLogoutTimerModal(false);
    onUpdate();
  };

  const handleAuthenticatorAction = () => {
    if (totpEnabled) {
      Alert.alert(
        'Disable Authenticator',
        'Are you sure you want to disable two-factor authentication? This will make your account less secure.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disable',
            style: 'destructive',
            onPress: async () => {
              setPasswordPurpose('authenticator');
              setShowPasswordModal(true);
            },
          },
        ]
      );
    } else {
      handleDangerZoneAction('authenticator');
    }
  };

  const handlePasswordSubmit = async () => {
    if (!user?.userId) return;
    
    const isValid = await settingsService.verifyPassword(user.userId, password);
    if (!isValid) {
      Alert.alert('Error', 'Invalid password');
      setPassword('');
      return;
    }

    if (passwordPurpose === 'seed') {
      const seedPhrase = await settingsService.getSeedPhrase(user.userId, password);
      if (seedPhrase) {
        setSeedWords(seedPhrase.split(' '));
        setShowPasswordModal(false);
        setShowSeedPhrase(true);
        setPassword('');
      } else {
        Alert.alert('Error', 'Failed to retrieve seed phrase');
        setPassword('');
      }
    } else if (passwordPurpose === 'authenticator') {
      // Authenticator action - either setup or disable
      setShowPasswordModal(false);
      setPassword('');
      if (totpEnabled) {
        // Disable TOTP
        const result = await EnhancedAuthService.disableTOTP();
        if (result.success) {
          Alert.alert('Success', 'Two-factor authentication has been disabled');
          await checkTOTPStatus();
        } else {
          Alert.alert('Error', result.error || 'Failed to disable authenticator');
        }
      } else {
        // Setup TOTP
        setShowTOTPSetup(true);
      }
      setPasswordPurpose(null);
    } else if (passwordPurpose === 'logout-timer') {
      setShowPasswordModal(false);
      setPassword('');
      setPasswordPurpose(null);
      setShowLogoutTimerModal(true);
    } else if (passwordPurpose === 'iagon') {
      // IAGON backup action
      setShowPasswordModal(false);
      setPassword('');
      try {
        const SelfHostingService = (await import('../../services/SelfHostingService')).default;
        const hostingService = SelfHostingService.getInstance();
        
        // Get user's wallet address (would need to be passed or retrieved)
        // For now, show alert to navigate to Operator tab
        Alert.alert(
          'IAGON Backup',
          'Navigate to the Operator tab in Wallet to backup with IAGON SPO on Cardano.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Go to Operator', 
              onPress: () => {
                // Navigation would be handled by parent component
                // This is a placeholder - actual navigation should be passed as prop
              }
            }
          ]
        );
      } catch (error) {
        console.error('Error setting up IAGON backup:', error);
        Alert.alert('Error', 'Failed to setup IAGON backup');
      }
      setPasswordPurpose(null);
    } else {
      // For other actions, just unlock the section
      Alert.alert('Success', 'Access granted');
      setShowPasswordModal(false);
      setPassword('');
      setPasswordPurpose(null);
      // Navigate to the specific settings section
    }
  };

  const handleWordReveal = (index: number) => {
    if (revealedWordIndex === index) {
      setRevealedWordIndex(null);
    } else {
      setRevealedWordIndex(index);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface, borderColor: '#EF4444' }]}>
      <View style={styles.dangerHeader}>
        <Ionicons name="warning" size={24} color="#EF4444" />
        <Text style={[styles.dangerTitle, { color: '#EF4444' }]}>Danger Zone</Text>
      </View>

      <Text style={[styles.dangerDescription, { color: theme.colors.textSecondary }]}>
        These settings are protected and require password verification. Each button requires password input.
      </Text>

      {/* Security Tips */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => setShowSecurityTips(!showSecurityTips)}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="shield" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Security Tips
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Best practices for securing your account
            </Text>
          </View>
        </View>
        <Ionicons
          name={showSecurityTips ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={theme.colors.textSecondary}
        />
      </TouchableOpacity>

      {showSecurityTips && (
        <View style={[styles.securityTipsContainer, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.securityTip, { color: theme.colors.text }]}>
            • Never share your seed phrase with anyone
          </Text>
          <Text style={[styles.securityTip, { color: theme.colors.text }]}>
            • Use strong, unique passwords for each service
          </Text>
          <Text style={[styles.securityTip, { color: theme.colors.text }]}>
            • Enable 2FA on all accounts
          </Text>
          <Text style={[styles.securityTip, { color: theme.colors.text }]}>
            • Regularly review connected OAuth providers
          </Text>
          <Text style={[styles.securityTip, { color: theme.colors.text }]}>
            • Keep your recovery phrases in a secure location
          </Text>
          <Text style={[styles.securityTip, { color: theme.colors.text }]}>
            • Be cautious of phishing attempts
          </Text>
        </View>
      )}

      {/* Password Input Box in Middle */}
      <View style={[styles.passwordInputContainer, { borderColor: '#EF4444' }]}>
        <TextInput
          style={[styles.passwordInputBox, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
          secureTextEntry
          placeholder="Password/PIN"
          placeholderTextColor={theme.colors.textSecondary}
          value={password}
          onChangeText={setPassword}
        />
      </View>

      {/* Password/Pins */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => {
          setPasswordPurpose('password-pins');
          setShowPasswordModal(true);
        }}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="keypad" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Password/Pins
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Manage passwords and PINs
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* Seed-Export */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={handleExportSeed}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="key" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Seed-Export
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              View your wallet recovery phrase
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* Log Out Timer */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => {
          setPasswordPurpose('logout-timer');
          setShowPasswordModal(true);
        }}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="timer" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Log Out Timer
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Wallets still receive while nodes are offline — timer protects outgoing sends.
              Currently {formatLogoutTimerLabel(settings.accessibility.logoutTimer.duration)} •
              Bouncing block {settings.accessibility.logoutTimer.bouncingBlock ? 'on' : 'off'}
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* Password (Flows/Co-signing) */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => {
          setPasswordPurpose('password-flows');
          setShowPasswordModal(true);
        }}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="git-branch" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Password (Flows/Co-signing)
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Configure password flows and co-signing
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* Compute solutions */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => {
          setPasswordPurpose('compute');
          setShowPasswordModal(true);
        }}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="server" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Compute solutions
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Configure cloud compute and backup providers
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* Running/Joined Collabs */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => {
          setPasswordPurpose('collabs');
          setShowPasswordModal(true);
        }}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="people" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Running/Joined Collabs
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Manage running and joined collaborations
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* Env/Keys - Input/manage */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => {
          setPasswordPurpose('keys');
          setShowPasswordModal(true);
        }}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="keypad" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Env/Keys - Input/manage
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Manage API keys and environment variables
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* OAuth (Add/remove) and Backups */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => {
          setPasswordPurpose('oauth');
          setShowPasswordModal(true);
        }}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="key" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              OAuth (Add/remove) and Backups
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Manage OAuth connections and account backups. First OAuth is your backup OAuth. Recommended: 3+ providers.
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* Password (Flows/Co-signing) */}
      <TouchableOpacity
        style={[styles.dangerItem, { borderBottomColor: 'rgba(239, 68, 68, 0.2)' }]}
        onPress={() => {
          setPasswordPurpose('password-flows');
          setShowPasswordModal(true);
        }}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="git-branch" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Password (Flows/Co-signing)
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              Configure password flows and co-signing
            </Text>
          </View>
        </View>
        <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      {/* Authenticator / 2FA */}
      <TouchableOpacity
        style={styles.dangerItem}
        onPress={handleAuthenticatorAction}
      >
        <View style={styles.dangerItemInfo}>
          <Ionicons name="shield-checkmark" size={20} color={theme.colors.text} />
          <View style={styles.dangerItemTextContainer}>
            <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
              Authenticator / 2FA
            </Text>
            <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
              {totpEnabled 
                ? 'Two-factor authentication is enabled' 
                : 'Enable two-factor authentication for extra security'}
            </Text>
          </View>
        </View>
        <View style={styles.dangerItemRight}>
          {checkingTOTP ? (
            <Ionicons name="hourglass" size={16} color={theme.colors.textSecondary} />
          ) : totpEnabled ? (
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
          ) : (
            <Ionicons name="lock-closed" size={16} color={theme.colors.textSecondary} />
          )}
        </View>
      </TouchableOpacity>

      {/* Logout Timer Modal */}
      <Modal visible={showLogoutTimerModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Log Out Timer
            </Text>
            <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
              Nodes can go offline and the wallet still receives funds, but sending should require
              recent auth. Pick how long you stay signed in for send actions — a bouncing block shows
              up 30 seconds before auto log out.
            </Text>
            {logoutTimerOptions.map(option => {
              const isActive = logoutTimerSelection === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.logoutOption,
                    {
                      borderColor: isActive ? theme.colors.primary : theme.colors.border,
                      backgroundColor: isActive ? theme.colors.primary + '15' : theme.colors.surface,
                    },
                  ]}
                  onPress={() => setLogoutTimerSelection(option.value)}
                >
                  <Text
                    style={[
                      styles.logoutOptionText,
                      { color: isActive ? theme.colors.primary : theme.colors.text },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <View style={[styles.toggleRow, { paddingVertical: 0 }]}>
              <View>
                <Text style={[styles.dangerItemText, { color: theme.colors.text }]}>
                  Bouncing Block Warning
                </Text>
                <Text style={[styles.dangerItemSubtext, { color: theme.colors.textSecondary }]}>
                  Show bouncing block countdown 30s before log out
                </Text>
              </View>
              <Switch
                value={bouncingBlockEnabled}
                onValueChange={setBouncingBlockEnabled}
                trackColor={{ false: '#767577', true: theme.colors.primary }}
              />
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.surface }]}
                onPress={() => {
                  setShowLogoutTimerModal(false);
                  setLogoutTimerSelection(settings.accessibility.logoutTimer.duration);
                  setBouncingBlockEnabled(settings.accessibility.logoutTimer.bouncingBlock);
                }}
              >
                <Text style={{ color: theme.colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: '#EF4444' }]}
                onPress={handleSaveLogoutTimer}
              >
                <Text style={{ color: '#fff' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Password Modal */}
      <Modal visible={showPasswordModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Enter Password
            </Text>
            <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
              This action requires password verification
            </Text>
            <TextInput
              style={[styles.passwordInput, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              secureTextEntry
              placeholder="Password"
              placeholderTextColor={theme.colors.textSecondary}
              value={password}
              onChangeText={setPassword}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.surface }]}
                onPress={() => {
                  setShowPasswordModal(false);
                  setPassword('');
                  setPasswordPurpose(null);
                }}
              >
                <Text style={{ color: theme.colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: '#EF4444' }]}
                onPress={handlePasswordSubmit}
              >
                <Text style={{ color: '#fff' }}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Seed Phrase Reveal Modal */}
      <Modal visible={showSeedPhrase} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Your Seed Phrase
            </Text>
            <View style={[styles.seedWarningBox, { backgroundColor: '#FEE2E2', borderColor: '#EF4444' }]}>
              <Ionicons name="warning" size={20} color="#EF4444" />
              <Text style={[styles.seedWarning, { color: '#EF4444' }]}>
                ⚠️ Not your keys, not your crypto. Don't share your seed phrase and store it in a safe place.
              </Text>
            </View>
            <View style={styles.seedWordsContainer}>
              {seedWords.map((word, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.seedWord,
                    {
                      backgroundColor:
                        revealedWordIndex === index
                          ? theme.colors.primary
                          : theme.colors.surface,
                      borderColor: revealedWordIndex === index ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                  onPress={() => handleWordReveal(index)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.seedWordText,
                      {
                        color:
                          revealedWordIndex === index ? '#fff' : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {revealedWordIndex === index ? word : '•••'}
                  </Text>
                  <Text style={[styles.seedWordIndex, { color: theme.colors.textSecondary }]}>
                    {index + 1}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.seedHint, { color: theme.colors.textSecondary }]}>
              Tap each word to reveal it one at a time
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: '#EF4444', marginTop: 16 }]}
              onPress={() => {
                setShowSeedPhrase(false);
                setRevealedWordIndex(null);
                setSeedWords([]);
              }}
            >
              <Text style={{ color: '#fff' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* TOTP Setup Modal */}
      <Modal
        visible={showTOTPSetup}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setShowTOTPSetup(false);
          checkTOTPStatus();
        }}
      >
        <TOTPSetup
          onSuccess={() => {
            setShowTOTPSetup(false);
            checkTOTPStatus();
            Alert.alert('Success', 'Two-factor authentication has been enabled');
          }}
          onCancel={() => {
            setShowTOTPSetup(false);
          }}
        />
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginTop: 24,
    marginBottom: 24,
  },
  dangerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dangerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  dangerDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  dangerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  dangerItemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  dangerItemRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerItemTextContainer: {
    flex: 1,
  },
  dangerItemText: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  dangerItemSubtext: {
    fontSize: 12,
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    padding: 24,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  passwordInput: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  seedWarningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    gap: 8,
  },
  seedWarning: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  seedWordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
    justifyContent: 'center',
  },
  seedWord: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 90,
    alignItems: 'center',
    borderWidth: 1,
    position: 'relative',
  },
  seedWordText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  seedWordIndex: {
    fontSize: 10,
    opacity: 0.7,
  },
  seedHint: {
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  passwordInputContainer: {
    marginVertical: 24,
    padding: 16,
    borderWidth: 2,
    borderRadius: 8,
    alignItems: 'center',
  },
  passwordInputBox: {
    width: '100%',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  securityTipsContainer: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  securityTip: {
    fontSize: 14,
    lineHeight: 20,
  },
  logoutOption: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  logoutOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default DangerZoneSection;

