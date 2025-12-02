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
// Removed UniversalCommandService - only using // commands now
import MentionAutocomplete from './MentionAutocomplete';
import { MentionableUser } from '../../services/MentionService';

interface MessageInputProps {
  onSendMessage: (text: string, messageType?: 'text' | 'image' | 'voice' | 'file' | 'game' | 'terminal' | 'ai_prompt', attachmentUrl?: string, metadata?: any) => void;
  onShowAttachmentOptions: () => void;
  onShowEmojiPicker: () => void;
  onShareGame?: () => void;
  onShareTerminal?: () => void;
  onShareAIPrompt?: () => void;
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
  onShareGame,
  onShareTerminal,
  onShareAIPrompt,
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
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [showMentionAutocomplete, setShowMentionAutocomplete] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionStartIndex, setMentionStartIndex] = useState(-1);
  const [showGIFPicker, setShowGIFPicker] = useState(false);
  const inputRef = useRef<TextInput>(null);

  // Handle generate random meme
  const handleGenerateMeme = async () => {
    try {
      const MemeService = (await import('../../services/MemeService')).default;
      const memeService = MemeService.getInstance();
      const randomMeme = await memeService.getRandomMeme();
      
      if (randomMeme) {
        onSendMessage(`🎭 Random Meme: ${randomMeme.title || 'Enjoy!'}`, 'image', randomMeme.url, {
          memeId: randomMeme.id,
          type: 'meme',
        });
      } else {
        onSendMessage('No memes available at the moment');
      }
    } catch (error) {
      console.error('Error generating meme:', error);
      onSendMessage('Failed to generate meme');
    }
  };

  // Handle open GIF picker
  const handleOpenGIFPicker = () => {
    setShowGIFPicker(true);
    // This would open a modal with GIF search/picker
    // For now, we'll use the attachment options
    onShowAttachmentOptions();
  };

  const handleSend = async () => {
    if (inputText.trim() && !disabled) {
      const messageText = inputText.trim();
      
      // Only handle // chat commands (removed / system commands)
      if (messageText.startsWith('//')) {
        try {
          const ChatCommandService = (await import('../../services/ChatCommandService')).default;
          const chatCommandService = ChatCommandService;
          
          if (chatCommandService.isChatCommand(messageText)) {
            const result = await chatCommandService.executeChatCommand(messageText, {
              userId: userId || '',
              chatId,
              walletAddress: undefined, // Would get from context
            });
            
            // Notify parent
            onCommandExecuted?.(messageText, result);
            
            // Handle navigation if result contains navigation data
            if (result.data?.navigateTo) {
              // Would trigger navigation in parent component
              onCommandExecuted?.(messageText, { ...result, shouldNavigate: true });
            }
            
            // Send command result as message
            onSendMessage(result.output || result.error || 'Chat command executed');
            setInputText('');
            setShowCommandSuggestions(false);
            setSelectedSuggestionIndex(-1);
            return;
          }
        } catch (error) {
          console.error('Error executing chat command:', error);
        }
      }
      
      // Regular message - check for AI todo detection
      if (userId) {
        try {
          const AITodoService = (await import('../../services/AITodoService')).default;
          const todoResult = await AITodoService.processMessage(userId, messageText);
          
          if (todoResult?.success && todoResult.reminder) {
            // Todo was created automatically - send notification only
            const notification = `✅ I've created a todo: "${todoResult.reminder.title}"${todoResult.reminder.dueAt ? ` (due: ${new Date(todoResult.reminder.dueAt).toLocaleDateString()})` : ''}`;
            onSendMessage(notification);
          } else {
            // No todo detected, send regular message
            onSendMessage(messageText);
          }
        } catch (error) {
          // If AI todo service fails, just send the message normally
          console.error('Error processing AI todo:', error);
          onSendMessage(messageText);
        }
      } else {
        // No userId, send regular message
        onSendMessage(messageText);
      }
      setInputText('');
      setShowCommandSuggestions(false);
      setSelectedSuggestionIndex(-1);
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
    
    // Check for @mention
    const lastAtIndex = text.lastIndexOf('@');
    if (lastAtIndex !== -1) {
      // Check if @ is at start of word (not part of email)
      const beforeAt = lastAtIndex > 0 ? text[lastAtIndex - 1] : '';
      const isStartOfWord = beforeAt === '' || beforeAt === ' ' || beforeAt === '\n';
      
      if (isStartOfWord) {
        const afterAt = text.substring(lastAtIndex + 1);
        const spaceIndex = afterAt.indexOf(' ');
        const query = spaceIndex !== -1 ? afterAt.substring(0, spaceIndex) : afterAt;
        
        setMentionQuery(query);
        setMentionStartIndex(lastAtIndex);
        setShowMentionAutocomplete(true);
      } else {
        setShowMentionAutocomplete(false);
      }
    } else {
      setShowMentionAutocomplete(false);
    }
    
    // Show command suggestions if typing // (top 3 most used commands)
    if (text.trim() === '//' && userId) {
      // Show top 3 most used commands
      (async () => {
        try {
          const ChatCommandService = (await import('../../services/ChatCommandService')).default;
          const topCommands = await ChatCommandService.getTopCommands(userId, chatId, 3);
          
          if (topCommands.length > 0) {
            setCommandSuggestions(topCommands.map(cmd => `//${cmd}`));
            setShowCommandSuggestions(true);
          } else {
            // Fallback to common commands if no usage history
            setCommandSuggestions(['//help', '//random', '//app']);
            setShowCommandSuggestions(true);
          }
        } catch (error) {
          console.error('Error getting top commands:', error);
          setShowCommandSuggestions(false);
        }
      })();
    } else if (text.trim().startsWith('//') && text.trim().length > 2 && userId) {
      // Show filtered suggestions based on input
      const query = text.slice(2).toLowerCase();
      const ChatCommandService = (await import('../../services/ChatCommandService')).default;
      const allCommands = ChatCommandService.getAllCommands();
      
      const filtered = allCommands
        .filter(cmd => cmd.command.toLowerCase().startsWith(query))
        .slice(0, 5)
        .map(cmd => `//${cmd.command}`);
      
      if (filtered.length > 0) {
        setCommandSuggestions(filtered);
        setShowCommandSuggestions(true);
      } else {
        setShowCommandSuggestions(false);
      }
    } else {
      setShowCommandSuggestions(false);
      setSelectedSuggestionIndex(-1);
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

  const handleMentionSelect = (mention: MentionableUser) => {
    if (mentionStartIndex === -1) return;
    
    // Replace @query with @username
    const before = inputText.substring(0, mentionStartIndex);
    const after = inputText.substring(mentionStartIndex + 1 + mentionQuery.length);
    const newText = `${before}@${mention.username} ${after}`;
    
    setInputText(newText);
    setShowMentionAutocomplete(false);
    setMentionQuery('');
    setMentionStartIndex(-1);
    
    // Focus back on input
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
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
            onKeyPress={(e) => {
              handleBackspace(e);
              // Handle arrow keys for command suggestions
              if (showCommandSuggestions && commandSuggestions.length > 0) {
                if (e.nativeEvent.key === 'ArrowUp') {
                  e.preventDefault();
                  setSelectedSuggestionIndex(prev => 
                    prev <= 0 ? commandSuggestions.length - 1 : prev - 1
                  );
                } else if (e.nativeEvent.key === 'ArrowDown') {
                  e.preventDefault();
                  setSelectedSuggestionIndex(prev => 
                    prev >= commandSuggestions.length - 1 ? 0 : prev + 1
                  );
                } else if (e.nativeEvent.key === 'Enter' && selectedSuggestionIndex >= 0) {
                  e.preventDefault();
                  setInputText(commandSuggestions[selectedSuggestionIndex]);
                  setShowCommandSuggestions(false);
                  setSelectedSuggestionIndex(-1);
                }
              }
            }}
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
                  style={[
                    styles.commandSuggestionItem,
                    selectedSuggestionIndex === index && styles.commandSuggestionItemSelected
                  ]}
                  onPress={() => {
                    setInputText(cmd);
                    setShowCommandSuggestions(false);
                    setSelectedSuggestionIndex(-1);
                  }}
                >
                  <Text style={styles.commandSuggestionText}>{cmd}</Text>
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
        
        {/* Game, Terminal, AI Prompt, Meme, GIF Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, disabled && styles.actionButtonDisabled]}
            onPress={onShareGame}
            disabled={disabled}
          >
            <Ionicons name="game-controller" size={20} color={disabled ? "#A0A0A0" : "#8B5CF6"} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, disabled && styles.actionButtonDisabled]}
            onPress={onShareTerminal}
            disabled={disabled}
          >
            <Ionicons name="terminal" size={20} color={disabled ? "#A0A0A0" : "#10B981"} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, disabled && styles.actionButtonDisabled]}
            onPress={onShareAIPrompt}
            disabled={disabled}
          >
            <Ionicons name="chatbubble-ellipses" size={20} color={disabled ? "#A0A0A0" : "#F59E0B"} />
          </TouchableOpacity>
          
          {/* Meme Button with Firework */}
          <TouchableOpacity
            style={[styles.actionButton, disabled && styles.actionButtonDisabled]}
            onPress={handleGenerateMeme}
            disabled={disabled}
          >
            <Ionicons name="sparkles" size={20} color={disabled ? "#A0A0A0" : "#FF6B6B"} />
          </TouchableOpacity>
          
          {/* GIF Button */}
          <TouchableOpacity
            style={[styles.actionButton, disabled && styles.actionButtonDisabled]}
            onPress={handleOpenGIFPicker}
            disabled={disabled}
          >
            <Ionicons name="images" size={20} color={disabled ? "#A0A0A0" : "#10B981"} />
          </TouchableOpacity>
        </View>
        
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

      {/* Mention Autocomplete Modal */}
      <MentionAutocomplete
        visible={showMentionAutocomplete}
        query={mentionQuery}
        onSelect={handleMentionSelect}
        onClose={() => {
          setShowMentionAutocomplete(false);
          setMentionQuery('');
          setMentionStartIndex(-1);
        }}
        currentUserId={userId || ''}
      />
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
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 4,
    gap: 4,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonDisabled: {
    backgroundColor: '#F9FAFB',
    opacity: 0.5,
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
  commandSuggestionItemSelected: {
    backgroundColor: '#EFF6FF',
  },
});

export default MessageInput;
