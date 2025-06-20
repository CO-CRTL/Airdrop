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
  Image,
  Modal,
  Alert,
  ScrollView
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

interface UserProfileData {
  id: string;
  username: string;
  avatar?: string;
  email: string;
  joined: Date;
  totalCo: number;
  totalSteps: number;
  totalClicks: number;
  totalAirdrops: number;
  totalTimesOnline: number;
  longestStreak: number;
  bio: string;
  circleMembers: Array<{
    id: string;
    name: string;
    avatar: string;
    isActive: boolean;
  } | null>;
  profileStats: {
    created: number;
    holding: number;
    bonds: number;
  };
}

type ChatType = 'direct' | 'announcements' | 'groups';

const ChatScreen: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [directSearchQuery, setDirectSearchQuery] = useState('');
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [announcementSearchQuery, setAnnouncementSearchQuery] = useState('');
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
  const [bonds, setBonds] = useState<Bond[]>(Array.from({ length: 101 }, (_, i) => ({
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
  
  // Add bond modal state
  const [showAddBondModal, setShowAddBondModal] = useState(false);
  const [newBondUsername, setNewBondUsername] = useState('');

  // Profile modal state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<UserProfileData | null>(null);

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
      name: 'Cnftharvey\'s shout',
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
    },
    {
      id: 'ann3',
      name: 'Snek',
      description: 'Official Snek token updates and community news',
      memberCount: 892,
      image: 'https://i.pravatar.cc/150?img=15',
      lastMessage: {
        text: '🐍 New Snek burn milestone reached! 1.3B tokens burned!',
        sender: 'Snek Team',
        timestamp: new Date(Date.now() - 3600000 * 6),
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
          <TouchableOpacity onPress={() => handleUserProfilePress(item.name, item.image)}>
            <Image source={{ uri: item.image }} style={styles.groupImage} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.defaultGroupImage}
            onPress={() => handleUserProfilePress(item.name)}
          >
            <Text style={styles.defaultGroupImageText}>
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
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
      <TouchableOpacity 
        style={styles.bondAvatarContainer}
        onPress={() => handleUserProfilePress(item.username, item.avatar)}
      >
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
      </TouchableOpacity>
      
      <View style={styles.bondInfo}>
        <Text style={styles.bondUsername}>{item.username}</Text>
        <Text style={styles.bondStatus}>
          {item.status === 'online' ? 'Online' :
           item.lastActive ? `Last seen ${formatTime(item.lastActive)}` : 'Offline'}
        </Text>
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
    let data: Group[] = [];
    let searchTerm = '';
    
    switch (chatType) {
      case 'groups':
        data = [...groups].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
        searchTerm = groupSearchQuery;
        break;
      case 'direct':
        data = [...directChats].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
        searchTerm = directSearchQuery;
        break;
      case 'announcements':
        data = [...announcements].sort((a, b) => 
          (b.lastMessage?.timestamp.getTime() || 0) - (a.lastMessage?.timestamp.getTime() || 0)
        );
        searchTerm = announcementSearchQuery;
        break;
    }
    
    // Filter based on search term
    if (searchTerm.trim()) {
      data = data.filter(item => 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.lastMessage?.text.toLowerCase().includes(searchTerm.toLowerCase()) || false)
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
    setShowAddBondModal(true);
  };

  const handleAddBondSubmit = () => {
    if (newBondUsername.trim() === '') {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    // Add bond logic - add to bonds list
    const newBond: Bond = {
      id: Date.now().toString(),
      username: newBondUsername.trim(),
      avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`,
      status: 'online',
      trustScore: Math.floor(Math.random() * 30) + 70
    };

    setBonds(prev => [...prev, newBond]);
    setNewBondUsername('');
    setShowAddBondModal(false);
    
    Alert.alert(
      'Bond Request Sent!', 
      `Bond request sent to ${newBondUsername.trim()}`,
      [{ text: 'OK' }]
    );
  };

  const handleAddBondCancel = () => {
    setNewBondUsername('');
    setShowAddBondModal(false);
  };

  // Mock user profile data generator
  const generateUserProfile = (username: string, avatar?: string): UserProfileData => {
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

  const handleUserProfilePress = (username: string, avatar?: string) => {
    const userProfile = generateUserProfile(username, avatar);
    setSelectedUserProfile(userProfile);
    setShowProfileModal(true);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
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
                onPress={handleAddBondPress}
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
              <View style={styles.bondsSearchContainer}>
                <TextInput
                  style={styles.bondsSearchInput}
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
          <>
            {/* Search Bar for Direct, Groups, and Announcements */}
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.chatSearchInput}
                placeholder={`Search ${chatType}...`}
                value={
                  chatType === 'direct' ? directSearchQuery :
                  chatType === 'groups' ? groupSearchQuery :
                  announcementSearchQuery
                }
                onChangeText={(text) => {
                  switch (chatType) {
                    case 'direct':
                      setDirectSearchQuery(text);
                      break;
                    case 'groups':
                      setGroupSearchQuery(text);
                      break;
                    case 'announcements':
                      setAnnouncementSearchQuery(text);
                      break;
                  }
                }}
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <FlatList
              data={getCurrentData()}
              keyExtractor={item => item.id}
              renderItem={({ item }) => renderGroupItem({ item })}
              style={styles.groupsList}
              contentContainerStyle={styles.groupsListContent}
            />
          </>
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

      {/* Add Bond Modal */}
      <Modal
        visible={showAddBondModal}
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

      {/* Profile Modal */}
      <Modal
        visible={showProfileModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={styles.profileModalOverlay}>
          <View style={styles.profileModalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.profileModalHeader}>
                <Text style={styles.profileModalTitle}>Profile</Text>
                <TouchableOpacity 
                  style={styles.profileModalCloseButton}
                  onPress={() => setShowProfileModal(false)}
                >
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>
              
              {selectedUserProfile && (
                <>
                  {/* Profile Section */}
                  <View style={styles.profileModalSection}>
                    <View style={styles.profileModalAvatarContainer}>
                      {selectedUserProfile.avatar ? (
                        <Image source={{ uri: selectedUserProfile.avatar }} style={styles.profileModalAvatar} />
                      ) : (
                        <View style={styles.profileModalDefaultAvatar}>
                          <Text style={styles.profileModalAvatarText}>
                            {selectedUserProfile.username.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                    </View>
                    
                    <Text style={styles.profileModalUsername}>{selectedUserProfile.username}</Text>
                    <Text style={styles.profileModalEmail}>{selectedUserProfile.email}</Text>
                    <Text style={styles.profileModalJoinedDate}>
                      Joined {formatDate(selectedUserProfile.joined)}
                    </Text>
                    
                    {/* Stats Section */}
                    <View style={styles.profileModalStatsContainer}>
                      <View style={styles.profileModalStatItem}>
                        <Text style={styles.profileModalStatValue}>{selectedUserProfile.profileStats.created}</Text>
                        <Text style={styles.profileModalStatLabel}>Created</Text>
                      </View>
                      <View style={styles.profileModalStatDivider} />
                      <View style={styles.profileModalStatItem}>
                        <Text style={styles.profileModalStatValue}>{selectedUserProfile.profileStats.holding}</Text>
                        <Text style={styles.profileModalStatLabel}>Holding</Text>
                      </View>
                      <View style={styles.profileModalStatDivider} />
                      <View style={styles.profileModalStatItem}>
                        <Text style={styles.profileModalStatValue}>{selectedUserProfile.profileStats.bonds}</Text>
                        <Text style={styles.profileModalStatLabel}>Bonds</Text>
                      </View>
                    </View>
                    
                    {/* Bio Section */}
                    <View style={styles.profileModalBioContainer}>
                      <Text style={styles.profileModalBioText}>{selectedUserProfile.bio}</Text>
                    </View>
                  </View>
                  
                  {/* Circle of Trust */}
                  <View style={styles.profileModalCard}>
                    <Text style={styles.profileModalCardTitle}>Circle of Trust</Text>
                    <View style={styles.profileModalMembersContainer}>
                      {selectedUserProfile.circleMembers.map((member, index) => (
                        <View key={index} style={styles.profileModalMemberItem}>
                          {member ? (
                            <>
                              <View style={styles.profileModalMemberAvatar}>
                                <Image 
                                  source={{ uri: member.avatar }}
                                  style={styles.profileModalMemberAvatarImage}
                                />
                              </View>
                              <Text style={styles.profileModalMemberName} numberOfLines={1}>
                                {member.name}
                              </Text>
                              <Text style={styles.profileModalMemberStatus}>
                                {member.isActive ? 'Active' : 'Offline'}
                              </Text>
                            </>
                          ) : (
                            <>
                              <View style={[styles.profileModalMemberAvatar, styles.profileModalEmptySlot]}>
                                <Ionicons name="person" size={16} color="#9CA3AF" />
                              </View>
                              <Text style={[styles.profileModalMemberName, { color: '#9CA3AF' }]} numberOfLines={1}>
                                Empty
                              </Text>
                              <Text style={[styles.profileModalMemberStatus, { color: '#9CA3AF' }]}>
                                Slot
                              </Text>
                            </>
                          )}
                        </View>
                      ))}
                    </View>
                    <View style={styles.profileModalProgressContainer}>
                      <View style={styles.profileModalProgressBarContainer}>
                        <View 
                          style={[
                            styles.profileModalProgressBar, 
                            { 
                              width: `${(selectedUserProfile.circleMembers.filter(m => m !== null).length / 7) * 100}%`,
                            }
                          ]} 
                        >
                          <Text style={styles.profileModalProgressText}>
                            {selectedUserProfile.circleMembers.filter(m => m !== null).length}/7
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                  
                  {/* Account Stats */}
                  <View style={styles.profileModalCard}>
                    <Text style={styles.profileModalCardTitle}>Account Stats</Text>
                    <View style={styles.profileModalAccountStatsGrid}>
                      <View style={styles.profileModalAccountStatItem}>
                        <Ionicons name="wallet-outline" size={20} color="#3154A5" />
                        <View style={styles.profileModalAccountStatTextContainer}>
                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalCo.toFixed(3)}</Text>
                          <Text style={styles.profileModalAccountStatLabel}>Total CO Earned</Text>
                        </View>
                      </View>
                      
                      <View style={styles.profileModalAccountStatItem}>
                        <Ionicons name="footsteps-outline" size={20} color="#3154A5" />
                        <View style={styles.profileModalAccountStatTextContainer}>
                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalSteps.toLocaleString()}</Text>
                          <Text style={styles.profileModalAccountStatLabel}>Total Steps</Text>
                        </View>
                      </View>
                      
                      <View style={styles.profileModalAccountStatItem}>
                        <Ionicons name="finger-print-outline" size={20} color="#3154A5" />
                        <View style={styles.profileModalAccountStatTextContainer}>
                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalClicks.toLocaleString()}</Text>
                          <Text style={styles.profileModalAccountStatLabel}>Total Clicks</Text>
                        </View>
                      </View>
                      
                      <View style={styles.profileModalAccountStatItem}>
                        <Ionicons name="gift-outline" size={20} color="#3154A5" />
                        <View style={styles.profileModalAccountStatTextContainer}>
                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalAirdrops}</Text>
                          <Text style={styles.profileModalAccountStatLabel}>Total Airdrops</Text>
                        </View>
                      </View>
                      
                      <View style={styles.profileModalAccountStatItem}>
                        <Ionicons name="power-outline" size={20} color="#3154A5" />
                        <View style={styles.profileModalAccountStatTextContainer}>
                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.totalTimesOnline}</Text>
                          <Text style={styles.profileModalAccountStatLabel}>Times Online</Text>
                        </View>
                      </View>
                      
                      <View style={styles.profileModalAccountStatItem}>
                        <Ionicons name="flame-outline" size={20} color="#3154A5" />
                        <View style={styles.profileModalAccountStatTextContainer}>
                          <Text style={styles.profileModalAccountStatValue}>{selectedUserProfile.longestStreak}</Text>
                          <Text style={styles.profileModalAccountStatLabel}>Longest Streak</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
    position: 'absolute',
    right: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
  // Profile Modal Styles
  profileModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  profileModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  profileModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  profileModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  profileModalCloseButton: {
    padding: 4,
  },
  profileModalSection: {
    alignItems: 'center',
    padding: 20,
  },
  profileModalAvatarContainer: {
    marginBottom: 12,
  },
  profileModalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  profileModalDefaultAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileModalAvatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  profileModalUsername: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  profileModalEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  profileModalJoinedDate: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 16,
  },
  profileModalStatsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  profileModalStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  profileModalStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 2,
  },
  profileModalStatLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  profileModalStatDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 12,
  },
  profileModalBioContainer: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  profileModalBioText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  profileModalCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  profileModalCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  profileModalMembersContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 12,
  },
  profileModalMemberItem: {
    alignItems: 'center',
    flex: 1,
    maxWidth: '13%',
  },
  profileModalMemberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  profileModalMemberAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  profileModalEmptySlot: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    backgroundColor: '#F3F4F6',
  },
  profileModalMemberName: {
    fontSize: 8,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 1,
    textAlign: 'center',
  },
  profileModalMemberStatus: {
    fontSize: 8,
    color: '#10B981',
    textAlign: 'center',
  },
  profileModalProgressContainer: {
    paddingHorizontal: 2,
  },
  profileModalProgressBarContainer: {
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    overflow: 'hidden',
  },
  profileModalProgressBar: {
    height: '100%',
    borderRadius: 8,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 30,
  },
  profileModalProgressText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  profileModalAccountStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  profileModalAccountStatItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 8,
  },
  profileModalAccountStatTextContainer: {
    marginLeft: 8,
    flex: 1,
  },
  profileModalAccountStatValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 2,
  },
  profileModalAccountStatLabel: {
    fontSize: 10,
    color: '#6B7280',
  },
  chatSearchInput: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    fontSize: 16,
    color: '#333333',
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
});

export default ChatScreen; 