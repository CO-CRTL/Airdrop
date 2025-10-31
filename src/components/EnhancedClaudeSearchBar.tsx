import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AtReferenceButton from './AtReferenceButton';
import AtReferenceService, { AtReference } from '../services/AtReferenceService';
import ScreenPromptOrderingService from '../services/ScreenPromptOrderingService';
import CreditOptimizationService from '../services/CreditOptimizationService';

interface EnhancedClaudeSearchBarProps {
  userId: string;
  onSearchResult: (result: string) => void;
  placeholder?: string;
  showCredits?: boolean;
  currentScreen: string;
}

type ModelMode = 'local' | 'cloud';
type ProviderId = 'anthropic' | 'openai';

type StoredApiKeys = {
  anthropic?: string;
  openai?: string;
  lastUpdated?: string;
};

const KEYS_SECURESTORE = (userId: string) => `user_api_keys_${userId}`;

const EnhancedClaudeSearchBar: React.FC<EnhancedClaudeSearchBarProps> = ({
  userId,
  onSearchResult,
  placeholder = "Ask Claude anything...",
  showCredits = true,
  currentScreen
}) => {
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showPrompts, setShowPrompts] = useState(false);
  const [availablePrompts, setAvailablePrompts] = useState<any[]>([]);
  const [userCredits, setUserCredits] = useState<any>(null);
  const [showAtReferences, setShowAtReferences] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [mode, setMode] = useState<ModelMode>('cloud');
  const [apiKeys, setApiKeys] = useState<StoredApiKeys>({});
  const [tempAnthropicKey, setTempAnthropicKey] = useState('');
  const [tempOpenAIKey, setTempOpenAIKey] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<ProviderId>('anthropic');
  
  const atReferenceService = AtReferenceService.getInstance();
  const screenPromptService = ScreenPromptOrderingService.getInstance();
  const creditService = CreditOptimizationService.getInstance();

  useEffect(() => {
    loadUserCredits();
    loadScreenPrompts();
    loadStoredApiKeys();
  }, [userId, currentScreen]);

  const loadStoredApiKeys = async () => {
    try {
      const raw = await SecureStore.getItemAsync(KEYS_SECURESTORE(userId));
      if (raw) {
        const parsed: StoredApiKeys = JSON.parse(raw);
        setApiKeys(parsed);
      }
    } catch (e) {
      console.warn('Failed to load API keys:', e);
    }
  };

  const saveStoredApiKeys = async (next: StoredApiKeys) => {
    try {
      const payload = { ...next, lastUpdated: new Date().toISOString() };
      await SecureStore.setItemAsync(KEYS_SECURESTORE(userId), JSON.stringify(payload));
      setApiKeys(payload);
      Alert.alert('Saved', 'API keys updated securely.');
    } catch (e) {
      Alert.alert('Error', 'Failed to save keys. Please try again.');
    }
  };

  const loadUserCredits = async () => {
    try {
      const credits = await creditService.getUserCredits(userId);
      setUserCredits(credits);
    } catch (error) {
      console.error('Error loading user credits:', error);
    }
  };

  const loadScreenPrompts = async () => {
    try {
      const promptContext = await screenPromptService.getScreenPrompts(currentScreen, userId);
      setAvailablePrompts(promptContext.availablePrompts);
    } catch (error) {
      console.error('Error loading screen prompts:', error);
    }
  };

  const resolveProviderLabel = () => {
    if (mode === 'local') return 'Local';
    if (apiKeys.anthropic) return 'Anthropic';
    if (apiKeys.openai) return 'OpenAI';
    return 'Cloud';
  };

  const handleSearch = async () => {
    if (!query.trim()) {
      Alert.alert('Enter Query', 'Please enter a search query');
      return;
    }

    if (mode === 'cloud' && !apiKeys.anthropic && !apiKeys.openai) {
      Alert.alert(
        'No API Key',
        'Add a key to run in Cloud mode.',
        [
          { text: 'Cancel' },
          { text: 'Add Key', onPress: () => setShowApiKeyModal(true) }
        ]
      );
      return;
    }

    setIsSearching(true);
    
    try {
      // Process @ references in the query
      const referenceResult = await screenPromptService.processPromptWithReferences(
        query,
        userId,
        currentScreen
      );

      if (!referenceResult.success) {
        Alert.alert('Error', referenceResult.error || 'Failed to process query');
        return;
      }

      // Check if credits are required
      if (referenceResult.creditsRequired && referenceResult.creditsRequired > 0) {
        if (!userCredits || userCredits.remainingCredits < referenceResult.creditsRequired) {
          Alert.alert(
            'Insufficient Credits',
            `You need ${referenceResult.creditsRequired} credit${referenceResult.creditsRequired !== 1 ? 's' : ''} for this query. Would you like to purchase credits?`,
            [
              { text: 'Cancel' },
              { text: 'Purchase Credits', onPress: () => showCreditPurchase() }
            ]
          );
          return;
        }
      }

      // Simulated execution path based on mode/provider
      const providerUsed = mode === 'local' ? 'Local' : (apiKeys.anthropic ? 'Anthropic' : 'OpenAI');
      const result = `[${providerUsed} • ${currentScreen}] Response to: "${referenceResult.processedPrompt}"\n\n(Simulated) Context-aware insights, file references, and productivity suggestions.`;
      
      onSearchResult(result);
      
      // Save prompt usage
      const prompt = {
        id: `custom_${Date.now()}`,
        screenName: currentScreen,
        prompt: query,
        category: 'ai' as const,
        order: 1,
        isActive: true,
        requiresCredits: referenceResult.creditsRequired > 0,
        creditsRequired: referenceResult.creditsRequired
      };
      await screenPromptService.savePromptUsage(userId, prompt);
      
    } catch (error) {
      console.error('Error performing search:', error);
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleAtReferenceSelect = async (reference: AtReference) => {
    // Add @reference to query
    setQuery(prev => prev + `@${reference.displayName} `);
    setShowAtReferences(false);
  };

  const handlePromptSelect = (prompt: any) => {
    setQuery(prompt.prompt);
    setShowPrompts(false);
  };

  const showCreditPurchase = () => {
    Alert.alert(
      'Purchase AI Credits',
      'Choose your payment method:',
      [
        { text: 'Credit Card (Stripe)', onPress: () => purchaseCredits('stripe') },
        { text: 'PayPal', onPress: () => purchaseCredits('paypal') },
        { text: 'Crypto (ADA/SNEK/CO/PY)', onPress: () => purchaseCredits('crypto') },
        { text: 'Cancel' }
      ]
    );
  };

  const purchaseCredits = (method: string) => {
    Alert.alert('Payment', `Redirecting to ${method} payment...`);
  };

  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    container: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      borderRadius: 12,
      padding: 12,
      margin: 8,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    modePill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#1F2937' : '#EEF2FF',
      borderRadius: 999,
      paddingVertical: 6,
      paddingHorizontal: 10,
    },
    modeText: {
      color: isDark ? '#E5E7EB' : '#1F2937',
      fontSize: 12,
      fontWeight: '600',
      marginHorizontal: 8,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    input: {
      flex: 1,
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      paddingVertical: 8,
      paddingHorizontal: 12,
    },
    iconButton: {
      padding: 8,
      marginRight: 4,
      borderRadius: 8,
      backgroundColor: isDark ? '#1A1A1A' : '#F0F0F0',
    },
    atButton: {
      marginRight: 8,
    },
    searchButton: {
      backgroundColor: '#3154A5',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      marginLeft: 8,
    },
    searchButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
    },
    creditsDisplay: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 8,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#333' : '#E5E5E5',
    },
    creditsText: {
      fontSize: 12,
      color: isDark ? '#B0B0B0' : '#666666',
    },
    promptsButton: {
      backgroundColor: isDark ? '#1A1A1A' : '#F0F0F0',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 6,
      marginLeft: 8,
    },
    promptsButtonText: {
      fontSize: 12,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    modal: {
      flex: 1,
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    promptItem: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      marginHorizontal: 16,
      marginBottom: 8,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    promptText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 4,
    },
    promptCategory: {
      fontSize: 12,
      color: isDark ? '#B0B0B0' : '#666666',
      textTransform: 'uppercase',
    },
    promptCredits: {
      fontSize: 12,
      color: '#FF6B35',
      marginTop: 4,
    },
    apiRow: {
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    apiLabel: {
      fontSize: 12,
      color: isDark ? '#9CA3AF' : '#4B5563',
    },
    apiInput: {
      borderWidth: 1,
      borderColor: isDark ? '#374151' : '#E5E7EB',
      borderRadius: 8,
      padding: 10,
      color: isDark ? '#FFFFFF' : '#111827',
      marginTop: 8,
    },
    apiButtonRow: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 12,
    },
    apiButton: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 8,
      backgroundColor: isDark ? '#111827' : '#F3F4F6',
    },
    apiButtonPrimary: {
      backgroundColor: '#3154A5',
    },
    apiButtonText: {
      color: isDark ? '#E5E7EB' : '#111827',
      fontWeight: '600',
    },
    apiButtonTextPrimary: {
      color: '#FFFFFF',
    },
    toggleProviderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      gap: 8,
    },
    togglePill: {
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: isDark ? '#111827' : '#E5E7EB',
    },
    togglePillActive: {
      backgroundColor: '#3154A5',
    },
    togglePillText: {
      color: isDark ? '#E5E7EB' : '#111827',
      fontSize: 12,
      fontWeight: '600',
    },
    togglePillTextActive: {
      color: '#FFFFFF',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.modePill}>
          <Ionicons name={mode === 'local' ? 'laptop-outline' : 'cloud-outline'} size={16} color={isDark ? '#E5E7EB' : '#1F2937'} />
          <Text style={styles.modeText}>{mode === 'local' ? 'Local' : resolveProviderLabel()}</Text>
          <Switch
            value={mode === 'cloud'}
            onValueChange={(v) => setMode(v ? 'cloud' : 'local')}
            thumbColor={mode === 'cloud' ? '#3154A5' : (isDark ? '#9CA3AF' : '#9CA3AF')}
            trackColor={{ true: '#C7D2FE', false: isDark ? '#374151' : '#E5E7EB' }}
          />
        </View>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => setShowApiKeyModal(true)}
          accessibilityLabel="Manage API keys and OAuth"
        >
          <Ionicons name="key-outline" size={18} color={isDark ? '#E5E7EB' : '#111827'} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <AtReferenceButton
          onReferenceSelect={handleAtReferenceSelect}
          currentScreen={currentScreen}
        />

        <TouchableOpacity style={styles.iconButton} onPress={() => Alert.alert('Microphone', 'Voice input coming soon. Plug in your speech-to-text here.')}>
          <Ionicons name="mic-outline" size={18} color={isDark ? '#E5E7EB' : '#111827'} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.iconButton} onPress={() => Alert.alert('Upload', 'File/photo upload coming soon. Plug in your picker here.')}>
          <Ionicons name="image-outline" size={18} color={isDark ? '#E5E7EB' : '#111827'} />
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder={mode === 'local' ? 'Ask your local model…' : (placeholder || 'Ask the cloud…')}
          placeholderTextColor={isDark ? '#666' : '#999'}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          multiline
          maxLength={500}
        />
        
        <TouchableOpacity
          style={styles.promptsButton}
          onPress={() => setShowPrompts(true)}
        >
          <Text style={styles.promptsButtonText}>Prompts</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleSearch}
          disabled={isSearching}
        >
          <Text style={styles.searchButtonText}>
            {isSearching ? 'Searching...' : 'Search'}
          </Text>
        </TouchableOpacity>
      </View>

      {showCredits && userCredits && (
        <View style={styles.creditsDisplay}>
          <Text style={styles.creditsText}>
            Credits: {userCredits.remainingCredits || 0}
          </Text>
          <TouchableOpacity onPress={showCreditPurchase}>
            <Text style={[styles.creditsText, { color: '#3154A5' }]}>
              Buy More
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Prompts Modal */}
      <Modal
        visible={showPrompts}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Screen Prompts</Text>
            <TouchableOpacity onPress={() => setShowPrompts(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={{ flex: 1 }}>
            {availablePrompts.map((prompt) => (
              <TouchableOpacity
                key={prompt.id}
                style={styles.promptItem}
                onPress={() => handlePromptSelect(prompt)}
              >
                <Text style={styles.promptText}>{prompt.prompt}</Text>
                <Text style={styles.promptCategory}>{prompt.category}</Text>
                {prompt.requiresCredits && (
                  <Text style={styles.promptCredits}>
                    {prompt.creditsRequired} credit{prompt.creditsRequired !== 1 ? 's' : ''} required
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* API Keys and OAuth Modal */}
      <Modal
        visible={showApiKeyModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Model Providers</Text>
            <TouchableOpacity onPress={() => setShowApiKeyModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1 }}>
            <View style={{ padding: 16, gap: 16 }}>
              <Text style={styles.apiLabel}>Choose default cloud provider</Text>
              <View style={styles.toggleProviderRow}>
                <TouchableOpacity
                  onPress={() => setSelectedProvider('anthropic')}
                  style={[styles.togglePill, selectedProvider === 'anthropic' && styles.togglePillActive]}
                >
                  <Text style={[styles.togglePillText, selectedProvider === 'anthropic' && styles.togglePillTextActive]}>Anthropic</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setSelectedProvider('openai')}
                  style={[styles.togglePill, selectedProvider === 'openai' && styles.togglePillActive]}
                >
                  <Text style={[styles.togglePillText, selectedProvider === 'openai' && styles.togglePillTextActive]}>OpenAI</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Anthropic Key */}
            <View style={styles.apiRow}>
              <Text style={styles.apiLabel}>Anthropic API Key</Text>
              <TextInput
                style={styles.apiInput}
                placeholder="sk-ant-..."
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                value={tempAnthropicKey}
                onChangeText={setTempAnthropicKey}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
              />
              <Text style={styles.apiLabel}>Status: {apiKeys.anthropic ? 'Configured' : 'Not set'}</Text>
              <TouchableOpacity
                style={[styles.apiButton, styles.apiButtonPrimary, { alignSelf: 'flex-start' }]}
                onPress={() => {
                  const next = { ...apiKeys, anthropic: tempAnthropicKey || apiKeys.anthropic };
                  saveStoredApiKeys(next);
                  setTempAnthropicKey('');
                }}
              >
                <Text style={styles.apiButtonTextPrimary}>Save Anthropic Key</Text>
              </TouchableOpacity>
            </View>

            {/* OpenAI Key */}
            <View style={styles.apiRow}>
              <Text style={styles.apiLabel}>OpenAI API Key</Text>
              <TextInput
                style={styles.apiInput}
                placeholder="sk-..."
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                value={tempOpenAIKey}
                onChangeText={setTempOpenAIKey}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
              />
              <Text style={styles.apiLabel}>Status: {apiKeys.openai ? 'Configured' : 'Not set'}</Text>
              <TouchableOpacity
                style={[styles.apiButton, styles.apiButtonPrimary, { alignSelf: 'flex-start' }]}
                onPress={() => {
                  const next = { ...apiKeys, openai: tempOpenAIKey || apiKeys.openai };
                  saveStoredApiKeys(next);
                  setTempOpenAIKey('');
                }}
              >
                <Text style={styles.apiButtonTextPrimary}>Save OpenAI Key</Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: 12 }} />
          </ScrollView>

          <View style={styles.apiButtonRow}>
            <TouchableOpacity
              style={styles.apiButton}
              onPress={() => setShowApiKeyModal(false)}
            >
              <Text style={styles.apiButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default EnhancedClaudeSearchBar;

