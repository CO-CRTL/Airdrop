import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AuthenticationService from '../services/AuthenticationService';
import BlockfrostService from '../services/BlockfrostService';

interface HomeHeaderProps {
  isAuthenticated: boolean;
  userDisplayName?: string;
  userCOBalance?: number;
  onLoginPress?: () => void;
}

const HomeHeader: React.FC<HomeHeaderProps> = ({
  isAuthenticated,
  userCOBalance = 0,
}) => {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [epochProgress, setEpochProgress] = useState(0);
  const [adaPrice] = useState(1.05);

  useEffect(() => {
    let interval: any;
    const loadEpoch = async () => {
      try {
        const bf: any = BlockfrostService.getInstance ? BlockfrostService.getInstance() : BlockfrostService;
        const latest = await bf.getLatestEpoch();
        if (latest) {
          setEpochNumber(latest.epoch);
          const startMs = latest.start_time * 1000;
          const endMs = latest.end_time * 1000;
          const total = endMs - startMs;
          const update = () => {
            const now = Date.now();
            const remaining = Math.max(0, endMs - now);
            setEpochProgress(total > 0 ? remaining / total : 0);
            if (remaining === 0) loadEpoch();
          };
          update();
          clearInterval(interval);
          interval = setInterval(update, 1000);
        }
      } catch (e) {}
    };
    if (isAuthenticated) loadEpoch();
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleWalletSelect = async (walletId: string) => {
    try {
      const authService = AuthenticationService.getInstance();
      const CardanoBlockchainService = require('../services/CardanoBlockchainService').default;
      const connected = await CardanoBlockchainService.connectWallet(walletId);
      if (connected?.address) {
        await authService.connectWallet(connected.address);
        setShowLoginModal(false);
      }
    } catch (e) {
      console.error('Wallet connect error:', e);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Text style={styles.adaPrice}>₳${adaPrice.toFixed(2)}</Text>
        {isAuthenticated && <Text style={styles.coBalance}>{userCOBalance.toFixed(2)} CO</Text>}
        </View>

      <TouchableOpacity onPress={() => setShowLoginModal(true)} style={styles.button}>
        <Text style={styles.buttonText}>{isAuthenticated ? `Epoch ${epochNumber ?? '-'}` : 'Login'}</Text>
        {isAuthenticated && (
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(1 - epochProgress) * 100}%` }]} />
            </View>
          )}
          </TouchableOpacity>

      <Modal visible={showLoginModal} transparent animationType="fade" onRequestClose={() => setShowLoginModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Connect Wallet</Text>
            {['eternl', 'nami', 'vespr', 'yoroi', 'flint'].map(w => (
              <TouchableOpacity key={w} style={styles.walletOption} onPress={() => handleWalletSelect(w)}>
                <Ionicons name="wallet-outline" size={20} color="#3154A5" />
                <Text style={styles.walletText}>{w.charAt(0).toUpperCase() + w.slice(1)}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={() => setShowLoginModal(false)} style={styles.closeButton}>
              <Text style={styles.closeText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  left: { flexDirection: 'row', gap: 12 as any },
  adaPrice: { fontSize: 14, fontWeight: '600', color: '#111827' },
  coBalance: { fontSize: 14, color: '#6B7280' },
  button: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#3154A5', borderRadius: 6 },
  buttonText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  progressBar: { marginTop: 4, height: 3, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 },
  progressFill: { height: 3, backgroundColor: '#fff' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#fff', borderRadius: 12, padding: 24, width: '80%', maxWidth: 400 },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16, textAlign: 'center' },
  walletOption: { flexDirection: 'row', alignItems: 'center', gap: 12 as any, paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  walletText: { fontSize: 16, color: '#111827' },
  closeButton: { marginTop: 16, paddingVertical: 12, alignItems: 'center' },
  closeText: { fontSize: 16, color: '#6B7280' },
});

export default HomeHeader;
