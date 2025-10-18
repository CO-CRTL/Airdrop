import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Keyboard,
  Alert
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import SpecializedAIService, { AISpecialization } from '../../services/SpecializedAIService';

interface ExpandingPromptBarProps {
  isVisible: boolean;
  onClose: () => void;
  onSearchResult: (result: string, specialization: AISpecialization) => void;
  userId: string;
  screenContext?: string; // Current screen context for Claude
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const ExpandingPromptBar: React.FC<ExpandingPromptBarProps> = ({
  isVisible,
  onClose,
  onSearchResult,
  userId,
  screenContext
}) => {
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedModes, setSelectedModes] = useState<AISpecialization[]>(['claude_plus']);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  const specializedAIService = SpecializedAIService.getInstance();
  const inputRef = useRef<TextInput>(null);
  
  // Animation values
  const expandAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      // Start expanding animation
      Animated.parallel([
        Animated.timing(expandAnimation, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start(() => {
        setIsExpanded(true);
        inputRef.current?.focus();
      });
    } else {
      // Start collapsing animation
      Animated.parallel([
        Animated.timing(expandAnimation, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(fadeAnimation, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start(() => {
        setIsExpanded(false);
        setQuery('');
      });
    }
  }, [isVisible]);

  const handleSearch = async () => {
    if (!query.trim()) return;

    try {
      setIsSearching(true);
      
      // Use multi-mode processing if multiple modes selected
      if (selectedModes.length > 1) {
        const result = await specializedAIService.processMultiModeRequest(
          userId,
          query,
          selectedModes,
          {
            imageCount: selectedModes.includes('artist') ? 1 : undefined,
            videoDuration: selectedModes.includes('artist') ? 5 : undefined,
            musicDuration: selectedModes.includes('music') ? 10 : undefined
          }
        );

        if (result.success) {
          // Process each result
          result.results.forEach((result) => {
            onSearchResult(result.content, result.mode);
          });
        } else {
          Alert.alert('Search Error', result.error || 'Failed to process search');
        }
      } else {
        // Single mode processing
        const result = await specializedAIService.processRequest({
          userId,
          query,
          specialization: selectedModes[0],
          options: {
            imageCount: selectedModes[0] === 'artist' ? 1 : undefined,
            videoDuration: selectedModes[0] === 'artist' ? 5 : undefined,
            musicDuration: selectedModes[0] === 'music' ? 10 : undefined
          }
        });

        if (result.success) {
          onSearchResult(result.content, selectedModes[0]);
        } else {
          Alert.alert('Search Error', result.error || 'Failed to process search');
        }
      }
    } catch (error) {
      console.error('Error performing search:', error);
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const toggleMode = (mode: AISpecialization) => {
    setSelectedModes(prev => {
      if (prev.includes(mode)) {
        return prev.filter(m => m !== mode);
      } else {
        return [...prev, mode];
      }
    });
  };

  const getModeIcon = (mode: AISpecialization) => {
    return specializedAIService.getSpecializationIcon(mode);
  };

  const getModeName = (mode: AISpecialization) => {
    return specializedAIService.getSpecializationName(mode);
  };

  const getModeDescription = (mode: AISpecialization) => {
    const descriptions: { [key in AISpecialization]: string } = {
      'claude': 'Free basic AI assistance',
      'claude_plus': 'Premium AI with advanced capabilities',
      'tutor': 'Educational support and document scanning',
      'professor': 'Deep analysis, coding, and mathematics',
      'artist': 'Visual content generation (images/videos)',
      'music': 'Music composition and audio generation'
    };
    return descriptions[mode];
  };

  if (!isVisible) return null;

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: fadeAnimation,
          backgroundColor: theme.colors.background + '95'
        }
      ]}
    >
      <Animated.View
        style={[
          styles.expandingContainer,
          {
            backgroundColor: theme.colors.surface,
            height: expandAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [0, screenHeight * 0.8]
            }),
            width: expandAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [screenWidth * 0.3, screenWidth]
            })
          }
        ]}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>✕</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Claude+ Assistant
          </Text>
          <View style={styles.placeholder} />
        </View>

        {/* Screen Context */}
        {screenContext && (
          <View style={[styles.contextBar, { backgroundColor: theme.colors.primary + '20' }]}>
            <Text style={[styles.contextText, { color: theme.colors.primary }]}>
              📱 {screenContext}
            </Text>
          </View>
        )}

        {/* Mode Selection */}
        <View style={styles.modeSelection}>
          <Text style={[styles.modeTitle, { color: theme.colors.text }]}>
            Select AI Modes (Max 6 credits):
          </Text>
          <View style={styles.modeGrid}>
            {specializedAIService.getSpecializations().map((mode) => (
              <TouchableOpacity
                key={mode.id}
                style={[
                  styles.modeButton,
                  {
                    backgroundColor: selectedModes.includes(mode.id)
                      ? theme.colors.primary
                      : theme.colors.background,
                    borderColor: selectedModes.includes(mode.id)
                      ? theme.colors.primary
                      : theme.colors.border
                  }
                ]}
                onPress={() => toggleMode(mode.id)}
              >
                <Text style={styles.modeIcon}>{getModeIcon(mode.id)}</Text>
                <Text style={[
                  styles.modeName,
                  {
                    color: selectedModes.includes(mode.id)
                      ? theme.colors.background
                      : theme.colors.text
                  }
                ]}>
                  {getModeName(mode.id)}
                </Text>
                <Text style={[
                  styles.modeDescription,
                  {
                    color: selectedModes.includes(mode.id)
                      ? theme.colors.background
                      : theme.colors.textSecondary
                  }
                ]}>
                  {getModeDescription(mode.id)}
                </Text>
                <Text style={[
                  styles.modeCredits,
                  {
                    color: selectedModes.includes(mode.id)
                      ? theme.colors.background
                      : theme.colors.textSecondary
                  }
                ]}>
                  {mode.baseCredits} credit{mode.baseCredits !== 1 ? 's' : ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchContainer}>
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: theme.colors.text }]}
            placeholder="Ask Claude anything..."
            placeholderTextColor={theme.colors.textSecondary}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            multiline
            editable={!isSearching}
          />
          <TouchableOpacity
            style={[styles.searchButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleSearch}
            disabled={isSearching || !query.trim()}
          >
            {isSearching ? (
              <Text style={styles.searchButtonText}>⏳</Text>
            ) : (
              <Text style={styles.searchButtonText}>🔍</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Selected Modes Summary */}
        {selectedModes.length > 0 && (
          <View style={[styles.summaryContainer, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>
              Selected Modes:
            </Text>
            <View style={styles.summaryModes}>
              {selectedModes.map((mode) => (
                <View key={mode} style={[styles.summaryMode, { backgroundColor: theme.colors.primary }]}>
                  <Text style={styles.summaryModeIcon}>{getModeIcon(mode)}</Text>
                  <Text style={[styles.summaryModeName, { color: theme.colors.background }]}>
                    {getModeName(mode)}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={[styles.summaryCredits, { color: theme.colors.textSecondary }]}>
              Total: {selectedModes.reduce((total, mode) => total + specializedAIService.getCreditCost(mode), 0)} credits
            </Text>
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandingContainer: {
    borderRadius: 12,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 30,
  },
  contextBar: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  contextText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modeSelection: {
    padding: 20,
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  modeButton: {
    width: '48%',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
    alignItems: 'center',
  },
  modeIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  modeName: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  modeDescription: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 4,
  },
  modeCredits: {
    fontSize: 10,
    fontWeight: '500',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 10,
    maxHeight: 100,
  },
  searchButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonText: {
    fontSize: 20,
  },
  summaryContainer: {
    padding: 15,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 8,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  summaryModes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  summaryMode: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  summaryModeIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  summaryModeName: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryCredits: {
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default ExpandingPromptBar;
