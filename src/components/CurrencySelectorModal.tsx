import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CurrencyService from '../services/CurrencyService';

interface CurrencySelectorModalProps {
  visible: boolean;
  onClose: () => void;
  onCurrencySelect: (currency: string) => void;
  currentPreference: {
    displayCurrency: string;
    conversionCurrency: string;
    isDefault: boolean;
  };
}

const CurrencySelectorModal: React.FC<CurrencySelectorModalProps> = ({
  visible,
  onClose,
  onCurrencySelect,
  currentPreference,
}) => {
  const [supportedCurrencies, setSupportedCurrencies] = useState<Array<{
    code: string;
    symbol: string;
    name: string;
    type: string;
  }>>([]);
  const [loading, setLoading] = useState(false);
  const currencyService = CurrencyService.getInstance();

  useEffect(() => {
    if (visible) {
      loadSupportedCurrencies();
    }
  }, [visible]);

  const loadSupportedCurrencies = async () => {
    try {
      setLoading(true);
      const currencies = currencyService.getSupportedCurrencies();
      setSupportedCurrencies(currencies);
    } catch (error) {
      console.error('Error loading supported currencies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCurrencySelect = (currencyCode: string) => {
    if (currencyCode === 'USD') {
      // Reset to default: ₳1 = $X
      currencyService.setUserPreference({
        displayCurrency: 'USD',
        conversionCurrency: 'ADA',
        isDefault: true
      });
    } else {
      // Set to: $1 = X currency
      currencyService.setUserPreference({
        displayCurrency: 'USD',
        conversionCurrency: currencyCode,
        isDefault: false
      });
    }
    
    onCurrencySelect(currencyCode);
    onClose();
  };

  const renderCurrencyGroup = (title: string, currencies: Array<{
    code: string;
    symbol: string;
    name: string;
    type: string;
  }>) => (
    <View style={styles.currencyGroup}>
      <Text style={styles.groupTitle}>{title}</Text>
      {currencies.map((currency) => (
        <TouchableOpacity
          key={currency.code}
          style={[
            styles.currencyOption,
            currentPreference.conversionCurrency === currency.code && styles.currencyOptionActive
          ]}
          onPress={() => handleCurrencySelect(currency.code)}
        >
          <View style={styles.currencyInfo}>
            <Text style={styles.currencySymbol}>{currency.symbol}</Text>
            <View style={styles.currencyDetails}>
              <Text style={styles.currencyCode}>{currency.code}</Text>
              <Text style={styles.currencyName}>{currency.name}</Text>
            </View>
          </View>
          {currentPreference.conversionCurrency === currency.code && (
            <Ionicons name="checkmark" size={20} color="#3154A5" />
          )}
        </TouchableOpacity>
      ))}
    </View>
  );

  const cryptoCurrencies = supportedCurrencies.filter(c => c.type === 'crypto');
  const fiatCurrencies = supportedCurrencies.filter(c => c.type === 'fiat');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.currencyIcon}>
                <Ionicons name="cash" size={24} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Currency Settings</Text>
                <Text style={styles.headerSubtitle}>USD is always the base currency</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.explanationContainer}>
              <Text style={styles.explanationTitle}>How Currency Works</Text>
              <Text style={styles.explanationText}>
                • USD is always the base currency{'\n'}
                • Default: ₳1 = $X (ADA to USD){'\n'}
                • Custom: $1 = X (USD to selected currency){'\n'}
                • This teaches the key concept of currency conversion
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading currencies...</Text>
              </View>
            ) : (
              <>
                {renderCurrencyGroup('Default (ADA)', [
                  { code: 'USD', symbol: '$', name: 'US Dollar', type: 'fiat' }
                ])}
                
                {cryptoCurrencies.length > 0 && renderCurrencyGroup('Cryptocurrencies', cryptoCurrencies)}
                
                {fiatCurrencies.length > 0 && renderCurrencyGroup('Fiat Currencies', fiatCurrencies)}
              </>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.resetButton} onPress={() => handleCurrencySelect('USD')}>
              <Ionicons name="refresh" size={20} color="#3154A5" />
              <Text style={styles.resetButtonText}>Reset to Default</Text>
            </TouchableOpacity>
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
    width: '90%',
    maxWidth: 500,
    maxHeight: '90%',
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  explanationContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
  },
  explanationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  explanationText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  currencyGroup: {
    marginBottom: 24,
  },
  groupTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  currencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  currencyOptionActive: {
    backgroundColor: '#EBF4FF',
    borderColor: '#3154A5',
  },
  currencyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginRight: 12,
    minWidth: 30,
  },
  currencyDetails: {
    flex: 1,
  },
  currencyCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  currencyName: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    gap: 8,
  },
  resetButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3154A5',
  },
});

export default CurrencySelectorModal;
