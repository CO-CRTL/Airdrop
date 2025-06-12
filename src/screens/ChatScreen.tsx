import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ChatBubble from '../components/ChatBubble';
import LanguageSelector from '../components/LanguageSelector';

interface Message {
  id: string;
  text: string;
  timestamp: Date;
  sender: {
    id: string;
    username: string;
    avatar?: string;
  }
}

interface Group {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  image?: string;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: Date;
  };
  isAnnouncement: boolean;
}

interface Bond {
  id: string;
  username: string;
  avatar?: string;
  status: 'online' | 'offline';
  lastActive?: Date;
  trustScore: number;
}

type ChatType = 'direct' | 'announcements' | 'groups';

const ChatScreen: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [chatType, setChatType] = useState<ChatType>('groups');
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [selectedDirectChat, setSelectedDirectChat] = useState<Group | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Group | null>(null);
  const [showBonds, setShowBonds] = useState(false);
  const [groups] = useState<Group[]>([
    {
      id: '1',
      name: 'CO Announcements',
      description: 'Official announcements from the Cardano Online team',
      memberCount: 1254,
      image: 'https://i.pravatar.cc/150?img=10',
      lastMessage: {
        text: 'New mining rate update coming next week!',
        sender: 'Admin',
        timestamp: new Date(Date.now() - 3600000), // 1 hour ago
      },
      isAnnouncement: true
    },
    {
      id: '2',
      name: 'Mining Discussion',
      description: 'Discuss mining strategies and rewards',
      memberCount: 758,
      image: 'https://i.pravatar.cc/150?img=11',
      lastMessage: {
        text: 'Has anyone noticed higher rewards today?',
        sender: 'CryptoFan',
        timestamp: new Date(Date.now() - 1800000), // 30 minutes ago
      },
      isAnnouncement: false
    },
    {
      id: '3',
      name: 'Cardano Talk',
      description: 'General discussion about Cardano blockchain',
      memberCount: 932,
      image: 'https://i.pravatar.cc/150?img=12',
      lastMessage: {
        text: 'The latest Cardano update is amazing!',
        sender: 'ADALover',
        timestamp: new Date(Date.now() - 7200000), // 2 hours ago
      },
      isAnnouncement: false
    }
  ]);
  const [bonds, setBonds] = useState<Bond[]>(Array.from({ length: 100 }, (_, i) => ({
    id: (i + 1).toString(),
    username: `User${i + 1}`,
    avatar: `https://i.pravatar.cc/150?img=${(i % 70) + 1}`, // Using 70 different avatars
    status: i < 87 ? 'online' : 'offline',
    lastActive: i >= 87 ? new Date(Date.now() - Math.random() * 86400000 * 7) : undefined, // Random time within last 7 days for offline users
    trustScore: Math.floor(Math.random() * 30) + 70 // Random score between 70 and 100
  })));
  const flatListRef = useRef<FlatList>(null);
  const [inputHeight, setInputHeight] = useState<number>(40); // Default single line height
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isBondsPressed, setIsBondsPressed] = useState<boolean>(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');

  const currentUserId = 'current-user'; // In a real app, this would come from authentication

  const [directChats] = useState<Group[]>([
    {
      id: 'dc1',
      name: 'Alice',
      description: 'Mining enthusiast',
      memberCount: 2,
      image: 'https://i.pravatar.cc/150?img=5',
      lastMessage: {
        text: 'Hey! How are you doing?',
        sender: 'Alice',
        timestamp: new Date(Date.now() - 3600000)
      },
      isAnnouncement: false
    },
    {
      id: 'dc2',
      name: 'Bob',
      description: 'Cardano developer',
      memberCount: 2,
      image: 'https://i.pravatar.cc/150?img=8',
      lastMessage: {
        text: 'Did you see the latest update?',
        sender: 'Bob',
        timestamp: new Date(Date.now() - 7200000)
      },
      isAnnouncement: false
    }
  ]);

  const [announcements] = useState<Group[]>([
    {
      id: 'ann1',
      name: 'Cnftharvey\'s shoutout',
      description: 'Latest updates and shoutouts from Cnftharvey',
      memberCount: 1254,
      image: 'https://i.pravatar.cc/150?img=1',
      lastMessage: {
        text: '🎉 Special thanks to all our active miners!',
        sender: 'Cnftharvey',
        timestamp: new Date(Date.now() - 3600000 * 24),
      },
      isAnnouncement: true,
    },
    {
      id: 'ann2',
      name: 'CO announcements',
      description: 'Latest news and developments in the community',
      memberCount: 1254,
      image: 'https://i.pravatar.cc/150?img=2',
      lastMessage: {
        text: '📢 Maintenance scheduled for tomorrow at 2 PM UTC',
        sender: 'CO Team',
        timestamp: new Date(Date.now() - 3600000 * 12),
      },
      isAnnouncement: true,
    }
  ]);

  const filteredBonds = bonds.filter(bond => 
    bond.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    bond.trustScore.toString().includes(searchQuery)
  );

  const onlineBondsCount = bonds.filter(bond => bond.status === 'online').length;
  const totalBondsCount = bonds.length;

  useEffect(() => {
    // Load sample messages based on chat type and selection
    const sampleMessages: Message[] = 
      chatType === 'groups' && selectedGroup ? [
        {
          id: '1',
          text: 'Welcome to the group!',
          timestamp: new Date(Date.now() - 3600000 * 2),
          sender: {
            id: 'admin',
            username: 'Admin',
            avatar: 'https://i.pravatar.cc/150?img=1'
          }
        },
        {
          id: '2',
          text: 'Thanks for having me!',
          timestamp: new Date(Date.now() - 3600000),
          sender: {
            id: currentUserId,
            username: 'You',
            avatar: 'https://i.pravatar.cc/150?img=3'
          }
        }
      ] : chatType === 'announcements' && selectedAnnouncement ? [
        {
          id: '1',
          text: '🎉 New mining rate update coming next week!',
          timestamp: new Date(Date.now() - 3600000 * 24),
          sender: {
            id: 'admin',
            username: 'CO Team',
            avatar: 'https://i.pravatar.cc/150?img=1'
          }
        },
        {
          id: '2',
          text: '📢 Maintenance scheduled for tomorrow at 2 PM UTC',
          timestamp: new Date(Date.now() - 3600000 * 12),
          sender: {
            id: 'admin',
            username: 'CO Team',
            avatar: 'https://i.pravatar.cc/150?img=1'
          }
        }
      ] : chatType === 'direct' && selectedDirectChat ? [
        {
          id: '1',
          text: 'Hey! How are you doing?',
          timestamp: new Date(Date.now() - 3600000),
          sender: {
            id: 'user1',
            username: selectedDirectChat.name,
            avatar: selectedDirectChat.image
          }
        },
        {
          id: '2',
          text: 'Great! Just finished my daily mining.',
          timestamp: new Date(Date.now() - 1800000),
          sender: {
            id: currentUserId,
            username: 'You',
            avatar: 'https://i.pravatar.cc/150?img=3'
          }
        }
      ] : [];
    
    setMessages(sampleMessages);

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
    };
  }, [chatType, selectedGroup, selectedDirectChat, selectedAnnouncement]);

  const scrollToBottom = () => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  };

  const sendMessage = () => {
    if (!inputText.trim()) return;
    
    const newMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      timestamp: new Date(),
      sender: {
        id: currentUserId,
        username: 'You'
      }
    };
    
    setMessages(prevMessages => [...prevMessages, newMessage]);
    setInputText('');
    scrollToBottom();
  };

  const handleChatSelect = (item: Group) => {
    // Set the appropriate selected chat based on current chat type
    switch (chatType) {
      case 'groups':
        setSelectedGroup(item);
        break;
      case 'direct':
        setSelectedDirectChat(item);
        break;
      case 'announcements':
        setSelectedAnnouncement(item);
        break;
    }
    
    // Reset messages when switching chats
    setMessages([]);
    
    // Load messages for selected chat (in real app, this would fetch from API)
    const sampleMessages: Message[] = [
      {
        id: '1',
        text: `Welcome to ${item.name}!`,
        timestamp: new Date(),
        sender: {
          id: 'system',
          username: 'System'
        }
      }
    ];
    setMessages(sampleMessages);
  };

  const renderGroupItem = ({ item }: { item: Group }) => (
    <TouchableOpacity 
      style={styles.groupItem}
      onPress={() => handleChatSelect(item)}
    >
      <View style={styles.groupImageContainer}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={styles.groupImage} />
        ) : (
          <View style={styles.defaultGroupImage}>
            <Text style={styles.defaultGroupImageText}>
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
      </View>
      
      <View style={styles.groupInfo}>
        <View style={styles.groupHeader}>
          <Text style={styles.groupName}>{item.name}</Text>
          {item.lastMessage && (
            <Text style={styles.lastMessageTime}>
              {formatTime(item.lastMessage.timestamp)}
            </Text>
          )}
        </View>
        
        {chatType !== 'direct' && (
          <Text style={styles.groupDescription} numberOfLines={1}>
            {item.description}
          </Text>
        )}
        
        {item.lastMessage && (
          <View style={styles.lastMessageContainer}>
            <Text style={styles.lastMessageSender}>
              {item.lastMessage.sender}:
            </Text>
            <Text style={styles.lastMessageText} numberOfLines={1}>
              {item.lastMessage.text}
            </Text>
          </View>
        )}
      </View>
      
      <View style={styles.groupStats}>
        {chatType !== 'direct' && (
          <View style={styles.memberCountContainer}>
            <Ionicons name="people-outline" size={16} color="#6B7280" />
            <Text style={styles.memberCount}>{item.memberCount}</Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={20} color="#6B7280" />
      </View>
    </TouchableOpacity>
  );

  const renderBondItem = ({ item }: { item: Bond }) => (
    <TouchableOpacity style={styles.bondItem}>
      <View style={styles.bondAvatarContainer}>
        {item.avatar ? (
          <Image source={{ uri: item.avatar }} style={styles.bondAvatar} />
        ) : (
          <View style={styles.defaultBondAvatar}>
            <Text style={styles.defaultBondAvatarText}>{item.username.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={[styles.statusIndicator, 
          item.status === 'online' ? styles.statusOnline : styles.statusOffline
        ]} />
      </View>
      
      <View style={styles.bondInfo}>
        <Text style={styles.bondUsername}>{item.username}</Text>
        <Text style={styles.bondStatus}>
          {item.status === 'online' ? 'Online' :
           item.lastActive ? `Last seen ${formatTime(item.lastActive)}` : 'Offline'}
        </Text>
      </View>
      
      <View style={styles.trustScoreContainer}>
        <Text style={styles.trustScoreLabel}>Trust Score</Text>
        <Text style={styles.trustScoreValue}>{item.trustScore}</Text>
      </View>
      
      <TouchableOpacity style={styles.chatButton}>
        <Ionicons name="chatbubble-outline" size={20} color="#3154A5" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 60000) { // less than 1 minute
      return 'Just now';
    } else if (diff < 3600000) { // less than 1 hour
      const minutes = Math.floor(diff / 60000);
      return `${minutes}m ago`;
    } else if (diff < 86400000) { // less than 1 day
      const hours = Math.floor(diff / 3600000);
      return `${hours}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const handleBackToList = () => {
    switch (chatType) {
      case 'groups':
        setSelectedGroup(null);
        break;
      case 'direct':
        setSelectedDirectChat(null);
        break;
      case 'announcements':
        setSelectedAnnouncement(null);
        break;
    }
  };

  const getSelectedChat = () => {
    switch (chatType) {
      case 'groups':
        return selectedGroup;
      case 'direct':
        return selectedDirectChat;
      case 'announcements':
        return selectedAnnouncement;
    }
    return null;
  };

  const getCurrentData = () => {
    switch (chatType) {
      case 'groups':
        return [...groups].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
      case 'direct':
        return [...directChats].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
      case 'announcements':
        return [...announcements].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
    }
    return [];
  };

  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
    // Language switching logic will be implemented later
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {getSelectedChat() ? (
          <View style={styles.headerWithBack}>
            <TouchableOpacity onPress={handleBackToList} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#333333" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{getSelectedChat()?.name}</Text>
          </View>
        ) : (
          <Text style={styles.headerTitle}>
            {showBonds ? 'Bonds' :
             chatType === 'direct' ? 'Direct Messages' :
             chatType === 'announcements' ? 'Announcements' : 'Groups'}
          </Text>
        )}
        <View style={styles.headerRight}>
          <View style={styles.onlineIndicator}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>
              {showBonds 
                ? `${onlineBondsCount}/${totalBondsCount} Bonds online`
                : `${onlineBondsCount} Online`
              }
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.bondsButton}
            onPress={() => setShowBonds(!showBonds)}
            onPressIn={() => setIsBondsPressed(true)}
            onPressOut={() => setIsBondsPressed(false)}
            onMouseEnter={() => setIsBondsPressed(true)}
            onMouseLeave={() => setIsBondsPressed(false)}
          >
            <Ionicons 
              name={showBonds || isBondsPressed ? "git-merge" : "git-merge-outline"} 
              size={36} 
              color={showBonds ? '#3154A5' : '#6B7280'}
            />
          </TouchableOpacity>
          <LanguageSelector
            selectedLanguage={selectedLanguage}
            onLanguageChange={handleLanguageChange}
          />
        </View>
      </View>
      
      {!showBonds && !getSelectedChat() && (
      <View style={styles.chatTypesContainer}>
          <TouchableOpacity 
            style={[styles.chatTypeButton, chatType === 'direct' && styles.activeTab]}
            onPress={() => setChatType('direct')}
          >
            <Ionicons 
              name="chatbubble-outline" 
              size={24} 
              color={chatType === 'direct' ? '#3154A5' : '#6B7280'} 
          />
            <Text style={[styles.chatTypeText, chatType === 'direct' && styles.activeText]}>
              Direct
            </Text>
        </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.chatTypeButton, chatType === 'groups' && styles.activeTab]}
            onPress={() => setChatType('groups')}
          >
            <Ionicons 
              name="chatbubbles-outline" 
              size={24} 
              color={chatType === 'groups' ? '#3154A5' : '#6B7280'} 
          />
            <Text style={[styles.chatTypeText, chatType === 'groups' && styles.activeText]}>
              Groups
            </Text>
        </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.chatTypeButton, chatType === 'announcements' && styles.activeTab]}
            onPress={() => setChatType('announcements')}
          >
            <Ionicons 
              name="megaphone-outline" 
              size={24} 
              color={chatType === 'announcements' ? '#3154A5' : '#6B7280'} 
          />
            <Text style={[styles.chatTypeText, chatType === 'announcements' && styles.activeText]}>
              Announcements
            </Text>
        </TouchableOpacity>
      </View>
      )}
      
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <Image 
          source={require('../../assets/Chat/Chat.png')} 
          style={styles.chatBackgroundImage} 
          resizeMode="cover"
        />
        
        {showBonds ? (
          <>
            <View style={styles.bondsActionButtons}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => {/* TODO: Implement add bond */}}
              >
                <Ionicons name="person-add-outline" size={24} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Add Bond</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => {/* TODO: Implement create group */}}
              >
                <Ionicons name="people-outline" size={24} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Create Group</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => {/* TODO: Implement create announcement */}}
              >
                <Ionicons name="megaphone-outline" size={24} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Create Announcement</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.searchContainer}>
              <View style={styles.searchInputContainer}>
                <View style={styles.searchIcon}>
                  <Ionicons name="search" size={20} color="#6B7280" />
                </View>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search bonds by name or trust score..."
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
            <FlatList
              data={filteredBonds}
              keyExtractor={item => item.id}
              renderItem={renderBondItem}
              style={styles.bondsList}
              contentContainerStyle={styles.bondsListContent}
            />
          </>
        ) : !getSelectedChat() ? (
          <FlatList
            data={getCurrentData()}
            keyExtractor={item => item.id}
            renderItem={({ item }) => renderGroupItem({ item })}
            style={styles.groupsList}
            contentContainerStyle={styles.groupsListContent}
          />
        ) : (
          <>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
          renderItem={({ item }) => (
            <ChatBubble
              message={item.text}
              timestamp={item.timestamp}
              isCurrentUser={item.sender.id === currentUserId}
              username={item.sender.username}
              avatar={item.sender.avatar}
            />
          )}
          onContentSizeChange={scrollToBottom}
          onLayout={scrollToBottom}
        />
        
        <View style={styles.inputContainer}>
          <TextInput
                style={[
                  styles.input,
                  { height: inputHeight }
                ]}
            placeholder="Type a message..."
            value={inputText}
            onChangeText={setInputText}
            multiline
                numberOfLines={isInputFocused ? 3 : 1}
            maxLength={500}
            autoCapitalize="none"
            returnKeyType="send"
            onSubmitEditing={sendMessage}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => {
                  setIsInputFocused(false);
                  setInputHeight(40);
                }}
                onContentSizeChange={(e) => {
                  if (isInputFocused) {
                    const height = Math.min(e.nativeEvent.contentSize.height, 80);
                    setInputHeight(Math.max(40, height));
                  }
                }}
          />
          <TouchableOpacity 
            style={[
              styles.sendButton,
              !inputText.trim() && styles.sendButtonDisabled
            ]}
            onPress={sendMessage}
            disabled={!inputText.trim()}
          >
            <Ionicons 
              name="send" 
              size={20} 
              color={!inputText.trim() ? '#A0A0A0' : '#FFFFFF'} 
            />
          </TouchableOpacity>
        </View>
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  messageList: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  messageListContent: {
    paddingVertical: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'flex-end', // Align items to bottom for variable height
  },
  input: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 16,
    minHeight: 40, // Single line height
    maxHeight: 80, // Three lines height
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
  chatTypesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  chatTypeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3154A5',
  },
  chatTypeImage: {
    width: 24,
    height: 24,
    marginBottom: 4,
  },
  chatTypeText: {
    fontSize: 12,
    color: '#6B7280',
  },
  activeText: {
    color: '#3154A5',
    fontWeight: 'bold',
  },
  chatBackgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0.05,
    backgroundColor: '#F3F4F6',
  },
  groupsList: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  groupsListContent: {
    padding: 16,
  },
  groupItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  groupImageContainer: {
    marginRight: 16,
  },
  groupImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  defaultGroupImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultGroupImageText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  groupInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    justifyContent: 'space-between',
  },
  groupName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginRight: 8,
  },
  groupDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  lastMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  lastMessageSender: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginRight: 4,
  },
  lastMessageTime: {
    fontSize: 12,
    color: '#6B7280',
  },
  lastMessageText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  groupStats: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  memberCountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  memberCount: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  headerWithBack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  bondsList: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  bondsListContent: {
    padding: 16,
  },
  bondItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  bondAvatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  bondAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  defaultBondAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultBondAvatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  statusOnline: {
    backgroundColor: '#10B981',
  },
  statusOffline: {
    backgroundColor: '#6B7280',
  },
  bondInfo: {
    flex: 1,
  },
  bondUsername: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  bondStatus: {
    fontSize: 14,
    color: '#6B7280',
  },
  trustScoreContainer: {
    alignItems: 'center',
    marginRight: 16,
  },
  trustScoreLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  trustScoreValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  chatButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bondsButton: {
    padding: 12,
  },
  bondsActionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    borderWidth: 0,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
    color: '#333333',
    padding: 0,
    borderWidth: 0,
  },
  clearButton: {
    padding: 4,
  },
});

export default ChatScreen; 