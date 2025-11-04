import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChatGroup, ChatType } from '../../types/chat';

interface ChatListProps {
  data: ChatGroup[];
  chatType: ChatType;
  onChatSelect: (chat: ChatGroup) => void;
  onUserProfilePress: (username: string, avatar?: string) => void;
  isLoading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}

const ChatList: React.FC<ChatListProps> = ({
  data,
  chatType,
  onChatSelect,
  onUserProfilePress,
  isLoading = false,
  hasMore = false,
  onLoadMore,
  onRefresh,
  refreshing = false,
}) => {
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

  const renderChatItem = ({ item }: { item: ChatGroup }) => (
    <TouchableOpacity 
      style={styles.chatItem}
      onPress={() => onChatSelect(item)}
    >
      <View style={styles.chatImageContainer}>
        {item.image ? (
          <TouchableOpacity onPress={() => onUserProfilePress(item.name, item.image)}>
            <Image source={{ uri: item.image }} style={styles.chatImage} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.defaultChatImage}
            onPress={() => onUserProfilePress(item.name)}
          >
            <Text style={styles.defaultChatImageText}>
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.chatInfo}>
        <View style={styles.chatHeader}>
          <Text style={styles.chatName}>{item.name}</Text>
          {item.lastMessage && (
            <Text style={styles.lastMessageTime}>
              {formatTime(item.lastMessage.timestamp)}
            </Text>
          )}
        </View>
        
        {chatType !== 'direct' && (
          <Text style={styles.chatDescription} numberOfLines={1}>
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
      
      <View style={styles.chatStats}>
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

  const renderEmptyState = () => {
    let emptyConfig = {
      icon: 'chatbubble-outline' as keyof typeof Ionicons.glyphMap,
      title: 'No Chats Yet',
      description: 'Start a conversation or join a group.',
      actionText: 'Get Started',
    };

    switch (chatType) {
      case 'direct':
        emptyConfig = {
          icon: 'chatbubble-outline',
          title: 'Start Your First Conversation',
          description: 'Add bonds to start chatting directly with other CO users.',
          actionText: 'Add Bonds',
        };
        break;
      case 'groups':
        emptyConfig = {
          icon: 'people-outline',
          title: 'Join Your First Group',
          description: 'Create a group or get invited to join the CO community.',
          actionText: 'Create Group',
        };
        break;
      case 'announcements':
        emptyConfig = {
          icon: 'megaphone-outline',
          title: 'No Announcements',
          description: 'Check back later for official announcements from the CO team.',
          actionText: 'Refresh',
        };
        break;
      case 'ai_chat':
        emptyConfig = {
          icon: 'sparkles-outline',
          title: 'No AI Chats Yet',
          description: 'Create your first AI chat to start a conversation with AI. Use the AI prompt button to create a new chat.',
          actionText: 'Create AI Chat',
        };
        break;
    }

    return (
      <View style={styles.emptyStateContainer}>
        <Ionicons name={emptyConfig.icon} size={48} color="#D1D5DB" />
        <Text style={styles.emptyStateTitle}>{emptyConfig.title}</Text>
        <Text style={styles.emptyStateText}>{emptyConfig.description}</Text>
      </View>
    );
  };

  const renderFooter = () => {
    if (isLoading && data.length > 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#3154A5" />
          <Text style={styles.loadingText}>Loading more chats...</Text>
        </View>
      );
    }
    return null;
  };

  if (data.length === 0 && !isLoading) {
    return renderEmptyState();
  }

  return (
    <FlatList
      data={data}
      keyExtractor={item => item.id}
      renderItem={renderChatItem}
      style={styles.list}
      contentContainerStyle={styles.listContent}
      onEndReached={hasMore ? onLoadMore : undefined}
      onEndReachedThreshold={0.1}
      onRefresh={onRefresh}
      refreshing={refreshing}
      ListFooterComponent={renderFooter}
      showsVerticalScrollIndicator={false}
    />
  );
};

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  listContent: {
    padding: 16,
  },
  chatItem: {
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
  chatImageContainer: {
    marginRight: 16,
  },
  chatImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  defaultChatImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultChatImageText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  chatInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    justifyContent: 'space-between',
  },
  chatName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginRight: 8,
  },
  chatDescription: {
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
  chatStats: {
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
  emptyStateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F9FAFB',
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4B5563',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6B7280',
  },
});

export default ChatList;
