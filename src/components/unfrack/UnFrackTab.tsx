/**
 * Un-Frack Tab Component
 * 
 * Easter egg tab in Dispenser
 * Appears when expired NFT exists
 * Two options:
 * 1. Rejuvenate existing assets (extract ADA as chain gets cheaper)
 * 2. Mint a fresh one
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import UnFrackService, { ExpiredAsset, UnFrackOptions } from '../../services/UnFrackService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface UnFrackTabProps {
  walletAddress?: string;
}

const UnFrackTab: React.FC<UnFrackTabProps> = ({ walletAddress }) => {
  const { user } = useAuth();
  const [expiredAssets, setExpiredAssets] = useState<ExpiredAsset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<ExpiredAsset | null>(null);
  const [unFrackOptions, setUnFrackOptions] = useState<UnFrackOptions | null>(null);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const unfrackService = UnFrackService.getInstance();

  useEffect(() => {
    if (walletAddress) {
      loadExpiredAssets();
    }
  }, [walletAddress]);

  const loadExpiredAssets = async () => {
    if (!walletAddress) return;

    setLoading(true);
    try {
      const expired = await unfrackService.checkExpiredAssets(walletAddress);
      setExpiredAssets(expired);
      
      // Auto-select first expired asset if available
      if (expired.length > 0) {
        setSelectedAsset(expired[0]);
        await loadUnFrackOptions(expired[0].assetId);
      }
    } catch (error) {
      console.error('Error loading expired assets:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUnFrackOptions = async (assetId: string) => {
    try {
      const options = await unfrackService.getUnFrackOptions(assetId);
      setUnFrackOptions(options);
    } catch (error) {
      console.error('Error loading Un-Frack options:', error);
    }
  };

  const handleRejuvenate = async () => {
    if (!selectedAsset || !walletAddress) return;

    Alert.alert(
      'Rejuvenate Asset',
      `Extract ${unFrackOptions?.rejuvenate.adaExtracted.toFixed(2)} ADA and ${unFrackOptions?.rejuvenate.ergExtracted.toFixed(2)} ERG?\n\nThis will refresh the existing asset and boost the economy.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Rejuvenate',
          onPress: async () => {
            setProcessing(true);
            try {
              const result = await unfrackService.rejuvenateAsset({
                expiredAssetId: selectedAsset.assetId,
                walletAddress,
              });

              Alert.alert(
                'Success',
                `Asset rejuvenated!\n\nRecovered: ${result.adaRecovered.toFixed(2)} ADA, ${result.ergRecovered.toFixed(2)} ERG\nTransaction: ${result.transactionHash}`,
                [{ text: 'OK', onPress: () => loadExpiredAssets() }]
              );
            } catch (error) {
              Alert.alert('Error', error instanceof Error ? error.message : 'Failed to rejuvenate asset');
            } finally {
              setProcessing(false);
            }
          },
        },
      ]
    );
  };

  const handleMintFresh = async () => {
    if (!selectedAsset || !walletAddress) return;

    Alert.alert(
      'Mint Fresh Asset',
      `Mint a new asset using recovered ${unFrackOptions?.mintFresh.cost.ada.toFixed(2)} ADA and ${unFrackOptions?.mintFresh.cost.erg.toFixed(2)} ERG?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mint Fresh',
          onPress: async () => {
            setProcessing(true);
            try {
              const result = await unfrackService.mintFreshAsset({
                expiredAssetId: selectedAsset.assetId,
                walletAddress,
              });

              Alert.alert(
                'Success',
                `New asset minted!\n\nAsset ID: ${result.newAssetId}\nRecovered: ${result.adaRecovered.toFixed(2)} ADA, ${result.ergRecovered.toFixed(2)} ERG\nTransaction: ${result.transactionHash}`,
                [{ text: 'OK', onPress: () => loadExpiredAssets() }]
              );
            } catch (error) {
              Alert.alert('Error', error instanceof Error ? error.message : 'Failed to mint fresh asset');
            } finally {
              setProcessing(false);
            }
          },
        },
      ]
    );
  };

  // Easter egg: Only show if expired assets exist
  if (expiredAssets.length === 0 && !loading) {
    return null;
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#3154A5" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="egg" size={24} color="#F59E0B" />
        <Text style={styles.title}>Un-Frack</Text>
        <Text style={styles.subtitle}>Easter Egg: Expired Assets</Text>
      </View>

      <ScrollView style={styles.content}>
        {expiredAssets.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Expired Assets</Text>
            {expiredAssets.map((asset) => (
              <TouchableOpacity
                key={asset.assetId}
                style={[
                  styles.assetCard,
                  selectedAsset?.assetId === asset.assetId && styles.selectedAsset,
                ]}
                onPress={() => {
                  setSelectedAsset(asset);
                  loadUnFrackOptions(asset.assetId);
                }}
              >
                <Text style={styles.assetId}>{asset.assetId.substring(0, 20)}...</Text>
                <Text style={styles.assetType}>{asset.assetType.toUpperCase()}</Text>
                <Text style={styles.lockedValue}>
                  Locked: {asset.lockedValue.ada.toFixed(2)} ADA, {asset.lockedValue.erg.toFixed(2)} ERG
                </Text>
                {asset.contractTerms.allowsUnFrack && (
                  <Text style={styles.allowsUnFrack}>✓ Un-Frack Allowed</Text>
                )}
              </TouchableOpacity>
            ))}

            {selectedAsset && unFrackOptions && (
              <View style={styles.optionsContainer}>
                <Text style={styles.sectionTitle}>Un-Frack Options</Text>

                {/* Option 1: Rejuvenate */}
                {unFrackOptions.rejuvenate.available && (
                  <View style={styles.optionCard}>
                    <Text style={styles.optionTitle}>1. Rejuvenate Existing</Text>
                    <Text style={styles.optionDescription}>
                      Extract ADA as chain gets cheaper, incentivizes refreshing
                    </Text>
                    <Text style={styles.optionValue}>
                      Extract: {unFrackOptions.rejuvenate.adaExtracted.toFixed(2)} ADA, {unFrackOptions.rejuvenate.ergExtracted.toFixed(2)} ERG
                    </Text>
                    <Text style={styles.optionBoost}>
                      Economy Boost: {unFrackOptions.rejuvenate.economyBoost.toFixed(2)}
                    </Text>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.rejuvenateButton]}
                      onPress={handleRejuvenate}
                      disabled={processing}
                    >
                      {processing ? (
                        <ActivityIndicator color="#FFF" />
                      ) : (
                        <Text style={styles.actionButtonText}>Rejuvenate</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}

                {/* Option 2: Mint Fresh */}
                {unFrackOptions.mintFresh.available && (
                  <View style={styles.optionCard}>
                    <Text style={styles.optionTitle}>2. Mint Fresh</Text>
                    <Text style={styles.optionDescription}>
                      Mint a new asset using recovered value
                    </Text>
                    <Text style={styles.optionValue}>
                      Cost: {unFrackOptions.mintFresh.cost.ada.toFixed(2)} ADA, {unFrackOptions.mintFresh.cost.erg.toFixed(2)} ERG
                    </Text>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.mintFreshButton]}
                      onPress={handleMintFresh}
                      disabled={processing}
                    >
                      {processing ? (
                        <ActivityIndicator color="#FFF" />
                      ) : (
                        <Text style={styles.actionButtonText}>Mint Fresh</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 'auto',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#111827',
  },
  assetCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  selectedAsset: {
    borderColor: '#3154A5',
    backgroundColor: '#F0F4FF',
  },
  assetId: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  assetType: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  lockedValue: {
    fontSize: 12,
    color: '#059669',
    marginBottom: 4,
  },
  allowsUnFrack: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
    marginTop: 4,
  },
  optionsContainer: {
    marginTop: 24,
  },
  optionCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  optionValue: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '600',
    marginBottom: 8,
  },
  optionBoost: {
    fontSize: 12,
    color: '#F59E0B',
    marginBottom: 16,
  },
  actionButton: {
    backgroundColor: '#3154A5',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejuvenateButton: {
    backgroundColor: '#10B981',
  },
  mintFreshButton: {
    backgroundColor: '#3154A5',
  },
  actionButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default UnFrackTab;

