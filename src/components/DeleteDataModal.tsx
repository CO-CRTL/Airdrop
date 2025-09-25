import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Switch, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AccountDeletionService from '../services/AccountDeletionService';
import WalletGenerationService from '../services/WalletGenerationService';

interface DeleteDataModalProps {
  visible: boolean;
  onClose: () => void;
  onCleared?: () => void;
  onPurged?: () => void;
}

const DeleteDataModal: React.FC<DeleteDataModalProps> = ({ visible, onClose, onCleared, onPurged }) => {
  const [mode, setMode] = useState<'clear' | 'purge'>('clear');
  const [deleteChats, setDeleteChats] = useState(true);
  const [deleteProfile, setDeleteProfile] = useState(true);
  const [deleteEmail, setDeleteEmail] = useState(true);
  const [deleteDeviceData, setDeleteDeviceData] = useState(true);
  const [busy, setBusy] = useState(false);

  const deletionService = AccountDeletionService.getInstance();
  const walletService = WalletGenerationService.getInstance();

  const handleClear = async () => {
    try {
      setBusy(true);
      const result = await deletionService.clearPersonalDataKeepWallet({
        deleteChats,
        deleteProfile,
        deleteEmail,
        deleteDeviceData
      });
      if (!result.success) {
        Alert.alert('Error', result.error || 'Failed to clear personal data');
        return;
      }
      onCleared && onCleared();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handlePurge = async () => {
    Alert.alert(
      'Confirm Purge',
      'This will lock rewards, delete your account, and sign you out. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Purge',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);
              const result = await deletionService.purgeAndDeleteAccount();
              if (!result.success) {
                Alert.alert('Error', result.error || 'Failed to purge account');
                return;
              }
              onPurged && onPurged();
              onClose();
            } finally {
              setBusy(false);
            }
          }
        }
      ]
    );
  };

  const renderToggle = (
    label: string,
    value: boolean,
    setValue: (v: boolean) => void
  ) => (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch value={value} onValueChange={setValue} />
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Delete Data</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.modeTabs}>
            <TouchableOpacity
              style={[styles.tab, mode === 'clear' && styles.activeTab]}
              onPress={() => setMode('clear')}
            >
              <Text style={[styles.tabText, mode === 'clear' && styles.activeTabText]}>Clear (Privacy)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, mode === 'purge' && styles.activeTab]}
              onPress={() => setMode('purge')}
            >
              <Text style={[styles.tabText, mode === 'purge' && styles.activeTabText]}>Purge (Full)</Text>
            </TouchableOpacity>
          </View>

          {mode === 'clear' ? (
            <>
              <Text style={styles.description}>
                Clear removes personal data while keeping your wallet and rewards. You remain signed in and continue using the app in wallet-only mode.
              </Text>
              {renderToggle('Delete Chats', deleteChats, setDeleteChats)}
              {renderToggle('Delete Profile', deleteProfile, setDeleteProfile)}
              {renderToggle('Delete Email', deleteEmail, setDeleteEmail)}
              {renderToggle('Delete Device Data', deleteDeviceData, setDeleteDeviceData)}

              <TouchableOpacity
                style={[styles.primaryButton, busy && styles.disabledButton]}
                onPress={handleClear}
                disabled={busy}
              >
                <Text style={styles.primaryButtonText}>{busy ? 'Clearing…' : 'Clear and Continue'}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.warning}>
                Purge will lock rewards, delete your account, and sign you out. On-chain settlements remain unchanged.
              </Text>
              <TouchableOpacity
                style={[styles.dangerButton, busy && styles.disabledButton]}
                onPress={handlePurge}
                disabled={busy}
              >
                <Text style={styles.dangerButtonText}>{busy ? 'Purging…' : 'Purge Account'}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  container: { backgroundColor: '#fff', borderRadius: 16, padding: 20, width: '90%', maxWidth: 420 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  closeButton: { padding: 4 },
  modeTabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 10, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, alignItems: 'center' },
  activeTab: { backgroundColor: '#EFF6FF', borderColor: '#93C5FD' },
  tabText: { color: '#374151', fontWeight: '600' },
  activeTabText: { color: '#2563EB' },
  description: { color: '#4B5563', marginBottom: 12, lineHeight: 20 },
  warning: { color: '#B91C1C', marginBottom: 12, lineHeight: 20, fontWeight: '600' },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  toggleLabel: { color: '#111827', fontSize: 16 },
  primaryButton: { backgroundColor: '#3154A5', paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  primaryButtonText: { color: '#fff', fontWeight: '700' },
  dangerButton: { backgroundColor: '#EF4444', paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  dangerButtonText: { color: '#fff', fontWeight: '700' },
  disabledButton: { opacity: 0.6 }
});

export default DeleteDataModal;
