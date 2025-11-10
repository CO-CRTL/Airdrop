import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import AIProviderService from '../services/AIProviderService';
import { client } from '../config/amplify';

interface BulkKeysModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
}

interface KeyInput {
  providerId: string;
  apiKey: string;
  accessKeyId?: string; // For AWS
  secretAccessKey?: string; // For AWS
}

const BulkKeysModal: React.FC<BulkKeysModalProps> = ({
  visible,
  onClose,
  userId,
}) => {
  const { theme } = useTheme();
  const [keyInputs, setKeyInputs] = useState<KeyInput[]>([{ providerId: '', apiKey: '' }]);
  const [isSaving, setIsSaving] = useState(false);

  const availableProviders = AIProviderService.getAvailableProviders()
    .filter(p => p.requiresApiKey);

  useEffect(() => {
    if (visible) {
      // Reset to one empty input when modal opens
      setKeyInputs([{ providerId: '', apiKey: '' }]);
    }
  }, [visible]);

  const addKeyInput = () => {
    setKeyInputs([...keyInputs, { providerId: '', apiKey: '' }]);
  };

  const removeKeyInput = (index: number) => {
    if (keyInputs.length > 1) {
      setKeyInputs(keyInputs.filter((_, i) => i !== index));
    }
  };

  const updateKeyInput = (index: number, field: keyof KeyInput, value: string) => {
    const updated = [...keyInputs];
    updated[index] = { ...updated[index], [field]: value };
    setKeyInputs(updated);
  };

  const handleSave = async () => {
    if (!userId) {
      Alert.alert('Error', 'User ID not found. Please try again.');
      return;
    }

    setIsSaving(true);
    try {
      let savedCount = 0;
      const errors: string[] = [];
      
      for (const keyInput of keyInputs) {
        if (!keyInput.providerId || !keyInput.apiKey) {
          continue; // Skip empty inputs
        }

        // For AWS, combine access key ID and secret
        let finalApiKey = keyInput.apiKey;
        if (keyInput.providerId === 'aws_bedrock' && keyInput.accessKeyId && keyInput.secretAccessKey) {
          // Store AWS credentials as JSON string
          finalApiKey = JSON.stringify({
            accessKeyId: keyInput.accessKeyId,
            secretAccessKey: keyInput.secretAccessKey,
          });
        } else if (keyInput.providerId === 'aws_bedrock') {
          errors.push('AWS requires both Access Key ID and Secret Access Key');
          continue;
        }

        // Handle Iagon and Talos AI as login providers (not just AI providers)
        if (keyInput.providerId === 'iagon') {
          const IagonAuthService = (await import('../services/IagonAuthService')).default;
          const iagonService = IagonAuthService.getInstance();
          const authResult = await iagonService.signInWithIagon(finalApiKey);
          
          if (authResult.success && authResult.user) {
            // Track as OAuth connection
            try {
              await client.models.OAuthConnection.create({
                userId,
                provider: 'iagon',
                type: 'api_key',
                connectedAt: new Date().toISOString(),
              });
            } catch (error) {
              console.warn('Failed to track Iagon connection:', error);
            }
            savedCount++;
          } else {
            errors.push(`Iagon: ${authResult.error || 'Authentication failed'}`);
          }
        } else if (keyInput.providerId === 'talos_ai') {
          // Talos AI login (similar pattern - implement TalosAuthService if needed)
          // For now, save as AI provider and track as connection
          const result = await AIProviderService.addProvider(
            userId,
            keyInput.providerId as any,
            finalApiKey
          );

          if (result.success) {
            try {
              await client.models.OAuthConnection.create({
                userId,
                provider: 'talos_ai',
                type: 'api_key',
                connectedAt: new Date().toISOString(),
              });
            } catch (error) {
              console.warn('Failed to track Talos AI connection:', error);
            }
            savedCount++;
          } else {
            errors.push(`Talos AI: ${result.error || 'Failed to save'}`);
          }
        } else {
          // Save API key to AIProviderService for other providers
          const result = await AIProviderService.addProvider(
            userId,
            keyInput.providerId as any,
            finalApiKey
          );

          if (result.success) {
            // Track as OAuth connection equivalent (counted same as backup OAuth)
            try {
              await client.models.OAuthConnection.create({
                userId,
                provider: keyInput.providerId,
                type: 'api_key', // Mark as API key connection
                connectedAt: new Date().toISOString(),
              });
            } catch (error) {
              console.warn('Failed to track API key connection:', error);
              // Continue even if tracking fails
            }

            savedCount++;
          } else {
            errors.push(`${keyInput.providerId}: ${result.error || 'Failed to save'}`);
          }
        }
      }

      if (savedCount > 0) {
        Alert.alert(
          'Success',
          `Saved ${savedCount} API key(s). They are counted as login connections.${errors.length > 0 ? `\n\nErrors: ${errors.join(', ')}` : ''}`
        );
        setKeyInputs([{ providerId: '', apiKey: '' }]);
        onClose();
      } else if (errors.length > 0) {
        Alert.alert('Error', `Failed to save keys:\n${errors.join('\n')}`);
      } else {
        Alert.alert('Error', 'No valid keys were saved. Please fill in at least one provider and API key.');
      }
    } catch (error) {
      console.error('Error saving keys:', error);
      Alert.alert('Error', 'Failed to save keys. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Bulk API Keys
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Add multiple API keys at once. All keys registered here count as login connections (same as backup OAuth).
          </Text>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {keyInputs.map((input, index) => (
              <View key={index} style={[styles.keyInputGroup, { backgroundColor: theme.colors.card }]}>
                <View style={styles.keyInputHeader}>
                  <Text style={[styles.keyInputLabel, { color: theme.colors.text }]}>
                    Key #{index + 1}
                  </Text>
                  {keyInputs.length > 1 && (
                    <TouchableOpacity onPress={() => removeKeyInput(index)}>
                      <Ionicons name="trash" size={20} color="#DC2626" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Provider Selection */}
                <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>
                  Provider
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.providerScroll}>
                  <View style={styles.providerChips}>
                    {availableProviders.map((provider) => (
                      <TouchableOpacity
                        key={provider.providerId}
                        style={[
                          styles.providerChip,
                          {
                            backgroundColor:
                              input.providerId === provider.providerId
                                ? theme.colors.primary
                                : theme.colors.background,
                            borderColor: input.providerId === provider.providerId
                              ? theme.colors.primary
                              : theme.colors.border,
                          },
                        ]}
                        onPress={() => updateKeyInput(index, 'providerId', provider.providerId)}
                      >
                        <Text
                          style={[
                            styles.providerChipText,
                            {
                              color:
                                input.providerId === provider.providerId
                                  ? '#FFFFFF'
                                  : theme.colors.text,
                            },
                          ]}
                        >
                          {provider.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                {/* AWS Special Case */}
                {input.providerId === 'aws_bedrock' && (
                  <>
                    <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>
                      AWS Access Key ID
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border },
                      ]}
                      placeholder="AKIA..."
                      placeholderTextColor={theme.colors.textSecondary}
                      value={input.accessKeyId || ''}
                      onChangeText={(text) => updateKeyInput(index, 'accessKeyId', text)}
                      autoCapitalize="none"
                      secureTextEntry
                    />
                    <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>
                      AWS Secret Access Key
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border },
                      ]}
                      placeholder="Secret key..."
                      placeholderTextColor={theme.colors.textSecondary}
                      value={input.secretAccessKey || ''}
                      onChangeText={(text) => updateKeyInput(index, 'secretAccessKey', text)}
                      autoCapitalize="none"
                      secureTextEntry
                    />
                  </>
                )}

                {/* Standard API Key */}
                {input.providerId && input.providerId !== 'aws_bedrock' && (
                  <>
                    <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>
                      API Key
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border },
                      ]}
                      placeholder="Enter API key..."
                      placeholderTextColor={theme.colors.textSecondary}
                      value={input.apiKey}
                      onChangeText={(text) => updateKeyInput(index, 'apiKey', text)}
                      autoCapitalize="none"
                      secureTextEntry
                    />
                  </>
                )}
              </View>
            ))}

            {keyInputs.length === 0 && (
              <View style={styles.emptyState}>
                <Ionicons name="key-outline" size={48} color={theme.colors.textSecondary} />
                <Text style={[styles.emptyStateText, { color: theme.colors.textSecondary }]}>
                  No keys added yet. Tap + to add.
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
              onPress={addKeyInput}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.addButtonText}>Add Key</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveButton,
                {
                  backgroundColor: keyInputs.some(ki => ki.providerId && ki.apiKey) ? theme.colors.primary : theme.colors.card,
                },
              ]}
              onPress={handleSave}
              disabled={!keyInputs.some(ki => ki.providerId && ki.apiKey) || isSaving}
            >
              <Text
                style={[
                  styles.saveButtonText,
                  { color: keyInputs.some(ki => ki.providerId && ki.apiKey) ? '#FFFFFF' : theme.colors.textSecondary },
                ]}
              >
                {isSaving ? 'Saving...' : `Save ${keyInputs.filter(ki => ki.providerId && ki.apiKey).length} Key(s)`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modal: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  scrollContent: {
    maxHeight: 400,
  },
  keyInputGroup: {
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  keyInputHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  keyInputLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 12,
    marginTop: 12,
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
  },
  providerScroll: {
    marginBottom: 12,
  },
  providerChips: {
    flexDirection: 'row',
    gap: 8,
  },
  providerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
  },
  providerChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    marginTop: 12,
    fontSize: 14,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontWeight: '600',
    fontSize: 14,
  },
});

export default BulkKeysModal;




