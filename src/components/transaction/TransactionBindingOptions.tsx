/**
 * Transaction Binding Options Component
 * 
 * Universal binding options for all transaction types
 * Soul-bound OR expiry toggle
 * Contract terms check
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import UniversalTransactionBindingService, {
  TransactionType,
  BindingType,
} from '../../services/UniversalTransactionBindingService';

interface TransactionBindingOptionsProps {
  transactionType: TransactionType;
  contractTerms: {
    allowsSoulBound: boolean;
    allowsExpiry: boolean;
    allowsUnFrack: boolean;
  };
  onBindingChange: (binding: BindingType, soulBound?: boolean, expiresAt?: Date) => void;
}

const TransactionBindingOptions: React.FC<TransactionBindingOptionsProps> = ({
  transactionType,
  contractTerms,
  onBindingChange,
}) => {
  const [binding, setBinding] = useState<BindingType>('standard');
  const [soulBound, setSoulBound] = useState(false);
  const [expiresAt, setExpiresAt] = useState<Date | undefined>(undefined);

  const handleBindingChange = (newBinding: BindingType) => {
    setBinding(newBinding);
    
    if (newBinding === 'soul_bound') {
      setSoulBound(true);
      setExpiresAt(undefined);
      onBindingChange('soul_bound', true, undefined);
    } else if (newBinding === 'expiring') {
      setSoulBound(false);
      // Default to 30 days from now
      const defaultExpiry = new Date();
      defaultExpiry.setDate(defaultExpiry.getDate() + 30);
      setExpiresAt(defaultExpiry);
      onBindingChange('expiring', false, defaultExpiry);
    } else {
      setSoulBound(false);
      setExpiresAt(undefined);
      onBindingChange('standard', false, undefined);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Transaction Binding</Text>
      <Text style={styles.subtitle}>Every transaction type can have soul-bound OR expiry</Text>

      {/* Binding Type Selection */}
      <View style={styles.optionsContainer}>
        <TouchableOpacity
          style={[
            styles.optionButton,
            binding === 'standard' && styles.selectedOption,
            !contractTerms.allowsSoulBound && !contractTerms.allowsExpiry && binding === 'standard' && styles.onlyOption,
          ]}
          onPress={() => handleBindingChange('standard')}
        >
          <Ionicons
            name={binding === 'standard' ? 'radio-button-on' : 'radio-button-off'}
            size={20}
            color={binding === 'standard' ? '#3154A5' : '#6B7280'}
          />
          <Text style={[styles.optionText, binding === 'standard' && styles.selectedOptionText]}>
            Standard
          </Text>
        </TouchableOpacity>

        {contractTerms.allowsSoulBound && (
          <TouchableOpacity
            style={[
              styles.optionButton,
              binding === 'soul_bound' && styles.selectedOption,
            ]}
            onPress={() => handleBindingChange('soul_bound')}
          >
            <Ionicons
              name={binding === 'soul_bound' ? 'radio-button-on' : 'radio-button-off'}
              size={20}
              color={binding === 'soul_bound' ? '#3154A5' : '#6B7280'}
            />
            <Text style={[styles.optionText, binding === 'soul_bound' && styles.selectedOptionText]}>
              Soul-Bound
            </Text>
          </TouchableOpacity>
        )}

        {contractTerms.allowsExpiry && (
          <TouchableOpacity
            style={[
              styles.optionButton,
              binding === 'expiring' && styles.selectedOption,
            ]}
            onPress={() => handleBindingChange('expiring')}
          >
            <Ionicons
              name={binding === 'expiring' ? 'radio-button-on' : 'radio-button-off'}
              size={20}
              color={binding === 'expiring' ? '#3154A5' : '#6B7280'}
            />
            <Text style={[styles.optionText, binding === 'expiring' && styles.selectedOptionText]}>
              Expiring
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Binding Details */}
      {binding === 'soul_bound' && (
        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Ionicons name="lock-closed" size={20} color="#10B981" />
            <Text style={styles.detailText}>
              This transaction will be soul-bound and cannot be transferred
            </Text>
          </View>
        </View>
      )}

      {binding === 'expiring' && expiresAt && (
        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Ionicons name="time" size={20} color="#F59E0B" />
            <Text style={styles.detailText}>
              Expires: {expiresAt.toLocaleDateString()}
            </Text>
          </View>
          {contractTerms.allowsUnFrack && (
            <View style={styles.detailRow}>
              <Ionicons name="refresh" size={20} color="#3154A5" />
              <Text style={styles.detailText}>
                Un-Frack available after expiry
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Contract Terms Info */}
      <View style={styles.contractInfo}>
        <Text style={styles.contractTitle}>Contract Terms:</Text>
        <View style={styles.contractRow}>
          <Ionicons
            name={contractTerms.allowsSoulBound ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={contractTerms.allowsSoulBound ? '#10B981' : '#EF4444'}
          />
          <Text style={styles.contractText}>Soul-Bound: {contractTerms.allowsSoulBound ? 'Allowed' : 'Not Allowed'}</Text>
        </View>
        <View style={styles.contractRow}>
          <Ionicons
            name={contractTerms.allowsExpiry ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={contractTerms.allowsExpiry ? '#10B981' : '#EF4444'}
          />
          <Text style={styles.contractText}>Expiry: {contractTerms.allowsExpiry ? 'Allowed' : 'Not Allowed'}</Text>
        </View>
        <View style={styles.contractRow}>
          <Ionicons
            name={contractTerms.allowsUnFrack ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={contractTerms.allowsUnFrack ? '#10B981' : '#EF4444'}
          />
          <Text style={styles.contractText}>Un-Frack: {contractTerms.allowsUnFrack ? 'Allowed' : 'Not Allowed'}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 16,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    marginRight: 8,
    marginBottom: 8,
    minWidth: 120,
  },
  selectedOption: {
    borderColor: '#3154A5',
    backgroundColor: '#F0F4FF',
  },
  onlyOption: {
    borderColor: '#10B981',
  },
  optionText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  selectedOptionText: {
    color: '#3154A5',
    fontWeight: '600',
  },
  detailsContainer: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#111827',
    marginLeft: 8,
  },
  contractInfo: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  contractTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  contractRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  contractText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
});

export default TransactionBindingOptions;

