import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert
} from 'react-native';
import ClaimingService, { ClaimingTransactionDetails } from '../services/ClaimingService';

interface ClaimingTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (transactionDetails: ClaimingTransactionDetails) => void;
  userAddress: string;
  tokenPolicyId: string;
  tokenName: string;
  amount: number;
}

const ClaimingTransactionModal: React.FC<ClaimingTransactionModalProps> = ({
  visible,
  onClose,
  onConfirm,
  userAddress,
  tokenPolicyId,
  amount
}) => {
  const [transactionDetails, setTransactionDetails] = useState<ClaimingTransactionDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [networkFees, setNetworkFees] = useState<any>(null);
  const claimingService = ClaimingService.getInstance();

  useEffect(() => {
    if (visible) {
      fetchTransactionDetails();
    }
  }, [visible]);

  const fetchTransactionDetails = async () => {
    setLoading(true);
    try {
      const [details, fees] = await Promise.all([
        claimingService.getClaimingTransactionDetails(),
        claimingService.getNetworkFeeInfo()
      ]);
      
      setTransactionDetails(details);
      setNetworkFees(fees);
    } catch (error) {
      console.error('Error fetching transaction details:', error);
      Alert.alert('Error', 'Failed to fetch transaction details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (transactionDetails) {
      onConfirm(transactionDetails);
    }
  };

  const handleRefresh = () => {
    fetchTransactionDetails();
  };

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.modal}>
        <Text style={styles.title}>Claiming Transaction Details</Text>
        
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3154A5" />
            <Text style={styles.loadingText}>Fetching real-time fees...</Text>
          </View>
        ) : transactionDetails ? (
          <View style={styles.content}>
            {/* Transaction Breakdown */}
            <View style={styles.breakdownContainer}>
              <Text style={styles.sectionTitle}>Transaction Breakdown</Text>
              
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>Network Fee (Real-time):</Text>
                <Text style={styles.feeValue}>{transactionDetails.breakdown.networkFee.toFixed(6)} ADA</Text>
              </View>
              
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>Service Fee (Fixed):</Text>
                <Text style={styles.feeValue}>{transactionDetails.breakdown.serviceFee.toFixed(6)} ADA</Text>
              </View>
              
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>Security Value (Random):</Text>
                <Text style={styles.feeValue}>{transactionDetails.breakdown.securityValue.toFixed(6)} ADA</Text>
              </View>
              
              <View style={[styles.feeRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total Required:</Text>
                <Text style={styles.totalValue}>{transactionDetails.totalRequiredADA.toFixed(6)} ADA</Text>
              </View>
            </View>

            {/* Network Fee Info */}
            {networkFees && (
              <View style={styles.networkInfoContainer}>
                <Text style={styles.sectionTitle}>Current Network Fees</Text>
                <Text style={styles.networkInfoText}>
                  Min: {networkFees.minFeeADA} ADA | 
                  Max: {networkFees.maxFeeADA} ADA | 
                  Avg: {networkFees.averageFeeADA} ADA
                </Text>
                <Text style={styles.networkInfoText}>
                  Fee per byte: {networkFees.feePerByte} lovelace
                </Text>
                <Text style={styles.networkInfoText}>
                  Last updated: {new Date(networkFees.lastUpdated).toLocaleTimeString()}
                </Text>
              </View>
            )}

            {/* Security Notice */}
            <View style={styles.securityNotice}>
              <Text style={styles.securityTitle}>🔒 Security Notice</Text>
              <Text style={styles.securityText}>
                • You must send exactly {transactionDetails.totalRequiredADA.toFixed(6)} ADA
              </Text>
              <Text style={styles.securityText}>
                • 50% of your CO balance will be burned
              </Text>
              <Text style={styles.securityText}>
                • Transaction amount includes real-time network fees
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
                <Text style={styles.refreshButtonText}>Refresh Fees</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
                <Text style={styles.confirmButtonText}>Confirm Claim</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Failed to load transaction details</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchTransactionDetails}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    margin: 20,
    maxWidth: 400,
    width: '90%',
    maxHeight: '80%',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  content: {
    flex: 1,
  },
  breakdownContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  feeLabel: {
    fontSize: 14,
    color: '#666',
  },
  feeValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    marginTop: 8,
    paddingTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  networkInfoContainer: {
    backgroundColor: '#e3f2fd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  networkInfoText: {
    fontSize: 12,
    color: '#1976d2',
    marginBottom: 2,
  },
  securityNotice: {
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  securityTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#856404',
  },
  securityText: {
    fontSize: 12,
    color: '#856404',
    marginBottom: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  refreshButton: {
    backgroundColor: '#6c757d',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 0.45,
  },
  refreshButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: '600',
  },
  confirmButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 0.45,
  },
  confirmButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: '600',
  },
  errorContainer: {
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#dc3545',
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#dc3545',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 6,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: '#f8f9fa',
    paddingVertical: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  closeButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#6c757d',
  },
});

export default ClaimingTransactionModal;
