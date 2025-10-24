import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { usePhishingProtection } from '../components/PhishingProtectionProvider';
import ExternalRedirectService from '../services/ExternalRedirectService';

/**
 * Example component showing how to use the phishing protection system
 */
const PhishingProtectionExample: React.FC = () => {
  const {
    isInitialized,
    currentPhishingCode,
    canRefreshCode,
    cooldownRemaining,
    refreshPhishingCode,
    validateEmailPhishingCode,
    isEmailFromTrustedSource,
  } = usePhishingProtection();

  const [testEmailContent, setTestEmailContent] = useState('');

  const handleExternalLinkClick = async () => {
    const externalService = ExternalRedirectService.getInstance();
    
    const result = await externalService.handleProductClick({
      productId: 'test-product-123',
      provider: 'amazon',
      externalUrl: 'https://amazon.com/dp/test-product-123',
      productTitle: 'Test Product',
      price: 29.99,
      currency: 'USD'
    });

    if (result.success) {
      Alert.alert('Success', 'External link opened successfully');
    } else {
      Alert.alert('Error', result.error || 'Failed to open external link');
    }
  };

  const handleEmailValidation = async () => {
    if (!testEmailContent.trim()) {
      Alert.alert('Error', 'Please enter email content to test');
      return;
    }

    const isTrusted = await isEmailFromTrustedSource(testEmailContent);
    Alert.alert(
      'Email Validation Result',
      isTrusted ? 'Email is from trusted source' : 'Email is not from trusted source'
    );
  };

  const handleCodeValidation = async () => {
    if (!testEmailContent.trim()) {
      Alert.alert('Error', 'Please enter a code to test');
      return;
    }

    const isValid = await validateEmailPhishingCode(testEmailContent);
    Alert.alert(
      'Code Validation Result',
      isValid ? 'Code is valid' : 'Code is invalid or expired'
    );
  };

  if (!isInitialized) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>Initializing phishing protection...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Phishing Protection Example</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current Status</Text>
        <Text style={styles.statusText}>
          Phishing Code: {currentPhishingCode || 'Not available'}
        </Text>
        <Text style={styles.statusText}>
          Can Refresh: {canRefreshCode ? 'Yes' : 'No'}
        </Text>
        {cooldownRemaining && (
          <Text style={styles.statusText}>
            Cooldown: {cooldownRemaining} minutes
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>External Link Protection</Text>
        <TouchableOpacity style={styles.button} onPress={handleExternalLinkClick}>
          <Text style={styles.buttonText}>Test External Link (with validation)</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Email Validation</Text>
        <Text style={styles.inputLabel}>
          Enter email content or phishing code to test:
        </Text>
        <TouchableOpacity style={styles.button} onPress={handleEmailValidation}>
          <Text style={styles.buttonText}>Test Email Trust</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={handleCodeValidation}>
          <Text style={styles.buttonText}>Test Code Validation</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Code Management</Text>
        <TouchableOpacity 
          style={[styles.button, !canRefreshCode && styles.buttonDisabled]} 
          onPress={refreshPhishingCode}
          disabled={!canRefreshCode}
        >
          <Text style={[styles.buttonText, !canRefreshCode && styles.buttonTextDisabled]}>
            Refresh Phishing Code
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  section: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  statusText: {
    fontSize: 14,
    marginBottom: 8,
    color: '#666',
  },
  inputLabel: {
    fontSize: 14,
    marginBottom: 8,
    color: '#666',
  },
  button: {
    backgroundColor: '#3154A5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '500',
  },
  buttonTextDisabled: {
    color: '#999',
  },
});

export default PhishingProtectionExample;
