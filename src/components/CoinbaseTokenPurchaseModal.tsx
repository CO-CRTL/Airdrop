import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CoinbaseTokenService, { TokenPurchaseInfo } from '../services/CoinbaseTokenService';

interface CoinbaseTokenPurchaseModalProps {
  visible: boolean;
  onClose: () => void;
  tokenSymbol?: string;
}

const CoinbaseTokenPurchaseModal: React.FC<CoinbaseTokenPurchaseModalProps> = ({
  visible,
  onClose,
  tokenSymbol = 'BTC'
}) => {
  const [purchaseInfo, setPurchaseInfo] = useState<TokenPurchaseInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coinbaseTokenService = CoinbaseTokenService.getInstance();

  useEffect(() => {
    if (visible && tokenSymbol) {
      loadPurchaseInfo();
    }
  }, [visible, tokenSymbol]);

  const loadPurchaseInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      const info = await coinbaseTokenService.getTokenPurchaseInfo(tokenSymbol);
      setPurchaseInfo(info);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load purchase information');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!purchaseInfo) return;

    try {
      // Open Coinbase purchase URL
      const canOpen = await Linking.canOpenURL(purchaseInfo.coinbaseUrl);
      if (canOpen) {
        await Linking.openURL(purchaseInfo.coinbaseUrl);
      } else {
        Alert.alert('Error', 'Cannot open Coinbase purchase page');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to open purchase page');
    }
  };

  const handleClose = () => {
    setPurchaseInfo(null);
    setError(null);
    onClose();
  };

  const renderPurchaseInfo = () => {
    if (!purchaseInfo) return null;

    return (
      <View style={styles.purchaseInfoContainer}>
        <View style={styles.tokenHeader}>
          <Text style={styles.tokenSymbol}>{purchaseInfo.tokenSymbol}</Text>
          <Text style={styles.tokenName}>{purchaseInfo.tokenName}</Text>
        </View>

        <View style={styles.priceContainer}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Coinbase Price:</Text>
            <Text style={styles.priceValue}>${purchaseInfo.coinbasePrice.toFixed(2)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Cardano Equivalent:</Text>
            <Text style={styles.priceValue}>${purchaseInfo.cardanoEquivalent.toFixed(2)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Minting Fees:</Text>
            <Text style={styles.priceValue}>${purchaseInfo.mintingFees.toFixed(2)}</Text>
          </View>
          <View style={[styles.priceRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Cost:</Text>
            <Text style={styles.totalValue}>${purchaseInfo.totalCost.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>Purchase Instructions:</Text>
          {purchaseInfo.instructions.map((instruction, index) => (
            <Text key={index} style={styles.instructionText}>
              {instruction}
            </Text>
          ))}
        </View>

        <View style={styles.disclaimerContainer}>
          <Text style={styles.disclaimerTitle}>Important:</Text>
          <Text style={styles.disclaimerText}>
            • You will pay Coinbase directly (we take 0% fees)
          </Text>
          <Text style={styles.disclaimerText}>
            • You cover all Cardano minting fees
          </Text>
          <Text style={styles.disclaimerText}>
            • All transactions are third-party (Coinbase ↔ You)
          </Text>
          <Text style={styles.disclaimerText}>
            • Purchased tokens go directly to dispenser
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Purchase {tokenSymbol} Token</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#10B981" />
              <Text style={styles.loadingText}>Loading purchase information...</Text>
            </View>
          )}

          {error && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={24} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {renderPurchaseInfo()}
        </ScrollView>

        {purchaseInfo && (
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.purchaseButton}
              onPress={handlePurchase}
              disabled={loading}
            >
              <Ionicons name="logo-bitcoin" size={20} color="#FFFFFF" />
              <Text style={styles.purchaseButtonText}>
                Purchase on Coinbase (${purchaseInfo.totalCost.toFixed(2)})
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F2937',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    color: '#9CA3AF',
    marginTop: 16,
    fontSize: 16,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  errorText: {
    color: '#EF4444',
    marginLeft: 8,
    flex: 1,
  },
  purchaseInfoContainer: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  tokenHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  tokenSymbol: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
  },
  tokenName: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 4,
  },
  priceContainer: {
    marginBottom: 20,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#4B5563',
  },
  totalRow: {
    borderBottomWidth: 0,
    borderTopWidth: 2,
    borderTopColor: '#10B981',
    paddingTop: 12,
    marginTop: 8,
  },
  priceLabel: {
    fontSize: 16,
    color: '#D1D5DB',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  instructionsContainer: {
    marginBottom: 20,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 14,
    color: '#D1D5DB',
    marginBottom: 8,
    lineHeight: 20,
  },
  disclaimerContainer: {
    backgroundColor: '#1F2937',
    borderRadius: 8,
    padding: 16,
  },
  disclaimerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F59E0B',
    marginBottom: 8,
  },
  disclaimerText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 4,
    lineHeight: 18,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  purchaseButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  purchaseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});

export default CoinbaseTokenPurchaseModal;
