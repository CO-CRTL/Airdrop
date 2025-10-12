import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';

interface UsernameInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  style?: any;
  onValidationChange?: (isValid: boolean) => void;
  showSuggestions?: boolean;
  autoValidate?: boolean;
}

const UsernameInput: React.FC<UsernameInputProps> = ({
  value,
  onChangeText,
  placeholder = 'Enter username',
  style,
  onValidationChange,
  showSuggestions = true,
  autoValidate = true,
}) => {
  const { validateUsername } = useAuth();
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    isValid: boolean;
    error?: string;
    suggestions?: string[];
  } | null>(null);
  const [showSuggestionsList, setShowSuggestionsList] = useState(false);

  // Debounced validation
  useEffect(() => {
    if (!autoValidate || !value.trim()) {
      setValidationResult(null);
      onValidationChange?.(true);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsValidating(true);
      try {
        const result = await validateUsername(value);
        setValidationResult(result);
        onValidationChange?.(result.isValid);
      } catch (error) {
        console.error('Username validation error:', error);
        setValidationResult({ isValid: true });
        onValidationChange?.(true);
      } finally {
        setIsValidating(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [value, autoValidate, validateUsername, onValidationChange]);

  const handleTextChange = (text: string) => {
    onChangeText(text);
    setShowSuggestionsList(false);
  };

  const handleSuggestionSelect = (suggestion: string) => {
    onChangeText(suggestion);
    setShowSuggestionsList(false);
  };

  const handleValidationError = () => {
    if (validationResult?.error) {
      Alert.alert(
        'Invalid Username',
        validationResult.error,
        [
          { text: 'OK', style: 'default' },
          ...(validationResult.suggestions && validationResult.suggestions.length > 0
            ? [{
                text: 'Show Suggestions',
                onPress: () => setShowSuggestionsList(true)
              }]
            : [])
        ]
      );
    }
  };

  const getInputStyle = () => {
    if (isValidating) return styles.inputValidating;
    if (validationResult?.isValid === false) return styles.inputInvalid;
    if (validationResult?.isValid === true) return styles.inputValid;
    return styles.input;
  };

  const getIcon = () => {
    if (isValidating) return <ActivityIndicator size="small" color="#666" />;
    if (validationResult?.isValid === false) return <Ionicons name="close-circle" size={20} color="#ff4444" />;
    if (validationResult?.isValid === true) return <Ionicons name="checkmark-circle" size={20} color="#00aa00" />;
    return null;
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, getInputStyle()]}
          value={value}
          onChangeText={handleTextChange}
          placeholder={placeholder}
          placeholderTextColor="#999"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
        />
        <View style={styles.iconContainer}>
          {getIcon()}
        </View>
      </View>

      {validationResult?.error && (
        <TouchableOpacity onPress={handleValidationError} style={styles.errorContainer}>
          <Text style={styles.errorText}>{validationResult.error}</Text>
          <Ionicons name="information-circle" size={16} color="#ff4444" />
        </TouchableOpacity>
      )}

      {validationResult?.suggestions && validationResult.suggestions.length > 0 && showSuggestions && (
        <View style={styles.suggestionsContainer}>
          <TouchableOpacity
            onPress={() => setShowSuggestionsList(!showSuggestionsList)}
            style={styles.suggestionsToggle}
          >
            <Text style={styles.suggestionsToggleText}>
              {showSuggestionsList ? 'Hide' : 'Show'} Suggestions ({validationResult.suggestions.length})
            </Text>
            <Ionicons
              name={showSuggestionsList ? "chevron-up" : "chevron-down"}
              size={16}
              color="#666"
            />
          </TouchableOpacity>

          {showSuggestionsList && (
            <View style={styles.suggestionsList}>
              {validationResult.suggestions.slice(0, 5).map((suggestion, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleSuggestionSelect(suggestion)}
                  style={styles.suggestionItem}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {validationResult?.isValid && value.length > 0 && (
        <Text style={styles.successText}>Username is available!</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  inputContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingRight: 50,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  inputValidating: {
    borderColor: '#666',
    backgroundColor: '#f9f9f9',
  },
  inputValid: {
    borderColor: '#00aa00',
    backgroundColor: '#f0fff0',
  },
  inputInvalid: {
    borderColor: '#ff4444',
    backgroundColor: '#fff0f0',
  },
  iconContainer: {
    position: 'absolute',
    right: 16,
    top: 15,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  errorText: {
    flex: 1,
    color: '#ff4444',
    fontSize: 14,
    marginRight: 8,
  },
  suggestionsContainer: {
    marginTop: 8,
  },
  suggestionsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  suggestionsToggleText: {
    color: '#666',
    fontSize: 14,
    marginRight: 4,
  },
  suggestionsList: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginTop: 4,
  },
  suggestionItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  suggestionText: {
    fontSize: 14,
    color: '#333',
  },
  successText: {
    color: '#00aa00',
    fontSize: 14,
    marginTop: 8,
    paddingHorizontal: 4,
  },
});

export default UsernameInput;
