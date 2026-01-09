/**
 * Add NFT Modal
 * Allows users to add NFTs directly from wallet display
 * NFTs appear in their respective wallet for easy access in and out of app
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CryptoVoucherService from '../../services/CryptoVoucherService';
import TapToolsService from '../../services/TapToolsService';
import CardanoBlockchainService from '../../services/CardanoBlockchainService';

interface AddNFTModalProps {
  visible: boolean;
  onClose: () => void;
  walletAddress: string;
  onNFTAdded?: (nftId: string) => void;
}

const AddNFTModal: React.FC<AddNFTModalProps> = ({
  visible,
  onClose,
  walletAddress,
  onNFTAdded,
}) => {
  const [inputType, setInputType] = useState<'policy_id' | 'asset_id' | 'voucher_code'>('asset_id');
  const [inputValue, setInputValue] = useState('');
  const [adding, setAdding] = useState(false);
  const [nftInfo, setNftInfo] = useState<any>(null);

  const handleAdd = async () => {
    if (!inputValue.trim()) {
      Alert.alert('Error', 'Please enter a value');
      return;
    }

    setAdding(true);
    try {
      if (inputType === 'voucher_code') {
        // Add voucher by code
        const voucherService = CryptoVoucherService.getInstance();
        const voucher = await voucherService.getVoucherByCode(inputValue);
        
        if (!voucher) {
          Alert.alert('Error', 'Voucher not found');
          return;
        }
        
        // Verify voucher is held by wallet
        const verification = await voucherService.verifyVoucherHeldByWallet(
          voucher.id,
          walletAddress
        );
        
        if (!verification.verified) {
          Alert.alert('Error', 'Voucher not held by this wallet');
          return;
        }
        
        setNftInfo({
          type: 'voucher',
          name: `Voucher: ${voucher.amount} ${voucher.currency}`,
          code: voucher.voucherCode,
          amount: voucher.amount,
          currency: voucher.currency,
        });
      } else {
        // Add NFT by policy ID or asset ID
        const cardanoService = CardanoBlockchainService.getInstance();
        const assets = await cardanoService.getAddressAssets(walletAddress);
        
        let nft;
        if (inputType === 'asset_id') {
          nft = assets.find(a => a.assetId === inputValue || a.unit === inputValue);
        } else {
          nft = assets.find(a => a.policyId === inputValue);
        }
        
        if (!nft) {
          Alert.alert('Error', 'NFT not found in wallet');
          return;
        }
        
        setNftInfo({
          type: 'nft',
          name: nft.name || 'Unnamed NFT',
          assetId: nft.assetId,
          policyId: nft.policyId,
        });
      }
      
      Alert.alert('Success', 'NFT added to wallet display');
      onNFTAdded?.(nftInfo?.assetId || nftInfo?.code);
      onClose();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to add NFT');
    } finally {
      setAdding(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Add NFT to Wallet</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Input Type Selection */}
            <View style={styles.inputTypeContainer}>
              <TouchableOpacity
                style={[
                  styles.inputTypeButton,
                  inputType === 'asset_id' && styles.inputTypeButtonActive,
                ]}
                onPress={() => setInputType('asset_id')}
              >
                <Text
                  style={[
                    styles.inputTypeText,
                    inputType === 'asset_id' && styles.inputTypeTextActive,
                  ]}
                >
                  Asset ID
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.inputTypeButton,
                  inputType === 'policy_id' && styles.inputTypeButtonActive,
                ]}
                onPress={() => setInputType('policy_id')}
              >
                <Text
                  style={[
                    styles.inputTypeText,
                    inputType === 'policy_id' && styles.inputTypeTextActive,
                  ]}
                >
                  Policy ID
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.inputTypeButton,
                  inputType === 'voucher_code' && styles.inputTypeButtonActive,
                ]}
                onPress={() => setInputType('voucher_code')}
              >
                <Text
                  style={[
                    styles.inputTypeText,
                    inputType === 'voucher_code' && styles.inputTypeTextActive,
                  ]}
                >
                  Voucher Code
                </Text>
              </TouchableOpacity>
            </View>

            {/* Input Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>
                {inputType === 'asset_id' && 'Asset ID'}
                {inputType === 'policy_id' && 'Policy ID'}
                {inputType === 'voucher_code' && 'Voucher Code'}
              </Text>
              <TextInput
                style={styles.input}
                value={inputValue}
                onChangeText={setInputValue}
                placeholder={
                  inputType === 'asset_id'
                    ? 'Enter asset ID'
                    : inputType === 'policy_id'
                    ? 'Enter policy ID'
                    : 'Enter voucher code (e.g., VCHR-XXXX-XXXX-XXXX)'
                }
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {/* Info Box */}
            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={16} color="#6B7280" />
              <Text style={styles.infoText}>
                {inputType === 'voucher_code'
                  ? 'Enter a voucher code to add it to your wallet. The voucher must be held by this wallet.'
                  : 'Enter the NFT identifier to add it to your wallet display. The NFT must be in this wallet.'}
              </Text>
            </View>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.cancelButton, adding && styles.buttonDisabled]}
              onPress={onClose}
              disabled={adding}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addButton, adding && styles.buttonDisabled]}
              onPress={handleAdd}
              disabled={adding}
            >
              {adding ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                  <Text style={styles.addButtonText}>Add</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    padding: 20,
  },
  inputTypeContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  inputTypeButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  inputTypeButtonActive: {
    backgroundColor: '#3154A5',
  },
  inputTypeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  inputTypeTextActive: {
    color: '#FFFFFF',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  addButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#3154A5',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});

export default AddNFTModal;

























