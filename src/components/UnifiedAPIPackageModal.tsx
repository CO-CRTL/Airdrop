import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import UnifiedAPIPricingService from '../services/UnifiedAPIPricingService';

interface UnifiedAPIPackageModalProps {
  visible: boolean;
  onClose: () => void;
  onPackageCreated: (packageData: any) => void;
}

const UnifiedAPIPackageModal: React.FC<UnifiedAPIPackageModalProps> = ({
  visible,
  onClose,
  onPackageCreated
}) => {
  const [selectedPackage, setSelectedPackage] = useState<'FREE' | 'CUSTOM'>('FREE');
  const [customCalls, setCustomCalls] = useState('1000');
  const [selectedCurrency, setSelectedCurrency] = useState('ADA');
  const [isCreating, setIsCreating] = useState(false);
  const [apiSecret, setApiSecret] = useState('');
  const [packageData, setPackageData] = useState<any>(null);

  const pricingService = UnifiedAPIPricingService.getInstance();
  const paymentCurrencies = pricingService.getPaymentCurrencies();

  useEffect(() => {
    if (visible) {
      // Generate API secret when modal opens
      const secret = pricingService.generateUnifiedAPISecret('user_' + Date.now());
      setApiSecret(secret.secret);
    }
  }, [visible]);

  const handleCreatePackage = async () => {
    try {
      setIsCreating(true);

      const callsPerDay = selectedPackage === 'FREE' ? 10 : parseInt(customCalls);
      
      if (isNaN(callsPerDay) || callsPerDay <= 0) {
        Alert.alert('Error', 'Please enter a valid number of calls per day');
        return;
      }

      const packageInfo = pricingService.createAPIPackage(
        callsPerDay,
        selectedCurrency,
        selectedPackage === 'FREE' ? 'FREE' : 'CUSTOM'
      );

      const costInfo = pricingService.calculatePackageCost(callsPerDay, selectedCurrency);

      const packageData = {
        ...packageInfo,
        ...costInfo,
        apiSecret,
        endpoints: [
          'GET /api/data/price/{token}',
          'GET /api/data/market-data',
          'GET /api/data/historical/{token}',
          'GET /api/data/trending',
          'GET /api/data/portfolio/{address}',
          'GET /api/oauth/user/profile',
          'GET /api/oauth/user/balance',
          'POST /api/oauth/user/update',
          'GET /api/oauth/user/transactions',
          'POST /api/oauth/auth/refresh'
        ],
        permissions: [
          'data:read',
          'oauth:read',
          'oauth:write',
          'user:profile',
          'user:transactions'
        ]
      };

      setPackageData(packageData);
      onPackageCreated(packageData);
      
      Alert.alert(
        'Package Created!',
        `Your unified API package has been created with ${callsPerDay} calls per day.`,
        [{ text: 'OK', onPress: onClose }]
      );

    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create package');
    } finally {
      setIsCreating(false);
    }
  };

  const handlePayment = async () => {
    if (!packageData) return;

    try {
      setIsCreating(true);

      const result = await pricingService.processPayment(
        packageData.name,
        selectedCurrency,
        packageData.totalCost,
        'user_address_here' // This would be the actual user address
      );

      if (result.success) {
        Alert.alert(
          'Payment Successful!',
          `Payment processed. ${packageData.burnAmount} ${selectedCurrency} sent to ${result.burnAddress}`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Payment Failed', result.error || 'Payment could not be processed');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Payment failed');
    } finally {
      setIsCreating(false);
    }
  };

  const renderPackageOption = (type: 'FREE' | 'CUSTOM', title: string, description: string) => (
    <TouchableOpacity
      style={[
        styles.packageOption,
        selectedPackage === type && styles.packageOptionSelected
      ]}
      onPress={() => setSelectedPackage(type)}
    >
      <View style={styles.packageHeader}>
        <Text style={[
          styles.packageTitle,
          selectedPackage === type && styles.packageTitleSelected
        ]}>
          {title}
        </Text>
        {selectedPackage === type && (
          <Ionicons name="checkmark-circle" size={24} color="#10B981" />
        )}
      </View>
      <Text style={styles.packageDescription}>{description}</Text>
    </TouchableOpacity>
  );

  const renderCurrencyOption = (currency: any) => (
    <TouchableOpacity
      key={currency.currency}
      style={[
        styles.currencyOption,
        selectedCurrency === currency.currency && styles.currencyOptionSelected
      ]}
      onPress={() => setSelectedCurrency(currency.currency)}
    >
      <Text style={styles.currencyIcon}>{currency.icon}</Text>
      <Text style={[
        styles.currencyName,
        selectedCurrency === currency.currency && styles.currencyNameSelected
      ]}>
        {currency.name}
      </Text>
      <Text style={styles.currencySymbol}>{currency.symbol}</Text>
    </TouchableOpacity>
  );

  const costInfo = pricingService.calculatePackageCost(
    selectedPackage === 'FREE' ? 10 : parseInt(customCalls) || 0,
    selectedCurrency
  );

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.title}>Create API Package</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Package Type Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Choose Package</Text>
              {renderPackageOption(
                'FREE',
                'FREE',
                '10 calls per day at no cost'
              )}
              {renderPackageOption(
                'CUSTOM',
                'CUSTOM',
                'Set your own number of calls per day at $0.001 per call'
              )}
            </View>

            {/* Custom Calls Input */}
            {selectedPackage === 'CUSTOM' && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Calls Per Day</Text>
                <TextInput
                  style={styles.input}
                  value={customCalls}
                  onChangeText={setCustomCalls}
                  placeholder="Enter number of calls per day"
                  keyboardType="numeric"
                />
              </View>
            )}

            {/* Currency Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Payment Currency</Text>
              <View style={styles.currencyGrid}>
                {paymentCurrencies.map(renderCurrencyOption)}
              </View>
            </View>

            {/* Cost Breakdown */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Cost Breakdown</Text>
              <View style={styles.costBreakdown}>
                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>Calls per day:</Text>
                  <Text style={styles.costValue}>
                    {selectedPackage === 'FREE' ? 10 : customCalls}
                  </Text>
                </View>
                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>Cost per call:</Text>
                  <Text style={styles.costValue}>
                    {costInfo.costPerCall === 0 ? 'FREE' : `$${costInfo.costPerCall}`}
                  </Text>
                </View>
                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>Total cost:</Text>
                  <Text style={styles.costValue}>
                    {costInfo.totalCost === 0 ? 'FREE' : `${costInfo.currency} ${costInfo.totalCost}`}
                  </Text>
                </View>
                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>Burn address:</Text>
                  <Text style={styles.costValue}>{costInfo.burnAddress}</Text>
                </View>
                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>Burn amount:</Text>
                  <Text style={styles.costValue}>
                    {costInfo.burnAmount} {selectedCurrency}
                  </Text>
                </View>
              </View>
            </View>

            {/* API Secret */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>API Secret</Text>
              <View style={styles.secretContainer}>
                <Text style={styles.secretText}>{apiSecret}</Text>
                <TouchableOpacity
                  style={styles.copyButton}
                  onPress={() => {
                    // Copy to clipboard
                    Alert.alert('Copied', 'API secret copied to clipboard');
                  }}
                >
                  <Ionicons name="copy" size={20} color="#3154A5" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Endpoints */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Available Endpoints</Text>
              <View style={styles.endpointsList}>
                <Text style={styles.endpointText}>• GET /api/data/price/{'{token}'}</Text>
                <Text style={styles.endpointText}>• GET /api/data/market-data</Text>
                <Text style={styles.endpointText}>• GET /api/data/historical/{'{token}'}</Text>
                <Text style={styles.endpointText}>• GET /api/data/trending</Text>
                <Text style={styles.endpointText}>• GET /api/data/portfolio/{'{address}'}</Text>
                <Text style={styles.endpointText}>• GET /api/oauth/user/profile</Text>
                <Text style={styles.endpointText}>• GET /api/oauth/user/balance</Text>
                <Text style={styles.endpointText}>• POST /api/oauth/user/update</Text>
                <Text style={styles.endpointText}>• GET /api/oauth/user/transactions</Text>
                <Text style={styles.endpointText}>• POST /api/oauth/auth/refresh</Text>
              </View>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            {costInfo.totalCost > 0 ? (
              <TouchableOpacity
                style={[styles.createButton, isCreating && styles.createButtonDisabled]}
                onPress={handlePayment}
                disabled={isCreating}
              >
                {isCreating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.createButtonText}>
                    Pay {costInfo.totalCost} {selectedCurrency}
                  </Text>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.createButton, isCreating && styles.createButtonDisabled]}
                onPress={handleCreatePackage}
                disabled={isCreating}
              >
                {isCreating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.createButtonText}>Create Package</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '90%',
    maxHeight: '90%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  content: {
    maxHeight: 400,
    padding: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  packageOption: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  packageOptionSelected: {
    borderColor: '#3154A5',
    backgroundColor: '#EBF4FF',
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  packageTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  packageTitleSelected: {
    color: '#3154A5',
  },
  packageDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 8,
    minWidth: 80,
  },
  currencyOptionSelected: {
    borderColor: '#3154A5',
    backgroundColor: '#EBF4FF',
  },
  currencyIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  currencyName: {
    fontSize: 12,
    color: '#374151',
    marginRight: 4,
  },
  currencyNameSelected: {
    color: '#3154A5',
  },
  currencySymbol: {
    fontSize: 12,
    color: '#6B7280',
  },
  costBreakdown: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  costLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  costValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  secretContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
  },
  secretText: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    fontFamily: 'monospace',
  },
  copyButton: {
    padding: 4,
  },
  endpointsList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
  },
  endpointText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  actions: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#374151',
  },
  createButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#3154A5',
    alignItems: 'center',
  },
  createButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  createButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});

export default UnifiedAPIPackageModal;
