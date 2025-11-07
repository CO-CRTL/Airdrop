/**
 * Barcode Mint Panel
 * 
 * Mints barcodes with 0 fees (ERGO)
 * On-chain covered by people
 * Includes image and immutable record of sales
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ErgoBadgeMintingService from '../../services/ErgoBadgeMintingService';

interface BarcodeMintPanelProps {
  walletAddress: string;
}

const BarcodeMintPanel: React.FC<BarcodeMintPanelProps> = ({ walletAddress }) => {
  const [barcodeData, setBarcodeData] = useState('');
  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [minting, setMinting] = useState(false);
  const [barcodeImage, setBarcodeImage] = useState<string | null>(null);

  const ergoService = ErgoBadgeMintingService.getInstance();

  const generateBarcode = (data: string): string => {
    // In production, this would use a barcode generation library
    // For now, return a placeholder
    // Would generate actual barcode image (Code128, QR, etc.)
    return `barcode_${data}_${Date.now()}`;
  };

  const handleMint = async () => {
    if (!barcodeData || !itemName) {
      Alert.alert('Error', 'Please fill in barcode data and item name');
      return;
    }

    setMinting(true);

    try {
      // Generate barcode image
      const barcodeImg = generateBarcode(barcodeData);
      setBarcodeImage(barcodeImg);

      // Mint on ERGO (0 fees)
      const result = await ergoService.mintBadge({
        recipientAddress: walletAddress,
        title: `Barcode: ${itemName}`,
        description: `Barcode for ${itemName} - Sales record: ${barcodeData}`,
        imageUrl: barcodeImg, // Barcode image included
        platform: 'barcode',
        metadata: {
          barcodeData,
          itemName,
          price: price || '0',
          mintedAt: new Date().toISOString(),
          salesRecord: barcodeData, // Immutable record of sales
        },
      });

      if (result.success) {
        Alert.alert(
          'Success',
          `Barcode minted successfully!\n\nERGO TX: ${result.transactionHash?.substring(0, 16)}...\n\n0 fees - on-chain covered by people!`
        );
        // Reset form
        setBarcodeData('');
        setItemName('');
        setPrice('');
        setBarcodeImage(null);
      } else {
        Alert.alert('Error', result.error || 'Failed to mint barcode');
      }
    } catch (error) {
      console.error('Mint error:', error);
      Alert.alert('Error', 'Failed to mint barcode');
    } finally {
      setMinting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="barcode" size={24} color="#3154A5" />
        <Text style={styles.title}>Mint Barcode</Text>
      </View>

      <Text style={styles.description}>
        Mint barcodes with 0 fees on ERGO. Includes image and immutable record of sales.
      </Text>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Barcode Data *</Text>
          <TextInput
            style={styles.input}
            value={barcodeData}
            onChangeText={setBarcodeData}
            placeholder="Enter barcode data (e.g., product SKU)"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Item Name *</Text>
          <TextInput
            style={styles.input}
            value={itemName}
            onChangeText={setItemName}
            placeholder="Product/item name"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Price (optional)</Text>
          <TextInput
            style={styles.input}
            value={price}
            onChangeText={setPrice}
            placeholder="0.00"
            placeholderTextColor="#9CA3AF"
            keyboardType="decimal-pad"
          />
        </View>

        {barcodeImage && (
          <View style={styles.barcodePreview}>
            <Text style={styles.barcodeLabel}>Barcode Preview:</Text>
            <View style={styles.barcodePlaceholder}>
              <Ionicons name="barcode" size={48} color="#6B7280" />
              <Text style={styles.barcodeText}>{barcodeData}</Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.mintButton, minting && styles.mintButtonDisabled]}
          onPress={handleMint}
          disabled={minting}
        >
          <Ionicons name="rocket" size={20} color="#FFFFFF" />
          <Text style={styles.mintButtonText}>
            {minting ? 'Minting...' : 'Mint Barcode (0 Fees)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoBox}>
        <Ionicons name="information-circle" size={16} color="#10B981" />
        <Text style={styles.infoText}>
          Barcode fees are free, no friction. 0 fees on ERGO - on-chain costs covered by people. Includes barcode image and immutable sales record.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginLeft: 8,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  form: {
    gap: 12,
  },
  inputGroup: {
    gap: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
  },
  barcodePreview: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  barcodeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  barcodePlaceholder: {
    alignItems: 'center',
    padding: 16,
  },
  barcodeText: {
    fontSize: 12,
    color: '#6B7280',
    fontFamily: 'monospace',
    marginTop: 8,
  },
  mintButton: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  mintButtonDisabled: {
    opacity: 0.6,
  },
  mintButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#065F46',
    lineHeight: 18,
  },
});

export default BarcodeMintPanel;

