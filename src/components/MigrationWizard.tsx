import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import CrossChainMigrationService, { MigrationResult } from '../services/CrossChainMigrationService';
import AssetDiscoveryService from '../services/AssetDiscoveryService';
import SecureSeedService from '../services/SecureSeedService';

interface MigrationWizardProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (result: MigrationResult) => void;
  mnemonic: string;
  oauthToken: string;
  pin: string;
  adaHandle: string;
}

type MigrationStep = 'discovery' | 'review' | 'locking' | 'minting' | 'complete' | 'error';

const MigrationWizard: React.FC<MigrationWizardProps> = ({
  visible,
  onClose,
  onSuccess,
  mnemonic,
  oauthToken,
  pin,
  adaHandle,
}) => {
  const { theme } = useTheme();
  const [step, setStep] = useState<MigrationStep>('discovery');
  const [discoveredAssets, setDiscoveredAssets] = useState<any>(null);
  const [migrationResult, setMigrationResult] = useState<MigrationResult | null>(null);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [show2FA, setShow2FA] = useState(false);

  const migrationService = CrossChainMigrationService.getInstance();
  const assetDiscovery = AssetDiscoveryService.getInstance();
  const secureSeed = SecureSeedService.getInstance();

  const handleDiscoverAssets = async () => {
    setIsLoading(true);
    setStep('discovery');
    setError('');

    try {
      const assets = await assetDiscovery.discoverAllAssets(mnemonic);
      setDiscoveredAssets(assets);
      setStep('review');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to discover assets');
      setStep('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartMigration = async () => {
    // Check if 2FA is required
    const prefs = await secureSeed.getSecurityPreferences();
    if (prefs.twoFactor.enabled) {
      setShow2FA(true);
      return;
    }

    await executeMigration();
  };

  const handle2FASubmit = async () => {
    if (!twoFactorCode.trim()) {
      Alert.alert('Error', 'Please enter 2FA code');
      return;
    }

    setShow2FA(false);
    await executeMigration(twoFactorCode);
  };

  const executeMigration = async (twoFactor?: string) => {
    setIsLoading(true);
    setStep('locking');
    setError('');

    try {
      // Step 1: Lock source chains
      setStep('locking');
      
      // Step 2: Mint on Cardano
      setStep('minting');

      const result = await migrationService.migrateToCardano(
        mnemonic,
        adaHandle,
        oauthToken,
        pin,
        {
          twoFactor,
        }
      );

      if (result.success && result.migration) {
        setMigrationResult(result);
        setStep('complete');
        onSuccess(result);
      } else {
        setError(result.error || 'Migration failed');
        setStep('error');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Migration failed');
      setStep('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setStep('discovery');
    setDiscoveredAssets(null);
    setMigrationResult(null);
    setError('');
    setTwoFactorCode('');
    setShow2FA(false);
    onClose();
  };

  const renderDiscovery = () => (
    <View style={styles.stepContainer}>
      <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
        Discover Assets
      </Text>
      <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
        Scanning all chains for assets...
      </Text>
      {isLoading && <ActivityIndicator size="large" color={theme.colors.primary} />}
      {!isLoading && (
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          onPress={handleDiscoverAssets}
        >
          <Text style={styles.buttonText}>Start Discovery</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderReview = () => {
    if (!discoveredAssets) return null;

    const totalChains = discoveredAssets.chains.length;
    const totalAssets = discoveredAssets.totalAssets;

    return (
      <ScrollView style={styles.stepContainer}>
        <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
          Review Migration
        </Text>
        <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
          Found {totalAssets} assets across {totalChains} chains
        </Text>

        <View style={[styles.warningBox, { backgroundColor: theme.colors.warning + '20' }]}>
          <Ionicons name="warning" size={24} color={theme.colors.warning} />
          <Text style={[styles.warningText, { color: theme.colors.warning }]}>
            ⚠️ WARNING: This will lock your wallets on source chains and mint on Cardano.
            {'\n\n'}
            - Source wallets will be locked (keys thrown away)
            {'\n'}
            - Assets will be minted on Cardano under $adahandle
            {'\n'}
            - This action is irreversible
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          onPress={handleStartMigration}
        >
          <Text style={styles.buttonText}>Confirm Migration</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  };

  const renderLocking = () => (
    <View style={styles.stepContainer}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
        Locking Source Wallets
      </Text>
      <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
        Sending assets to burn addresses...
      </Text>
    </View>
  );

  const renderMinting = () => (
    <View style={styles.stepContainer}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
        Minting on Cardano
      </Text>
      <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
        Creating tokens under unified policy ID...
      </Text>
    </View>
  );

  const renderComplete = () => {
    if (!migrationResult?.migration) return null;

    return (
      <View style={styles.stepContainer}>
        <Ionicons name="checkmark-circle" size={64} color={theme.colors.success} />
        <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
          Migration Complete!
        </Text>
        <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
          All assets migrated to Cardano under ${adaHandle}
        </Text>

        <View style={styles.resultBox}>
          <Text style={[styles.resultLabel, { color: theme.colors.text }]}>
            Mint Transaction:
          </Text>
          <Text style={[styles.resultValue, { color: theme.colors.primary }]}>
            {migrationResult.migration.mintTxHash.slice(0, 20)}...
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          onPress={handleClose}
        >
          <Text style={styles.buttonText}>Done</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderError = () => (
    <View style={styles.stepContainer}>
      <Ionicons name="close-circle" size={64} color={theme.colors.error} />
      <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
        Migration Failed
      </Text>
      <Text style={[styles.errorText, { color: theme.colors.error }]}>
        {error}
      </Text>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.colors.error }]}
        onPress={handleClose}
      >
        <Text style={styles.buttonText}>Close</Text>
      </TouchableOpacity>
    </View>
  );

  const render2FAModal = () => (
    <Modal visible={show2FA} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
            Enter 2FA Code
          </Text>
          <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
            Please enter your authenticator code to proceed with migration
          </Text>
          {/* 2FA input would go here */}
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.colors.primary }]}
            onPress={handle2FASubmit}
          >
            <Text style={styles.buttonText}>Continue</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.colors.textSecondary }]}
            onPress={() => setShow2FA(false)}
          >
            <Text style={styles.buttonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Cross-Chain Migration
            </Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          {step === 'discovery' && renderDiscovery()}
          {step === 'review' && renderReview()}
          {step === 'locking' && renderLocking()}
          {step === 'minting' && renderMinting()}
          {step === 'complete' && renderComplete()}
          {step === 'error' && renderError()}
        </View>
      </View>

      {render2FAModal()}
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 16,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  stepContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  stepDescription: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
    minWidth: 200,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  warningBox: {
    padding: 16,
    borderRadius: 8,
    marginVertical: 20,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  warningText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  resultBox: {
    marginTop: 20,
    padding: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  resultLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  resultValue: {
    fontSize: 14,
    fontFamily: 'monospace',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalDescription: {
    fontSize: 14,
    marginBottom: 20,
  },
});

export default MigrationWizard;

