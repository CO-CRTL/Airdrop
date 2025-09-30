import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform, ActivityIndicator } from 'react-native';
import Card from './Card';
import { Ionicons } from '@expo/vector-icons';

// Services
import WebVerificationService from '../services/WebVerificationService';
import MiningSystemService from '../services/MiningSystemService';
import MiningComponentsService from '../services/MiningComponentsService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import AdService from '../services/AdService';

const MineButton: React.FC = () => {
  const [loading, setLoading] = useState(false);

  const handleMine = async () => {
    try {
      setLoading(true);

      // 1) Sign message (proof of ownership) - free
      if (Platform.OS === 'web') {
        const message = `CO Mining Verification • ${new Date().toISOString()}`;
        const signed = await CardanoBlockchainService.signMiningVerificationMessage(message);
        if (!signed) {
          Alert.alert('Wallet Required', 'Please enable your Cardano wallet and try again.');
          setLoading(false);
          return;
        }

        // Mark user online for this window and increment chain bonus
        MiningSystemService.updateBoosters({ online: 1 });
        const currentDays = (MiningSystemService as any).getMiningRates().bonuses.streak.days || 0;
        await MiningSystemService.updateDailyStreak(Math.min(100, currentDays + 1));

        // Human check: show ad (AdSense on web; AdMob on mobile is handled in mobile branch)
        const adOk = await AdService.getInstance().showRewardedAd();
        if (!adOk) {
          Alert.alert('Verification Required', 'Please complete the human verification to continue.');
          setLoading(false);
          return;
        }

        // 2) On-chain connect (0.2 ADA + network fee)
        const webVerify = WebVerificationService.getInstance();
        const approxFee = await webVerify.getVerificationFee();
        const proceed = await new Promise<boolean>((resolve) => {
          Alert.alert(
            'Confirm On-Chain Connect',
            `Pay ~0.2 ADA + fee (~${approxFee.toFixed(3)} ADA) to activate Connect (1 CO + 100% boost)?`,
            [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Pay & Connect', onPress: () => resolve(true) },
            ]
          );
        });
        if (!proceed) { setLoading(false); return; }

        const tx = await webVerify.verifyMiningWithTransaction();
        if (!tx.success || !tx.transactionHash) {
          Alert.alert('Transaction Failed', tx.error || 'Could not complete transaction.');
          setLoading(false);
          return;
        }

        // Activate connect booster for this window
        await MiningComponentsService.connectWallet(signed.address, tx.transactionHash);
        Alert.alert('Mining Activated', 'Connect boost active. You will receive rewards at 02:00 UTC.');
      } else {
        // Mobile: AdMob rewarded ad as human check
        const adOk = await AdService.getInstance().showRewardedAd();
        if (!adOk) {
          Alert.alert('Verification Required', 'Please complete the human verification to continue.');
          setLoading(false);
          return;
        }
        Alert.alert('Connect Required', 'Open your Cardano wallet from the login popup to connect. After connecting, paste the transaction hash in the Connect dialog to activate the boost.');
      }
    } catch (e) {
      console.error('Mine flow error:', e);
      Alert.alert('Error', 'Mining activation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <View style={styles.container}>
        <View style={styles.infoRow}>
          <Ionicons name="flash-outline" size={20} color="#3154A5" />
          <Text style={styles.title}>Mine</Text>
        </View>
        <Text style={styles.subtitle}>Sign message (free) → On-chain connect (0.2 ADA + fee)</Text>
        <TouchableOpacity style={styles.button} onPress={handleMine} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="play" size={16} color="#FFFFFF" />
              <Text style={styles.buttonText}>Start Mining</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingVertical: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default MineButton;

