import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Keyboard,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import UniversalCommandService from '../../services/UniversalCommandService';

interface MessageInputProps {
  onSendMessage: (text: string, messageType?: 'text' | 'image' | 'voice' | 'file', attachmentUrl?: string) => void;
  onShowAttachmentOptions: () => void;
  onShowEmojiPicker: () => void;
  disabled?: boolean;
  placeholder?: string;
  replyTo?: {
    id: string;
    username: string;
    message: string;
  } | null;
  onCancelReply?: () => void;
  userId?: string;
  chatId?: string;
  onCommandExecuted?: (command: string, result: any) => void;
}

const MessageInput: React.FC<MessageInputProps> = ({
  onSendMessage,
  onShowAttachmentOptions,
  onShowEmojiPicker,
  disabled = false,
  placeholder = "Type a message...",
  replyTo,
  onCancelReply,
  userId,
  chatId,
  onCommandExecuted,
}) => {
  const [inputText, setInputText] = useState('');
  const [inputHeight, setInputHeight] = useState(40);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isAIEnabled, setIsAIEnabled] = useState(false);
  const [aiSuggestedResponse, setAiSuggestedResponse] = useState<string | null>(null);
  const [showAIReference, setShowAIReference] = useState(false);
  const [showCommandSuggestions, setShowCommandSuggestions] = useState(false);
  const [commandSuggestions, setCommandSuggestions] = useState<string[]>([]);
  const inputRef = useRef<TextInput>(null);
  const commandService = UniversalCommandService;

  const handleSend = async () => {
    if (inputText.trim() && !disabled) {
      // Check if it's a command
      if (commandService.isCommand(inputText.trim()) && userId) {
        // Execute command
        const result = await commandService.executeCommand(
          inputText.trim(),
          {
            userId,
            chatId,
            isTerminal: false,
          }
        );
        
        // Notify parent
        onCommandExecuted?.(inputText.trim(), result);
        
        // Send command result as message
        onSendMessage(result.output || result.error || 'Command executed');
      } else {
        // Regular message
        onSendMessage(inputText.trim());
      }
      setInputText('');
      setShowCommandSuggestions(false);
    }
  };

  const handleContentSizeChange = (e: any) => {
    if (isInputFocused) {
      const height = Math.min(e.nativeEvent.contentSize.height, 80);
      setInputHeight(Math.max(40, height));
    }
  };

  const handleFocus = () => {
    setIsInputFocused(true);
  };

  const handleBlur = () => {
    setIsInputFocused(false);
    setInputHeight(40);
  };

  // Generate AI reference response when empty and AI is enabled
  useEffect(() => {
    if (inputText === '' && isAIEnabled && isInputFocused) {
      // Mock AI reference response - in real app, this would come from an AI service
      setAiSuggestedResponse('How can I help you today?');
      setShowAIReference(true);
    } else if (inputText.length > 0) {
      setShowAIReference(false);
    }
  }, [inputText, isAIEnabled, isInputFocused]);

  const handleTextChange = (text: string) => {
    // If user types while AI reference is showing, clear it
    if (showAIReference && text.length > 0) {
      setShowAIReference(false);
    }
    setInputText(text);
    
    // Show command suggestions if typing a command
    if (text.trim().startsWith('/') && userId) {
      const availableCommands = commandService.getAvailableCommands({
        userId,
        chatId,
        isTerminal: false,
      });
      
      const query = text.slice(1).toLowerCase();
      const filtered = availableCommands.filter(cmd => 
        cmd.toLowerCase().startsWith(query)
      );
      
      if (filtered.length > 0) {
        setCommandSuggestions(filtered.slice(0, 5));
        setShowCommandSuggestions(true);
      } else {
        setShowCommandSuggestions(false);
      }
    } else {
      setShowCommandSuggestions(false);
    }
  };

  const handleBackspace = (e: any) => {
    // If text is empty and AI reference is showing, clear it on backspace
    if (inputText === '' && showAIReference) {
      setShowAIReference(false);
      setAiSuggestedResponse(null);
    }
  };

  const toggleAI = () => {
    setIsAIEnabled(!isAIEnabled);
    if (!isAIEnabled) {
      inputRef.current?.focus();
    }
  };

  const useAIReference = () => {
    if (aiSuggestedResponse) {
      setInputText(aiSuggestedResponse);
      setShowAIReference(false);
      setAiSuggestedResponse(null);
    }
  };

  return (
    <View style={styles.container}>
      {/* Reply preview */}
      {replyTo && (
        <View style={styles.replyPreview}>
          <View style={styles.replyPreviewContent}>
            <Text style={styles.replyPreviewTitle}>Replying to {replyTo.username}</Text>
            <Text style={styles.replyPreviewMessage} numberOfLines={1}>
              {replyTo.message}
            </Text>
          </View>
          <TouchableOpacity onPress={onCancelReply} style={styles.cancelReplyButton}>
            <Ionicons name="close" size={20} color="#6B7280" />
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.inputContainer}>
        <TouchableOpacity 
          style={styles.attachmentButton}
          onPress={onShowAttachmentOptions}
          disabled={disabled}
        >
          <Ionicons name="add" size={24} color={disabled ? "#A0A0A0" : "#6B7280"} />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.emojiButton}
          onPress={onShowEmojiPicker}
          disabled={disabled}
        >
          <Ionicons name="happy-outline" size={24} color={disabled ? "#A0A0A0" : "#6B7280"} />
        </TouchableOpacity>
        
        <View style={styles.inputWrapper}>
          <TextInput
            ref={inputRef}
            style={[
              styles.input,
              { height: inputHeight },
              disabled && styles.inputDisabled
            ]}
            placeholder={placeholder}
            value={inputText}
            onChangeText={handleTextChange}
            onKeyPress={handleBackspace}
            multiline
            numberOfLines={isInputFocused ? 3 : 1}
            maxLength={500}
            autoCapitalize="none"
            returnKeyType="send"
            onSubmitEditing={handleSend}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onContentSizeChange={handleContentSizeChange}
            editable={!disabled}
          />
          {showAIReference && aiSuggestedResponse && (
            <TouchableOpacity
              style={styles.aiReferenceOverlay}
              onPress={useAIReference}
              activeOpacity={0.7}
            >
              <Text style={styles.aiReferenceText}>{aiSuggestedResponse}</Text>
            </TouchableOpacity>
          )}
          
          {/* Command Suggestions */}
          {showCommandSuggestions && commandSuggestions.length > 0 && (
            <View style={styles.commandSuggestions}>
              {commandSuggestions.map((cmd, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.commandSuggestionItem}
                  onPress={() => {
                    setInputText(`/${cmd}`);
                    setShowCommandSuggestions(false);
                  }}
                >
                  <Text style={styles.commandSuggestionText}>/{cmd}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
        
        {/* AI Toggle Button */}
        {isInputFocused && (
          <TouchableOpacity
            style={[styles.aiButton, isAIEnabled && styles.aiButtonActive]}
            onPress={toggleAI}
            disabled={disabled}
          >
            {isAIEnabled ? (
              <Ionicons name="sparkles" size={20} color={isAIEnabled ? '#3154A5' : '#6B7280'} />
            ) : (
              <Ionicons name="help-circle-outline" size={20} color="#6B7280" />
            )}
          </TouchableOpacity>
        )}
        
        {/* AI Circle Indicator */}
        {isAIEnabled && isInputFocused && (
          <View style={styles.aiIndicator}>
            <View style={styles.aiIndicatorCircle} />
          </View>
        )}
        
        <TouchableOpacity 
          style={[
            styles.sendButton,
            (!inputText.trim() || disabled) && styles.sendButtonDisabled
          ]}
          onPress={handleSend}
          disabled={!inputText.trim() || disabled}
        >
          <Ionicons 
            name="send" 
            size={20} 
            color={(!inputText.trim() || disabled) ? '#A0A0A0' : '#FFFFFF'} 
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  replyPreview: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 12,
    alignItems: 'center',
  },
  replyPreviewContent: {
    flex: 1,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#3154A5',
  },
  replyPreviewTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
    marginBottom: 2,
  },
  replyPreviewMessage: {
    fontSize: 14,
    color: '#6B7280',
  },
  cancelReplyButton: {
    padding: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 8,
    alignItems: 'flex-end',
  },
  attachmentButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  emojiButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  inputWrapper: {
    flex: 1,
    position: 'relative',
  },
  input: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 16,
    minHeight: 40,
    maxHeight: 80,
  },
  inputDisabled: {
    backgroundColor: '#F9FAFB',
    color: '#A0A0A0',
  },
  aiReferenceOverlay: {
    position: 'absolute',
    top: 8,
    left: 16,
    right: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  aiReferenceText: {
    fontSize: 16,
    color: 'rgba(17, 24, 39, 0.5)', // 50% transparent
    fontStyle: 'italic',
  },
  aiButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  aiButtonActive: {
    backgroundColor: '#EFF6FF',
  },
  aiIndicator: {
    position: 'absolute',
    bottom: 12,
    right: 56,
  },
  aiIndicatorCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3154A5',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  commandSuggestions: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    maxHeight: 150,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  commandSuggestionItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  commandSuggestionText: {
    fontSize: 14,
    color: '#3154A5',
    fontFamily: 'monospace',
  },
});

export default MessageInput;
