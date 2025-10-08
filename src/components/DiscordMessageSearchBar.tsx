import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DiscordMessageGateService from '../services/DiscordMessageGateService';

interface DiscordMessageSearchBarProps {
  userId: string;
  onMessageSend?: (message: string) => void;
  onCommandExecute?: (command: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const DiscordMessageSearchBar: React.FC<DiscordMessageSearchBarProps> = ({
  userId,
  onMessageSend,
  onCommandExecute,
  placeholder = "Message #general",
  disabled = false
}) => {
  const [message, setMessage] = useState('');
  const [isCommandMode, setIsCommandMode] = useState(false);
  const [commandSuggestions, setCommandSuggestions] = useState<string[]>([]);
  const inputRef = useRef<TextInput>(null);
  const messageGateService = DiscordMessageGateService.getInstance();

  const availableCommands = [
    '/play',
    '/help', 
    '/snek',
    '/account',
    '/link',
    '/wallet',
    '/balance',
    '/price',
    '/claim'
  ];

  useEffect(() => {
    if (message.startsWith('/')) {
      setIsCommandMode(true);
      const filteredCommands = availableCommands.filter(cmd => 
        cmd.toLowerCase().includes(message.toLowerCase())
      );
      setCommandSuggestions(filteredCommands);
    } else {
      setIsCommandMode(false);
      setCommandSuggestions([]);
    }
  }, [message]);

  const handleSend = () => {
    if (!message.trim()) return;

    const trimmedMessage = message.trim();

    // Check if it's a slash-like command
    if (trimmedMessage.startsWith('/')) {
      handleCommand(trimmedMessage);
    } else {
      // Check if user can post messages
      const gateStatus = messageGateService.checkMessageGate(userId, 'post');
      if (!gateStatus.canPost) {
        Alert.alert(
          'Verification Required',
          gateStatus.reason || 'You need to complete verification to post messages.',
          [
            { text: 'Start Verification', onPress: () => handleCommand('/play') },
            { text: 'Cancel', style: 'cancel' }
          ]
        );
        return;
      }

      // Send regular message
      if (onMessageSend) {
        onMessageSend(trimmedMessage);
      }
    }

    setMessage('');
    setIsCommandMode(false);
    setCommandSuggestions([]);
  };

  const handleCommand = (command: string) => {
    const response = messageGateService.handleMessageSearchCommand(userId, command);
    
    if (response.handled && response.response) {
      // Show command response
      Alert.alert(
        'Command Response',
        response.response,
        [{ text: 'OK' }]
      );
    }

    if (onCommandExecute) {
      onCommandExecute(command);
    }
  };

  const handleSuggestionPress = (suggestion: string) => {
    setMessage(suggestion);
    inputRef.current?.focus();
  };

  const getInputStyle = () => {
    const gateStatus = messageGateService.checkMessageGate(userId, 'post');
    if (!gateStatus.canPost) {
      return [styles.input, styles.inputDisabled];
    }
    return styles.input;
  };

  const getPlaceholderText = () => {
    const gateStatus = messageGateService.checkMessageGate(userId, 'post');
    if (!gateStatus.canPost) {
      return 'Complete verification to post messages...';
    }
    return placeholder;
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.searchContainer}>
        <View style={styles.inputContainer}>
          <TextInput
            ref={inputRef}
            style={getInputStyle()}
            value={message}
            onChangeText={setMessage}
            placeholder={getPlaceholderText()}
            placeholderTextColor="#8E8E93"
            multiline
            maxLength={2000}
            editable={!disabled}
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!message.trim() || disabled) && styles.sendButtonDisabled
            ]}
            onPress={handleSend}
            disabled={!message.trim() || disabled}
          >
            <Ionicons 
              name="send" 
              size={20} 
              color={(!message.trim() || disabled) ? "#8E8E93" : "#007AFF"} 
            />
          </TouchableOpacity>
        </View>

        {/* Command Suggestions */}
        {isCommandMode && commandSuggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.suggestionsScroll}
            >
              {commandSuggestions.map((suggestion, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.suggestionChip}
                  onPress={() => handleSuggestionPress(suggestion)}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Verification Status Indicator */}
        {!messageGateService.getUserVerificationStatus(userId).isVerified && (
          <View style={styles.verificationBanner}>
            <Ionicons name="lock-closed" size={16} color="#FF9500" />
            <Text style={styles.verificationText}>
              Complete verification to unlock full messaging
            </Text>
            <TouchableOpacity onPress={() => handleCommand('/play')}>
              <Text style={styles.verificationButton}>Start</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  searchContainer: {
    padding: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F2F2F7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 40,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#000000',
    maxHeight: 100,
    paddingVertical: 8,
  },
  inputDisabled: {
    color: '#8E8E93',
  },
  sendButton: {
    marginLeft: 8,
    padding: 8,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  suggestionsContainer: {
    marginTop: 8,
  },
  suggestionsScroll: {
    maxHeight: 40,
  },
  suggestionChip: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  suggestionText: {
    color: '#1976D2',
    fontSize: 14,
    fontWeight: '500',
  },
  verificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
  },
  verificationText: {
    flex: 1,
    color: '#E65100',
    fontSize: 14,
    marginLeft: 8,
  },
  verificationButton: {
    color: '#FF9500',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default DiscordMessageSearchBar;
