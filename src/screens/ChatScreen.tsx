import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
  ScrollView
} from 'react-native';
import { useAuth } from '../context/UnifiedAuthContext';
import { useRoute } from '@react-navigation/native';
// Import components that might not be available in all React Native versions
const FlatList = (require('react-native') as any).FlatList;
const Keyboard = (require('react-native') as any).Keyboard;
const Animated = (require('react-native') as any).Animated;
const Easing = (require('react-native') as any).Easing;
import { Ionicons } from '@expo/vector-icons';

// Import our new consolidated components
import MessageInput from '../components/chat/MessageInput';
import MessageList from '../components/chat/MessageList';
import ChatList from '../components/chat/ChatList';
import ChatTabs from '../components/chat/ChatTabs';
import MessageSearch from '../components/chat/MessageSearch';
import VoiceRecorder from '../components/chat/VoiceRecorder';
import FileUpload from '../components/chat/FileUpload';
import EnhancedEmojiPicker from '../components/chat/EnhancedEmojiPicker';
import LanguageSelector from '../components/LanguageSelector';
import ChatDeletionNotice from '../components/ChatDeletionNotice';

// Import our new components
import AppHeader from '../components/AppHeader';
import ChatTitleShareButton from '../components/chat/ChatTitleShareButton';
import { RoleService } from '../services/RoleService';
import ChatSettings from '../components/chat/ChatSettings';
import AttachmentOptions from '../components/chat/AttachmentOptions';

// Import types and services
import { Message, ChatGroup, User, ChatType, UserRole } from '../types/chat';
import { RoleService } from '../services/RoleService';
import { WebSocketService } from '../services/WebSocketService';
import { NotificationService } from '../services/NotificationService';
import { MessageSearchService } from '../services/MessageSearchService';
import { ModerationService } from '../services/ModerationService';
import { PerformanceService } from '../services/PerformanceService';
import { AccessibilityService } from '../services/AccessibilityService';
import BlockfrostService from '../services/BlockfrostService';

// Allow marking messages as user-saved without changing the base type
type RetainedMessage = Message & { saved?: boolean };

const ChatScreen = () => {
  const { isAuthenticated } = useAuth();
  const route = useRoute<any>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMoreMessages, setIsLoadingMoreMessages] = useState(false);
  const [hasMoreMessagesToLoad, setHasMoreMessagesToLoad] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [chatType, setChatType] = useState<ChatType>('direct');
  const [selectedChat, setSelectedChat] = useState<ChatGroup | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [recentEmojis, setRecentEmojis] = useState<string[]>([]);
  const [showChatDeletionNotice, setShowChatDeletionNotice] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({
    direct: 0,
    announcements: 0
  });
  
  // Services
  const [webSocketService] = useState(() => WebSocketService.getInstance());
  const [notificationService] = useState(() => NotificationService.getInstance());
  const [searchService] = useState(() => MessageSearchService.getInstance());
  const [moderationService] = useState(() => ModerationService.getInstance());
  const [performanceService] = useState(() => PerformanceService.getInstance());
  const [accessibilityService] = useState(() => AccessibilityService.getInstance());
  
  // Animation values for smooth transitions
  const fadeAnimation = useRef(new Animated.Value(1)).current;
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  
  const [showAttachmentOptions, setShowAttachmentOptions] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  
  // Current user - in a real app, this would come from authentication
  const [currentUser] = useState<User>({
    id: 'current-user',
    username: 'You',
    avatar: 'https://i.pravatar.cc/150?img=3',
    role: 'core-co', // For testing - can be changed
    isOnline: true,
  });
  
  const [announcements, setAnnouncements] = useState<ChatGroup[]>([]);
  const [directChats, setDirectChats] = useState<ChatGroup[]>([]);
  const [aiChats, setAiChats] = useState<ChatGroup[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  const [isAIChatLoading, setIsAIChatLoading] = useState(false);
  
  // Modal states
  const [activeModal, setActiveModal] = useState<'profile' | 'settings' | null>(null);
  const [selectedUserProfile, setSelectedUserProfile] = useState<any | null>(null);


  useEffect(() => {
    // Initialize services
    initializeServices();
    
    // Set initial online count
    setOnlineCount(0);
    
    // Set initial unread counts
    setUnreadCounts({
      direct: 0,
      announcements: 1, // Only Snek announcements have unread messages (CO announcements removed)
      ai_chat: 0,
    });

    // Load AI chats
    loadAIChats();
    
    // Start pulse animation for online indicator
    const pulseAnimationLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimationLoop.start();
    
    // Simulate real-time online count updates
    const onlineInterval = setInterval(() => {
      setOnlineCount(0); // Clean state for new users
    }, 10000); // Update every 10 seconds

    // Simulate typing indicators
    const typingInterval = setInterval(() => {
      if (Math.random() > 0.7) { // 30% chance of someone typing
        const usernames = ['Alice', 'Bob', 'CryptoFan', 'ADALover'];
        const randomUser = usernames[Math.floor(Math.random() * usernames.length)];
        setTypingUsers([randomUser]);
        
        // Clear typing after 3 seconds
        setTimeout(() => setTypingUsers([]), 3000);
      }
    }, 15000); // Check every 15 seconds

    // Load sample messages based on chat type and selection
    loadSampleMessages();

    // Reload AI chats when switching to ai_chat tab
    if (chatType === 'ai_chat') {
      loadAIChats();
    }

    // Keyboard event listeners
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
        setKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
        setKeyboardVisible(false);
    });

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
      clearInterval(onlineInterval);
      clearInterval(typingInterval);
      webSocketService.disconnect();
    };
  }, [chatType, selectedChat]);

  // Show chat deletion notice for new/empty chats
  useEffect(() => {
    const shouldShowNotice = selectedChat && messages.length === 0;
    setShowChatDeletionNotice(shouldShowNotice);
  }, [selectedChat, messages.length]);

  // 24h retention policy
  // - Announcements: permanent
  // - Groups: 24h from send (ignore saved flag)
  // - Direct chats: 24h from send unless saved by user
  useEffect(() => {
    const interval = setInterval(() => {
      setMessages(prev => {
        const now = Date.now();
        const isAnnouncement = selectedChat?.isAnnouncement === true;
        const isGroup = !!selectedChat && !selectedChat.isAnnouncement && selectedChat.memberCount > 2;
        if (isAnnouncement) return prev;
        return prev.filter((m: RetainedMessage) => {
          const ageMs = now - new Date(m.timestamp).getTime();
          if (isGroup) {
            return ageMs <= 24 * 60 * 60 * 1000;
          }
          // direct chat (1:1): allow saved messages to persist
          const keep = (ageMs <= 24 * 60 * 60 * 1000) || m.saved === true;
          return keep;
        });
      });
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, [selectedChat?.isAnnouncement, selectedChat?.memberCount]);

  // Handle pre-filled chart share from navigation
  useEffect(() => {
    const prefillChartShare = route.params?.prefillChartShare;
    if (prefillChartShare && selectedChat) {
      // Auto-send the chart share message
      sendMessage(
        '', // Empty text, chart info is in chartShare
        'chart',
        prefillChartShare.imageUrl,
        { chartShare: prefillChartShare }
      );
      // Clear the param to avoid re-sending
      route.params = { ...route.params, prefillChartShare: undefined };
    }
  }, [route.params?.prefillChartShare, selectedChat]);

  const toggleSaveMessage = (messageId: string) => {
    setMessages(prev => prev.map(m => (m.id === messageId) ? ({ ...(m as RetainedMessage), saved: !(m as RetainedMessage).saved }) : m));
  };

  const initializeServices = async () => {
    try {
      // Initialize WebSocket connection
      await webSocketService.connect(currentUser.id, 'mock-token');
      
      // Set up WebSocket event listeners
      webSocketService.on('new_message', handleNewMessage);
      webSocketService.on('typing_indicator', handleTypingIndicator);
      webSocketService.on('online_status_update', handleOnlineStatusUpdate);
      webSocketService.on('reaction_update', handleReactionUpdate);
      
      // Request notification permission
      await notificationService.requestPermission();
      
      // Index existing messages for search
      if (selectedChat) {
        searchService.indexMessages(selectedChat.id, messages);
        searchService.indexChat(selectedChat);
      }
      
      // Update accessibility settings
      accessibilityService.updateSettings({
        screenReaderEnabled: false, // Would be detected from system
        highContrastMode: false,
        fontSize: 'medium',
        reduceMotion: false,
      });
      
    } catch (error) {
      console.error('Error initializing services:', error);
    }
  };

  const loadSampleMessages = async () => {
    // Load messages based on selected chat
    if (chatType === 'ai_chat' && selectedChat && currentUser.id) {
      try {
        const AIChatService = (await import('../services/AIChatService')).default;
        const session = await AIChatService.getSessionByChatId(currentUser.id, selectedChat.id);
        
        if (session) {
          const aiMessages = await AIChatService.getMessages(session.id);
          
          // Convert AI messages to chat messages
          const chatMessages: Message[] = aiMessages.map(msg => {
            const sender: User = msg.role === 'user' 
              ? currentUser
              : {
                  id: 'ai_assistant',
                  username: 'AI Assistant',
                  avatar: undefined,
                  role: 'user',
                  isOnline: true,
                };

            return {
              id: msg.id,
              text: msg.content,
              timestamp: msg.timestamp,
              sender,
              messageType: 'text' as const,
              reactions: [],
              isDelivered: true,
              isRead: false,
            };
          });

          setMessages(chatMessages);
          return;
        }
      } catch (error) {
        console.error('Error loading AI chat messages:', error);
      }
    }

    // Default: empty messages for other chat types
    const sampleMessages: Message[] = [];
    setMessages(sampleMessages);
  };

  // Event handlers
  const handleNewMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
  };

  const handleTypingIndicator = (data: { userId: string; isTyping: boolean }) => {
      if (data.isTyping) {
      setTypingUsers(prev => [...prev.filter(id => id !== data.userId), data.userId]);
      } else {
      setTypingUsers(prev => prev.filter(id => id !== data.userId));
    }
  };

  const handleOnlineStatusUpdate = (data: { userId: string; isOnline: boolean }) => {
    // Update online status in bonds or other relevant state
    console.log('Online status update:', data);
  };

  const handleReactionUpdate = (data: { messageId: string; reaction: string; userId: string; isAdding: boolean }) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === data.messageId) {
        const reactions = msg.reactions || [];
        const existingReaction = reactions.find(r => r.emoji === data.reaction);
        
        if (data.isAdding) {
          if (existingReaction) {
            return {
              ...msg,
              reactions: reactions.map(r =>
                r.emoji === data.reaction
                  ? { ...r, count: r.count + 1, userReacted: r.userReacted || data.userId === currentUser.id }
                  : r
              )
            };
        } else {
            return {
              ...msg,
              reactions: [...reactions, { emoji: data.reaction, count: 1, userReacted: data.userId === currentUser.id }]
            };
          }
        } else {
          return {
            ...msg,
            reactions: reactions.map(r =>
              r.emoji === data.reaction
                ? { ...r, count: Math.max(0, r.count - 1), userReacted: false }
                : r
            ).filter(r => r.count > 0)
          };
        }
      }
      return msg;
    }));
  };

  const sendMessage = async (text: string, type: 'text' | 'image' | 'voice' | 'file' | 'game' | 'terminal' | 'ai_prompt' | 'chart' | 'chat_title' = 'text', attachmentUrl?: string, metadata?: any) => {
    // Handle AI chat messages
    if (chatType === 'ai_chat' && selectedChat && currentUser.id) {
      try {
        const AIChatService = (await import('../services/AIChatService')).default;
        const session = await AIChatService.getSessionByChatId(currentUser.id, selectedChat.id);
        
        if (session) {
          // Add user message to UI immediately
          const userMessage: Message = {
            id: Date.now().toString(),
            text,
            timestamp: new Date(),
            sender: currentUser,
            messageType: 'text',
            reactions: [],
            isDelivered: true,
            isRead: false,
          };
          setMessages(prev => [...prev, userMessage]);
          setReplyingTo(null);

          // Show typing indicator
          setIsTyping(true);

          // Send to AI and get response
          const result = await AIChatService.sendMessage(currentUser.id, session.id, text);
          
          setIsTyping(false);

          if (result.success && result.response) {
            // Add AI response
            const aiUser: User = {
              id: 'ai_assistant',
              username: 'AI Assistant',
              avatar: undefined,
              role: 'user',
              isOnline: true,
            };

            const aiMessage: Message = {
              id: `ai_${Date.now()}`,
              text: result.response,
              timestamp: new Date(),
              sender: aiUser,
              messageType: 'text',
              reactions: [],
              isDelivered: true,
              isRead: false,
            };

            setMessages(prev => [...prev, aiMessage]);
            
            // Reload AI chats to update last message
            await loadAIChats();
          } else {
            Alert.alert('Error', result.error || 'Failed to get AI response');
          }
          return;
        }
      } catch (error) {
        console.error('Error sending AI chat message:', error);
        setIsTyping(false);
        Alert.alert('Error', 'Failed to send message to AI');
        return;
      }
    }

    // Regular message handling
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      timestamp: new Date(),
      sender: currentUser,
      messageType: type,
      reactions: [],
      isDelivered: true,
      isRead: false,
      replyTo: replyingTo ? {
        id: replyingTo.id,
        username: replyingTo.sender.username,
        message: replyingTo.text
      } : undefined,
      attachmentUrl,
      gameInvite: metadata?.gameInvite,
      terminalCommand: metadata?.terminalCommand,
      aiPrompt: metadata?.aiPrompt,
      chartShare: metadata?.chartShare,
      chatTitle: metadata?.chatTitle,
    };

    setMessages(prev => [...prev, newMessage]);
    setReplyingTo(null);
    
    // Send via WebSocket (commented out since send method is private)
    // webSocketService.send('new_message', newMessage);
  };

  const handleReaction = (messageId: string, reaction: string) => {
    // Handle reaction locally since WebSocket send is private
    setMessages(prev => prev.map(msg => {
      if (msg.id === messageId) {
        const reactions = msg.reactions || [];
        const existingReaction = reactions.find(r => r.emoji === reaction);
        if (existingReaction) {
          return {
            ...msg,
            reactions: reactions.map(r =>
              r.emoji === reaction
                ? { ...r, count: r.count + 1, userReacted: true }
                : r
            )
          };
        } else {
          return {
            ...msg,
            reactions: [...reactions, { emoji: reaction, count: 1, userReacted: true }]
          };
        }
      }
      return msg;
    }));
  };

  const handleReply = (message: Message) => {
    setReplyingTo(message);
  };

  const cancelReply = () => {
    setReplyingTo(null);
  };

  const handleUserProfilePress = (username: string, avatar?: string) => {
    setSelectedUserProfile({ username, avatar });
    setActiveModal('profile');
  };

  const retryMessage = (messageId: string) => {
    // Implement retry logic
    console.log('Retrying message:', messageId);
  };

  const loadMoreMessages = async () => {
    if (isLoadingMoreMessages || !hasMoreMessagesToLoad) return;
    
    setIsLoadingMoreMessages(true);
    // Simulate loading more messages
    setTimeout(() => {
      setIsLoadingMoreMessages(false);
    }, 1000);
  };

  const handleChatSelect = async (chat: ChatGroup) => {
    setSelectedChat(chat);
    await loadSampleMessages();
  };

  const handleBackToList = () => {
    setSelectedChat(null);
    setReplyingTo(null);
  };

  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
  };

  const handleEmojiSelect = (emoji: string) => {
    setRecentEmojis(prev => [emoji, ...prev.filter(e => e !== emoji)].slice(0, 20));
    setShowEmojiPicker(false);
  };

  const handleVoiceRecordingComplete = (audioUrl: string) => {
    sendMessage('', 'voice', audioUrl);
    setShowVoiceRecorder(false);
  };

  const handleFileSelected = (fileUrl: string, fileName: string) => {
    sendMessage(`📎 ${fileName}`, 'file', fileUrl);
    setShowFileUpload(false);
  };

  const handleShareGame = () => {
    // TODO: Open game selector modal
    // For now, send a placeholder game invite
    Alert.alert('Share Game', 'Game sharing coming soon! Select a game to share.');
  };

  const handleShareTerminal = () => {
    // TODO: Open terminal command sharing interface
    Alert.alert('Share Terminal', 'Terminal sharing coming soon! You can share terminal commands.');
  };

  const handleShareAIPrompt = async () => {
    if (!currentUser.id) return;
    
    try {
      const AIChatService = (await import('../services/AIChatService')).default;
      const result = await AIChatService.createSession(currentUser.id, {
        name: undefined, // Will auto-generate
        provider: 'auto',
      });

      if (result.success && result.session) {
        const chatGroup = await AIChatService.toChatGroup(result.session);
        setAiChats(prev => [chatGroup, ...prev]);
        setChatType('ai_chat');
        setSelectedChat(chatGroup);
        Alert.alert('New AI Chat', `Created "${chatGroup.name}"`);
      } else {
        Alert.alert('Error', result.error || 'Failed to create AI chat');
      }
    } catch (error) {
      console.error('Error creating AI chat:', error);
      Alert.alert('Error', 'Failed to create AI chat');
    }
  };

  const loadAIChats = async () => {
    if (!currentUser.id) return;
    
    try {
      setIsAIChatLoading(true);
      const AIChatService = (await import('../services/AIChatService')).default;
      const sessions = await AIChatService.getSessions(currentUser.id);
      
      const chatGroups = await Promise.all(
        sessions.map(session => AIChatService.toChatGroup(session))
      );
      
      setAiChats(chatGroups);
    } catch (error) {
      console.error('Error loading AI chats:', error);
    } finally {
      setIsAIChatLoading(false);
    }
  };

  const handleMessageSearchSelect = (message: Message) => {
    // Navigate to the message in the chat
    console.log('Message selected:', message);
    setShowMessageSearch(false);
  };


  const getCurrentData = () => {
    switch (chatType) {
      case 'direct':
        return directChats;
      case 'ai_chat':
        return aiChats;
      case 'announcements':
        return announcements;
      default:
        return [];
    }
  };

  // Mock user Py balance
  const userPYBalance = 1250.75;

  const handleShareChatTitle = async () => {
    if (!selectedChat || !currentUser.id) return;
    
    // Share chat title as a message
    await sendMessage('', 'chat_title', undefined, {
      chatTitle: {
        chatId: selectedChat.id,
        chatName: selectedChat.name,
        sharedBy: currentUser.id,
        timestamp: new Date(),
      }
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader 
        userPYBalance={userPYBalance}
        showBackButton={!!selectedChat}
        title={selectedChat ? selectedChat.name : undefined}
        showBondsChip={isAuthenticated}
          />
      
      {/* Chat Title Share Button for Owners */}
      {selectedChat && currentUser.id && (
        <View style={styles.chatTitleShareContainer}>
          <ChatTitleShareButton
            chat={selectedChat}
            currentUserId={currentUser.id}
            onShare={handleShareChatTitle}
          />
        </View>
      )}
      
      {/* Show welcome message for non-authenticated users */}
      {!isAuthenticated && (
        <View style={styles.welcomePrompt}>
          <Text style={styles.welcomeTitle}>Welcome to CO Community Chat!</Text>
          <Text style={styles.welcomeText}>
            Join the conversation and connect with other CO miners. Sign in to start chatting. Access coin-specific groups by claiming coins from the dispenser!
          </Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="chatbubble" size={20} color="#10B981" />
              <Text style={styles.featureText}>Direct messaging</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="megaphone" size={20} color="#10B981" />
              <Text style={styles.featureText}>Important announcements</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="chatbubbles" size={20} color="#10B981" />
              <Text style={styles.featureText}>Coin-specific group chats</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="sparkles" size={20} color="#10B981" />
              <Text style={styles.featureText}>AI-powered conversations</Text>
            </View>
          </View>
        </View>
      )}
      
      {/* Only show chat content if authenticated */}
      {isAuthenticated && (
        <>
          {!selectedChat && (
            <ChatTabs
              activeTab={chatType}
              onTabChange={setChatType}
              unreadCounts={unreadCounts}
            />
          )}
      
      <Animated.View 
        style={[
          styles.keyboardAvoidingView,
          {
            opacity: fadeAnimation,
            transform: [{ scale: scaleAnimation }]
          }
        ]}
      >
        <KeyboardAvoidingView
          style={styles.keyboardAvoidingView}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          <Image 
            source={{ uri: 'https://i.imgur.com/example.png' }} // Replace with actual image URL or use proper import
            style={styles.chatBackgroundImage} 
            resizeMode="cover"
          />
          
          {!selectedChat ? (
            <>
              {/* Search Bar for Direct, Groups, and Announcements */}
              <View style={styles.searchContainer}>
                <View style={styles.bondsSearchContainer}>
                  <TextInput
                    style={styles.bondsSearchInput}
                    placeholder={`Search ${chatType}...`}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholderTextColor="#6B7280"
                    underlineColorAndroid="transparent"
                    selectionColor="#3154A5"
                    blurOnSubmit={true}
                    autoCorrect={false}
                    autoCapitalize="none"
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setSearchQuery('')}
                      style={styles.clearButton}
                    >
                      <Ionicons name="close-circle" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
              
              <ChatList
                data={getCurrentData()}
                chatType={chatType}
                onChatSelect={handleChatSelect}
                onUserProfilePress={handleUserProfilePress}
                isLoading={false}
                hasMore={false}
                onLoadMore={() => {}}
                onRefresh={() => {}}
                refreshing={false}
              />
            </>
          ) : (
            <>
              {showChatDeletionNotice && (
                <ChatDeletionNotice
                  onDismiss={() => setShowChatDeletionNotice(false)}
                  onOpenSettings={() => {
                    // Navigate to privacy settings
                    console.log('Open privacy settings');
                  }}
                />
              )}
              <MessageList
                messages={messages}
                currentUser={currentUser}
                onReact={handleReaction}
                onReply={handleReply}
                onAvatarPress={handleUserProfilePress}
                onRetry={retryMessage}
                onLoadMore={loadMoreMessages}
                isLoadingMore={isLoadingMoreMessages}
                hasMore={hasMoreMessagesToLoad}
                typingUsers={typingUsers}
                onEndReached={() => {}}
                onEndReachedThreshold={0.1}
              />
              
              <AttachmentOptions
                visible={showAttachmentOptions}
                onImagePress={async () => {
                      const imageUrl = 'https://picsum.photos/800/600';
                      await sendMessage('', 'image', imageUrl);
                    }}
                onVoicePress={() => setShowVoiceRecorder(true)}
                onFilePress={() => setShowFileUpload(true)}
                onCancel={() => setShowAttachmentOptions(false)}
              />

              <MessageInput
                onSendMessage={sendMessage}
                onShowAttachmentOptions={() => setShowAttachmentOptions(!showAttachmentOptions)}
                onShowEmojiPicker={() => setShowEmojiPicker(!showEmojiPicker)}
                onShareGame={handleShareGame}
                onShareTerminal={handleShareTerminal}
                onShareAIPrompt={handleShareAIPrompt}
                disabled={selectedChat ? !RoleService.canSendMessages(currentUser.id, selectedChat) : false}
                placeholder={selectedChat ? `Message ${selectedChat.name}...` : "Type a message..."}
                replyTo={replyingTo ? {
                  id: replyingTo.id,
                  username: replyingTo.sender.username,
                  message: replyingTo.text
                } : null}
                onCancelReply={cancelReply}
                userId={currentUser.id}
                chatId={selectedChat?.id}
                onCommandExecuted={(command, result) => {
                  console.log('Command executed:', command, result);
                }}
              />
            </>
          )}
        </KeyboardAvoidingView>
      </Animated.View>

      {/* Modals */}

      <ChatSettings
        visible={activeModal === 'settings'}
        onClose={() => setActiveModal(null)}
        onClearHistory={() => console.log('Clear history')}
        onExportChat={() => console.log('Export chat')}
        onBlockUser={(userId) => console.log('Block user:', userId)}
        onReportUser={(userId) => console.log('Report user:', userId)}
      />

      <MessageSearch
        isVisible={showMessageSearch}
        onClose={() => setShowMessageSearch(false)}
        onMessageSelect={handleMessageSearchSelect}
        searchService={searchService}
      />

      <VoiceRecorder
        isVisible={showVoiceRecorder}
        onRecordingComplete={handleVoiceRecordingComplete}
        onCancel={() => setShowVoiceRecorder(false)}
        maxDuration={60}
      />

      <FileUpload
        isVisible={showFileUpload}
        onClose={() => setShowFileUpload(false)}
        onFileSelected={handleFileSelected}
        performanceService={performanceService}
      />

          <EnhancedEmojiPicker
            isVisible={showEmojiPicker}
            onEmojiSelect={handleEmojiSelect}
            onClose={() => setShowEmojiPicker(false)}
            recentEmojis={recentEmojis}
          />
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  chatBackgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0.05,
    backgroundColor: '#F3F4F6',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  bondsSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  bondsSearchInput: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    fontSize: 16,
    color: '#333333',
  },
  clearButton: {
    padding: 4,
    position: 'absolute',
    right: 8,
  },
  welcomePrompt: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#F3F4F6',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  featureList: {
    width: '100%',
    maxWidth: 300,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  featureText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#374151',
  },
});

export default ChatScreen;

    setReplyingTo(message);

  };



  const cancelReply = () => {

    setReplyingTo(null);

  };



  const handleUserProfilePress = (username: string, avatar?: string) => {

    setSelectedUserProfile({ username, avatar });

    setActiveModal('profile');

  };



  const retryMessage = (messageId: string) => {

    // Implement retry logic

    console.log('Retrying message:', messageId);

  };



  const loadMoreMessages = async () => {

    if (isLoadingMoreMessages || !hasMoreMessagesToLoad) return;

    

    setIsLoadingMoreMessages(true);

    // Simulate loading more messages

    setTimeout(() => {

      setIsLoadingMoreMessages(false);

    }, 1000);

  };



  const handleChatSelect = (chat: ChatGroup) => {

    setSelectedChat(chat);

    loadSampleMessages();

  };



  const handleBackToList = () => {

    setSelectedChat(null);

    setReplyingTo(null);

  };



  const handleLanguageChange = (language: string) => {

    setSelectedLanguage(language);

  };



  const handleEmojiSelect = (emoji: string) => {

    setRecentEmojis(prev => [emoji, ...prev.filter(e => e !== emoji)].slice(0, 20));

    setShowEmojiPicker(false);

  };



  const handleVoiceRecordingComplete = (audioUrl: string) => {

    sendMessage('', 'voice', audioUrl);

    setShowVoiceRecorder(false);

  };



  const handleFileSelected = (fileUrl: string, fileName: string) => {

    sendMessage(`📎 ${fileName}`, 'file', fileUrl);

    setShowFileUpload(false);

  };



  const handleMessageSearchSelect = (message: Message) => {

    // Navigate to the message in the chat

    console.log('Message selected:', message);

    setShowMessageSearch(false);

  };





  const getCurrentData = () => {

    switch (chatType) {

      case 'direct':

        return directChats;

      case 'announcements':

        return announcements;

      default:

        return [];

    }

  };



  // Mock user CO balance

  const userCOBalance = 1250.75;



  return (

    <SafeAreaView style={styles.container}>

      <AppHeader 

        userCOBalance={userCOBalance}

        showBackButton={!!selectedChat}

        title={selectedChat ? selectedChat.name : undefined}

          />

      

      {/* Show welcome message for non-authenticated users */}

      {!isAuthenticated && (

        <View style={styles.welcomePrompt}>

          <Text style={styles.welcomeTitle}>Welcome to CO Community Chat!</Text>

          <Text style={styles.welcomeText}>

            Join the conversation and connect with other CO miners. Sign in to start chatting. Access coin-specific groups by claiming coins from the dispenser!

          </Text>

          <View style={styles.featureList}>

            <View style={styles.featureItem}>

              <Ionicons name="chatbubble" size={20} color="#10B981" />

              <Text style={styles.featureText}>Direct messaging</Text>

            </View>

            <View style={styles.featureItem}>

              <Ionicons name="megaphone" size={20} color="#10B981" />

              <Text style={styles.featureText}>Important announcements</Text>

            </View>

            <View style={styles.featureItem}>

              <Ionicons name="chatbubbles" size={20} color="#10B981" />

              <Text style={styles.featureText}>Coin-specific group chats</Text>

            </View>

          </View>

        </View>

      )}

      

      {/* Only show chat content if authenticated */}

      {isAuthenticated && (

        <>

          {!selectedChat && (

            <ChatTabs

              activeTab={chatType}

              onTabChange={setChatType}

              unreadCounts={unreadCounts}

            />

          )}

      

      <Animated.View 

        style={[

          styles.keyboardAvoidingView,

          {

            opacity: fadeAnimation,

            transform: [{ scale: scaleAnimation }]

          }

        ]}

      >

        <KeyboardAvoidingView

          style={styles.keyboardAvoidingView}

          behavior={Platform.OS === 'ios' ? 'padding' : undefined}

          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}

        >

          <Image 

            source={{ uri: 'https://i.imgur.com/example.png' }} // Replace with actual image URL or use proper import

            style={styles.chatBackgroundImage} 

            resizeMode="cover"

          />

          

          {!selectedChat ? (

            <>

              {/* Search Bar for Direct, Groups, and Announcements */}

              <View style={styles.searchContainer}>

                <View style={styles.bondsSearchContainer}>

                  <TextInput

                    style={styles.bondsSearchInput}

                    placeholder={`Search ${chatType}...`}

                    value={searchQuery}

                    onChangeText={setSearchQuery}

                    placeholderTextColor="#6B7280"

                    underlineColorAndroid="transparent"

                    selectionColor="#3154A5"

                    blurOnSubmit={true}

                    autoCorrect={false}

                    autoCapitalize="none"

                  />

                  {searchQuery.length > 0 && (

                    <TouchableOpacity

                      onPress={() => setSearchQuery('')}

                      style={styles.clearButton}

                    >

                      <Ionicons name="close-circle" size={20} color="#6B7280" />

                    </TouchableOpacity>

                  )}

                </View>

              </View>

              

              <ChatList

                data={getCurrentData()}

                chatType={chatType}

                onChatSelect={handleChatSelect}

                onUserProfilePress={handleUserProfilePress}

                isLoading={false}

                hasMore={false}

                onLoadMore={() => {}}

                onRefresh={() => {}}

                refreshing={false}

              />

            </>

          ) : (

            <>

              {showChatDeletionNotice && (

                <ChatDeletionNotice

                  onDismiss={() => setShowChatDeletionNotice(false)}

                  onOpenSettings={() => {

                    // Navigate to privacy settings

                    console.log('Open privacy settings');

                  }}

                />

              )}

              <MessageList

                messages={messages}

                currentUser={currentUser}

                onReact={handleReaction}

                onReply={handleReply}

                onAvatarPress={handleUserProfilePress}

                onRetry={retryMessage}

                onLoadMore={loadMoreMessages}

                isLoadingMore={isLoadingMoreMessages}

                hasMore={hasMoreMessagesToLoad}

                typingUsers={typingUsers}

                onEndReached={() => {}}

                onEndReachedThreshold={0.1}

              />

              

              <AttachmentOptions

                visible={showAttachmentOptions}

                onImagePress={async () => {

                      const imageUrl = 'https://picsum.photos/800/600';

                      await sendMessage('', 'image', imageUrl);

                    }}

                onVoicePress={() => setShowVoiceRecorder(true)}

                onFilePress={() => setShowFileUpload(true)}

                onCancel={() => setShowAttachmentOptions(false)}

              />



              <MessageInput

                onSendMessage={sendMessage}

                onShowAttachmentOptions={() => setShowAttachmentOptions(!showAttachmentOptions)}

                onShowEmojiPicker={() => setShowEmojiPicker(!showEmojiPicker)}

                onShareGame={handleShareGame}

                onShareTerminal={handleShareTerminal}

                onShareAIPrompt={handleShareAIPrompt}

                disabled={selectedChat ? !RoleService.canSendMessages(currentUser.id, selectedChat) : false}

                placeholder={selectedChat ? `Message ${selectedChat.name}...` : "Type a message..."}

                replyTo={replyingTo ? {

                  id: replyingTo.id,

                  username: replyingTo.sender.username,

                  message: replyingTo.text

                } : null}

                onCancelReply={cancelReply}

              />

            </>

          )}

        </KeyboardAvoidingView>

      </Animated.View>



      {/* Modals */}



      <ChatSettings

        visible={activeModal === 'settings'}

        onClose={() => setActiveModal(null)}

        onClearHistory={() => console.log('Clear history')}

        onExportChat={() => console.log('Export chat')}

        onBlockUser={(userId) => console.log('Block user:', userId)}

        onReportUser={(userId) => console.log('Report user:', userId)}

      />



      <MessageSearch

        isVisible={showMessageSearch}

        onClose={() => setShowMessageSearch(false)}

        onMessageSelect={handleMessageSearchSelect}

        searchService={searchService}

      />



      <VoiceRecorder

        isVisible={showVoiceRecorder}

        onRecordingComplete={handleVoiceRecordingComplete}

        onCancel={() => setShowVoiceRecorder(false)}

        maxDuration={60}

      />



      <FileUpload

        isVisible={showFileUpload}

        onClose={() => setShowFileUpload(false)}

        onFileSelected={handleFileSelected}

        performanceService={performanceService}

      />



          <EnhancedEmojiPicker

            isVisible={showEmojiPicker}

            onEmojiSelect={handleEmojiSelect}

            onClose={() => setShowEmojiPicker(false)}

            recentEmojis={recentEmojis}

          />

        </>

      )}

    </SafeAreaView>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#F3F4F6',

  },

  keyboardAvoidingView: {

    flex: 1,

  },

  chatBackgroundImage: {

    position: 'absolute',

    width: '100%',

    height: '100%',

    opacity: 0.05,

    backgroundColor: '#F3F4F6',

  },

  searchContainer: {

    padding: 16,

    backgroundColor: '#FFFFFF',

    borderBottomWidth: 1,

    borderBottomColor: '#E5E7EB',

  },

  bondsSearchContainer: {

    flexDirection: 'row',

    alignItems: 'center',

    position: 'relative',

  },

  bondsSearchInput: {

    flex: 1,

    padding: 12,

    borderWidth: 1,

    borderColor: '#E5E7EB',

    borderRadius: 8,

    fontSize: 16,

    color: '#333333',

  },

  clearButton: {

    padding: 4,

    position: 'absolute',

    right: 8,

  },

  welcomePrompt: {

    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

    padding: 32,

    backgroundColor: '#F3F4F6',

  },

  welcomeTitle: {

    fontSize: 24,

    fontWeight: 'bold',

    color: '#1F2937',

    marginBottom: 16,

    textAlign: 'center',

  },

  welcomeText: {

    fontSize: 16,

    color: '#6B7280',

    textAlign: 'center',

    lineHeight: 24,

    marginBottom: 24,

  },

  featureList: {

    width: '100%',

    maxWidth: 300,

  },

  featureItem: {

    flexDirection: 'row',

    alignItems: 'center',

    marginBottom: 12,

    paddingHorizontal: 16,

  },

  featureText: {

    marginLeft: 12,

    fontSize: 16,

    color: '#374151',

  },

});



export default ChatScreen;
