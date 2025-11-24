import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface Transaction {
  txHash: string;
  status: 'pending' | 'validating' | 'confirmed' | 'failed';
  chain: string;
  type: string;
  timestamp: Date;
}

interface OnChainActionIndicatorProps {
  isProcessing: boolean;
  transactions?: Transaction[];
  onHover?: () => void;
}

const OnChainActionIndicator: React.FC<OnChainActionIndicatorProps> = ({
  isProcessing,
  transactions = [],
  onHover,
}) => {
  const { theme } = useTheme();
  const [showTooltip, setShowTooltip] = useState(false);

  if (!isProcessing && transactions.length === 0) return null;

  const pendingTransactions = transactions.filter(tx => 
    tx.status === 'pending' || tx.status === 'validating'
  );

  return (
    <>
      <TouchableOpacity
        style={styles.container}
        onPress={() => setShowTooltip(true)}
        onLongPress={() => setShowTooltip(true)}
      >
        {isProcessing ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <Ionicons name="pulse" size={16} color={theme.colors.primary} />
        )}
      </TouchableOpacity>

      <Modal
        transparent
        visible={showTooltip}
        animationType="fade"
        onRequestClose={() => setShowTooltip(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowTooltip(false)}
        >
          <View style={[styles.tooltip, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.tooltipHeader}>
              <Text style={[styles.tooltipTitle, { color: theme.colors.text }]}>
                On-Chain Transactions
              </Text>
              <TouchableOpacity onPress={() => setShowTooltip(false)}>
                <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {transactions.length === 0 ? (
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                No transactions in validation process
              </Text>
            ) : (
              <View style={styles.transactionsList}>
                {transactions.map((tx, index) => (
                  <View key={index} style={[styles.transactionItem, { borderColor: theme.colors.border }]}>
                    <View style={styles.transactionHeader}>
                      <Text style={[styles.txHash, { color: theme.colors.text }]} numberOfLines={1}>
                        {tx.txHash.substring(0, 16)}...
                      </Text>
                      <View style={[
                        styles.statusBadge,
                        tx.status === 'confirmed' && { backgroundColor: '#10B981' },
                        tx.status === 'validating' && { backgroundColor: '#F59E0B' },
                        tx.status === 'pending' && { backgroundColor: '#6B7280' },
                        tx.status === 'failed' && { backgroundColor: '#EF4444' },
                      ]}>
                        <Text style={styles.statusText}>
                          {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.txDetails, { color: theme.colors.textSecondary }]}>
                      {tx.chain.toUpperCase()} • {tx.type}
                    </Text>
                    <Text style={[styles.txTime, { color: theme.colors.textSecondary }]}>
                      {tx.timestamp.toLocaleTimeString()}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  tooltip: {
    borderRadius: 12,
    padding: 16,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  tooltipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  tooltipTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    padding: 20,
  },
  transactionsList: {
    maxHeight: 400,
  },
  transactionItem: {
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 8,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  txHash: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  txDetails: {
    fontSize: 12,
    marginBottom: 4,
  },
  txTime: {
    fontSize: 11,
  },
});

export default OnChainActionIndicator;

