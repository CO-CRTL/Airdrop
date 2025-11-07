/**
 * Credential Mint Panel
 * 
 * Component for minting credentials via Dispenser
 * Supports whitelist, supply locking, cross-chain backup, and print verification
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CredentialMintingService, { CredentialData } from '../../services/CredentialMintingService';

interface CredentialMintPanelProps {
  walletAddress: string;
}

const CredentialMintPanel: React.FC<CredentialMintPanelProps> = ({ walletAddress }) => {
  const [policyId, setPolicyId] = useState('');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [credentialType, setCredentialType] = useState<'degree' | 'license' | 'certification' | 'purchase' | 'authenticity'>('certification');
  const [minting, setMinting] = useState(false);
  const [mintAndPrint, setMintAndPrint] = useState(false);
  const [includeImage, setIncludeImage] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  const credentialService = CredentialMintingService.getInstance();

  const handleMint = async () => {
    if (!policyId || !certificateNumber || !recipientName) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setMinting(true);

    try {
      const credentialData: CredentialData = {
        certificateNumber,
        recipientName,
        recipientWallet: walletAddress,
        issueDate: new Date().toISOString(),
        credentialType,
        issuer: 'Institution', // Would come from policy
        includeImage, // Optional - affects on-chain fees and human visibility
        imageUrl: includeImage ? imageUrl : undefined,
        metadata: {
          policyId,
        }
      };

      const result = await credentialService.mintCredential({
        policyId,
        recipientWallet: walletAddress,
        credentialData,
        mintAndPrint,
      });

      if (result.success) {
        Alert.alert(
          'Success',
          `Credential minted successfully!\n\nCardano: ${result.cardanoTxHash?.substring(0, 16)}...\nERGO Backup: ${result.ergoBackupTxHash?.substring(0, 16)}...${result.printJobId ? `\nPrint Job: ${result.printJobId}` : ''}`
        );
        // Reset form
        setCertificateNumber('');
        setRecipientName('');
      } else {
        Alert.alert('Error', result.error || 'Failed to mint credential');
      }
    } catch (error) {
      console.error('Mint error:', error);
      Alert.alert('Error', 'Failed to mint credential');
    } finally {
      setMinting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="document-text" size={24} color="#3154A5" />
        <Text style={styles.title}>Mint Credential</Text>
      </View>

      <Text style={styles.description}>
        Mint on-chain credentials with whitelist support, supply locking, and cross-chain backup (ERGO 0 fees)
      </Text>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Policy ID *</Text>
          <TextInput
            style={styles.input}
            value={policyId}
            onChangeText={setPolicyId}
            placeholder="Enter institution policy ID"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Certificate Number *</Text>
          <TextInput
            style={styles.input}
            value={certificateNumber}
            onChangeText={setCertificateNumber}
            placeholder="e.g., CERT-2024-001"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Recipient Name *</Text>
          <TextInput
            style={styles.input}
            value={recipientName}
            onChangeText={setRecipientName}
            placeholder="Recipient full name"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        <View style={styles.checkboxGroup}>
          <TouchableOpacity
            style={styles.checkbox}
            onPress={() => setIncludeImage(!includeImage)}
          >
            <Ionicons
              name={includeImage ? 'checkbox' : 'square-outline'}
              size={24}
              color="#3154A5"
            />
            <Text style={styles.checkboxLabel}>
              Include Image (higher fees, more human visibility)
            </Text>
          </TouchableOpacity>
        </View>

        {includeImage && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Image URL (optional)</Text>
            <TextInput
              style={styles.input}
              value={imageUrl}
              onChangeText={setImageUrl}
              placeholder="https://example.com/image.png"
              placeholderTextColor="#9CA3AF"
            />
          </View>
        )}

        <View style={styles.checkboxGroup}>
          <TouchableOpacity
            style={styles.checkbox}
            onPress={() => setMintAndPrint(!mintAndPrint)}
          >
            <Ionicons
              name={mintAndPrint ? 'checkbox' : 'square-outline'}
              size={24}
              color="#3154A5"
            />
            <Text style={styles.checkboxLabel}>
              Mint and Print (one-step)
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.mintButton, minting && styles.mintButtonDisabled]}
          onPress={handleMint}
          disabled={minting}
        >
          <Ionicons name="rocket" size={20} color="#FFFFFF" />
          <Text style={styles.mintButtonText}>
            {minting ? 'Minting...' : 'Mint Credential'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoBox}>
        <Ionicons name="information-circle" size={16} color="#6B7280" />
        <Text style={styles.infoText}>
          All data is On-chain/Provider driven - NO platform fees. Only on-chain network fees apply.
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
  checkboxGroup: {
    marginTop: 8,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#374151',
  },
  mintButton: {
    backgroundColor: '#3154A5',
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
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
  },
});

export default CredentialMintPanel;

