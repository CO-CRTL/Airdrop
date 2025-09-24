import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
}

const MessageInput: React.FC<MessageInputProps> = ({
  onSendMessage,
  onShowAttachmentOptions,
  onShowEmojiPicker,
  disabled = false,
  placeholder = "Type a message...",
  replyTo,
  onCancelReply,
}) => {
  const [inputText, setInputText] = useState('');
  const [inputHeight, setInputHeight] = useState(40);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const handleSend = () => {
    if (inputText.trim() && !disabled) {
      onSendMessage(inputText.trim());
      setInputText('');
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
        
        <TextInput
          style={[
            styles.input,
            { height: inputHeight },
            disabled && styles.inputDisabled
          ]}
          placeholder={placeholder}
          value={inputText}
          onChangeText={setInputText}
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
});

export default MessageInput;
