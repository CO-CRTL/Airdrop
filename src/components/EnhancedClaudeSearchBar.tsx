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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
  
  const atReferenceService = AtReferenceService.getInstance();
  const screenPromptService = ScreenPromptOrderingService.getInstance();
  const creditService = CreditOptimizationService.getInstance();

  useEffect(() => {
    loadUserCredits();
    loadScreenPrompts();
  }, [userId, currentScreen]);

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

  const handleSearch = async () => {
    if (!query.trim()) {
      Alert.alert('Enter Query', 'Please enter a search query');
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

      // Simulate Claude search (in real app, this would call Claude API)
      const result = `Claude's response to: "${referenceResult.processedPrompt}"\n\nThis is a simulated response that would include context-aware insights, file references, and productivity suggestions based on your current screen (${currentScreen}).`;
      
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
  });

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <AtReferenceButton
          onReferenceSelect={handleAtReferenceSelect}
          currentScreen={currentScreen}
        />
        
        <TextInput
          style={styles.input}
          placeholder={placeholder}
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
    </View>
  );
};

export default EnhancedClaudeSearchBar;

