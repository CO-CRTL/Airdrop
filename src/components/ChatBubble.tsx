import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, ViewStyle, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Reaction {
  emoji: string;
  count: number;
  userReacted: boolean;
}

interface ChatBubbleProps {
  message: string;
  timestamp: Date;
  isCurrentUser: boolean;
  username: string;
  avatar?: string;
  style?: ViewStyle;
  reactions?: Reaction[];
  isDelivered?: boolean;
  isRead?: boolean;
  replyTo?: {
    username: string;
    message: string;
  };
  onLongPress?: () => void;
  onReact?: (emoji: string) => void;
  onReply?: () => void;
  onAvatarPress?: () => void;
  messageType?: 'text' | 'image' | 'voice' | 'file';
  attachmentUrl?: string;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  timestamp,
  isCurrentUser,
  username,
  avatar,
  style,
  reactions = [],
  isDelivered = true,
  isRead = false,
  replyTo,
  onLongPress,
  onReact,
  onReply,
  onAvatarPress,
  messageType = 'text',
  attachmentUrl,
}) => {
  const [showReactions, setShowReactions] = useState(false);
  
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleLongPress = () => {
    setShowReactions(true);
    onLongPress?.();
  };

  const handleReaction = (emoji: string) => {
    onReact?.(emoji);
    setShowReactions(false);
  };

  const renderMessageContent = () => {
    switch (messageType) {
      case 'image':
        return (
          <View>
            {attachmentUrl && (
              <Image source={{ uri: attachmentUrl }} style={styles.imageMessage} />
            )}
            {message && (
              <Text style={[
                styles.message,
                isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
              ]}>
                {message}
              </Text>
            )}
          </View>
        );
      case 'voice':
        return (
          <View style={styles.voiceMessage}>
            <Ionicons 
              name="mic" 
              size={16} 
              color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
            />
            <Text style={[
              styles.voiceText,
              isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
            ]}>
              Voice message
            </Text>
            <Ionicons 
              name="play" 
              size={16} 
              color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
            />
          </View>
        );
      case 'file':
        return (
          <View style={styles.fileMessage}>
            <Ionicons 
              name="document-attach" 
              size={16} 
              color={isCurrentUser ? '#FFFFFF' : '#3154A5'} 
            />
            <Text style={[
              styles.message,
              isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
            ]}>
              {message || 'File attachment'}
            </Text>
          </View>
        );
      default:
        return (
          <Text style={[
            styles.message,
            isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
          ]}>
            {message}
          </Text>
        );
    }
  };

  const renderReactions = () => {
    if (reactions.length === 0) return null;
    
    return (
      <View style={styles.reactionsContainer}>
        {reactions.map((reaction, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.reactionBubble,
              reaction.userReacted && styles.userReacted
            ]}
            onPress={() => handleReaction(reaction.emoji)}
          >
            <Text style={styles.reactionEmoji}>{reaction.emoji}</Text>
            <Text style={styles.reactionCount}>{reaction.count}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderQuickReactions = () => {
    if (!showReactions) return null;
    
    const quickEmojis = ['👍', '❤️', '😂', '😮', '😢', '😡'];
    
    return (
      <View style={styles.quickReactionsContainer}>
        {quickEmojis.map((emoji, index) => (
          <TouchableOpacity
            key={index}
            style={styles.quickReactionButton}
            onPress={() => handleReaction(emoji)}
          >
            <Text style={styles.quickReactionEmoji}>{emoji}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderReplyTo = () => {
    if (!replyTo) return null;
    
    return (
      <View style={styles.replyToContainer}>
        <View style={styles.replyLine} />
        <View style={styles.replyContent}>
          <Text style={styles.replyUsername}>{replyTo.username}</Text>
          <Text style={styles.replyMessage} numberOfLines={1}>
            {replyTo.message}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        isCurrentUser ? styles.currentUserContainer : styles.otherUserContainer,
        style,
      ]}
    >
      {!isCurrentUser && (
        <TouchableOpacity 
          style={styles.avatarContainer}
          onPress={onAvatarPress}
        >
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.defaultAvatar}>
              <Text style={styles.avatarText}>{username.charAt(0).toUpperCase()}</Text>
            </View>
          )}
        </TouchableOpacity>
      )}
      
      <View style={styles.contentContainer}>
        {!isCurrentUser && (
          <Text style={styles.username}>{username}</Text>
        )}
        
        {renderQuickReactions()}
        
        <TouchableOpacity
          style={[
            styles.bubble,
            isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble,
          ]}
          onLongPress={handleLongPress}
          delayLongPress={500}
        >
          {renderReplyTo()}
          {renderMessageContent()}
        </TouchableOpacity>
        
        {renderReactions()}
        
        <View style={styles.messageFooter}>
          <Text style={styles.timestamp}>{formatTime(timestamp)}</Text>
          {isCurrentUser && (
            <View style={styles.messageStatus}>
              {isRead ? (
                <Ionicons name="checkmark-done" size={14} color="#3154A5" />
              ) : isDelivered ? (
                <Ionicons name="checkmark-done" size={14} color="#9CA3AF" />
              ) : (
                <Ionicons name="checkmark" size={14} color="#9CA3AF" />
              )}
            </View>
          )}
        </View>
        
        {onReply && (
          <TouchableOpacity style={styles.replyButton} onPress={onReply}>
            <Ionicons name="arrow-undo" size={12} color="#6B7280" />
            <Text style={styles.replyButtonText}>Reply</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: 8,
    paddingHorizontal: 16,
    width: '100%',
  },
  currentUserContainer: {
    justifyContent: 'flex-end',
  },
  otherUserContainer: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    marginRight: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  defaultAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#6B7280',
    fontWeight: 'bold',
  },
  contentContainer: {
    maxWidth: '80%',
  },
  username: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 2,
  },
  bubble: {
    padding: 12,
    borderRadius: 16,
    maxWidth: '100%',
  },
  currentUserBubble: {
    backgroundColor: '#3154A5',
    borderBottomRightRadius: 4,
    alignSelf: 'flex-end',
  },
  otherUserBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  message: {
    fontSize: 16,
    lineHeight: 20,
  },
  currentUserMessage: {
    color: '#FFFFFF',
  },
  otherUserMessage: {
    color: '#333333',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
  },
  messageStatus: {
    marginLeft: 4,
  },
  // Reaction styles
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  reactionBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginRight: 4,
    marginBottom: 2,
  },
  userReacted: {
    backgroundColor: '#EBF5FF',
    borderColor: '#3154A5',
    borderWidth: 1,
  },
  reactionEmoji: {
    fontSize: 12,
    marginRight: 2,
  },
  reactionCount: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
  },
  // Quick reactions overlay
  quickReactionsContainer: {
    position: 'absolute',
    top: -50,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    paddingHorizontal: 8,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  quickReactionButton: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  quickReactionEmoji: {
    fontSize: 18,
  },
  // Reply styles
  replyToContainer: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 8,
  },
  replyLine: {
    width: 3,
    backgroundColor: '#3154A5',
    borderRadius: 2,
    marginRight: 8,
  },
  replyContent: {
    flex: 1,
  },
  replyUsername: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
    marginBottom: 2,
  },
  replyMessage: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  replyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  replyButtonText: {
    fontSize: 11,
    color: '#6B7280',
    marginLeft: 4,
  },
  // Media message styles
  imageMessage: {
    width: 200,
    height: 150,
    borderRadius: 8,
    marginBottom: 4,
  },
  voiceMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  voiceText: {
    marginHorizontal: 8,
    fontSize: 14,
  },
  fileMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
});

export default ChatBubble; 