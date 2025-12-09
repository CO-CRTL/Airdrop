/**
 * IGN Display Editor
 * 
 * Allows users to:
 * - View and reorder display stack ($adahandle, @ign, <wallet>)
 * - Set active display
 * - Change IGN
 * - Mint new IGN
 * - Mint $adahandle
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Modal from '../ui/Modal';
import IGNService, { IGNDisplayStack, IGN } from '../../services/IGNService';
import { useAuth } from '../../context/AuthContext';
import CloudSaveService from '../../services/CloudSaveService';

interface IGNDisplayEditorProps {
  visible: boolean;
  walletAddress: string;
  onClose: () => void;
  onMintIGN?: () => void;
  onMintAdaHandle?: () => void;
}

const IGNDisplayEditor: React.FC<IGNDisplayEditorProps> = ({
  visible,
  walletAddress,
  onClose,
  onMintIGN,
  onMintAdaHandle,
}) => {
  const { user } = useAuth();
  const ignService = IGNService.getInstance();
  const cloudSaveService = CloudSaveService.getInstance();

  const [stack, setStack] = useState<IGNDisplayStack | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [canSaveToCloud, setCanSaveToCloud] = useState(false);
  const [newIGN, setNewIGN] = useState('');
  const [showMintIGN, setShowMintIGN] = useState(false);

  useEffect(() => {
    if (visible && walletAddress) {
      loadDisplayStack();
      checkCloudSave();
    }
  }, [visible, walletAddress, user?.userId]);

  const loadDisplayStack = async () => {
    setLoading(true);
    try {
      const displayStack = await ignService.getDisplayStack(walletAddress);
      setStack(displayStack);
    } catch (error) {
      console.error('Error loading display stack:', error);
      Alert.alert('Error', 'Failed to load display stack');
    } finally {
      setLoading(false);
    }
  };

  const checkCloudSave = async () => {
    if (user?.userId) {
      const enabled = await cloudSaveService.isCloudSaveEnabled(user.userId);
      setCanSaveToCloud(enabled);
    }
  };

  const handleSetActiveDisplay = async (
    type: '$' | '@' | 'wallet',
    ignId?: string
  ) => {
    if (!stack) return;

    try {
      const result = await ignService.setActiveDisplay(walletAddress, type, ignId);
      if (result.success) {
        await loadDisplayStack();
      } else {
        Alert.alert('Error', result.error || 'Failed to set active display');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to set active display');
    }
  };

  const handleSave = async () => {
    if (!stack || !user?.userId) return;

    // Check if web and no cloud save
    if (Platform.OS === 'web' && !canSaveToCloud) {
      Alert.alert(
        'Save Required',
        'Connect OAuth or enable Operator node to save IGN display settings on web.'
      );
      return;
    }

    setSaving(true);
    try {
      const result = await ignService.saveDisplayStack(stack, user.userId);
      if (result.success) {
        Alert.alert('Success', 'Display stack saved successfully');
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Failed to save display stack');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save display stack');
    } finally {
      setSaving(false);
    }
  };

  const handleMintIGN = async () => {
    if (!newIGN.trim()) {
      Alert.alert('Error', 'Please enter an IGN');
      return;
    }

    setLoading(true);
    try {
      const canMint = await ignService.canMintThisEpoch(walletAddress);
      if (!canMint.canMint) {
        Alert.alert('Cannot Mint', canMint.error || 'Cannot mint this epoch');
        setLoading(false);
        return;
      }

      const result = await ignService.mintIGN(walletAddress, newIGN, user?.userId);
      if (result.success) {
        Alert.alert('Success', `IGN "@${newIGN}" minted successfully!`);
        setNewIGN('');
        setShowMintIGN(false);
        await loadDisplayStack();
        if (onMintIGN) onMintIGN();
      } else {
        Alert.alert('Error', result.error || 'Failed to mint IGN');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to mint IGN');
    } finally {
      setLoading(false);
    }
  };

  const handleMintAdaHandle = async () => {
    if (onMintAdaHandle) {
      onMintAdaHandle();
    } else {
      Alert.alert('Mint adaHandle', 'adaHandle minting will be integrated here');
    }
  };

  const formatWalletAddress = (address: string) => {
    if (address.length <= 20) return address;
    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  };

  if (!stack) {
    return (
      <Modal visible={visible} onClose={onClose} title="IGN Display Editor">
        <View style={styles.loadingContainer}>
          <Text>Loading...</Text>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} onClose={onClose} title="IGN Display Editor">
      <ScrollView style={styles.container}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Display Stack</Text>
          <Text style={styles.sectionDescription}>
            Reorder and select which name displays. Drag to reorder (coming soon).
          </Text>

          {/* adaHandle */}
          {stack.adaHandle && (
            <TouchableOpacity
              style={[
                styles.displayItem,
                stack.activeDisplay === '$' && styles.activeItem,
              ]}
              onPress={() => handleSetActiveDisplay('$')}
            >
              <View style={styles.displayItemLeft}>
                <Ionicons
                  name="dollar"
                  size={20}
                  color={stack.activeDisplay === '$' ? '#3154A5' : '#6B7280'}
                />
                <Text
                  style={[
                    styles.displayItemText,
                    stack.activeDisplay === '$' && styles.activeText,
                  ]}
                >
                  ${stack.adaHandle}
                </Text>
              </View>
              {stack.activeDisplay === '$' && (
                <Ionicons name="checkmark-circle" size={24} color="#3154A5" />
              )}
            </TouchableOpacity>
          )}

          {/* IGNs */}
          {stack.igns.map((ign) => (
            <TouchableOpacity
              key={ign.id}
              style={[
                styles.displayItem,
                stack.activeDisplay === '@' && ign.isActive && styles.activeItem,
              ]}
              onPress={() => handleSetActiveDisplay('@', ign.id)}
            >
              <View style={styles.displayItemLeft}>
                <Ionicons
                  name="at"
                  size={20}
                  color={
                    stack.activeDisplay === '@' && ign.isActive
                      ? '#3154A5'
                      : '#6B7280'
                  }
                />
                <Text
                  style={[
                    styles.displayItemText,
                    stack.activeDisplay === '@' &&
                      ign.isActive &&
                      styles.activeText,
                  ]}
                >
                  @{ign.ign}
                </Text>
                <Text style={styles.epochText}>Epoch {ign.epochMinted}</Text>
              </View>
              {stack.activeDisplay === '@' && ign.isActive && (
                <Ionicons name="checkmark-circle" size={24} color="#3154A5" />
              )}
            </TouchableOpacity>
          ))}

          {/* Wallet Address */}
          <TouchableOpacity
            style={[
              styles.displayItem,
              stack.activeDisplay === 'wallet' && styles.activeItem,
            ]}
            onPress={() => handleSetActiveDisplay('wallet')}
          >
            <View style={styles.displayItemLeft}>
              <Ionicons
                name="wallet"
                size={20}
                color={stack.activeDisplay === 'wallet' ? '#3154A5' : '#6B7280'}
              />
              <Text
                style={[
                  styles.displayItemText,
                  stack.activeDisplay === 'wallet' && styles.activeText,
                ]}
              >
                {formatWalletAddress(stack.walletAddress)}
              </Text>
            </View>
            {stack.activeDisplay === 'wallet' && (
              <Ionicons name="checkmark-circle" size={24} color="#3154A5" />
            )}
          </TouchableOpacity>
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setShowMintIGN(!showMintIGN)}
          >
            <Ionicons name="add-circle-outline" size={20} color="#3154A5" />
            <Text style={styles.actionButtonText}>Change IGN</Text>
          </TouchableOpacity>

          {!stack.adaHandle && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleMintAdaHandle}
            >
              <Ionicons name="diamond-outline" size={20} color="#F59E0B" />
              <Text style={styles.actionButtonText}>Mint $adahandle</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Mint IGN Form */}
        {showMintIGN && (
          <View style={styles.mintSection}>
            <Text style={styles.mintTitle}>Mint New IGN</Text>
            <Text style={styles.mintDescription}>
              1 free mint per epoch per wallet
            </Text>
            <TextInput
              style={styles.input}
              value={newIGN}
              onChangeText={setNewIGN}
              placeholder="Enter IGN (max 50 chars)"
              maxLength={50}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[styles.mintButton, loading && styles.mintButtonDisabled]}
              onPress={handleMintIGN}
              disabled={loading}
            >
              <Text style={styles.mintButtonText}>
                {loading ? 'Minting...' : 'Mint IGN'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Cloud Save Warning */}
        {Platform.OS === 'web' && !canSaveToCloud && (
          <View style={styles.warningContainer}>
            <Ionicons name="warning" size={20} color="#F59E0B" />
            <Text style={styles.warningText}>
              Connect OAuth or enable Operator node to save settings on web
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.footerButton, styles.cancelButton]}
          onPress={onClose}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.footerButton,
            styles.saveButton,
            saving && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  displayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  activeItem: {
    borderColor: '#3154A5',
    backgroundColor: '#EFF6FF',
  },
  displayItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  displayItemText: {
    fontSize: 16,
    color: '#333333',
    marginLeft: 12,
    flex: 1,
  },
  activeText: {
    color: '#3154A5',
    fontWeight: '600',
  },
  epochText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  actionsSection: {
    marginBottom: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    marginBottom: 8,
  },
  actionButtonText: {
    fontSize: 16,
    color: '#3154A5',
    marginLeft: 12,
    fontWeight: '500',
  },
  mintSection: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 16,
  },
  mintTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  mintDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
  },
  mintButton: {
    backgroundColor: '#3154A5',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  mintButtonDisabled: {
    opacity: 0.5,
  },
  mintButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    marginBottom: 16,
  },
  warningText: {
    fontSize: 14,
    color: '#92400E',
    marginLeft: 8,
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  footerButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  saveButton: {
    backgroundColor: '#3154A5',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default IGNDisplayEditor;

