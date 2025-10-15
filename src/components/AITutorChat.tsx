import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AITutorService from '../services/AITutorService';
import EducationSystemService from '../services/EducationSystemService';
import { AITutorSession, AITutorMessage } from '../types/educationSystem';

interface AITutorChatProps {
  courseId?: string;
  lessonId?: string;
  onClose?: () => void;
}

const AITutorChat: React.FC<AITutorChatProps> = ({
  courseId,
  lessonId,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [session, setSession] = useState<AITutorSession | null>(null);
  const [messages, setMessages] = useState<AITutorMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const aiTutorService = AITutorService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      initializeSession();
    }
  }, [user?.userId, courseId, lessonId]);

  const initializeSession = async () => {
    try {
      setIsLoading(true);
      
      // Check for existing active session
      let activeSession = await aiTutorService.getActiveSession(user!.userId);
      
      if (!activeSession) {
        // Create new session
        const sessionType = courseId ? 'course_specific' : 'general';
        const result = await aiTutorService.createSession(
          user!.userId,
          sessionType,
          courseId,
          lessonId
        );
        
        if (result.success && result.sessionId) {
          activeSession = await aiTutorService.getActiveSession(user!.userId);
        }
      }
      
      if (activeSession) {
        setSession(activeSession);
        const sessionMessages = await aiTutorService.getMessages(activeSession.id);
        setMessages(sessionMessages);
      }
    } catch (error) {
      console.error('Error initializing AI tutor session:', error);
      Alert.alert('Error', 'Failed to initialize AI tutor session');
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim() || !session || isSending) return;

    try {
      setIsSending(true);
      const userMessage = inputText.trim();
      setInputText('');

      // Add user message to UI immediately
      const tempUserMessage: AITutorMessage = {
        id: `temp_${Date.now()}`,
        sessionId: session.id,
        role: 'user',
        content: userMessage,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, tempUserMessage]);

      // Send message to AI tutor
      const result = await aiTutorService.sendMessage(session.id, userMessage, user!.userId);
      
      if (result.success && result.response) {
        // Add AI response to UI
        const aiMessage: AITutorMessage = {
          id: `ai_${Date.now()}`,
          sessionId: session.id,
          role: 'assistant',
          content: result.response,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        Alert.alert('Error', result.error || 'Failed to send message');
        // Remove the temporary user message on error
        setMessages(prev => prev.filter(msg => msg.id !== tempUserMessage.id));
      }
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  const endSession = async () => {
    if (!session) return;

    try {
      await aiTutorService.endSession(session.id, user!.userId);
      onClose?.();
    } catch (error) {
      console.error('Error ending session:', error);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.card,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 8,
    },
    messagesContainer: {
      flex: 1,
      padding: 16,
    },
    messageContainer: {
      marginBottom: 16,
    },
    userMessage: {
      alignSelf: 'flex-end',
      backgroundColor: theme.colors.primary,
      padding: 12,
      borderRadius: 16,
      maxWidth: '80%',
    },
    aiMessage: {
      alignSelf: 'flex-start',
      backgroundColor: theme.colors.card,
      padding: 12,
      borderRadius: 16,
      maxWidth: '80%',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    messageText: {
      fontSize: 16,
      color: theme.colors.text,
      lineHeight: 22,
    },
    userMessageText: {
      color: '#FFFFFF',
    },
    messageTime: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 4,
      textAlign: 'right',
    },
    aiMessageTime: {
      textAlign: 'left',
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.card,
    },
    textInput: {
      flex: 1,
      backgroundColor: theme.colors.background,
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 12,
      fontSize: 16,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginRight: 12,
    },
    sendButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 20,
      padding: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendButtonDisabled: {
      backgroundColor: theme.colors.textSecondary,
    },
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingText: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      marginTop: 16,
    },
    emptyState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 32,
    },
    emptyStateIcon: {
      fontSize: 48,
      marginBottom: 16,
    },
    emptyStateText: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: 24,
    },
    typingIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      maxWidth: '80%',
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    typingDots: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    typingDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.colors.textSecondary,
      marginHorizontal: 2,
    },
  });

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>AI Tutor</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Initializing AI Tutor...</Text>
        </View>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>AI Tutor</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="chatbubble-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={styles.emptyStateText}>
            Unable to initialize AI Tutor session.{'\n'}
            Please try again later.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI Tutor</Text>
        <TouchableOpacity onPress={endSession} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        ref={scrollViewRef}
        style={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubble-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={styles.emptyStateText}>
              {courseId 
                ? 'Ask me anything about this course! I\'m here to help you understand the material.'
                : 'Hello! I\'m your AI tutor. How can I help you learn today?'
              }
            </Text>
          </View>
        ) : (
          messages.map((message) => (
            <View key={message.id} style={styles.messageContainer}>
              <View style={message.role === 'user' ? styles.userMessage : styles.aiMessage}>
                <Text style={[
                  styles.messageText,
                  message.role === 'user' && styles.userMessageText
                ]}>
                  {message.content}
                </Text>
                <Text style={[
                  styles.messageTime,
                  message.role === 'assistant' && styles.aiMessageTime
                ]}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          ))
        )}
        
        {isSending && (
          <View style={styles.messageContainer}>
            <View style={styles.typingIndicator}>
              <Text style={styles.messageText}>AI is typing</Text>
              <View style={styles.typingDots}>
                <View style={[styles.typingDot, { animationDelay: '0s' }]} />
                <View style={[styles.typingDot, { animationDelay: '0.2s' }]} />
                <View style={[styles.typingDot, { animationDelay: '0.4s' }]} />
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ask me anything..."
          placeholderTextColor={theme.colors.textSecondary}
          multiline
          maxLength={1000}
          editable={!isSending}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!inputText.trim() || isSending) && styles.sendButtonDisabled
          ]}
          onPress={sendMessage}
          disabled={!inputText.trim() || isSending}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="send" size={20} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

export default AITutorChat;
