import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform, ActivityIndicator } from 'react-native';
import Card from './Card';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AWSAuthContext';

// Services
import WebVerificationService from '../services/WebVerificationService';
import MiningSystemService from '../services/MiningSystemService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import EpochCacheService from '../services/EpochCacheService';
import AdService from '../services/AdService';

interface MiningStatus {
  isConnected: boolean;  // Has signed message (off-chain proof)
  isActive: boolean;     // Has on-chain transaction
  activeTransactionHash?: string;
  lastTransactionAt?: Date;
}

interface MineButtonProps {
  onLoginRequired?: () => void;
}

const MineButton: React.FC<MineButtonProps> = ({ onLoginRequired }) => {
  const { isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [miningStatus, setMiningStatus] = useState<MiningStatus>({
    isConnected: false,
    isActive: false,
  });

  useEffect(() => {
    loadMiningStatus();
  }, [isAuthenticated]);

  const loadMiningStatus = async () => {
    if (!isAuthenticated) {
      setMiningStatus({ isConnected: false, isActive: false });
      return;
    }

    try {
      // Get mining rates to check current status
      const miningRates = MiningSystemService.getMiningRates();
      
      // Check if user has signed message (Connect base)
      const isConnected = miningRates.baseRates.connect > 0;
      
      // Check if user has on-chain transaction (Active base + booster)
      const isActive = miningRates.baseRates.active > 0 && miningRates.boosters.active.total > 0;
      
      setMiningStatus({
        isConnected,
        isActive,
        activeTransactionHash: miningRates.boosters.active.transactionHash,
        lastTransactionAt: miningRates.boosters.active.lastTransactionAt ? 
          new Date(miningRates.boosters.active.lastTransactionAt) : undefined,
      });
    } catch (error) {
      console.error('Error loading mining status:', error);
    }
  };

  const handleMine = async () => {
    try {
      setLoading(true);

      // STEP 1: Check if authenticated
      if (!isAuthenticated) {
        setLoading(false);
        if (onLoginRequired) {
          onLoginRequired();
        } else {
          Alert.alert(
            'Login Required',
            'Please connect your wallet first.',
            [{ text: 'OK' }]
          );
        }
        return;
      }

      // STEP 2: Check if already fully active (both Connect + Active)
      if (miningStatus.isActive) {
        Alert.alert(
          '✓ Mining Active',
          `You're already mining!\n\n` +
          `Base: 20 CO (Connect + Active)\n` +
          `Boosters: Active (1x)\n` +
          `Transaction: ${miningStatus.activeTransactionHash?.slice(0, 10)}...\n\n` +
          `Rewards settle at window end.`,
          [
            { text: 'OK' },
            { text: 'View Details', onPress: () => {} }
          ]
        );
        setLoading(false);
        return;
      }

      // STEP 3: Check if user has signed message (Connect) but not on-chain TX (Active)
      if (miningStatus.isConnected && !miningStatus.isActive) {
        // Second click - Prompt for on-chain transaction
        await handleOnChainTransaction();
        return;
      }

      // STEP 4: First click - Show ad + sign message (off-chain proof)
      await handleSignMessage();

    } catch (e) {
      console.error('Mine flow error:', e);
      Alert.alert('Error', 'Mining activation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // FIRST MINE CLICK: Ad → Sign Message (off-chain proof)
  const handleSignMessage = async () => {
    try {
      if (Platform.OS === 'web') {
        // Web: AdSense
        const adOk = await AdService.getInstance().showRewardedAd();
        if (!adOk) {
          Alert.alert(
            'Verification Required',
            'Please complete the ad verification to continue.',
            [{ text: 'OK' }]
          );
          setLoading(false);
          return;
        }

        // Sign message (off-chain proof)
        const message = `CO Mining Verification • ${new Date().toISOString()}`;
        const signed = await CardanoBlockchainService.signMiningVerificationMessage(message);
        
        if (!signed) {
          Alert.alert(
            'Signature Required',
            'Please sign the message in your wallet to activate Connect.',
            [{ text: 'OK' }]
          );
          setLoading(false);
          return;
        }

        // Update Connect base (+10 CO)
        await MiningSystemService.updateConnect(true);

        Alert.alert(
          '✓ Connect Activated',
          `Off-chain proof confirmed!\n\n` +
          `Base: +10 CO (Connect)\n` +
          `Booster: +1x (Connect baseline)\n` +
          `Bonus: +100% (Connect baseline)\n\n` +
          `Click Mine again to activate on-chain and unlock:\n` +
          `• +10 CO (Active)\n` +
          `• +1x Booster (Active)\n` +
          `• Dispenser airdrops`,
          [{ text: 'Got it!' }]
        );

        // Reload status
        await loadMiningStatus();
        setLoading(false);

      } else {
        // Mobile: AdMob
        const adOk = await AdService.getInstance().showRewardedAd();
        if (!adOk) {
          Alert.alert(
            'Verification Required',
            'Please complete the ad verification to continue.',
            [{ text: 'OK' }]
          );
          setLoading(false);
          return;
        }

        // Prompt user to sign in wallet app
        Alert.alert(
          'Sign Message',
          `To activate Connect:\n\n` +
          `1. Open your Cardano wallet app\n` +
          `2. Sign the verification message\n` +
          `3. Return here\n\n` +
          `This unlocks:\n` +
          `• Base: +10 CO (Connect)\n` +
          `• Booster: +1x baseline\n` +
          `• Bonus: +100% baseline`,
          [{ text: 'OK' }]
        );
        setLoading(false);
      }
    } catch (error) {
      console.error('Sign message error:', error);
      Alert.alert('Error', 'Failed to sign message. Please try again.');
      setLoading(false);
    }
  };

  // SECOND MINE CLICK: On-chain transaction
  const handleOnChainTransaction = async () => {
    try {
      // Get current Cardano epoch (from cache)
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getCurrentEpoch();
      
      // Check if user can activate Active this epoch
      if (!MiningSystemService.canActivateActiveThisEpoch(currentEpoch)) {
        Alert.alert(
          'Already Activated',
          `You've already activated Active status for Epoch ${currentEpoch}.\n\n` +
          `You can activate again in the next epoch (approximately ${Math.floor((5 * 24 * 60) / 60 / 24)} days).`,
          [{ text: 'OK' }]
        );
        setLoading(false);
        return;
      }
      
      if (Platform.OS === 'web') {
        // Web: Prompt for on-chain transaction
        const webVerify = WebVerificationService.getInstance();
        const approxFee = await webVerify.getVerificationFee();
        
        const proceed = await new Promise<boolean>((resolve) => {
          Alert.alert(
            'Activate Active Status',
            `Sign an on-chain transaction?\n\n` +
            `Cost: 1 ADA + network fee (~${approxFee.toFixed(3)} ADA)\n\n` +
            `Unlocks:\n` +
            `• Base: +10 CO (total 20 CO)\n` +
            `• Booster: +1x (total up to 3x)\n` +
            `• Dispenser airdrops eligibility\n\n` +
            `Valid for Epoch ${currentEpoch} (~5 days)`,
            [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Sign Transaction', onPress: () => resolve(true) },
            ]
          );
        });

        if (!proceed) {
          setLoading(false);
          return;
        }

        // Execute on-chain transaction
        const tx = await webVerify.verifyMiningWithTransaction();
        if (!tx.success || !tx.transactionHash) {
          Alert.alert('Transaction Failed', tx.error || 'Could not complete transaction.');
          setLoading(false);
          return;
        }

        // Update Active base + booster (+10 CO + 1x) with epoch tracking
        await MiningSystemService.updateActive(true, tx.transactionHash, currentEpoch);

        Alert.alert(
          '✓ Mining Fully Activated',
          `Active status confirmed for Epoch ${currentEpoch}!\n\n` +
          `Base: 20 CO (Connect + Active)\n` +
          `Boosters: Up to 3x (Connect + Active + CoT)\n` +
          `Dispenser: Enabled\n\n` +
          `Rewards settle at 02:00 UTC.`,
          [{ text: 'Awesome!' }]
        );

        // Reload status
        await loadMiningStatus();
        setLoading(false);

      } else {
        // Mobile: Prompt user for on-chain transaction
        Alert.alert(
          'Activate Active Status',
          `To complete activation:\n\n` +
          `1. Open your Cardano wallet app\n` +
          `2. Send 1 ADA + fee to verification address\n` +
          `3. Copy the transaction hash\n` +
          `4. Submit it here\n\n` +
          `Unlocks:\n` +
          `• Base: +10 CO (total 20 CO)\n` +
          `• Booster: +1x\n` +
          `• Dispenser airdrops`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Wallet', onPress: () => {
              // TODO: Deep link to wallet or show address
              Alert.alert('Coming Soon', 'Mobile wallet integration coming soon.');
            }}
          ]
        );
        setLoading(false);
      }
    } catch (error) {
      console.error('On-chain transaction error:', error);
      Alert.alert('Error', 'Failed to complete transaction. Please try again.');
      setLoading(false);
    }
  };

  const getButtonText = () => {
    if (!isAuthenticated) return 'Login to Mine';
    if (miningStatus.isActive) return '✓ Mining Active';
    if (miningStatus.isConnected) return 'Activate On-Chain';
    return 'Start Mining';
  };

  const getButtonIcon = () => {
    if (miningStatus.isActive) return 'checkmark-circle';
    if (miningStatus.isConnected) return 'link';
    return 'flash';
  };

  const getSubtitle = () => {
    if (!isAuthenticated) {
      return 'Connect wallet to start earning CO';
    }
    if (miningStatus.isActive) {
      return `Active until window end • Base: 20 CO`;
    }
    if (miningStatus.isConnected) {
      return 'Sign on-chain transaction (1 ADA + fee)';
    }
    return 'Watch ad → Sign message → Earn +10 CO';
  };

  const getStepIndicator = () => {
    if (!isAuthenticated) return null;
    
    return (
      <View style={styles.stepIndicator}>
        <View style={[styles.step, styles.stepComplete]}>
          <Ionicons name="checkmark" size={12} color="#fff" />
          <Text style={styles.stepText}>Login</Text>
        </View>
        <View style={styles.stepLine} />
        <View style={[
          styles.step,
          miningStatus.isConnected ? styles.stepComplete : styles.stepCurrent
        ]}>
          {miningStatus.isConnected ? (
            <Ionicons name="checkmark" size={12} color="#fff" />
          ) : (
            <Text style={styles.stepNumber}>1</Text>
          )}
          <Text style={styles.stepText}>Connect</Text>
        </View>
        <View style={styles.stepLine} />
        <View style={[
          styles.step,
          miningStatus.isActive ? styles.stepComplete : 
          miningStatus.isConnected ? styles.stepCurrent : styles.stepInactive
        ]}>
          {miningStatus.isActive ? (
            <Ionicons name="checkmark" size={12} color="#fff" />
          ) : (
            <Text style={[
              styles.stepNumber,
              !miningStatus.isConnected && styles.stepNumberInactive
            ]}>2</Text>
          )}
          <Text style={[
            styles.stepText,
            !miningStatus.isConnected && styles.stepTextInactive
          ]}>Active</Text>
        </View>
      </View>
    );
  };

  return (
    <Card>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.infoRow}>
            <Ionicons name="hammer" size={24} color="#3154A5" />
            <Text style={styles.title}>Mine CO</Text>
          </View>
          {miningStatus.isActive && (
            <View style={styles.activeBadge}>
              <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              <Text style={styles.activeBadgeText}>Active</Text>
            </View>
          )}
          {miningStatus.isConnected && !miningStatus.isActive && (
            <View style={styles.connectedBadge}>
              <Ionicons name="link" size={16} color="#3B82F6" />
              <Text style={styles.connectedBadgeText}>Connected</Text>
            </View>
          )}
        </View>
        
        <Text style={styles.subtitle}>{getSubtitle()}</Text>
        
        {getStepIndicator()}
        
        {miningStatus.isActive && miningStatus.activeTransactionHash && (
          <View style={styles.txInfo}>
            <Text style={styles.txLabel}>Transaction:</Text>
            <Text style={styles.txHash}>
              {miningStatus.activeTransactionHash.slice(0, 12)}...
            </Text>
          </View>
        )}

        <TouchableOpacity 
          style={[
            styles.button,
            !isAuthenticated && styles.buttonLogin,
            miningStatus.isActive && styles.buttonActive,
            miningStatus.isConnected && !miningStatus.isActive && styles.buttonConnected
          ]} 
          onPress={handleMine} 
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name={getButtonIcon()} size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>{getButtonText()}</Text>
            </>
          )}
        </TouchableOpacity>

        {!isAuthenticated && (
          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={16} color="#6B7280" />
            <Text style={styles.infoText}>
              Connect your wallet to unlock Base (10 CO) + Boosters (1x) + Bonuses (100%)
            </Text>
          </View>
        )}

        {isAuthenticated && !miningStatus.isConnected && (
          <View style={styles.infoBox}>
            <Ionicons name="star-outline" size={16} color="#3B82F6" />
            <Text style={styles.infoText}>
              <Text style={styles.infoBold}>Step 1:</Text> Watch ad → Sign message → Unlock +10 CO (Connect)
            </Text>
          </View>
        )}

        {miningStatus.isConnected && !miningStatus.isActive && (
          <View style={styles.infoBox}>
            <Ionicons name="flash-outline" size={16} color="#F59E0B" />
            <Text style={styles.infoText}>
              <Text style={styles.infoBold}>Step 2:</Text> Sign on-chain TX → Unlock +10 CO, +1x Booster & Dispenser!
            </Text>
          </View>
        )}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8 as any,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4 as any,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4 as any,
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  connectedBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 18,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  step: {
    alignItems: 'center',
    gap: 4 as any,
  },
  stepComplete: {
    opacity: 1,
  },
  stepCurrent: {
    opacity: 1,
  },
  stepInactive: {
    opacity: 0.4,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3154A5',
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 24,
  },
  stepNumberInactive: {
    backgroundColor: '#D1D5DB',
  },
  stepText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
  },
  stepTextInactive: {
    color: '#9CA3AF',
  },
  stepLine: {
    width: 32,
    height: 2,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
  },
  txInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6 as any,
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
  },
  txLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  txHash: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#6B7280',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8 as any,
    backgroundColor: '#3154A5', // Cardano Blue (default - after login, before Connect)
    borderRadius: 8,
    paddingVertical: 14,
  },
  buttonLogin: {
    backgroundColor: '#6B7280', // Gray (not authenticated)
  },
  buttonConnected: {
    backgroundColor: '#3B82F6', // Baby Blue (after Connect - ad + sign proof)
  },
  buttonActive: {
    backgroundColor: '#10B981', // Green (after Active - on-chain transaction)
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8 as any,
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#3154A5',
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
  },
  infoBold: {
    fontWeight: '700',
    color: '#374151',
  },
});

export default MineButton;
