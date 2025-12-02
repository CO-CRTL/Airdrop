import React, { useRef, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
// @ts-ignore
import { Animated, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Message, User } from '../../types/chat';
import ChatBubble from '../ChatBubble';
import StarsTrophyService from '../../services/StarsTrophyService';

interface MessageListProps {
  messages: Message[];
  currentUser: User;
  onReact: (messageId: string, emoji: string) => void;
  onReply: (message: Message) => void;
  onAvatarPress: (username: string, avatar?: string) => void;
  onRetry: (messageId: string) => void;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  hasMore?: boolean;
  typingUsers?: string[];
  onEndReached?: () => void;
  onEndReachedThreshold?: number;
}

const MessageList: React.FC<MessageListProps> = ({
  messages,
  currentUser,
  onReact,
  onReply,
  onAvatarPress,
  onRetry,
  onLoadMore,
  isLoadingMore = false,
  hasMore = false,
  typingUsers = [],
  onEndReached,
  onEndReachedThreshold = 0.1,
}) => {
  const flatListRef = useRef<any>(null);
  const [levelsByUserId, setLevelsByUserId] = useState<{ [userId: string]: number }>({});
  
  // Animation values for typing indicator
  const typingDot1Opacity = useRef(new Animated.Value(0.4)).current;
  const typingDot2Opacity = useRef(new Animated.Value(0.7)).current;
  const typingDot3Opacity = useRef(new Animated.Value(1)).current;

  // Animation for typing indicator
  const animateTypingIndicator = () => {
    // Reset values
    typingDot1Opacity.setValue(0.4);
    typingDot2Opacity.setValue(0.7);
    typingDot3Opacity.setValue(1);
    
    // Create animation sequence
    Animated.loop(
      Animated.sequence([
        // First dot animation
        Animated.parallel([
          Animated.timing(typingDot1Opacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(typingDot2Opacity, {
            toValue: 0.4,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(typingDot3Opacity, {
            toValue: 0.7,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
        // Second dot animation
        Animated.parallel([
          Animated.timing(typingDot1Opacity, {
            toValue: 0.7,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(typingDot2Opacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(typingDot3Opacity, {
            toValue: 0.4,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
        // Third dot animation
        Animated.parallel([
          Animated.timing(typingDot1Opacity, {
            toValue: 0.4,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(typingDot2Opacity, {
            toValue: 0.7,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(typingDot3Opacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
      ])
    ).start();
  };

  useEffect(() => {
    if (typingUsers.length > 0) {
      animateTypingIndicator();
    }
  }, [typingUsers]);

  // Load levels for senders in current message batch
  useEffect(() => {
    let isMounted = true;
    const loadLevels = async () => {
      try {
        const service = StarsTrophyService.getInstance();
        const uniqueSenderIds: string[] = Array.from(new Set<string>(messages.map(m => m.sender.id)));
        const missing = uniqueSenderIds.filter(id => levelsByUserId[id] === undefined);
        if (missing.length === 0) return;
        const entries: Array<[string, number]> = [];
        for (const id of missing) {
          try {
            const stars = await service.getUserStars(id);
            entries.push([id, stars.level]);
          } catch {}
        }
        if (!isMounted || entries.length === 0) return;
        setLevelsByUserId(prev => {
          const next = { ...prev };
          for (const [id, lvl] of entries) next[id] = lvl;
          return next;
        });
      } catch {}
    };
    loadLevels();
    return () => { isMounted = false; };
  }, [messages]);

  const scrollToBottom = () => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <ChatBubble
      message={item.text}
      timestamp={item.timestamp}
      isCurrentUser={item.sender.id === currentUser.id}
      username={
        levelsByUserId[item.sender.id] != null
          ? `${item.sender.username} (Lv. ${levelsByUserId[item.sender.id]})`
          : item.sender.username
      }
      avatar={item.sender.avatar}
      reactions={item.reactions}
      messageType={item.messageType}
      attachmentUrl={item.attachmentUrl}
      chartShare={item.chartShare}
      isDelivered={item.isDelivered}
      isRead={item.isRead}
      replyTo={item.replyTo}
      messageType={item.messageType}
      attachmentUrl={item.attachmentUrl}
      isFailed={item.isFailed}
      isRetrying={item.isRetrying}
      onReact={(emoji) => {
        if (emoji === 'picker') {
          // Handle emoji picker
        } else {
          onReact(item.id, emoji);
        }
      }}
      onReply={() => onReply(item)}
      onAvatarPress={() => onAvatarPress(item.sender.username, item.sender.avatar)}
      onRetry={() => onRetry(item.id)}
    />
  );

  const renderTypingIndicator = () => {
    if (typingUsers.length === 0) return null;

    return (
      <View style={styles.typingContainer}>
        <View style={styles.typingDots}>
          <Animated.View 
            style={[
              styles.typingDot, 
              { opacity: typingDot1Opacity }
            ]} 
          />
          <Animated.View 
            style={[
              styles.typingDot, 
              { opacity: typingDot2Opacity }
            ]} 
          />
          <Animated.View 
            style={[
              styles.typingDot, 
              { opacity: typingDot3Opacity }
            ]} 
          />
        </View>
        <Text style={styles.typingText}>
          {typingUsers.length === 1 
            ? `${typingUsers[0]} is typing...`
            : `${typingUsers.length} people are typing...`}
        </Text>
      </View>
    );
  };

  const renderHeader = () => {
    if (isLoadingMore) {
      return (
        <View style={styles.loadingMoreContainer}>
          <ActivityIndicator size="small" color="#3154A5" />
          <Text style={styles.loadingMoreText}>Loading more messages...</Text>
        </View>
      );
    }
    
    if (!hasMore && messages.length > 0) {
      return (
        <View style={styles.noMoreMessagesContainer}>
          <Text style={styles.noMoreMessagesText}>No more messages</Text>
        </View>
      );
    }
    
    return null;
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={item => item.id}
        style={styles.messageList}
        contentContainerStyle={styles.messageListContent}
        renderItem={renderMessage}
        onContentSizeChange={scrollToBottom}
        onLayout={scrollToBottom}
        // Performance optimizations
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={50}
        windowSize={21}
        initialNumToRender={15}
        // Load more messages when scrolling to the top
        onEndReached={onEndReached}
        onEndReachedThreshold={onEndReachedThreshold}
        ListHeaderComponent={renderHeader}
        showsVerticalScrollIndicator={false}
      />
      
      {renderTypingIndicator()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    paddingVertical: 16,
  },
  loadingMoreContainer: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMoreText: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 8,
  },
  noMoreMessagesContainer: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  noMoreMessagesText: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
  },
  typingDots: {
    flexDirection: 'row',
    marginRight: 8,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#6B7280',
    marginHorizontal: 1,
  },
  typingText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
});

export default MessageList;
