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
// Import components that might not be available in all React Native versions
const FlatList = (require('react-native') as any).FlatList;
const Keyboard = (require('react-native') as any).Keyboard;
const Modal = (require('react-native') as any).Modal;
const Animated = (require('react-native') as any).Animated;
const Easing = (require('react-native') as any).Easing;
import { Ionicons } from '@expo/vector-icons';

// Import our new consolidated components
import MessageInput from '../components/chat/MessageInput';
import MessageList from '../components/chat/MessageList';
import ChatList from '../components/chat/ChatList';
import ChatTabs from '../components/chat/ChatTabs';
import GroupManagement from '../components/chat/GroupManagement';
import MessageSearch from '../components/chat/MessageSearch';
import VoiceRecorder from '../components/chat/VoiceRecorder';
import FileUpload from '../components/chat/FileUpload';
import EnhancedEmojiPicker from '../components/chat/EnhancedEmojiPicker';
import LanguageSelector from '../components/LanguageSelector';

// Import types and services
import { Message, ChatGroup, User, ChatType, UserRole } from '../types/chat';
import { RoleService } from '../services/RoleService';
import { WebSocketService } from '../services/WebSocketService';
import { NotificationService } from '../services/NotificationService';
import { MessageSearchService } from '../services/MessageSearchService';
import { ModerationService } from '../services/ModerationService';
import { PerformanceService } from '../services/PerformanceService';
import { AccessibilityService } from '../services/AccessibilityService';

const ChatScreen = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMoreMessages, setIsLoadingMoreMessages] = useState(false);
  const [hasMoreMessagesToLoad, setHasMoreMessagesToLoad] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [chatType, setChatType] = useState<ChatType>('groups');
  const [selectedChat, setSelectedChat] = useState<ChatGroup | null>(null);
  const [showBonds, setShowBonds] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [recentEmojis, setRecentEmojis] = useState<string[]>([]);
  const [unreadCounts, setUnreadCounts] = useState({
    direct: 0,
    groups: 0,
    announcements: 0,
    bonds: 0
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
  
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [announcements, setAnnouncements] = useState<ChatGroup[]>([
    {
      id: 'ann1',
      name: 'CO announcements',
      description: 'Latest news and developments from the CO team',
      memberCount: 1254,
      image: 'https://i.imgur.com/example-co-logo.png',
      lastMessage: {
        text: '📢 Welcome to CO! Start mining today and earn rewards.',
        sender: 'CO Team',
        timestamp: new Date(Date.now() - 3600000 * 12),
      },
      isAnnouncement: true,
      createdBy: 'core-co-1',
      createdAt: new Date(),
      coreCoIds: ['core-co-1', 'core-co-2'],
    },
    {
      id: 'ann2',
      name: 'Snek',
      description: 'Official Snek token updates and community news',
      memberCount: 892,
      image: 'https://i.imgur.com/example-snek-logo.png',
      lastMessage: {
        text: '🐍 New Snek burn milestone reached! 1.3B tokens burned!',
        sender: 'Snek Team',
        timestamp: new Date(Date.now() - 3600000 * 6),
      },
      isAnnouncement: true,
      createdBy: 'core-co-1',
      createdAt: new Date(),
      coreCoIds: ['core-co-1'],
    }
  ]);
  const [directChats, setDirectChats] = useState<ChatGroup[]>([]);
  const [bonds, setBonds] = useState<User[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  
  // Modal states
  const [activeModal, setActiveModal] = useState<'addBond' | 'createGroup' | 'groupInfo' | 'profile' | null>(null);
  const [newBondUsername, setNewBondUsername] = useState('');
  const [selectedUserProfile, setSelectedUserProfile] = useState<any | null>(null);

  const filteredBonds = bonds.filter(bond => 
    bond.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    bond.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const onlineBondsCount = bonds.filter(bond => bond.isOnline).length;
  const totalBondsCount = bonds.length;

  useEffect(() => {
    // Initialize services
    initializeServices();
    
    // Set initial online count
    setOnlineCount(0);
    
    // Set initial unread counts
    setUnreadCounts({
      direct: 0,
      groups: 0,
      announcements: 2, // Only CO and Snek announcements have unread messages
      bonds: 0
    });
    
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

    // Set up keyboard listeners
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
        scrollToBottom();
      }
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
      }
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
      clearInterval(onlineInterval);
      clearInterval(typingInterval);
      webSocketService.disconnect();
    };
  }, [chatType, selectedChat]);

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

  const loadSampleMessages = () => {
    const sampleMessages: Message[] = 
      chatType === 'groups' && selectedChat ? [
        {
          id: '1',
          text: 'Welcome to the group!',
          timestamp: new Date(Date.now() - 3600000 * 2),
          sender: {
            id: 'admin',
            username: 'Admin',
            avatar: 'https://i.pravatar.cc/150?img=1',
            role: 'core-co',
            isOnline: true,
          }
        },
        {
          id: '2',
          text: 'Thanks for having me!',
          timestamp: new Date(Date.now() - 3600000),
          sender: currentUser
        }
      ] : chatType === 'announcements' && selectedChat ? [
        {
          id: '1',
          text: '🎉 New mining rate update coming next week!',
          timestamp: new Date(Date.now() - 3600000 * 24),
          sender: {
            id: 'core-co-1',
            username: 'core-contributor',
            avatar: 'https://i.pravatar.cc/150?img=1',
            role: 'core-co',
            isOnline: true,
          }
        },
        {
          id: '2',
          text: '📢 Maintenance scheduled for tomorrow at 2 PM UTC',
          timestamp: new Date(Date.now() - 3600000 * 12),
          sender: {
            id: 'core-co-1',
            username: 'core-contributor',
            avatar: 'https://i.pravatar.cc/150?img=1',
            role: 'core-co',
            isOnline: true,
          }
        }
      ] : chatType === 'direct' && selectedChat ? [
        {
          id: '1',
          text: 'Hey! How are you doing?',
          timestamp: new Date(Date.now() - 3600000),
          sender: {
            id: 'user1',
            username: selectedChat.name,
            avatar: selectedChat.image,
            role: 'user',
            isOnline: true,
          }
        },
        {
          id: '2',
          text: 'Great! Just finished my daily mining.',
          timestamp: new Date(Date.now() - 1800000),
          sender: currentUser
        }
      ] : [];
    
    setMessages(sampleMessages);
  };

  const scrollToBottom = () => {
    // This will be handled by MessageList component
  };

  const loadMoreMessages = async () => {
    if (isLoadingMoreMessages || !hasMoreMessagesToLoad) return;
    
    try {
      setIsLoadingMoreMessages(true);
      
      // In a real app, you would fetch older messages from an API
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Generate some older sample messages
      const olderMessages: Message[] = Array.from({ length: 10 }, (_, i) => ({
        id: `older-${Date.now()}-${i}`,
        text: `This is an older message #${i + 1}`,
        timestamp: new Date(Date.now() - (3600000 * 24 * (i + 1))), // 1-10 days ago
        sender: {
          id: Math.random() > 0.5 ? currentUser.id : 'other-user',
          username: Math.random() > 0.5 ? 'You' : 'Other User',
          avatar: Math.random() > 0.5 ? 'https://i.pravatar.cc/150?img=3' : 'https://i.pravatar.cc/150?img=4',
          role: 'user',
          isOnline: true,
        },
        messageType: 'text',
        isDelivered: true,
        isRead: true,
        reactions: []
      }));
      
      // Add older messages to the beginning of the list
      setMessages(prevMessages => [...olderMessages, ...prevMessages]);
      
      // If we've loaded 50+ messages, set hasMoreMessagesToLoad to false
      if (messages.length > 50) {
        setHasMoreMessagesToLoad(false);
      }
    } catch (error) {
      console.error('Error loading more messages:', error);
    } finally {
      setIsLoadingMoreMessages(false);
    }
  };

  // WebSocket event handlers
  const handleNewMessage = (message: Message) => {
    if (selectedChat && message.sender.id !== currentUser.id) {
      setMessages(prevMessages => [...prevMessages, message]);
      
      // Send notification
      notificationService.sendMessageNotification(message, selectedChat, message.sender.username);
      
      // Index message for search
      searchService.indexMessages(selectedChat.id, [message]);
      
      // Accessibility announcement
      accessibilityService.announceMessage(message.text, message.sender.username, false);
    }
  };

  const handleTypingIndicator = (data: any) => {
    if (data.chatId === selectedChat?.id && data.userId !== currentUser.id) {
      if (data.isTyping) {
        setTypingUsers(prev => [...prev.filter(u => u !== data.username), data.username]);
      } else {
        setTypingUsers(prev => prev.filter(u => u !== data.username));
      }
    }
  };

  const handleOnlineStatusUpdate = (data: any) => {
    // Update online status for users
    console.log('Online status update:', data);
  };

  const handleReactionUpdate = (data: any) => {
    if (data.messageId) {
      setMessages(prevMessages => 
        prevMessages.map(message => {
          if (message.id === data.messageId) {
            // Update reaction logic here
            return message;
          }
          return message;
        })
      );
    }
  };

  const sendMessage = async (text: string, messageType: 'text' | 'image' | 'voice' | 'file' = 'text', attachmentUrl?: string) => {
    if (!text.trim() && messageType === 'text') return;
    
    // Check permissions
    if (selectedChat) {
      const permissions = RoleService.getPermissions(currentUser.id, selectedChat);
      if (!permissions.canPost) {
        Alert.alert('Error', 'You do not have permission to post in this chat');
        return;
      }
    }
    
    // Check moderation
    const tempMessage: Message = {
      id: 'temp',
      text: text.trim(),
      timestamp: new Date(),
      sender: currentUser,
      messageType,
      attachmentUrl,
    };
    
    const contentCheck = moderationService.checkMessageContent(tempMessage);
    if (!contentCheck.isClean) {
      Alert.alert('Message Blocked', `Your message was blocked: ${contentCheck.violations.join(', ')}`);
      return;
    }
    
    const messageId = Date.now().toString();
    const messageText = text.trim();
    
    // Create the message object
    const newMessage: Message = {
      id: messageId,
      text: messageText,
      timestamp: new Date(),
      sender: currentUser,
      messageType,
      attachmentUrl,
      isDelivered: false,
      isRead: false,
      isFailed: false,
      reactions: [],
      replyTo: replyingTo ? {
        id: replyingTo.id,
        username: replyingTo.sender.username,
        message: replyingTo.text
      } : undefined
    };
    
    // Add the message to the UI immediately
    setMessages(prevMessages => [...prevMessages, newMessage]);
    setReplyingTo(null);
    setShowAttachmentOptions(false);
    
    // Send via WebSocket
    if (selectedChat) {
      webSocketService.sendMessage(newMessage, selectedChat.id);
    }
    
    // Index message for search
    if (selectedChat) {
      searchService.indexMessages(selectedChat.id, [newMessage]);
    }
    
    // Accessibility announcement
    accessibilityService.announceMessage(newMessage.text, 'You', true);
    
    try {
      // Simulate sending the message to the server
      await new Promise((resolve, reject) => {
        // Simulate network request with 70% success rate
        setTimeout(() => {
          if (Math.random() > 0.3) {
            resolve(true);
          } else {
            reject(new Error('Failed to send message'));
          }
        }, 1500);
      });
      
      // Message sent successfully
      setMessages(prevMessages => 
        prevMessages.map(msg => 
          msg.id === messageId 
            ? { ...msg, isDelivered: true }
            : msg
        )
      );
      
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Update message to show failed status
      setMessages(prevMessages => 
        prevMessages.map(msg => 
          msg.id === messageId 
            ? { ...msg, isFailed: true }
            : msg
        )
      );
    }
  };
  
  // Function to retry sending a failed message
  const retryMessage = async (messageId: string) => {
    // Find the failed message
    const failedMessage = messages.find(msg => msg.id === messageId);
    if (!failedMessage) return;
    
    // Update message to show retrying status
    setMessages(prevMessages => 
      prevMessages.map(msg => 
        msg.id === messageId 
          ? { ...msg, isRetrying: true, isFailed: false }
          : msg
      )
    );
    
    try {
      // Simulate retrying the message
      await new Promise((resolve, reject) => {
        // Higher success rate for retries (90%)
        setTimeout(() => {
          if (Math.random() > 0.1) {
            resolve(true);
          } else {
            reject(new Error('Failed to send message'));
          }
        }, 2000);
      });
      
      // Message sent successfully
      setMessages(prevMessages => 
        prevMessages.map(msg => 
          msg.id === messageId 
            ? { ...msg, isDelivered: true, isRetrying: false, isFailed: false }
            : msg
        )
      );
      
    } catch (error) {
      console.error('Error retrying message:', error);
      
      // Update message to show failed status again
      setMessages(prevMessages => 
        prevMessages.map(msg => 
          msg.id === messageId 
            ? { ...msg, isFailed: true, isRetrying: false }
            : msg
        )
      );
    }
  };

  const handleReaction = (messageId: string, emoji: string) => {
    // Check if user can react to messages
    if (selectedChat && !RoleService.canReactToMessages(currentUser.id, selectedChat)) {
      Alert.alert('Error', 'You do not have permission to react to messages in this chat');
      return;
    }

    setMessages(prevMessages => 
      prevMessages.map(message => {
        if (message.id === messageId) {
          const reactions = message.reactions || [];
          const existingReaction = reactions.find(r => r.emoji === emoji);
          
          if (existingReaction) {
            if (existingReaction.userReacted) {
              // Remove reaction
              if (existingReaction.count === 1) {
                return {
                  ...message,
                  reactions: reactions.filter(r => r.emoji !== emoji)
                };
              } else {
                return {
                  ...message,
                  reactions: reactions.map(r => 
                    r.emoji === emoji 
                      ? { ...r, count: r.count - 1, userReacted: false }
                      : r
                  )
                };
              }
            } else {
              // Add reaction
              return {
                ...message,
                reactions: reactions.map(r => 
                  r.emoji === emoji 
                    ? { ...r, count: r.count + 1, userReacted: true }
                    : r
                )
              };
            }
          } else {
            // New reaction
            return {
              ...message,
              reactions: [...reactions, { emoji, count: 1, userReacted: true }]
            };
          }
        }
        return message;
      })
    );
  };

  const handleReply = (message: Message) => {
    setReplyingTo(message);
  };

  const cancelReply = () => {
    setReplyingTo(null);
  };

  const handleChatSelect = (item: ChatGroup) => {
    // Animate the transition
    Animated.parallel([
      Animated.timing(fadeAnimation, {
        toValue: 0.7,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnimation, {
        toValue: 0.95,
        duration: 150,
        useNativeDriver: true,
      })
    ]).start(() => {
      // Set the selected chat
      setSelectedChat(item);
      
      // Reset messages when switching chats
      setMessages([]);
      
      // Load messages for selected chat
      loadSampleMessages();
      
      // Animate back to normal
      Animated.parallel([
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnimation, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        })
      ]).start();
    });
  };

  const handleBackToList = () => {
    setSelectedChat(null);
  };

  const getCurrentData = () => {
    let data: ChatGroup[] = [];
    
    switch (chatType) {
      case 'groups':
        data = [...groups].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
        break;
      case 'direct':
        data = [...directChats].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
        break;
      case 'announcements':
        data = [...announcements].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
        break;
    }
    
    // Filter based on search term
    if (searchQuery.trim()) {
      data = data.filter(item => 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.lastMessage?.text.toLowerCase().includes(searchQuery.toLowerCase()) || false)
      );
    }
    
    return data;
  };

  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
    // Language switching logic will be implemented later
  };

  // Handle add bond
  const handleAddBondPress = () => {
    setActiveModal('addBond');
  };

  const handleAddBondSubmit = () => {
    if (newBondUsername.trim() === '') {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    // Add bond logic - add to bonds list
    const newBond: User = {
      id: Date.now().toString(),
      username: newBondUsername.trim(),
      avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
      role: 'user',
      isOnline: true,
    };

    setBonds(prev => [...prev, newBond]);
    setNewBondUsername('');
    setActiveModal(null);
    
    Alert.alert(
      'Bond Request Sent!', 
      `Bond request sent to ${newBondUsername.trim()}`,
      [{ text: 'OK' }]
    );
  };

  const handleAddBondCancel = () => {
    setNewBondUsername('');
    setActiveModal(null);
  };

  // Group management functions
  const handleCreateGroup = (groupData: Partial<ChatGroup>) => {
    const newGroup: ChatGroup = {
      id: Date.now().toString(),
      name: groupData.name || '',
      description: groupData.description || '',
      memberCount: 1,
      isAnnouncement: false,
      isPrivate: groupData.isPrivate || false,
      createdBy: currentUser.id,
      createdAt: new Date(),
      coreCoIds: [currentUser.id],
    };
    
    setGroups(prev => [...prev, newGroup]);
  };

  const handleCreateAnnouncement = (announcementData: Partial<ChatGroup>) => {
    if (currentUser.role !== 'core-co') {
      Alert.alert('Error', 'Only core-co members can create announcements');
      return;
    }

    const newAnnouncement: ChatGroup = {
      id: Date.now().toString(),
      name: announcementData.name || '',
      description: announcementData.description || '',
      memberCount: 1,
      isAnnouncement: true,
      isPrivate: false,
      createdBy: currentUser.id,
      createdAt: new Date(),
      coreCoIds: [currentUser.id],
    };
    
    setAnnouncements(prev => [...prev, newAnnouncement]);
  };

  const handleEditGroup = (groupId: string, updates: Partial<ChatGroup>) => {
    const updateGroup = (groupList: ChatGroup[]) => 
      groupList.map(group => 
        group.id === groupId ? { ...group, ...updates } : group
      );
    
    setGroups(updateGroup);
    setAnnouncements(updateGroup);
  };

  const handleDeleteGroup = (groupId: string) => {
    setGroups(prev => prev.filter(group => group.id !== groupId));
    setAnnouncements(prev => prev.filter(announcement => announcement.id !== groupId));
  };

  const handleAssignCoreCo = (groupId: string, userId: string) => {
    const updateGroup = (groupList: ChatGroup[]) => 
      groupList.map(group => {
        if (group.id === groupId) {
          return RoleService.addCoreCoMember(group, userId);
        }
        return group;
      });
    
    setGroups(updateGroup);
    setAnnouncements(updateGroup);
  };

  const handleRemoveCoreCo = (groupId: string, userId: string) => {
    const updateGroup = (groupList: ChatGroup[]) => 
      groupList.map(group => {
        if (group.id === groupId) {
          return RoleService.removeCoreCoMember(group, userId, currentUser.id);
        }
        return group;
      });
    
    setGroups(updateGroup);
    setAnnouncements(updateGroup);
  };

  const handleUserProfilePress = (username: string, avatar?: string) => {
    // Mock user profile data generator
    const generateUserProfile = (username: string, avatar?: string) => {
      const userId = Math.random().toString(36).substr(2, 9);
      return {
        id: userId,
        username,
        avatar: avatar || `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
        email: `addr1q${Math.random().toString(36).substr(2, 6)}...${Math.random().toString(36).substr(2, 6)}`,
        joined: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        totalCo: Math.floor(Math.random() * 20000) + 5000,
        totalSteps: Math.floor(Math.random() * 2000000) + 1000000,
        totalClicks: Math.floor(Math.random() * 500000) + 100000,
        totalAirdrops: Math.floor(Math.random() * 500) + 50,
        totalTimesOnline: Math.floor(Math.random() * 300) + 50,
        longestStreak: Math.floor(Math.random() * 200) + 50,
        bio: "Mining enthusiast and Cardano supporter. Building connections in the community!",
        circleMembers: Array.from({ length: 7 }, (_, i) => 
          Math.random() > 0.3 ? {
            id: `member-${i}`,
            name: `Friend ${i + 1}`,
            avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
            isActive: Math.random() > 0.2
          } : null
        ),
        profileStats: {
          created: Math.floor(Math.random() * 10) + 1,
          holding: Math.floor(Math.random() * 25) + 5,
          bonds: Math.floor(Math.random() * 150) + 50
        }
      };
    };

    const userProfile = generateUserProfile(username, avatar);
    setSelectedUserProfile(userProfile);
    setActiveModal('profile');
  };

  // New component handlers
  const handleVoiceRecordingComplete = (audioUri: string, duration: number) => {
    sendMessage('', 'voice', audioUri);
    setShowVoiceRecorder(false);
  };

  const handleFileSelected = (fileUri: string, fileName: string, fileSize: number, fileType: string) => {
    sendMessage(fileName, 'file', fileUri);
    setShowFileUpload(false);
  };

  const handleEmojiSelect = (emoji: string) => {
    // Add to recent emojis
    setRecentEmojis(prev => {
      const updated = [emoji, ...prev.filter(e => e !== emoji)];
      return updated.slice(0, 20); // Keep only last 20
    });
    setShowEmojiPicker(false);
  };

  const handleMessageSearchSelect = (message: Message, chat: ChatGroup) => {
    setSelectedChat(chat);
    setShowMessageSearch(false);
    // Scroll to message would be implemented here
  };

  const handleBlockUser = (userId: string, username: string) => {
    moderationService.blockUser(userId, username, 'User blocked from chat');
    Alert.alert('User Blocked', `${username} has been blocked`);
  };

  const handleMuteUser = (userId: string, username: string) => {
    moderationService.muteUser(userId, username, 60, 'User muted for 1 hour');
    Alert.alert('User Muted', `${username} has been muted for 1 hour`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {selectedChat ? (
          <View style={styles.headerWithBack}>
            <TouchableOpacity onPress={handleBackToList} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#333333" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{selectedChat.name}</Text>
            <TouchableOpacity 
              style={styles.groupInfoButton}
              onPress={() => setActiveModal('groupInfo')}
            >
              <Ionicons name="information-circle-outline" size={24} color="#333333" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.onlineIndicator}>
            <Animated.View 
              style={[
                styles.onlineDot,
                {
                  transform: [{ scale: pulseAnimation }]
                }
              ]} 
            />
            <Text style={styles.onlineText}>
              {showBonds 
                ? totalBondsCount > 0 ? `${onlineBondsCount}/${totalBondsCount} Bonds` : 'No Bonds Yet'
                : onlineCount > 0 ? `${onlineCount} Online` : 'Welcome to CO Chat'
              }
            </Text>
          </View>
        )}
        <View style={styles.headerRight}>
          {!selectedChat && (
            <>
              <TouchableOpacity 
                style={styles.searchButton}
                onPress={() => setShowMessageSearch(true)}
              >
                <Ionicons name="search" size={24} color="#6B7280" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.bondsButton}
                onPress={() => setShowBonds(!showBonds)}
              >
                <Ionicons 
                  name={showBonds ? "git-merge" : "git-merge-outline"} 
                  size={36} 
                  color={showBonds ? '#3154A5' : '#6B7280'}
                />
              </TouchableOpacity>
            </>
          )}
          <LanguageSelector
            selectedLanguage={selectedLanguage}
            onLanguageChange={handleLanguageChange}
          />
        </View>
      </View>
      
      {!showBonds && !selectedChat && (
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
          
          {showBonds ? (
            <GroupManagement
              groups={groups}
              announcements={announcements}
              currentUser={currentUser}
              onCreateGroup={handleCreateGroup}
              onCreateAnnouncement={handleCreateAnnouncement}
              onEditGroup={handleEditGroup}
              onDeleteGroup={handleDeleteGroup}
              onAssignCoreCo={handleAssignCoreCo}
              onRemoveCoreCo={handleRemoveCoreCo}
            />
          ) : !selectedChat ? (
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
              
              {/* Attachment options */}
              {showAttachmentOptions && (
                <View style={styles.attachmentOptions}>
                  <TouchableOpacity 
                    style={styles.attachmentOption}
                    onPress={async () => {
                      // In a real app, you would use ImagePicker here
                      const imageUrl = 'https://picsum.photos/800/600';
                      await sendMessage('', 'image', imageUrl);
                    }}
                  >
                    <Ionicons name="image" size={24} color="#3154A5" />
                    <Text style={styles.attachmentOptionText}>Image</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.attachmentOption}
                    onPress={() => setShowVoiceRecorder(true)}
                  >
                    <Ionicons name="mic" size={24} color="#3154A5" />
                    <Text style={styles.attachmentOptionText}>Voice</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.attachmentOption}
                    onPress={() => setShowFileUpload(true)}
                  >
                    <Ionicons name="document-attach" size={24} color="#3154A5" />
                    <Text style={styles.attachmentOptionText}>File</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.attachmentOption}
                    onPress={() => setShowAttachmentOptions(false)}
                  >
                    <Ionicons name="close" size={24} color="#EF4444" />
                    <Text style={styles.attachmentOptionText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              )}

              <MessageInput
                onSendMessage={sendMessage}
                onShowAttachmentOptions={() => setShowAttachmentOptions(!showAttachmentOptions)}
                onShowEmojiPicker={() => setShowEmojiPicker(!showEmojiPicker)}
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

      {/* Add Bond Modal */}
      <Modal
        visible={activeModal === 'addBond'}
        transparent={true}
        animationType="fade"
        onRequestClose={handleAddBondCancel}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Bond</Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={handleAddBondCancel}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>
              Enter the username of the person you want to bond with.
            </Text>
            
            <View style={styles.modalInputContainer}>
              <Text style={styles.inputLabel}>Username</Text>
              <TextInput
                style={styles.textInput}
                value={newBondUsername}
                onChangeText={setNewBondUsername}
                placeholder="Enter username"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={handleAddBondCancel}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.modalSubmitButton}
                onPress={handleAddBondSubmit}
              >
                <Text style={styles.modalSubmitText}>Add Bond</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Message Search Modal */}
      <MessageSearch
        isVisible={showMessageSearch}
        onClose={() => setShowMessageSearch(false)}
        onMessageSelect={handleMessageSearchSelect}
        searchService={searchService}
      />

      {/* Voice Recorder Modal */}
      <VoiceRecorder
        isVisible={showVoiceRecorder}
        onRecordingComplete={handleVoiceRecordingComplete}
        onCancel={() => setShowVoiceRecorder(false)}
        maxDuration={60}
      />

      {/* File Upload Modal */}
      <FileUpload
        isVisible={showFileUpload}
        onClose={() => setShowFileUpload(false)}
        onFileSelected={handleFileSelected}
        performanceService={performanceService}
      />

      {/* Enhanced Emoji Picker Modal */}
      <EnhancedEmojiPicker
        isVisible={showEmojiPicker}
        onEmojiSelect={handleEmojiSelect}
        onClose={() => setShowEmojiPicker(false)}
        recentEmojis={recentEmojis}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 40 : 16,
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  onlineText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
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
  headerWithBack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  groupInfoButton: {
    padding: 4,
    marginLeft: 16,
  },
  searchButton: {
    padding: 8,
    marginRight: 8,
  },
  bondsButton: {
    padding: 12,
  },
  // Attachment options styles
  attachmentOptions: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'space-around',
  },
  attachmentOption: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  attachmentOptionText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    lineHeight: 20,
  },
  modalInputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333333',
    backgroundColor: '#F9FAFB',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  modalSubmitButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ChatScreen;