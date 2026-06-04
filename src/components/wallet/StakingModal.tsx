import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface StakingModalProps {
  isVisible: boolean;
  onClose: () => void;
  walletAddress?: string;
  onStakeComplete?: (stakeData: unknown) => void;
}

const StakingModal: React.FC<StakingModalProps> = ({ isVisible, onClose }) => (
  <Modal visible={isVisible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <View style={styles.content}>
        <Text style={styles.title}>ADA Staking</Text>
        <Text style={styles.subtitle}>Staking is not configured in this build.</Text>
        <TouchableOpacity onPress={onClose}>
          <Text style={styles.close}>Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', padding: 24 },
  content: { backgroundColor: '#fff', borderRadius: 12, padding: 20 },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  subtitle: { color: '#6B7280', marginBottom: 16 },
  close: { color: '#2563EB', fontWeight: '600' },
});

export default StakingModal;
