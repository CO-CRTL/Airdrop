import React from 'react';
import { View, Text, StyleSheet, Image, ViewStyle } from 'react-native';

interface ChatBubbleProps {
  message: string;
  timestamp: Date;
  isCurrentUser: boolean;
  username: string;
  avatar?: string;
  style?: ViewStyle;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  timestamp,
  isCurrentUser,
  username,
  avatar,
  style,
}) => {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
        <View style={styles.avatarContainer}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.defaultAvatar}>
              <Text style={styles.avatarText}>{username.charAt(0).toUpperCase()}</Text>
            </View>
          )}
        </View>
      )}
      
      <View style={styles.contentContainer}>
        {!isCurrentUser && (
          <Text style={styles.username}>{username}</Text>
        )}
        <View
          style={[
            styles.bubble,
            isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble,
          ]}
        >
          <Text style={[
            styles.message,
            isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
          ]}>
            {message}
          </Text>
        </View>
        <Text style={styles.timestamp}>{formatTime(timestamp)}</Text>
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
  },
  currentUserMessage: {
    color: '#FFFFFF',
  },
  otherUserMessage: {
    color: '#333333',
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
});

export default ChatBubble; 