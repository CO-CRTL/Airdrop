import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform, ActivityIndicator } from 'react-native';
import Card from './Card';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { getCurrentUser } from 'aws-amplify/auth';

// Services
import WebVerificationService from '../services/WebVerificationService';
import MiningSystemService from '../services/MiningSystemService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import SettlementService from '../services/SettlementService';
import EpochCacheService from '../services/EpochCacheService';
import AdService from '../services/AdService';

interface MiningStatus {
  isConnected: boolean;  // Has signed message (off-chain proof)
  isActive: boolean;     // Has on-chain transaction
  activeTransactionHash?: string;
  lastTransactionAt?: Date;
}

interface PlayButtonProps {
  onLoginRequired?: () => void;
}

const PlayButton: React.FC<PlayButtonProps> = ({ onLoginRequired }) => {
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
      
      // Check if user has on-chain transaction (Active base only - no longer a booster)
      const isActive = miningRates.baseRates.active > 0;
      
      setMiningStatus({
        isConnected,
        isActive,
        activeTransactionHash: undefined, // Active is now only base rate, no transaction hash stored
        lastTransactionAt: undefined, // Active is now only base rate, no last transaction time
      });
    } catch (error) {
      console.error('Error loading mining status:', error);
    }
  };

  const handlePlay = async () => {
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
          '✓ Playing Active',
          `You're already playing!\n\n` +
          `Base: 20 CO (Connect + Active)\n` +
          `Boosters: Active (1x)\n` +
          `Transaction: ${miningStatus.activeTransactionHash?.slice(0, 10)}...\n\n` +
          `Rewards settle at day end.`,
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

      // STEP 4: First click - Play → Show ad + sign message (off-chain proof)
      await handleSignMessage();

    } catch (e) {
      console.error('Play flow error:', e);
      Alert.alert('Error', 'Playing activation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // FIRST PLAY CLICK: Play → Ad → Sign Message (off-chain proof)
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
        const message = `CO Playing Verification • ${new Date().toISOString()}`;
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

        // Record Connect activity for 00:00 UTC settlement
        const user = await getCurrentUser();
        if (user?.userId) {
          await SettlementService.recordDailyActivity(
            user.userId,
            (user as any).walletAddress || 'unknown',
            true, // connectCompleted
            false // activeCompleted
          );
        }

        Alert.alert(
          '✓ Play Connect initiated rewards to be calculated at 00:00 UTC',
          `Off-chain proof confirmed!\n\n` +
          `🎉 Connect activity recorded!\n` +
          `⏰ Rewards will be calculated at 00:00 UTC\n\n` +
          `Click Play again to unlock airdrops:\n` +
          `• Airdrop eligibility unlocked\n` +
          `• Daily settlement at 00:00 UTC\n` +
          `• Based on your PLAY balance`,
          [{ text: 'Awesome!' }]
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
          `• Base: +10 PLAY (Connect)\n` +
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

  // SECOND PLAY CLICK: On-chain transaction
  const handleOnChainTransaction = async () => {
    try {
      // Get current Cardano epoch (from cache)
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getCurrentEpoch();
      
      // Note: Active is now only a base rate, not a booster, so no epoch restrictions apply
      // Users can perform the Active action (on-chain transaction) as needed
      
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

        // Record Active activity for 00:00 UTC settlement
        const user = await getCurrentUser();
        if (user?.userId) {
          await SettlementService.recordDailyActivity(
            user.userId,
            (user as any).walletAddress || 'unknown',
            true, // connectCompleted (already done)
            true  // activeCompleted
          );
        }

        // Send notification for on-chain confirmation
        await sendOnChainConfirmationNotification(tx.transactionHash);

        Alert.alert(
          'You\'re now eligible for airdrops.',
          `Active status confirmed!\n\n` +
          `🎁 Airdrops unlocked for daily settlement\n` +
          `⏰ Next airdrop: 00:00 UTC\n` +
          `💰 Based on your PLAY balance\n\n` +
          `Check back tomorrow!`,
          [{ text: 'Awesome!' }]
        );

        // Reload status
        await loadMiningStatus();
        setLoading(false);

      } else {
        // Mobile: Prompt user for on-chain transaction with wallet selection
        await showMobileWalletSelection();
        setLoading(false);
      }
    } catch (error) {
      console.error('On-chain transaction error:', error);
      Alert.alert('Error', 'Failed to complete transaction. Please try again.');
      setLoading(false);
    }
  };

  const getButtonText = () => {
    if (!isAuthenticated) return 'Login to Play';
    if (miningStatus.isActive) return '✓ Airdrops Unlocked';
    if (miningStatus.isConnected) return 'Unlock Airdrops';
    return 'Start Playing';
  };

  const getButtonIcon = () => {
    if (miningStatus.isActive) return 'checkmark-circle';
    if (miningStatus.isConnected) return 'link';
    return 'flash';
  };

  const getSubtitle = () => {
    if (!isAuthenticated) {
      return 'Connect wallet to start earning PLAY';
    }
    if (miningStatus.isActive) {
      return `Airdrops unlock daily at 00:00 UTC • Based on PLAY balance`;
    }
    if (miningStatus.isConnected) {
      return 'Sign on-chain transaction to unlock airdrops';
    }
    return 'Play → Watch ad → Sign message → Earn +10 PLAY immediately';
  };

  // Send notification when on-chain transaction is confirmed
  const sendOnChainConfirmationNotification = async (transactionHash: string) => {
    try {
      const { NotificationService } = await import('../services/NotificationService');
      
      await NotificationService.getInstance().sendLocalNotification({
        title: '✓ On-Chain Transaction Confirmed!',
        body: `Transaction ${transactionHash.slice(0, 10)}... confirmed. You're now eligible for airdrops!`,
        data: {
          type: 'onchain_confirmation',
          transactionHash: transactionHash,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error sending on-chain confirmation notification:', error);
    }
  };

  // Show mobile wallet selection with fallback links
  const showMobileWalletSelection = async () => {
    try {
      const { default: WalletFallbackService } = await import('../services/WalletFallbackService');
      const availableWallets = WalletFallbackService.getAvailableWallets();
      
      const walletOptions = availableWallets.map(walletId => ({
        text: walletId.charAt(0).toUpperCase() + walletId.slice(1),
        onPress: () => openWalletForTransaction(walletId)
      }));
      
      Alert.alert(
        'You\'re now eligible for airdrops.',
        `To unlock airdrops:\n\n` +
        `1. Choose your Cardano wallet\n` +
        `2. Send 1 ADA + fee to verification address\n` +
        `3. Copy the transaction hash\n` +
        `4. Submit it here\n\n` +
        `Unlocks:\n` +
        `• Airdrop eligibility\n` +
        `• Daily settlement at 00:00 UTC\n` +
        `• Based on your CO balance\n\n` +
        `Check back tomorrow!`,
        [
          ...walletOptions,
          { text: 'Cancel', style: 'cancel' as const, onPress: () => {} }
        ]
      );
    } catch (error) {
      console.error('Error showing mobile wallet selection:', error);
      Alert.alert('Error', 'Failed to load wallet options. Please try again.');
    }
  };

  // Open wallet for transaction
  const openWalletForTransaction = async (walletId: string) => {
    try {
      const { default: WalletFallbackService } = await import('../services/WalletFallbackService');
      const { default: WalletCallbackHandler } = await import('../services/WalletCallbackHandler');
      
      // Create a message for signing
      const message = `CO Mining Verification • ${new Date().toISOString()}`;
      
      const success = await WalletFallbackService.openWalletForSigning(walletId as any, message);
      
      if (!success) {
        Alert.alert('Error', 'Failed to open wallet. Please try again or install the wallet app.');
        return;
      }

      // Show instructions for the user
      Alert.alert(
        'Wallet Opened',
        'Please sign the message in your wallet app. You will be redirected back to this app automatically.',
        [{ text: 'OK' }]
      );

      // Wait for wallet callback
      try {
        const callbackData = await WalletCallbackHandler.waitForCallback(60000); // 60 second timeout
        
        if (callbackData.signature || callbackData.txHash) {
          // Process the signed data
          await processWalletCallback(callbackData, walletId);
        } else {
          Alert.alert('Error', 'No signature received from wallet. Please try again.');
        }
      } catch (timeoutError) {
        Alert.alert('Timeout', 'Wallet response timed out. Please try again.');
      }

    } catch (error) {
      console.error('Error opening wallet:', error);
      Alert.alert('Error', 'Failed to open wallet. Please try again.');
    }
  };

  // Process wallet callback data
  const processWalletCallback = async (data: any, walletId: string) => {
    try {
      console.log('Processing wallet callback:', data);
      
      // Here you would process the signed data
      // For now, we'll just show a success message
      Alert.alert(
        '✓ Transaction Signed!',
        `Successfully signed with ${walletId} wallet.\n\n` +
        `Signature: ${data.signature?.slice(0, 20)}...\n` +
        `Address: ${data.address?.slice(0, 20)}...\n\n` +
        `You're now eligible for airdrops!`,
        [{ text: 'Awesome!' }]
      );

      // Reload mining status
      await loadMiningStatus();
      
    } catch (error) {
      console.error('Error processing wallet callback:', error);
      Alert.alert('Error', 'Failed to process wallet response. Please try again.');
    }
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
          ]}>Airdrops</Text>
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
            <Text style={styles.title}>Play</Text>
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
          onPress={handlePlay} 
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
              Connect your wallet to unlock Base (10 PLAY) + Boosters (1x) + Bonuses (100%)
            </Text>
          </View>
        )}

        {isAuthenticated && !miningStatus.isConnected && (
          <View style={styles.infoBox}>
            <Ionicons name="star-outline" size={16} color="#3B82F6" />
            <Text style={styles.infoText}>
              <Text style={styles.infoBold}>Step 1:</Text> Start → Play → AD → Sign → Play → Sign → Check back tomorrow!
            </Text>
          </View>
        )}

        {miningStatus.isConnected && !miningStatus.isActive && (
          <View style={styles.infoBox}>
            <Ionicons name="flash-outline" size={16} color="#F59E0B" />
            <Text style={styles.infoText}>
              <Text style={styles.infoBold}>Step 2:</Text> Sign on-chain TX → Unlock airdrops for daily settlement!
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

export default PlayButton;
