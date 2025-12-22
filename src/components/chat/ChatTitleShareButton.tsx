/**
 * Chat Title Share Button
 * 
 * Allows anyone to share the chat title in the chat
 * Similar to a mint button - appears in chat header for all users
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChatGroup } from '../../types/chat';

interface ChatTitleShareButtonProps {
  chat: ChatGroup;
  currentUserId: string;
  onShare: () => void;
}

const ChatTitleShareButton: React.FC<ChatTitleShareButtonProps> = ({
  chat,
  currentUserId,
  onShare,
}) => {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onShare}
      activeOpacity={0.7}
    >
      <Ionicons name="share-outline" size={18} color="#3154A5" />
      <Text style={styles.text}>Share Title</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3154A5',
  },
  text: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3154A5',
    marginLeft: 6,
  },
});

export default ChatTitleShareButton;

