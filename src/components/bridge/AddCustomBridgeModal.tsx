/**
 * Add Custom Bridge Modal
 * Allows users to add their own bridges
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MultiChainBridgeService, { CustomBridgeRequest } from '../../services/MultiChainBridgeService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface AddCustomBridgeModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const AddCustomBridgeModal: React.FC<AddCustomBridgeModalProps> = ({
  visible,
  onClose,
  onSuccess
}) => {
  const { user } = useAuth();
  const [chainId, setChainId] = useState('');
  const [chainName, setChainName] = useState('');
  const [bridgeProtocol, setBridgeProtocol] = useState('');
  const [apiEndpoint, setApiEndpoint] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [supportedAssets, setSupportedAssets] = useState('');
  const [loading, setLoading] = useState(false);

  const bridgeService = MultiChainBridgeService;

  const handleSubmit = async () => {
    if (!chainId || !chainName || !bridgeProtocol || !apiEndpoint) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (!user?.userId) {
      Alert.alert('Error', 'Please sign in to add a custom bridge');
      return;
    }

    try {
      setLoading(true);

      const request: CustomBridgeRequest = {
        chainId: chainId.toLowerCase().replace(/\s+/g, '_'),
        chainName,
        bridgeProtocol,
        apiEndpoint,
        description: description || undefined,
        website: website || undefined,
        supportedAssets: supportedAssets.split(',').map(s => s.trim()).filter(Boolean),
        addedBy: user.userId
      };

      const result = await bridgeService.addCustomBridge(request);

      if (result.success) {
        Alert.alert(
          'Success',
          'Custom bridge added! It will be available after verification.',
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
        Alert.alert('Error', result.error || 'Failed to add custom bridge');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add custom bridge');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setChainId('');
    setChainName('');
    setBridgeProtocol('');
    setApiEndpoint('');
    setDescription('');
    setWebsite('');
    setSupportedAssets('');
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
            <Text style={styles.modalTitle}>Add Custom Bridge</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.form}>
            <Text style={styles.label}>Chain ID *</Text>
            <TextInput
              style={styles.input}
              value={chainId}
              onChangeText={setChainId}
              placeholder="e.g., my_chain"
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.label}>Chain Name *</Text>
            <TextInput
              style={styles.input}
              value={chainName}
              onChangeText={setChainName}
              placeholder="e.g., My Custom Chain"
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.label}>Bridge Protocol *</Text>
            <TextInput
              style={styles.input}
              value={bridgeProtocol}
              onChangeText={setBridgeProtocol}
              placeholder="e.g., rosen, wanchain, custom"
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.label}>API Endpoint *</Text>
            <TextInput
              style={styles.input}
              value={apiEndpoint}
              onChangeText={setApiEndpoint}
              placeholder="https://api.example.com"
              placeholderTextColor="#9CA3AF"
              keyboardType="url"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe this bridge..."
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

            <Text style={styles.label}>Supported Assets</Text>
            <TextInput
              style={styles.input}
              value={supportedAssets}
              onChangeText={setSupportedAssets}
              placeholder="ETH, USDT, USDC (comma-separated)"
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.note}>
              * Required fields. Your bridge will be pending verification.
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
                <Text style={styles.submitButtonText}>Add Bridge</Text>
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
    maxHeight: 500,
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

export default AddCustomBridgeModal;

