/**
 * Enhanced Code Mint Panel
 * 
 * Supports multiple code types:
 * - Barcode (for laser scanners)
 * - QR Code (for mobile)
 * - Upload Image
 * - Upload Document
 * 
 * All minted on-chain (Cardano + Ergo backup with 0 fees)
 * For credentials, citizenship, travel documents
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import ErgoBadgeMintingService from '../../services/ErgoBadgeMintingService';
import NmkrApiService from '../../services/NmkrApiService';

type CodeType = 'barcode' | 'qr' | 'image' | 'document';

interface CodeMintData {
  type: CodeType;
  data: string;
  title: string;
  metadata: {
    country?: string; // 'FR', 'UK', 'US'
    documentType?: 'passport' | 'visa' | 'citizenship' | 'travel_route';
    officialWallet?: string;
    routes?: string[];
  };
}

interface BarcodeMintPanelProps {
  walletAddress: string;
}

const BarcodeMintPanel: React.FC<BarcodeMintPanelProps> = ({ walletAddress }) => {
  const [codeType, setCodeType] = useState<CodeType>('barcode');
  const [barcodeData, setBarcodeData] = useState('');
  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [minting, setMinting] = useState(false);
  const [codeImage, setCodeImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  
  // Credential metadata
  const [country, setCountry] = useState('');
  const [documentType, setDocumentType] = useState<'passport' | 'visa' | 'citizenship' | 'travel_route'>('passport');
  const [officialWallet, setOfficialWallet] = useState('');
  const [routes, setRoutes] = useState('');

  const ergoService = ErgoBadgeMintingService.getInstance();
  const nmkrService = NmkrApiService.getInstance();

  const generateBarcode = async (data: string): Promise<string> => {
    // In production, use react-native-barcode-builder or similar
    // For now, return placeholder
    return `barcode_${data}_${Date.now()}`;
  };

  const generateQRCode = async (data: string): Promise<string> => {
    // In production, use react-native-qrcode-generator or similar
    // For now, return placeholder
    return `qr_${data}_${Date.now()}`;
  };

  const handleImageUpload = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setUploadedFile(result.assets[0].uri);
        setCodeImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleDocumentUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setUploadedFile(result.assets[0].uri);
        setCodeImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const uploadToIPFS = async (fileUri: string): Promise<string> => {
    // In production, upload to IPFS or similar
    // For now, return placeholder
    return `ipfs://${fileUri}_${Date.now()}`;
  };

  const handleMint = async () => {
    if (!itemName) {
      Alert.alert('Error', 'Please fill in item name');
      return;
    }

    if (codeType !== 'image' && codeType !== 'document' && !barcodeData) {
      Alert.alert('Error', 'Please fill in code data or upload file');
      return;
    }

    setMinting(true);

    try {
      let imageUrl: string;
      let metadata: any = {
        itemName,
        price: price || '0',
        mintedAt: new Date().toISOString(),
        codeType,
      };

      // Generate or get image based on type
      switch (codeType) {
        case 'barcode':
          imageUrl = await generateBarcode(barcodeData);
          metadata.barcodeData = barcodeData;
          metadata.salesRecord = barcodeData;
          break;
        case 'qr':
          imageUrl = await generateQRCode(barcodeData);
          metadata.qrData = barcodeData;
          break;
        case 'image':
        case 'document':
          if (!uploadedFile) {
            Alert.alert('Error', 'Please upload an image or document');
            setMinting(false);
            return;
          }
          imageUrl = await uploadToIPFS(uploadedFile);
          metadata.fileUri = uploadedFile;
          
          // Add credential metadata if provided
          if (country || documentType || officialWallet) {
            metadata.credential = {
              country,
              documentType,
              officialWallet,
              routes: routes.split(',').map(r => r.trim()).filter(Boolean),
            };
          }
          break;
      }

      // Mint on Cardano (primary)
      const cardanoResult = await nmkrService.mintNFT({
        recipientAddress: walletAddress,
        name: `${codeType === 'barcode' ? 'Barcode' : codeType === 'qr' ? 'QR Code' : codeType === 'image' ? 'Image' : 'Document'}: ${itemName}`,
        description: `${codeType} for ${itemName}`,
        image: imageUrl,
        metadata,
      });

      // Backup mint on ERGO (0 fees)
      const ergoResult = await ergoService.mintBadge({
        recipientAddress: walletAddress,
        title: `${codeType === 'barcode' ? 'Barcode' : codeType === 'qr' ? 'QR Code' : codeType === 'image' ? 'Image' : 'Document'}: ${itemName}`,
        description: `${codeType} for ${itemName}`,
        imageUrl,
        platform: codeType,
        metadata: {
          ...metadata,
          cardanoTxHash: cardanoResult.transactionHash,
        },
      });

      if (ergoResult.success) {
        Alert.alert(
          'Success',
          `Code minted successfully!\n\nCardano: ${cardanoResult.transactionHash?.substring(0, 16)}...\nERGO Backup: ${ergoResult.transactionHash?.substring(0, 16)}...\n\n0 fees on ERGO - on-chain covered by people!`
        );
        // Reset form
        setBarcodeData('');
        setItemName('');
        setPrice('');
        setCodeImage(null);
        setUploadedFile(null);
        setCountry('');
        setOfficialWallet('');
        setRoutes('');
      } else {
        Alert.alert('Error', ergoResult.error || 'Failed to mint code');
      }
    } catch (error) {
      console.error('Mint error:', error);
      Alert.alert('Error', 'Failed to mint code');
    } finally {
      setMinting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="barcode" size={24} color="#3154A5" />
        <Text style={styles.title}>Mint Code / Credential</Text>
      </View>

      <Text style={styles.description}>
        Mint barcodes (universal - any device/camera that allows, laser eyes), QR codes, images, or documents. All on-chain (Cardano + Ergo backup with 0 fees).
        Perfect for credentials, citizenship, and travel documents.
      </Text>

      <ScrollView style={styles.form}>
        {/* Code Type Selector */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Code Type *</Text>
          <View style={styles.typeSelector}>
            {(['barcode', 'qr', 'image', 'document'] as CodeType[]).map(type => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeButton,
                  codeType === type && styles.typeButtonActive,
                ]}
                onPress={() => {
                  setCodeType(type);
                  setCodeImage(null);
                  setUploadedFile(null);
                }}
              >
                <Ionicons
                  name={
                    type === 'barcode' ? 'barcode' :
                    type === 'qr' ? 'qr-code' :
                    type === 'image' ? 'image' : 'document'
                  }
                  size={20}
                  color={codeType === type ? '#FFFFFF' : '#6B7280'}
                />
                <Text
                  style={[
                    styles.typeButtonText,
                    codeType === type && styles.typeButtonTextActive,
                  ]}
                >
                  {type === 'barcode' ? 'Barcode (Laser)' :
                   type === 'qr' ? 'QR Code (Mobile)' :
                   type === 'image' ? 'Upload Image' : 'Upload Document'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Code Data Input (for barcode/QR) */}
        {(codeType === 'barcode' || codeType === 'qr') && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {codeType === 'barcode' ? 'Barcode Data *' : 'QR Code Data *'}
            </Text>
            <TextInput
              style={styles.input}
              value={barcodeData}
              onChangeText={setBarcodeData}
              placeholder={codeType === 'barcode' ? 'Enter barcode data (e.g., product SKU)' : 'Enter QR code data'}
              placeholderTextColor="#9CA3AF"
            />
          </View>
        )}

        {/* File Upload (for image/document) */}
        {(codeType === 'image' || codeType === 'document') && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {codeType === 'image' ? 'Upload Image *' : 'Upload Document *'}
            </Text>
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={codeType === 'image' ? handleImageUpload : handleDocumentUpload}
            >
              <Ionicons
                name={codeType === 'image' ? 'image-outline' : 'document-outline'}
                size={24}
                color="#3154A5"
              />
              <Text style={styles.uploadButtonText}>
                {uploadedFile ? 'File Selected' : `Choose ${codeType === 'image' ? 'Image' : 'Document'}`}
              </Text>
            </TouchableOpacity>
            {uploadedFile && (
              <Text style={styles.uploadedFileText}>{uploadedFile}</Text>
            )}
          </View>
        )}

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

        {/* Credential Metadata (for image/document) */}
        {(codeType === 'image' || codeType === 'document') && (
          <>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Country (optional)</Text>
              <TextInput
                style={styles.input}
                value={country}
                onChangeText={setCountry}
                placeholder="e.g., FR, UK, US"
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Document Type (optional)</Text>
              <View style={styles.typeSelector}>
                {(['passport', 'visa', 'citizenship', 'travel_route'] as const).map(type => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      styles.smallTypeButton,
                      documentType === type && styles.typeButtonActive,
                    ]}
                    onPress={() => setDocumentType(type)}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        documentType === type && styles.typeButtonTextActive,
                      ]}
                    >
                      {type.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Official Wallet (optional)</Text>
              <TextInput
                style={styles.input}
                value={officialWallet}
                onChangeText={setOfficialWallet}
                placeholder="Official wallet that issued this"
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Travel Routes (optional)</Text>
              <TextInput
                style={styles.input}
                value={routes}
                onChangeText={setRoutes}
                placeholder="Comma-separated routes (e.g., Paris, London, New York)"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </>
        )}

        {codeImage && (
          <View style={styles.barcodePreview}>
            <Text style={styles.barcodeLabel}>
              {codeType === 'barcode' ? 'Barcode' : codeType === 'qr' ? 'QR Code' : 'Preview'}:
            </Text>
            {codeType === 'image' || codeType === 'document' ? (
              <Image source={{ uri: codeImage }} style={styles.previewImage} />
            ) : (
              <View style={styles.barcodePlaceholder}>
                <Ionicons
                  name={codeType === 'barcode' ? 'barcode' : 'qr-code'}
                  size={48}
                  color="#6B7280"
                />
                <Text style={styles.barcodeText}>{barcodeData}</Text>
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.mintButton, minting && styles.mintButtonDisabled]}
          onPress={handleMint}
          disabled={minting}
        >
          <Ionicons name="rocket" size={20} color="#FFFFFF" />
          <Text style={styles.mintButtonText}>
            {minting ? 'Minting...' : `Mint ${codeType === 'barcode' ? 'Barcode' : codeType === 'qr' ? 'QR Code' : codeType === 'image' ? 'Image' : 'Document'} (0 Fees on ERGO)`}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.infoBox}>
        <Ionicons name="information-circle" size={16} color="#10B981" />
        <Text style={styles.infoText}>
          All codes minted on-chain (Cardano + Ergo backup). ERGO fees are free, no friction. Perfect for credentials, citizenship, travel documents from official wallets.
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
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  typeButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  smallTypeButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  typeButtonTextActive: {
    color: '#FFFFFF',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  uploadedFileText: {
    fontSize: 12,
    color: '#10B981',
    marginTop: 4,
    fontStyle: 'italic',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    resizeMode: 'contain',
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

