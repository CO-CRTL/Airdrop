import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ClaudeAIService, { ClaudeRequest } from '../services/ClaudeAIService';

interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: string;
}

interface ClaudeHelpChatModalProps {
  visible: boolean;
  onClose: () => void;
  currentPage?: string; // Current page/screen name
  currentView?: string; // Current view/component name
  contextData?: any; // Additional context about what user is looking at
}

const ClaudeHelpChatModal: React.FC<ClaudeHelpChatModalProps> = ({
  visible,
  onClose,
  currentPage,
  currentView,
  contextData,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const claudeService = ClaudeAIService.getInstance();

  // Preloaded chat content that changes every time but keeps same navigation points
  const getContextualWelcome = () => {
    let contextInfo = '';
    if (currentPage) {
      contextInfo += `\n\n**📍 Current Context:**\nYou're currently viewing: **${currentPage}**`;
      if (currentView) {
        contextInfo += ` → ${currentView}`;
      }
      if (contextData) {
        try {
          contextInfo += `\n\n**📊 What you're looking at:**\n${JSON.stringify(contextData, null, 2)}`;
        } catch {
          contextInfo += `\n\n**📊 Additional context available**`;
        }
      }
      contextInfo += '\n\nI can provide instant help about what you\'re currently viewing!';
    }
    
    return `🤖 **Welcome to CO INDEX Help!**

I'm Claude, your AI assistant for navigating the platform. I can help you with:

**🎯 Getting Started:**
• How to connect your wallet
• Understanding the mining system
• Setting up OAuth connections
• Claiming rewards and airdrops

**💰 Trading & Rewards:**
• How the reward formula works
• Maximizing your Py earnings
• Understanding SNEK tokenomics
• Bot pricing and subscriptions

**🔧 Platform Features:**
• Discord bot commands
• Widget sharing
• Language settings
• Account management

**📱 Navigation:**
• Wallet screen features
• Community tools
• Developer tools
• Settings and preferences${contextInfo}

What would you like to know about?`;
  };

  useEffect(() => {
    if (visible) {
      // Update welcome message with current context
      const updatedMessages = [
        {
          id: 'welcome',
          content: getContextualWelcome(),
          isUser: false,
          timestamp: new Date().toISOString(),
        }
      ];
      setMessages(updatedMessages);
      setIsInitialized(true);
    }
  }, [visible, currentPage, currentView, contextData]);

  useEffect(() => {
    // Scroll to bottom when new messages are added
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      content: inputText.trim(),
      isUser: true,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // Create context-aware request for platform navigation help
      const request: ClaudeRequest = {
        message: inputText.trim(),
        context: 'platform_navigation_help',
        userId: 'help_user',
        serverId: 'help_session',
        commandType: 'help'
      };

      const response = await claudeService.processQuery(request);

      const aiMessage: ChatMessage = {
        id: `ai_${Date.now()}`,
        content: response?.content || 'I apologize, but I\'m having trouble processing your request right now. Please try again.',
        isUser: false,
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error sending message to Claude:', error);
      
      const errorMessage: ChatMessage = {
        id: `error_${Date.now()}`,
        content: 'I\'m sorry, I encountered an error while processing your request. Please try again or check your connection.',
        isUser: false,
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickQuestion = (question: string) => {
    setInputText(question);
  };

  const quickQuestions = [
    'How do I connect my wallet?',
    'How does the mining system work?',
    'What is the reward formula?',
    'How do I claim airdrops?',
    'How do I use Discord bot commands?',
    'What are SNEK tokens?',
  ];

  const handleClose = () => {
    setMessages([]);
    setIsInitialized(false);
    onClose();
  };

  const renderMessage = (message: ChatMessage) => (
    <View
      key={message.id}
      style={[
        styles.messageContainer,
        message.isUser ? styles.userMessage : styles.aiMessage,
      ]}
    >
      <View style={styles.messageHeader}>
        <View style={styles.messageAvatar}>
          {message.isUser ? (
            <Ionicons name="person" size={16} color="#FFFFFF" />
          ) : (
            <Ionicons name="chatbubble" size={16} color="#FFFFFF" />
          )}
        </View>
        <Text style={styles.messageTimestamp}>
          {new Date(message.timestamp).toLocaleTimeString()}
        </Text>
      </View>
      <Text style={[
        styles.messageText,
        message.isUser ? styles.userMessageText : styles.aiMessageText,
      ]}>
        {message.content}
      </Text>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={styles.claudeAvatar}>
                  <Ionicons name="chatbubble" size={24} color="#FFFFFF" />
                </View>
                <View>
                  <Text style={styles.headerTitle}>Claude Help Assistant</Text>
                  <Text style={styles.headerSubtitle}>AI-powered platform navigation</Text>
                </View>
              </View>
              <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView
              ref={scrollViewRef}
              style={styles.messagesContainer}
              contentContainerStyle={styles.messagesContent}
            >
              {messages.map(renderMessage)}
              {isLoading && (
                <View style={[styles.messageContainer, styles.aiMessage]}>
                  <View style={styles.messageHeader}>
                    <View style={styles.messageAvatar}>
                      <Ionicons name="chatbubble" size={16} color="#FFFFFF" />
                    </View>
                  </View>
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#3154A5" />
                    <Text style={styles.loadingText}>Claude is thinking...</Text>
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.quickQuestionsContainer}>
              <Text style={styles.quickQuestionsTitle}>Quick Questions:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {quickQuestions.map((question, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.quickQuestionButton}
                    onPress={() => handleQuickQuestion(question)}
                  >
                    <Text style={styles.quickQuestionText}>{question}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.inputContainer}>
              <TextInput
                style={styles.textInput}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Ask me anything about the platform..."
                placeholderTextColor="#9CA3AF"
                multiline
                maxLength={500}
                editable={!isLoading}
              />
              <TouchableOpacity
                style={[styles.sendButton, (!inputText.trim() || isLoading) && styles.sendButtonDisabled]}
                onPress={handleSendMessage}
                disabled={!inputText.trim() || isLoading}
              >
                <Ionicons name="send" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: '90%',
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  claudeAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  messagesContent: {
    paddingVertical: 16,
  },
  messageContainer: {
    marginBottom: 16,
  },
  userMessage: {
    alignItems: 'flex-end',
  },
  aiMessage: {
    alignItems: 'flex-start',
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  messageAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  messageTimestamp: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    maxWidth: '80%',
  },
  userMessageText: {
    backgroundColor: '#3154A5',
    color: '#FFFFFF',
  },
  aiMessageText: {
    backgroundColor: '#F3F4F6',
    color: '#111827',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  quickQuestionsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  quickQuestionsTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 8,
  },
  quickQuestionButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  quickQuestionText: {
    fontSize: 12,
    color: '#374151',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    maxHeight: 100,
    marginRight: 12,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
});

export default ClaudeHelpChatModal;
