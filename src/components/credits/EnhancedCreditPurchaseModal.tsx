import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
  Picker
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CALLERSCreditService from '../../services/CALLERSCreditService';
import PaymentService from '../../services/PaymentService';
import { useAuth } from '../../context/UnifiedAuthContext';
import ApplePayService from '../../services/ApplePayService';

interface EnhancedCreditPurchaseModalProps {
  visible: boolean;
  onClose: () => void;
  onPurchase: (credits: number, price: number, method: string) => void;
  currentCredits: number;
}

const EnhancedCreditPurchaseModal: React.FC<EnhancedCreditPurchaseModalProps> = ({
  visible,
  onClose,
  onPurchase,
  currentCredits
}) => {
  const [creditAmount, setCreditAmount] = useState<string>('1000');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('snek');
  const [selectedCurrency, setSelectedCurrency] = useState<string>('USD');
  const [pricing, setPricing] = useState({
    credits: 1000,
    paymentAmount: 1.0,
    currency: 'USD',
    symbol: 'SNEK',
    method: null as any,
    requiresBridge: false,
    bridgeInstructions: '',
    localPricing: null as any
  });
  const [isLoading, setIsLoading] = useState(false);
  const [applePayAvailable, setApplePayAvailable] = useState(false);
  const [checkingApplePay, setCheckingApplePay] = useState(false);

  const { user } = useAuth();
  const creditService = CALLERSCreditService.getInstance();
  const paymentService = PaymentService.getInstance();
  const applePayService = ApplePayService.getInstance();

  const paymentMethods = paymentService.getPaymentMethods();
  const supportedCurrencies = paymentService.getSupportedCurrencies();

  // Check Apple Pay availability
  useEffect(() => {
    const checkApplePay = async () => {
      if (selectedPaymentMethod === 'applepay') {
        setCheckingApplePay(true);
        try {
          const available = await applePayService.isApplePayAvailable();
          setApplePayAvailable(available);
        } catch (error) {
          console.error('Error checking Apple Pay:', error);
          setApplePayAvailable(false);
        } finally {
          setCheckingApplePay(false);
        }
      } else {
        setApplePayAvailable(false);
      }
    };

    checkApplePay();
  }, [selectedPaymentMethod]);

  // Calculate pricing when inputs change
  useEffect(() => {
    const amount = parseInt(creditAmount) || 0;
    if (amount > 0) {
      try {
        const paymentInfo = paymentService.calculatePaymentAmount(
          amount,
          selectedPaymentMethod,
          selectedCurrency
        );
        setPricing(paymentInfo);
      } catch (error) {
        console.error('Pricing calculation error:', error);
      }
    }
  }, [creditAmount, selectedPaymentMethod, selectedCurrency]);

  const handlePurchase = async () => {
    const amount = parseInt(creditAmount);
    if (amount < 100) {
      Alert.alert('Minimum Purchase', 'Minimum purchase is 100 CALLERS credits');
      return;
    }

    if (amount > 1000000) {
      Alert.alert('Maximum Purchase', 'Maximum single purchase is 1,000,000 CALLERS credits');
      return;
    }

    // Check minimum for card payments
    if ((selectedPaymentMethod === 'paypal' || selectedPaymentMethod === 'stripe' || selectedPaymentMethod === 'applepay') && amount < 10000) {
      Alert.alert('Minimum Card Payment', 'Minimum card payment is $10.00 (10,000 CALLERS credits)');
      return;
    }

    // Check wallet requirement for Apple Pay
    if (selectedPaymentMethod === 'applepay') {
      if (!user?.walletAddress) {
        Alert.alert(
          'Wallet Required',
          'Apple Pay requires a connected wallet for secret signing. Please connect your wallet first.',
          [
            {
              text: 'OK',
              style: 'default'
            }
          ]
        );
        return;
      }

      if (!applePayAvailable && !checkingApplePay) {
        Alert.alert(
          'Apple Pay Not Available',
          'Apple Pay is not available on this device. Please use Safari on iOS/macOS or ensure Apple Pay is set up in your device settings.',
          [
            {
              text: 'OK',
              style: 'default'
            }
          ]
        );
        return;
      }
    }

    setIsLoading(true);
    try {
      const result = await paymentService.processPayment({
        userId: user?.userId || 'current-user',
        creditAmount: amount,
        paymentMethod: selectedPaymentMethod,
        currency: selectedCurrency,
        amount: pricing.paymentAmount,
        walletAddress: user?.walletAddress // Pass wallet address for Apple Pay
      });

      if (result.success) {
        let message = `You've purchased ${amount.toLocaleString()} CALLERS credits!`;
        
        if (selectedPaymentMethod === 'snek' && result.snekBurned) {
          message += `\n\n🔥 ${result.snekBurned.toLocaleString()} SNEK burned (90%)`;
          if (result.snekKept) {
            message += `\n💰 ${result.snekKept.toLocaleString()} SNEK kept (10%)`;
          }
        }
        
        if (result.requiresBridge) {
          message += `\n\n⚠️ Bridge required: ${result.bridgeInstructions}`;
        }

        Alert.alert(
          'Purchase Successful!',
          message,
          [
            {
              text: 'OK',
              onPress: () => {
                onPurchase(amount, pricing.paymentAmount, selectedPaymentMethod);
                onClose();
              }
            }
          ]
        );
      } else {
        Alert.alert('Purchase Failed', result.error || 'Unknown error occurred');
      }
    } catch (error) {
      Alert.alert('Purchase Failed', 'An error occurred during purchase');
    } finally {
      setIsLoading(false);
    }
  };

  const quickAmounts = [1000, 5000, 10000, 25000, 50000, 100000];

  const formatPrice = (price: number, symbol: string) => {
    if (price < 1) {
      return `${symbol}${price.toFixed(6)}`;
    } else if (price < 100) {
      return `${symbol}${price.toFixed(2)}`;
    } else {
      return `${symbol}${price.toLocaleString()}`;
    }
  };

  const getPaymentMethodIcon = (methodId: string) => {
    const method = paymentMethods.find(m => m.id === methodId);
    return method?.icon || '💳';
  };

  const getPaymentMethodColor = (methodId: string) => {
    const method = paymentMethods.find(m => m.id === methodId);
    return method?.color || '#6B7280';
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Purchase CALLERS Credits</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Current Balance */}
            <View style={styles.currentBalance}>
              <Text style={styles.balanceLabel}>Current Balance</Text>
              <Text style={styles.balanceAmount}>
                {currentCredits.toLocaleString()} CALLERS
              </Text>
            </View>

            {/* Credit Amount Input */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Amount of Credits</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.creditInput}
                  value={creditAmount}
                  onChangeText={setCreditAmount}
                  placeholder="Enter amount"
                  keyboardType="numeric"
                  maxLength={10}
                />
                <Text style={styles.creditLabel}>CALLERS</Text>
              </View>
            </View>

            {/* Quick Amount Buttons */}
            <View style={styles.quickAmountsSection}>
              <Text style={styles.quickAmountsLabel}>Quick Amounts</Text>
              <View style={styles.quickAmountsGrid}>
                {quickAmounts.map(amount => (
                  <TouchableOpacity
                    key={amount}
                    style={[
                      styles.quickAmountButton,
                      creditAmount === amount.toString() && styles.quickAmountButtonActive
                    ]}
                    onPress={() => setCreditAmount(amount.toString())}
                  >
                    <Text style={[
                      styles.quickAmountText,
                      creditAmount === amount.toString() && styles.quickAmountTextActive
                    ]}>
                      {amount.toLocaleString()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Payment Method Selection */}
            <View style={styles.paymentMethodSection}>
              <Text style={styles.paymentMethodLabel}>Payment Method</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.paymentMethodsContainer}>
                  {paymentMethods.map(method => {
                    const isApplePay = method.id === 'applepay';
                    const needsWallet = isApplePay && !user?.walletAddress;
                    const isChecking = isApplePay && checkingApplePay;
                    const isUnavailable = isApplePay && !applePayAvailable && !checkingApplePay;
                    
                    return (
                      <TouchableOpacity
                        key={method.id}
                        style={[
                          styles.paymentMethodCard,
                          selectedPaymentMethod === method.id && styles.paymentMethodCardActive,
                          (needsWallet || isUnavailable) && styles.paymentMethodCardDisabled,
                          { borderColor: method.color }
                        ]}
                        onPress={() => {
                          if (needsWallet) {
                            Alert.alert(
                              'Wallet Required',
                              'Apple Pay requires a connected wallet for secret signing. Please connect your wallet first.'
                            );
                            return;
                          }
                          if (isUnavailable) {
                            Alert.alert(
                              'Apple Pay Not Available',
                              'Apple Pay is not available on this device.'
                            );
                            return;
                          }
                          setSelectedPaymentMethod(method.id);
                        }}
                        disabled={isChecking}
                      >
                        {isChecking ? (
                          <ActivityIndicator size="small" color={method.color} />
                        ) : (
                          <>
                            <Text style={styles.paymentMethodIcon}>{method.icon}</Text>
                            <Text style={styles.paymentMethodName}>{method.name}</Text>
                            <Text style={styles.paymentMethodSymbol}>{method.symbol}</Text>
                            {method.requiresBridge && (
                              <View style={styles.bridgeIndicator}>
                                <Text style={styles.bridgeText}>Bridge</Text>
                              </View>
                            )}
                            {isApplePay && needsWallet && (
                              <View style={styles.walletRequiredIndicator}>
                                <Text style={styles.walletRequiredText}>Wallet Required</Text>
                              </View>
                            )}
                            {isApplePay && isUnavailable && (
                              <View style={styles.unavailableIndicator}>
                                <Text style={styles.unavailableText}>Not Available</Text>
                              </View>
                            )}
                          </>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </View>

            {/* Apple Pay Info */}
            {selectedPaymentMethod === 'applepay' && (
              <View style={styles.applePayInfo}>
                <View style={styles.applePayHeader}>
                  <Ionicons name="lock-closed" size={16} color="#000000" />
                  <Text style={styles.applePayTitle}>Apple Pay with Secret Signing</Text>
                </View>
                <Text style={styles.applePayDescription}>
                  Your payment is secured with cryptographic wallet signing. Connect your Cardano wallet to enable Apple Pay with on-chain verification.
                </Text>
                {!user?.walletAddress && (
                  <View style={styles.walletWarning}>
                    <Ionicons name="warning" size={16} color="#DC2626" />
                    <Text style={styles.walletWarningText}>
                      Please connect your wallet to use Apple Pay
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Currency Selection (for card payments) */}
            {pricing.method?.type === 'card' && (
              <View style={styles.currencySection}>
                <Text style={styles.currencyLabel}>Currency</Text>
                <View style={styles.currencyPicker}>
                  {supportedCurrencies.map(currency => {
                    const currencyInfo = paymentService.getLocalCurrencyPricing(currency);
                    return (
                      <TouchableOpacity
                        key={currency}
                        style={[
                          styles.currencyOption,
                          selectedCurrency === currency && styles.currencyOptionActive
                        ]}
                        onPress={() => setSelectedCurrency(currency)}
                      >
                        <Text style={styles.currencySymbol}>
                          {currencyInfo?.symbol || currency}
                        </Text>
                        <Text style={styles.currencyCode}>{currency}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Pricing Display */}
            <View style={styles.pricingSection}>
              <Text style={styles.pricingLabel}>Pricing</Text>
              <View style={styles.pricingDetails}>
                <View style={styles.pricingRow}>
                  <Text style={styles.pricingKey}>Credits:</Text>
                  <Text style={styles.pricingValue}>{pricing.credits.toLocaleString()}</Text>
                </View>
                <View style={styles.pricingRow}>
                  <Text style={styles.pricingKey}>Payment Amount:</Text>
                  <Text style={styles.pricingValue}>
                    {formatPrice(pricing.paymentAmount, pricing.symbol)}
                  </Text>
                </View>
                {pricing.localPricing && (
                  <View style={styles.pricingRow}>
                    <Text style={styles.pricingKey}>Local Price:</Text>
                    <Text style={styles.pricingValue}>
                      {pricing.localPricing.symbol}{pricing.localPricing.roundedPrice}
                    </Text>
                  </View>
                )}
                {pricing.requiresBridge && (
                  <View style={styles.pricingRow}>
                    <Text style={styles.pricingKey}>Bridge Required:</Text>
                    <Text style={[styles.pricingValue, styles.bridgeText]}>
                      {pricing.bridgeInstructions}
                    </Text>
                  </View>
                )}
                <View style={[styles.pricingRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total:</Text>
                  <Text style={styles.totalValue}>
                    {formatPrice(pricing.paymentAmount, pricing.symbol)}
                  </Text>
                </View>
              </View>
            </View>

            {/* SNEK Burn Information */}
            {selectedPaymentMethod === 'snek' && (
              <View style={styles.snekBurnInfo}>
                <View style={styles.snekBurnHeader}>
                  <Text style={styles.snekBurnIcon}>🔥</Text>
                  <Text style={styles.snekBurnTitle}>SNEK Distribution</Text>
                </View>
                <Text style={styles.snekBurnDescription}>
                  90% of your SNEK payment will be burned to $BURNSNEK, reducing the total supply and increasing scarcity. 10% goes to platform development.
                </Text>
                <View style={styles.snekBurnStats}>
                  <View style={styles.snekBurnRow}>
                    <Text style={styles.snekBurnLabel}>Burn (90%):</Text>
                    <Text style={styles.snekBurnAmount}>
                      {(pricing.paymentAmount * 0.9).toLocaleString()} SNEK
                    </Text>
                  </View>
                  <View style={styles.snekBurnRow}>
                    <Text style={styles.snekBurnLabel}>Keep (10%):</Text>
                    <Text style={styles.snekKeepAmount}>
                      {(pricing.paymentAmount * 0.1).toLocaleString()} SNEK
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Payment Info */}
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Ionicons name="information-circle" size={16} color="#6B7280" />
                <Text style={styles.infoText}>
                  $1 = 1,000 CALLERS credits
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="shield-checkmark" size={16} color="#6B7280" />
                <Text style={styles.infoText}>
                  Secure payments • No hidden fees
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="refresh" size={16} color="#6B7280" />
                <Text style={styles.infoText}>
                  Credits never expire • No refunds
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Purchase Button */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.purchaseButton, isLoading && styles.purchaseButtonDisabled]}
              onPress={handlePurchase}
              disabled={isLoading || parseInt(creditAmount) < 100}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text style={styles.purchaseButtonIcon}>
                    {getPaymentMethodIcon(selectedPaymentMethod)}
                  </Text>
                  <Text style={styles.purchaseButtonText}>
                    Purchase {pricing.credits.toLocaleString()} Credits
                  </Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={styles.purchaseTotal}>
              Total: {formatPrice(pricing.paymentAmount, pricing.symbol)}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '95%',
    maxHeight: '90%',
    maxWidth: 600,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 20,
  },
  currentBalance: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginVertical: 16,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3154A5',
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  creditInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  creditLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 8,
  },
  quickAmountsSection: {
    marginBottom: 20,
  },
  quickAmountsLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  quickAmountsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickAmountButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  quickAmountButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  quickAmountTextActive: {
    color: '#FFFFFF',
  },
  paymentMethodSection: {
    marginBottom: 20,
  },
  paymentMethodLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  paymentMethodsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  paymentMethodCard: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    minWidth: 100,
  },
  paymentMethodCardActive: {
    backgroundColor: '#F0F9FF',
    borderColor: '#3154A5',
  },
  paymentMethodIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  paymentMethodName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  paymentMethodSymbol: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  bridgeIndicator: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  bridgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#92400E',
  },
  currencySection: {
    marginBottom: 20,
  },
  currencyLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  currencyPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  currencyOptionActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 4,
  },
  currencyCode: {
    fontSize: 12,
    color: '#6B7280',
  },
  pricingSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  pricingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  pricingDetails: {
    gap: 8,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricingKey: {
    fontSize: 14,
    color: '#6B7280',
  },
  pricingValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 8,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3154A5',
  },
  snekBurnInfo: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  snekBurnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  snekBurnIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  snekBurnTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  snekBurnDescription: {
    fontSize: 14,
    color: '#7F1D1D',
    lineHeight: 20,
    marginBottom: 12,
  },
  snekBurnStats: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
  },
  snekBurnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  snekBurnLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#7F1D1D',
  },
  snekBurnAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#DC2626',
  },
  snekKeepAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
  },
  infoSection: {
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  purchaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 8,
    gap: 8,
  },
  purchaseButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  purchaseButtonIcon: {
    fontSize: 20,
  },
  purchaseButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  purchaseTotal: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  paymentMethodCardDisabled: {
    opacity: 0.5,
    backgroundColor: '#F3F4F6',
  },
  walletRequiredIndicator: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  walletRequiredText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#92400E',
  },
  unavailableIndicator: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  unavailableText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#DC2626',
  },
  applePayInfo: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#000000',
  },
  applePayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  applePayTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  applePayDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  walletWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#DC2626',
  },
  walletWarningText: {
    fontSize: 14,
    color: '#DC2626',
    marginLeft: 8,
    fontWeight: '500',
  },
});

export default EnhancedCreditPurchaseModal;
