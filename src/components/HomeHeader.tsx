import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AuthenticationService from '../services/AuthenticationService';
import BlockfrostService from '../services/BlockfrostService';
import WalletConnectionModal from './WalletConnectionModal';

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

  const handleWalletSuccess = () => {
    setShowLoginModal(false);
    // Refresh the component or trigger any necessary updates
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

      <WalletConnectionModal
        visible={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={handleWalletSuccess}
      />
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
});

export default HomeHeader;
