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
import { useAuth } from '../context/AWSAuthContext';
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
import GroupManagement from '../components/chat/GroupManagement';
import MessageSearch from '../components/chat/MessageSearch';
import VoiceRecorder from '../components/chat/VoiceRecorder';
import FileUpload from '../components/chat/FileUpload';
import EnhancedEmojiPicker from '../components/chat/EnhancedEmojiPicker';
import LanguageSelector from '../components/LanguageSelector';
import ChatDeletionNotice from '../components/ChatDeletionNotice';

// Import our new components
import ChatHeader from '../components/chat/ChatHeader';
import ChatSettings from '../components/chat/ChatSettings';
import OnlineIndicator from '../components/chat/OnlineIndicator';
import AttachmentOptions from '../components/chat/AttachmentOptions';
import AddBondModal from '../components/chat/AddBondModal';
import GroupInfoModal from '../components/chat/GroupInfoModal';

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

const ChatScreen = () => {
  const { isAuthenticated } = useAuth();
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
  const [showChatDeletionNotice, setShowChatDeletionNotice] = useState(false);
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
  const [announcements, setAnnouncements] = useState<ChatGroup[]>([]);
  const [directChats, setDirectChats] = useState<ChatGroup[]>([]);
  const [bonds, setBonds] = useState<User[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  
  // Modal states
  const [activeModal, setActiveModal] = useState<'addBond' | 'createGroup' | 'groupInfo' | 'profile' | 'settings' | null>(null);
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

  // Auto-delete chats at each epoch end (no persistence of personal chat data)
  useEffect(() => {
    let timer: any;
    const setupEpochWatcher = async () => {
      try {
        const bf: any = (BlockfrostService as any).getInstance ? (BlockfrostService as any).getInstance() : new (BlockfrostService as any)();
        const latest = await bf.getLatestEpoch();
        if (!latest) return;
        const endMs = latest.end_time * 1000;
        const schedule = () => {
          const now = Date.now();
          const delay = Math.max(0, endMs - now) + 1000; // small buffer
          clearTimeout(timer);
          timer = setTimeout(async () => {
            // purge in-memory chats at epoch boundary
            setMessages([]);
            setDirectChats([]);
            setGroups(prev => prev.map(g => ({ ...g })));
            setAnnouncements(prev => prev.map(a => ({ ...a })));
            // fetch next epoch and reschedule
            await setupEpochWatcher();
          }, delay);
        };
        schedule();
      } catch (e) {
        // fail-quietly
      }
    };
    setupEpochWatcher();
    return () => clearTimeout(timer);
  }, []);

  // Show chat deletion notice for new/empty chats
  useEffect(() => {
    const shouldShowNotice = selectedChat && messages.length === 0;
    setShowChatDeletionNotice(shouldShowNotice);
  }, [selectedChat, messages.length]);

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
          },
          type: 'text',
          reactions: {},
          isEdited: false,
          replyTo: null,
        },
        {
          id: '2',
          text: 'This is a sample message in the group chat.',
          timestamp: new Date(Date.now() - 3600000 * 1),
          sender: {
            id: 'user1',
            username: 'Alice',
            avatar: 'https://i.pravatar.cc/150?img=2',
            role: 'user',
            isOnline: true,
          },
          type: 'text',
          reactions: { '👍': ['user1', 'user2'] },
          isEdited: false,
          replyTo: null,
        },
      ] : [];
    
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
        const newReactions = { ...msg.reactions };
        if (data.isAdding) {
          newReactions[data.reaction] = [...(newReactions[data.reaction] || []), data.userId];
        } else {
          newReactions[data.reaction] = (newReactions[data.reaction] || []).filter(id => id !== data.userId);
          if (newReactions[data.reaction].length === 0) {
            delete newReactions[data.reaction];
          }
        }
        return { ...msg, reactions: newReactions };
      }
      return msg;
    }));
  };

  const sendMessage = async (text: string, type: 'text' | 'image' | 'voice' | 'file' = 'text', attachmentUrl?: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      timestamp: new Date(),
      sender: currentUser,
      type,
      reactions: {},
      isEdited: false,
      replyTo: replyingTo,
      attachmentUrl,
    };

    setMessages(prev => [...prev, newMessage]);
    setReplyingTo(null);
    
    // Simulate sending via WebSocket
    webSocketService.send('new_message', newMessage);
  };

  const handleReaction = (messageId: string, reaction: string) => {
    webSocketService.send('reaction_update', {
      messageId,
      reaction,
      userId: currentUser.id,
      isAdding: true,
    });
  };

  const handleReply = (message: Message) => {
    setReplyingTo(message);
  };

  const cancelReply = () => {
    setReplyingTo(null);
  };

  const handleUserProfilePress = (user: User) => {
    setSelectedUserProfile(user);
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

  // Group management handlers
  const handleCreateGroup = (groupData: Partial<ChatGroup>) => {
    const newGroup: ChatGroup = {
      id: Date.now().toString(),
      name: groupData.name || 'New Group',
      description: groupData.description || '',
      memberCount: 1,
      createdBy: currentUser.id,
      createdAt: new Date(),
      coreCoIds: [currentUser.id],
      ...groupData,
    };
    setGroups(prev => [...prev, newGroup]);
  };

  const handleCreateAnnouncement = (announcementData: Partial<ChatGroup>) => {
    const newAnnouncement: ChatGroup = {
      id: Date.now().toString(),
      name: announcementData.name || 'New Announcement',
      description: announcementData.description || '',
      memberCount: 0,
      isAnnouncement: true,
      createdBy: currentUser.id,
      createdAt: new Date(),
      coreCoIds: [currentUser.id],
      ...announcementData,
    };
    setAnnouncements(prev => [...prev, newAnnouncement]);
  };

  const handleEditGroup = (group: ChatGroup) => {
    // Implement edit group logic
    console.log('Edit group:', group);
  };

  const handleDeleteGroup = (groupId: string) => {
    setGroups(prev => prev.filter(g => g.id !== groupId));
    setAnnouncements(prev => prev.filter(a => a.id !== groupId));
  };

  const handleAssignCoreCo = (groupId: string, userId: string) => {
    // Implement assign core co logic
    console.log('Assign core co:', groupId, userId);
  };

  const handleRemoveCoreCo = (groupId: string, userId: string) => {
    // Implement remove core co logic
    console.log('Remove core co:', groupId, userId);
  };

  // Bond management handlers
  const handleAddBondSubmit = (username: string) => {
    const newBond: User = {
      id: username.toLowerCase(),
        username,
      avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 10)}`,
      role: 'user',
      isOnline: Math.random() > 0.5,
    };
    setBonds(prev => [...prev, newBond]);
    setNewBondUsername('');
  };

  const handleAddBondCancel = () => {
    setActiveModal(null);
    setNewBondUsername('');
  };

  const getCurrentData = () => {
    switch (chatType) {
      case 'direct':
        return directChats;
      case 'groups':
        return groups;
      case 'announcements':
        return announcements;
      default:
        return [];
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ChatHeader
        selectedChat={selectedChat}
        onBackToList={handleBackToList}
        onGroupInfo={() => setActiveModal('groupInfo')}
        onSearch={() => setShowMessageSearch(true)}
        onBondsToggle={() => setShowBonds(!showBonds)}
        onSettings={() => setActiveModal('settings')}
        showBonds={showBonds}
        onlineBondsCount={onlineBondsCount}
        totalBondsCount={totalBondsCount}
        onlineCount={onlineCount}
        pulseAnimation={pulseAnimation}
            selectedLanguage={selectedLanguage}
            onLanguageChange={handleLanguageChange}
          />
      
      {/* Show welcome message for non-authenticated users */}
      {!isAuthenticated && (
        <View style={styles.welcomePrompt}>
          <Text style={styles.welcomeTitle}>Welcome to CO Community Chat!</Text>
          <Text style={styles.welcomeText}>
            Join the conversation and connect with other CO miners. Sign in to start chatting and building bonds with the community.
          </Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="chatbubbles" size={20} color="#10B981" />
              <Text style={styles.featureText}>Real-time group chats</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="people" size={20} color="#10B981" />
              <Text style={styles.featureText}>Build bonds with other miners</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="trophy" size={20} color="#10B981" />
              <Text style={styles.featureText}>Share mining strategies</Text>
            </View>
          </View>
        </View>
      )}
      
      {/* Only show chat content if authenticated */}
      {isAuthenticated && (
        <>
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
      <AddBondModal
        visible={activeModal === 'addBond'}
        onClose={handleAddBondCancel}
        onSubmit={handleAddBondSubmit}
      />

      <GroupInfoModal
        visible={activeModal === 'groupInfo'}
        onClose={() => setActiveModal(null)}
        group={selectedChat}
        members={[]} // Would be populated from actual data
        currentUser={currentUser}
        onEditGroup={handleEditGroup}
        onDeleteGroup={handleDeleteGroup}
        onAssignCoreCo={handleAssignCoreCo}
        onRemoveCoreCo={handleRemoveCoreCo}
      />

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
});

export default ChatScreen;