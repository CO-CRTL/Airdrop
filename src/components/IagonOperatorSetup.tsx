/**
 * Iagon Operator Setup Component
 * Allows users to become Iagon operators and earn QP
 * Can connect via existing key OR sign up via OAuth to generate fresh key
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import IagonOperatorService from '../services/IagonOperatorService';
import OAuthService from '../services/OAuthService';

interface IagonOperatorSetupProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const IagonOperatorSetup: React.FC<IagonOperatorSetupProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [method, setMethod] = useState<'existing_key' | 'oauth_signup'>('oauth_signup');
  const [apiKey, setApiKey] = useState('');
  const [oauthProvider, setOauthProvider] = useState<'google' | 'discord' | 'github'>('google');
  const [iagonNodes, setIagonNodes] = useState('1');
  const [loading, setLoading] = useState(false);

  const handleBecomeOperator = async () => {
    if (!user?.userId) {
      Alert.alert('Error', 'Please log in first');
      return;
    }

    if (method === 'existing_key' && !apiKey.trim()) {
      Alert.alert('Error', 'Please enter your Iagon API key');
      return;
    }

    const nodes = parseInt(iagonNodes) || 1;
    if (nodes < 1) {
      Alert.alert('Error', 'Minimum 1 Iagon node required');
      return;
    }

    setLoading(true);
    try {
      const result = await IagonOperatorService.becomeOperator({
        userId: user.userId,
        method,
        apiKey: method === 'existing_key' ? apiKey : undefined,
        oauthProvider: method === 'oauth_signup' ? oauthProvider : undefined,
        iagonNodes: nodes,
      });

      if (result.success) {
        Alert.alert(
          'Success',
          `You are now an Iagon operator! ${result.qpEarned ? `Earned ${result.qpEarned} QP.` : ''}`,
          [
            {
              text: 'OK',
              onPress: () => {
                onSuccess?.();
                onClose();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to become operator');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to become operator');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Become Iagon Operator
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <Text style={[styles.description, { color: theme.colors.text }]}>
              Add Iagon to become an operator and earn QP. Connect via existing key or sign up via OAuth to generate a fresh key on your cloud.
            </Text>

            {/* Method Selection */}
            <View style={styles.methodContainer}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Connection Method
              </Text>
              
              <TouchableOpacity
                style={[
                  styles.methodOption,
                  method === 'oauth_signup' && styles.methodOptionSelected,
                  { borderColor: theme.colors.primary },
                ]}
                onPress={() => setMethod('oauth_signup')}
              >
                <Ionicons
                  name={method === 'oauth_signup' ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={theme.colors.primary}
                />
                <Text style={[styles.methodText, { color: theme.colors.text }]}>
                  Sign up via OAuth (Generate fresh key)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.methodOption,
                  method === 'existing_key' && styles.methodOptionSelected,
                  { borderColor: theme.colors.primary },
                ]}
                onPress={() => setMethod('existing_key')}
              >
                <Ionicons
                  name={method === 'existing_key' ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={theme.colors.primary}
                />
                <Text style={[styles.methodText, { color: theme.colors.text }]}>
                  Use existing API key
                </Text>
              </TouchableOpacity>
            </View>

            {/* OAuth Provider Selection */}
            {method === 'oauth_signup' && (
              <View style={styles.oauthContainer}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  OAuth Provider
                </Text>
                <View style={styles.oauthButtons}>
                  {(['google', 'discord', 'github'] as const).map((provider) => (
                    <TouchableOpacity
                      key={provider}
                      style={[
                        styles.oauthButton,
                        oauthProvider === provider && styles.oauthButtonSelected,
                        { borderColor: theme.colors.primary },
                      ]}
                      onPress={() => setOauthProvider(provider)}
                    >
                      <Text style={[styles.oauthButtonText, { color: theme.colors.text }]}>
                        {provider.charAt(0).toUpperCase() + provider.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* API Key Input */}
            {method === 'existing_key' && (
              <View style={styles.inputContainer}>
                <Text style={[styles.label, { color: theme.colors.text }]}>
                  Iagon API Key
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: theme.colors.surface, color: theme.colors.text },
                  ]}
                  value={apiKey}
                  onChangeText={setApiKey}
                  placeholder="Enter your Iagon API key"
                  placeholderTextColor={theme.colors.textSecondary}
                  secureTextEntry
                />
              </View>
            )}

            {/* Iagon Nodes */}
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: theme.colors.text }]}>
                Iagon Nodes (Minimum 1)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: theme.colors.surface, color: theme.colors.text },
                ]}
                value={iagonNodes}
                onChangeText={setIagonNodes}
                placeholder="1"
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType="numeric"
              />
            </View>

            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleBecomeOperator}
              disabled={loading}
            >
              {loading ? (
                <Text style={styles.submitButtonText}>Processing...</Text>
              ) : (
                <Text style={styles.submitButtonText}>Become Operator</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 12,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 5,
  },
  content: {
    flex: 1,
  },
  description: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  methodContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  methodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  methodOptionSelected: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
  methodText: {
    marginLeft: 10,
    fontSize: 14,
  },
  oauthContainer: {
    marginBottom: 20,
  },
  oauthButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  oauthButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  oauthButtonSelected: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
  oauthButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
  },
  submitButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default IagonOperatorSetup;


