/**
 * Add Pluggable Chain Modal
 * Allows users to add their own chains (like adding a decentralized coin to a swap)
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PluggableChainRegistry, { ChainRegistrationRequest } from '../../services/PluggableChainRegistry';
import { useAuth } from '../../context/UnifiedAuthContext';

interface AddPluggableChainModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const AddPluggableChainModal: React.FC<AddPluggableChainModalProps> = ({
  visible,
  onClose,
  onSuccess
}) => {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [type, setType] = useState<'eutxo' | 'account' | 'utxo' | 'hybrid'>('account');
  const [rpcEndpoint, setRpcEndpoint] = useState('');
  const [explorerUrl, setExplorerUrl] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [supportsAirdrops, setSupportsAirdrops] = useState(true);
  const [supportsSwaps, setSupportsSwaps] = useState(true);
  const [supportsBridges, setSupportsBridges] = useState(true);
  const [maxBatchSize, setMaxBatchSize] = useState('');
  const [costPerTransaction, setCostPerTransaction] = useState('');
  const [loading, setLoading] = useState(false);

  const chainRegistry = PluggableChainRegistry;

  const handleSubmit = async () => {
    if (!name || !symbol || !rpcEndpoint || !explorerUrl) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (!user?.userId) {
      Alert.alert('Error', 'Please sign in to add a chain');
      return;
    }

    try {
      setLoading(true);

      const request: ChainRegistrationRequest = {
        name,
        symbol: symbol.toUpperCase(),
        type,
        rpcEndpoint,
        explorerUrl,
        addedBy: user.userId,
        capabilities: {
          supportsAirdrops,
          supportsSwaps,
          supportsBridges,
          maxBatchSize: maxBatchSize ? parseInt(maxBatchSize) : undefined,
          costPerTransaction: costPerTransaction ? parseFloat(costPerTransaction) : undefined
        },
        metadata: {
          description: description || undefined,
          website: website || undefined
        }
      };

      const result = await chainRegistry.registerChain(request);

      if (result.success) {
        Alert.alert(
          'Success',
          'Chain registered! It will be available after verification.',
          [
            {
              text: 'OK',
              onPress: () => {
                resetForm();
                onClose();
                onSuccess?.();
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to register chain');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to register chain');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName('');
    setSymbol('');
    setType('account');
    setRpcEndpoint('');
    setExplorerUrl('');
    setDescription('');
    setWebsite('');
    setSupportsAirdrops(true);
    setSupportsSwaps(true);
    setSupportsBridges(true);
    setMaxBatchSize('');
    setCostPerTransaction('');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add New Chain</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.form}>
            <Text style={styles.label}>Chain Name *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g., My Custom Chain"
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.label}>Symbol *</Text>
            <TextInput
              style={styles.input}
              value={symbol}
              onChangeText={setSymbol}
              placeholder="e.g., MYCHAIN"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="characters"
            />

            <Text style={styles.label}>Chain Type *</Text>
            <View style={styles.typeSelector}>
              {(['eutxo', 'account', 'utxo', 'hybrid'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.typeButton,
                    type === t && styles.typeButtonActive
                  ]}
                  onPress={() => setType(t)}
                >
                  <Text style={[
                    styles.typeButtonText,
                    type === t && styles.typeButtonTextActive
                  ]}>
                    {t.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>RPC Endpoint *</Text>
            <TextInput
              style={styles.input}
              value={rpcEndpoint}
              onChangeText={setRpcEndpoint}
              placeholder="https://rpc.example.com"
              placeholderTextColor="#9CA3AF"
              keyboardType="url"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Explorer URL *</Text>
            <TextInput
              style={styles.input}
              value={explorerUrl}
              onChangeText={setExplorerUrl}
              placeholder="https://explorer.example.com"
              placeholderTextColor="#9CA3AF"
              keyboardType="url"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe this chain..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
            />

            <Text style={styles.label}>Website</Text>
            <TextInput
              style={styles.input}
              value={website}
              onChangeText={setWebsite}
              placeholder="https://example.com"
              placeholderTextColor="#9CA3AF"
              keyboardType="url"
              autoCapitalize="none"
            />

            <Text style={styles.sectionTitle}>Capabilities</Text>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setSupportsAirdrops(!supportsAirdrops)}
            >
              <Ionicons
                name={supportsAirdrops ? 'checkbox' : 'square-outline'}
                size={20}
                color={supportsAirdrops ? '#3154A5' : '#6B7280'}
              />
              <Text style={styles.checkboxLabel}>Supports Airdrops</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setSupportsSwaps(!supportsSwaps)}
            >
              <Ionicons
                name={supportsSwaps ? 'checkbox' : 'square-outline'}
                size={20}
                color={supportsSwaps ? '#3154A5' : '#6B7280'}
              />
              <Text style={styles.checkboxLabel}>Supports Swaps</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setSupportsBridges(!supportsBridges)}
            >
              <Ionicons
                name={supportsBridges ? 'checkbox' : 'square-outline'}
                size={20}
                color={supportsBridges ? '#3154A5' : '#6B7280'}
              />
              <Text style={styles.checkboxLabel}>Supports Bridges</Text>
            </TouchableOpacity>

            {supportsAirdrops && (
              <>
                <Text style={styles.label}>Max Batch Size</Text>
                <TextInput
                  style={styles.input}
                  value={maxBatchSize}
                  onChangeText={setMaxBatchSize}
                  placeholder="e.g., 1000"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                />
              </>
            )}

            <Text style={styles.label}>Cost Per Transaction</Text>
            <TextInput
              style={styles.input}
              value={costPerTransaction}
              onChangeText={setCostPerTransaction}
              placeholder="e.g., 0.001"
              placeholderTextColor="#9CA3AF"
              keyboardType="decimal-pad"
            />

            <Text style={styles.note}>
              * Required fields. Your chain will be pending verification.
            </Text>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.submitButton, loading && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <Text style={styles.submitButtonText}>Adding...</Text>
              ) : (
                <Text style={styles.submitButtonText}>Add Chain</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '90%',
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  form: {
    padding: 16,
    maxHeight: 600,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  typeButtonActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#3154A5',
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  typeButtonTextActive: {
    color: '#3154A5',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 12,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#111827',
  },
  note: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 16,
    fontStyle: 'italic',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  submitButton: {
    backgroundColor: '#3154A5',
  },
  disabledButton: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default AddPluggableChainModal;

