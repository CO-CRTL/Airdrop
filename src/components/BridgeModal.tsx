import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import BridgeService from '../services/BridgeService';
import { BridgeAsset, BridgeTransaction } from '../types/pySystem';

interface BridgeModalProps {
  visible: boolean;
  onClose: () => void;
  onBridgeComplete?: () => void;
}

const BridgeModal: React.FC<BridgeModalProps> = ({
  visible,
  onClose,
  onBridgeComplete,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [supportedAssets, setSupportedAssets] = useState<BridgeAsset[]>([]);
  const [selectedFromAsset, setSelectedFromAsset] = useState<BridgeAsset | null>(null);
  const [selectedToAsset, setSelectedToAsset] = useState<BridgeAsset | null>(null);
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [bridgeFee, setBridgeFee] = useState(0);
  const [estimatedTime, setEstimatedTime] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [recentTransactions, setRecentTransactions] = useState<BridgeTransaction[]>([]);

  useEffect(() => {
    if (visible && user?.userId) {
      loadBridgeData();
    }
  }, [visible, user?.userId]);

  const loadBridgeData = async () => {
    try {
      setIsLoading(true);
      const bridgeService = BridgeService.getInstance();
      
      const [assets, transactions] = await Promise.all([
        bridgeService.getSupportedAssets(),
        bridgeService.getBridgeTransactions(user!.userId),
      ]);
      
      setSupportedAssets(assets);
      setRecentTransactions(transactions.slice(0, 5)); // Show last 5 transactions
    } catch (error) {
      console.error('Error loading bridge data:', error);
      Alert.alert('Error', 'Failed to load bridge data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssetSelection = (asset: BridgeAsset, type: 'from' | 'to') => {
    if (type === 'from') {
      setSelectedFromAsset(asset);
      // Filter out the selected asset from "to" options
      if (selectedToAsset?.id === asset.id) {
        setSelectedToAsset(null);
      }
    } else {
      setSelectedToAsset(asset);
    }
  };

  const calculateBridgeAmount = async () => {
    if (!selectedFromAsset || !selectedToAsset || !fromAmount) {
      setToAmount('');
      setBridgeFee(0);
      setEstimatedTime('');
      return;
    }

    try {
      const bridgeService = BridgeService.getInstance();
      const fees = await bridgeService.getBridgeFees(
        selectedFromAsset.symbol,
        selectedToAsset.symbol,
        parseFloat(fromAmount)
      );

      // Simple conversion calculation (in production, this would use real exchange rates)
      const conversionRate = 1; // Placeholder
      const calculatedAmount = parseFloat(fromAmount) * conversionRate;
      const finalAmount = calculatedAmount - fees.fee;

      setToAmount(finalAmount.toFixed(6));
      setBridgeFee(fees.fee);
      setEstimatedTime(fees.estimatedTime);
    } catch (error) {
      console.error('Error calculating bridge amount:', error);
    }
  };

  useEffect(() => {
    calculateBridgeAmount();
  }, [selectedFromAsset, selectedToAsset, fromAmount]);

  const handleBridge = async () => {
    if (!selectedFromAsset || !selectedToAsset || !fromAmount || !toAmount) {
      Alert.alert('Invalid Input', 'Please select assets and enter amounts');
      return;
    }

    try {
      setIsLoading(true);
      const bridgeService = BridgeService.getInstance();
      const result = await bridgeService.createBridgeTransaction(
        user!.userId,
        selectedFromAsset.symbol,
        selectedToAsset.symbol,
        parseFloat(fromAmount),
        parseFloat(toAmount),
        selectedFromAsset.chain,
        selectedToAsset.chain
      );

      if (result.success) {
        Alert.alert(
          'Bridge Initiated',
          `Bridge transaction created successfully!\n\nOne-time address: ${result.oneTimeAddress}\n\nEstimated completion: ${estimatedTime}`
        );
        
        // Reset form
        setSelectedFromAsset(null);
        setSelectedToAsset(null);
        setFromAmount('');
        setToAmount('');
        setBridgeFee(0);
        setEstimatedTime('');
        
        await loadBridgeData();
        onBridgeComplete?.();
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Failed to create bridge transaction');
      }
    } catch (error) {
      console.error('Error bridging:', error);
      Alert.alert('Error', 'Failed to initiate bridge transaction');
    } finally {
      setIsLoading(false);
    }
  };

  const getAssetIcon = (asset: BridgeAsset): string => {
    if (asset.isStable) return '💵';
    if (asset.isGold) return '🥇';
    if (asset.isRealWorldAsset) return '🏠';
    return '🪙';
  };

  const getAssetCategory = (asset: BridgeAsset): string => {
    if (asset.isStable) return 'Stablecoin';
    if (asset.isGold) return 'Gold';
    if (asset.isRealWorldAsset) return 'Real World Asset';
    return 'Cryptocurrency';
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 500,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    section: {
      marginBottom: 20,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    assetGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    assetCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      minWidth: '45%',
      borderWidth: 2,
      borderColor: 'transparent',
    },
    selectedAsset: {
      borderColor: theme.colors.primary,
    },
    assetHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
    },
    assetIcon: {
      fontSize: 20,
      marginRight: 8,
    },
    assetSymbol: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    assetName: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginBottom: 2,
    },
    assetCategory: {
      fontSize: 10,
      color: theme.colors.primary,
      fontWeight: '500',
    },
    inputContainer: {
      marginBottom: 16,
    },
    inputLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 8,
    },
    input: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    bridgeInfo: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      marginBottom: 16,
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    infoLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    infoValue: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    actionButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    transactionCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      marginBottom: 8,
    },
    transactionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    transactionType: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    transactionStatus: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.primary,
    },
    transactionDetails: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 20,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
  });

  if (isLoading && supportedAssets.length === 0) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading bridge assets...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Bridge Assets</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* From Asset Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>From Asset</Text>
              <View style={styles.assetGrid}>
                {supportedAssets.map((asset) => (
                  <TouchableOpacity
                    key={`from_${asset.id}`}
                    style={[
                      styles.assetCard,
                      selectedFromAsset?.id === asset.id && styles.selectedAsset,
                    ]}
                    onPress={() => handleAssetSelection(asset, 'from')}
                  >
                    <View style={styles.assetHeader}>
                      <Text style={styles.assetIcon}>{getAssetIcon(asset)}</Text>
                      <Text style={styles.assetSymbol}>{asset.symbol}</Text>
                    </View>
                    <Text style={styles.assetName}>{asset.name}</Text>
                    <Text style={styles.assetCategory}>{getAssetCategory(asset)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* To Asset Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>To Asset</Text>
              <View style={styles.assetGrid}>
                {supportedAssets
                  .filter(asset => asset.id !== selectedFromAsset?.id)
                  .map((asset) => (
                    <TouchableOpacity
                      key={`to_${asset.id}`}
                      style={[
                        styles.assetCard,
                        selectedToAsset?.id === asset.id && styles.selectedAsset,
                      ]}
                      onPress={() => handleAssetSelection(asset, 'to')}
                    >
                      <View style={styles.assetHeader}>
                        <Text style={styles.assetIcon}>{getAssetIcon(asset)}</Text>
                        <Text style={styles.assetSymbol}>{asset.symbol}</Text>
                      </View>
                      <Text style={styles.assetName}>{asset.name}</Text>
                      <Text style={styles.assetCategory}>{getAssetCategory(asset)}</Text>
                    </TouchableOpacity>
                  ))}
              </View>
            </View>

            {/* Amount Input */}
            {selectedFromAsset && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Bridge Amount</Text>
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Amount ({selectedFromAsset.symbol})</Text>
                  <TextInput
                    style={styles.input}
                    value={fromAmount}
                    onChangeText={setFromAmount}
                    placeholder="Enter amount to bridge"
                    placeholderTextColor={theme.colors.textSecondary}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            )}

            {/* Bridge Information */}
            {selectedFromAsset && selectedToAsset && fromAmount && toAmount && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Bridge Details</Text>
                <View style={styles.bridgeInfo}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>From:</Text>
                    <Text style={styles.infoValue}>
                      {fromAmount} {selectedFromAsset.symbol}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>To:</Text>
                    <Text style={styles.infoValue}>
                      {toAmount} {selectedToAsset.symbol}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Bridge Fee:</Text>
                    <Text style={styles.infoValue}>
                      {bridgeFee.toFixed(6)} {selectedFromAsset.symbol}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Estimated Time:</Text>
                    <Text style={styles.infoValue}>{estimatedTime}</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Recent Transactions */}
            {recentTransactions.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent Transactions</Text>
                {recentTransactions.map((transaction) => (
                  <View key={transaction.id} style={styles.transactionCard}>
                    <View style={styles.transactionHeader}>
                      <Text style={styles.transactionType}>
                        {transaction.fromAsset} → {transaction.toAsset}
                      </Text>
                      <Text style={styles.transactionStatus}>
                        {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                      </Text>
                    </View>
                    <View style={styles.transactionDetails}>
                      <Text style={styles.infoLabel}>Amount:</Text>
                      <Text style={styles.infoValue}>
                        {transaction.fromAmount} {transaction.fromAsset}
                      </Text>
                    </View>
                    <View style={styles.transactionDetails}>
                      <Text style={styles.infoLabel}>Date:</Text>
                      <Text style={styles.infoValue}>
                        {transaction.createdAt.toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Action Buttons */}
            {selectedFromAsset && selectedToAsset && fromAmount && toAmount && (
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.primaryButton]}
                  onPress={handleBridge}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.actionButtonText}>Bridge Now</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default BridgeModal;
