import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import SNEKPaymentService from '../services/SNEKPaymentService';

interface SNEKPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (result: any) => void;
  adaAmount: number;
  userAddress: string;
  externalWalletAddress: string;
}

const SNEKPaymentModal: React.FC<SNEKPaymentModalProps> = ({
  visible,
  onClose,
  onSuccess,
  adaAmount,
  userAddress,
  externalWalletAddress
}) => {
  const snekService = SNEKPaymentService.getInstance();
  
  const [snekAmount, setSnekAmount] = useState(0);
  const [snekBalance, setSnekBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [liveRate, setLiveRate] = useState(213);
  const [rateSource, setRateSource] = useState('Static');

  useEffect(() => {
    if (visible) {
      const initializeData = async () => {
        await loadLiveRate();
        await calculateSNEKAmount();
        await checkBalance();
      };
      initializeData();
    }
  }, [visible, adaAmount]);

  const loadLiveRate = async () => {
    try {
      const rateData = await snekService.getLiveConversionRate();
      setLiveRate(rateData.adaToSnek);
      setRateSource(rateData.source);
    } catch (error) {
      console.error('Error loading live rate:', error);
    }
  };

  const calculateSNEKAmount = async () => {
    try {
      const amount = await snekService.calculateSNEKAmount(adaAmount);
      setSnekAmount(amount);
    } catch (error) {
      console.error('Error calculating SNEK amount:', error);
      // Fallback to static calculation
      const amount = Math.ceil(adaAmount * liveRate);
      setSnekAmount(amount);
    }
  };

  const checkBalance = async () => {
    try {
      setLoading(true);
      const balanceCheck = await snekService.checkSNEKBalance(userAddress, snekAmount);
      setSnekBalance(balanceCheck.currentBalance);
    } catch (error) {
      console.error('Error checking SNEK balance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProcessPayment = async () => {
    try {
      setProcessing(true);
      
      const result = await snekService.processSNEKPayment({
        userAddress,
        externalWalletAddress,
        amountAda: adaAmount,
        snekAmount,
        burnAddress: snekService.getBurnAddress()
      });

      if (result.success) {
        Alert.alert(
          'Payment Successful!',
          `Successfully burned ${result.snekBurned} SNEK and claimed ${result.adaClaimed} ADA`,
          [
            {
              text: 'OK',
              onPress: () => {
                onSuccess(result);
                onClose();
              }
            }
          ]
        );
      } else {
        Alert.alert('Payment Failed', result.message);
      }
    } catch (error) {
      console.error('Error processing SNEK payment:', error);
      Alert.alert('Error', 'Failed to process SNEK payment');
    } finally {
      setProcessing(false);
    }
  };

  const handleClose = () => {
    setSnekAmount(0);
    setSnekBalance(0);
    onClose();
  };

  const hasEnoughSNEK = snekBalance >= snekAmount;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.title}>Pay with SNEK</Text>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.iconContainer}>
            <Ionicons name="flame" size={64} color="#FF6B35" />
          </View>

          <Text style={styles.description}>
            Pay for your ADA claim using SNEK tokens. 100% of the SNEK will be burned.
          </Text>

          {/* Payment Details */}
          <View style={styles.paymentDetails}>
            <Text style={styles.sectionTitle}>Payment Details</Text>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>ADA Amount:</Text>
              <Text style={styles.detailValue}>{adaAmount} ADA</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>SNEK Required:</Text>
              <Text style={styles.detailValue}>{snekAmount.toLocaleString()} SNEK</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Conversion Rate:</Text>
              <Text style={styles.detailValue}>1 ADA = {liveRate} SNEK</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Rate Source:</Text>
              <Text style={[styles.detailValue, styles.rateSource]}>{rateSource}</Text>
            </View>
          </View>

          {/* Balance Check */}
          <View style={styles.balanceContainer}>
            <Text style={styles.sectionTitle}>Your SNEK Balance</Text>
            
            {loading ? (
              <Text style={styles.loadingText}>Checking balance...</Text>
            ) : (
              <View style={styles.balanceInfo}>
                <Text style={styles.balanceAmount}>{snekBalance.toLocaleString()} SNEK</Text>
                <View style={styles.balanceStatus}>
                  {hasEnoughSNEK ? (
                    <View style={styles.successStatus}>
                      <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                      <Text style={styles.successText}>Sufficient balance</Text>
                    </View>
                  ) : (
                    <View style={styles.errorStatus}>
                      <Ionicons name="close-circle" size={20} color="#EF4444" />
                      <Text style={styles.errorText}>
                        Need {(snekAmount - snekBalance).toLocaleString()} more SNEK
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </View>

          {/* Burn Information */}
          <View style={styles.burnInfo}>
            <Ionicons name="information-circle" size={20} color="#F59E0B" />
            <Text style={styles.burnInfoText}>
              All SNEK tokens will be permanently burned and sent to the burn address. This action cannot be undone.
            </Text>
          </View>

          {/* Burn Address */}
          <View style={styles.burnAddressContainer}>
            <Text style={styles.burnAddressLabel}>Burn Address:</Text>
            <Text style={styles.burnAddressText}>
              {snekService.getBurnAddress().substring(0, 20)}...{snekService.getBurnAddress().substring(snekService.getBurnAddress().length - 20)}
            </Text>
          </View>

          {/* Warning */}
          <View style={styles.warningContainer}>
            <Ionicons name="warning" size={20} color="#EF4444" />
            <Text style={styles.warningText}>
              Make sure you have enough SNEK tokens in your wallet before proceeding. The transaction cannot be reversed.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="Cancel"
            onPress={handleClose}
            variant="outline"
            style={styles.cancelButton}
          />
          <Button
            title={processing ? 'Processing...' : 'Pay with SNEK'}
            onPress={handleProcessPayment}
            loading={processing}
            disabled={!hasEnoughSNEK || loading}
            style={[styles.payButton, !hasEnoughSNEK && styles.disabledButton]}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  closeButton: {
    padding: 8,
    marginRight: 12
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333'
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30
  },
  paymentDetails: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  detailLabel: {
    fontSize: 14,
    color: '#666'
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333'
  },
  rateSource: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic'
  },
  balanceContainer: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20
  },
  loadingText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center'
  },
  balanceInfo: {
    alignItems: 'center'
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8
  },
  balanceStatus: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  successStatus: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  successText: {
    fontSize: 14,
    color: '#10B981',
    marginLeft: 6,
    fontWeight: '500'
  },
  errorStatus: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  errorText: {
    fontSize: 14,
    color: '#EF4444',
    marginLeft: 6,
    fontWeight: '500'
  },
  burnInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F59E0B',
    marginBottom: 16
  },
  burnInfoText: {
    fontSize: 14,
    color: '#92400E',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20
  },
  burnAddressContainer: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16
  },
  burnAddressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8
  },
  burnAddressText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#666',
    backgroundColor: '#fff',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 20
  },
  warningText: {
    fontSize: 14,
    color: '#DC2626',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    gap: 12
  },
  cancelButton: {
    flex: 1
  },
  payButton: {
    flex: 1,
    backgroundColor: '#FF6B35'
  },
  disabledButton: {
    backgroundColor: '#9CA3AF'
  }
});

export default SNEKPaymentModal;
