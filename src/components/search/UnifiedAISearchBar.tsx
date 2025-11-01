import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Text,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../context/ThemeContext';
import TokenOptimizationService from '../../services/TokenOptimizationService';
import GeminiFlashService from '../../services/GeminiFlashService';
import ClaudeAIService from '../../services/ClaudeAIService';

export type SearchMode = 'reference' | 'research' | 'create';

interface UnifiedAISearchBarProps {
  onSearchResult: (result: string, mode: SearchMode) => void;
  placeholder?: string;
  userId?: string;
  onImageAttach?: (uri: string) => void;
  onImageSelected?: (uri: string) => void;
}

const UnifiedAISearchBar: React.FC<UnifiedAISearchBarProps> = ({
  onSearchResult,
  placeholder = "Ask anything...",
  userId,
  onImageAttach,
  onImageSelected
}) => {
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState<SearchMode>('reference');
  const [showModePicker, setShowModePicker] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [createModeEnabled, setCreateModeEnabled] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showQuantityInput, setShowQuantityInput] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const inputRef = useRef<TextInput>(null);

  const tokenService = TokenOptimizationService.getInstance();
  const geminiService = GeminiFlashService.getInstance();
  const claudeService = ClaudeAIService.getInstance();

  const modes: Array<{
    id: SearchMode;
    name: string;
    description: string;
    icon: string;
    free: boolean;
  }> = [
    {
      id: 'reference',
      name: 'Reference',
      description: 'Instant responses with key points and cross-references',
      icon: '⚡',
      free: true
    },
    {
      id: 'research',
      name: 'Research',
      description: 'In-depth analysis and comprehensive answers',
      icon: '🔬',
      free: true
    },
    {
      id: 'create',
      name: 'Create',
      description: 'Generate images, videos, and audio (requires tokens)',
      icon: '🎨',
      free: false
    }
  ];

  const handleSearch = async () => {
    if (!query.trim()) return;

    try {
      setIsSearching(true);

      // Check if user needs to login for paid features
      const isLoggedIn = userId && !userId.startsWith('guest');
      const userTokens = userId ? await tokenService.getUserTokens(userId) : null;
      const hasTokens = userTokens && userTokens.remainingTokens > 0;

      // FREE tier - Gemini Flash
      if (!hasTokens && geminiService.isAvailable()) {
        const geminiResult = await geminiService.generateResponse({
          message: query,
          type: selectedMode === 'reference' ? 'reveal' : 'reference'
        });

        if (geminiResult.success) {
          onSearchResult(geminiResult.content, selectedMode);
        } else {
          Alert.alert('Error', geminiResult.error || 'Failed to get response');
        }
        return;
      }

      // PAID tier - Claude or Gemini Pro
      if (!hasTokens) {
        Alert.alert(
          'Login Required',
          'Please create an account and purchase tokens to use paid features.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Determine token cost
      let tokenCost = 0.001; // Default for text
      
      if (selectedMode === 'research') {
        tokenCost = 0.005; // More expensive for deep research
      } else if (selectedMode === 'create' && createModeEnabled) {
        tokenCost = 0.04; // Image/video generation
      }

      // Check if user has enough tokens
      if (userTokens.remainingTokens < tokenCost) {
        setShowQuantityInput(true);
        return;
      }

      // Use tokens
      const result = await tokenService.useTokens(
        userId!,
        `ai_search_${selectedMode}`,
        tokenCost,
        true
      );

      if (!result.success) {
        Alert.alert('Error', 'Failed to process request');
        return;
      }

      // Call Claude for paid responses
      const claudeResult = await claudeService.processQuery({
        message: query,
        userId: userId!,
        context: `Mode: ${selectedMode}, Query: ${query}`
      });

      if (claudeResult) {
        onSearchResult(claudeResult.content, selectedMode);
      } else {
        Alert.alert('Error', 'Failed to get response from AI');
      }
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handlePickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Please grant camera roll permissions');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      setSelectedImage(imageUri);
      onImageSelected?.(imageUri);
      onImageAttach?.(imageUri);
    }
  };

  const handleCameraCapture = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Please grant camera permissions to scan menus and use visual search');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      setSelectedImage(imageUri);
      
      // Process with AI/Lens for menu scanning and reference
      if (query.trim()) {
        // If there's a query, process image with AI
        handleSearchWithImage(imageUri);
      } else {
        // If no query, show image for user to ask about
        onImageSelected?.(imageUri);
        onImageAttach?.(imageUri);
      }
    }
  };

  const handleSearchWithImage = async (imageUri: string) => {
    try {
      setIsSearching(true);
      
      // Import GoogleLensService dynamically
      const { default: GoogleLensService } = await import('../../services/GoogleLensService');
      const lensService = GoogleLensService.getInstance();
      
      // Process image with Google Lens/Visual Search
      const lensResult = await lensService.analyzeImage(imageUri, query);
      
      if (lensResult.success && lensResult.analysis) {
        // Combine query with image analysis
        const combinedQuery = `${query}\n\n[Image Analysis]\n${lensResult.analysis}`;
        const finalQuery = query || lensResult.analysis;
        
        // Use existing search logic with image context
        const geminiService = GeminiFlashService.getInstance();
        if (geminiService.isAvailable()) {
          const geminiResult = await geminiService.generateResponse({
            message: finalQuery,
            type: selectedMode === 'reference' ? 'reveal' : 'reference'
          });
          
          if (geminiResult.success) {
            onSearchResult(geminiResult.content, selectedMode);
          }
        }
      } else {
        // Fallback: just attach image
        onImageSelected?.(imageUri);
        onImageAttach?.(imageUri);
      }
    } catch (error) {
      console.error('Camera search error:', error);
      // Fallback: just attach image
      onImageSelected?.(imageUri);
      onImageAttach?.(imageUri);
    } finally {
      setIsSearching(false);
    }
  };

  const handleQuantityPurchase = async () => {
    const tokens = parseFloat(quantity);
    if (isNaN(tokens) || tokens < 1) {
      Alert.alert('Invalid Amount', 'Please enter a valid token amount (minimum 1)');
      return;
    }

    setShowQuantityInput(false);
    // Navigate to purchase screen with quantity
    // This would trigger the purchase modal with pre-filled amount
  };

  const renderQuantityInput = () => (
    <Modal
      visible={showQuantityInput}
      animationType="fade"
      transparent
      onRequestClose={() => setShowQuantityInput(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
            Purchase Tokens
          </Text>
          <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
            Enter the amount of tokens you want to purchase:
          </Text>
          <TextInput
            style={[styles.quantityInput, { 
              backgroundColor: theme.colors.surface,
              color: theme.colors.text,
              borderColor: theme.colors.border 
            }]}
            value={quantity}
            onChangeText={setQuantity}
            placeholder="Enter amount"
            keyboardType="numeric"
            autoFocus
          />
          <View style={styles.quantityButtons}>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: theme.colors.border }]}
              onPress={() => setShowQuantityInput(false)}
            >
              <Text style={{ color: theme.colors.text }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: theme.colors.primary }]}
              onPress={handleQuantityPurchase}
            >
              <Text style={{ color: 'white' }}>Purchase</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderModePicker = () => (
    <Modal
      visible={showModePicker}
      animationType="slide"
      transparent
      onRequestClose={() => setShowModePicker(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Choose Mode</Text>
            <TouchableOpacity onPress={() => setShowModePicker(false)}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modesList}>
            {modes.map((mode) => (
              <TouchableOpacity
                key={mode.id}
                style={[
                  styles.modeItem,
                  {
                    backgroundColor: selectedMode === mode.id ? theme.colors.primary : theme.colors.surface,
                    borderColor: theme.colors.border
                  }
                ]}
                onPress={() => {
                  setSelectedMode(mode.id);
                  setShowModePicker(false);
                }}
              >
                <Text style={styles.modeIcon}>{mode.icon}</Text>
                <View style={styles.modeInfo}>
                  <Text style={[
                    styles.modeName,
                    { color: selectedMode === mode.id ? 'white' : theme.colors.text }
                  ]}>
                    {mode.name}
                  </Text>
                  <Text style={[
                    styles.modeDescription,
                    { color: selectedMode === mode.id ? 'white' : theme.colors.textSecondary }
                  ]}>
                    {mode.description}
                  </Text>
                  {!mode.free && (
                    <Text style={[
                      styles.modeCost,
                      { color: selectedMode === mode.id ? 'white' : theme.colors.primary }
                    ]}>
                      Requires tokens
                    </Text>
                  )}
                </View>
                {selectedMode === mode.id && (
                  <Ionicons name="checkmark" size={24} color="white" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {selectedMode === 'create' && (
            <View style={[styles.createToggle, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.toggleLabel, { color: theme.colors.text }]}>
                Enable Content Creation
              </Text>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  { backgroundColor: createModeEnabled ? theme.colors.primary : theme.colors.border }
                ]}
                onPress={() => setCreateModeEnabled(!createModeEnabled)}
              >
                <Text style={styles.toggleText}>{createModeEnabled ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        {/* Mode Selector Button */}
        <TouchableOpacity
          style={[styles.modeButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowModePicker(true)}
        >
          <Text style={styles.modeIcon}>{modes.find(m => m.id === selectedMode)?.icon}</Text>
        </TouchableOpacity>

        {/* Search Input */}
        <TextInput
          ref={inputRef}
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textSecondary}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          editable={!isSearching}
        />

        {/* Camera Capture Button */}
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleCameraCapture}
        >
          <Ionicons name="camera" size={20} color="white" />
        </TouchableOpacity>

        {/* Photo Picker Button */}
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: theme.colors.primary }]}
          onPress={handlePickImage}
        >
          <Ionicons name="image" size={20} color="white" />
        </TouchableOpacity>

        {/* Search Button */}
        <TouchableOpacity
          style={[styles.searchButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleSearch}
          disabled={isSearching || !query.trim()}
        >
          {isSearching ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Ionicons name="search" size={20} color="white" />
          )}
        </TouchableOpacity>
      </View>

      {/* Selected Image Preview */}
      {selectedImage && (
        <View style={styles.imagePreview}>
          <Image source={{ uri: selectedImage }} style={styles.previewImage} />
          <TouchableOpacity
            style={styles.removeImage}
            onPress={() => setSelectedImage(null)}
          >
            <Ionicons name="close-circle" size={24} color="red" />
          </TouchableOpacity>
        </View>
      )}

      {/* Mode Display */}
      <View style={styles.modeDisplay}>
        <Text style={[styles.modeDisplayText, { color: theme.colors.textSecondary }]}>
          {selectedMode === 'reference' && '⚡ Instant responses'}
          {selectedMode === 'research' && '🔬 Deep analysis'}
          {selectedMode === 'create' && createModeEnabled && '🎨 Content generation'}
          {selectedMode === 'create' && !createModeEnabled && '🎨 Content creation disabled'}
        </Text>
      </View>

      {renderModePicker()}
      {renderQuantityInput()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 15
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    paddingHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  modeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10
  },
  modeIcon: {
    fontSize: 20
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8
  },
  imagePreview: {
    marginTop: 10,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative'
  },
  previewImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover'
  },
  removeImage: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 4
  },
  modalDescription: {
    fontSize: 14,
    color: '#666'
  },
  modeDisplay: {
    marginTop: 8,
    alignItems: 'center'
  },
  modeDisplayText: {
    fontSize: 12,
    fontStyle: 'italic'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold'
  },
  modesList: {
    padding: 20
  },
  modeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1
  },
  modeInfo: {
    flex: 1,
    marginLeft: 15
  },
  modeName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4
  },
  modeDescription: {
    fontSize: 14,
    marginBottom: 4
  },
  modeCost: {
    fontSize: 12,
    fontWeight: 'bold'
  },
  createToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    margin: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0'
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '500'
  },
  toggleButton: {
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 15
  },
  toggleText: {
    color: 'white',
    fontWeight: 'bold'
  }
});

export default UnifiedAISearchBar;

