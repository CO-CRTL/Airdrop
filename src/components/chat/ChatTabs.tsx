import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChatType } from '../../types/chat';

interface ChatTabsProps {
  activeTab: ChatType;
  onTabChange: (tab: ChatType) => void;
  unreadCounts: {
    direct: number;
    announcements: number;
    ai_chat?: number;
  };
}

const ChatTabs: React.FC<ChatTabsProps> = ({
  activeTab,
  onTabChange,
  unreadCounts,
}) => {
  const tabs = [
    {
      type: 'direct' as ChatType,
      icon: 'chatbubble-outline' as keyof typeof Ionicons.glyphMap,
      label: 'Direct',
      unreadCount: unreadCounts.direct,
    },
    {
      type: 'ai_chat' as ChatType,
      icon: 'sparkles-outline' as keyof typeof Ionicons.glyphMap,
      label: 'AI Chats',
      unreadCount: unreadCounts.ai_chat || 0,
    },
    {
      type: 'announcements' as ChatType,
      icon: 'megaphone-outline' as keyof typeof Ionicons.glyphMap,
      label: 'Announcements',
      unreadCount: unreadCounts.announcements,
    },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.type}
          style={[
            styles.tabButton,
            activeTab === tab.type && styles.activeTab
          ]}
          onPress={() => onTabChange(tab.type)}
        >
          <View style={styles.tabIconContainer}>
            <Ionicons
              name={tab.icon}
              size={24}
              color={activeTab === tab.type ? '#3154A5' : '#6B7280'}
            />
            {tab.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {tab.unreadCount > 99 ? '99+' : tab.unreadCount}
                </Text>
              </View>
            )}
          </View>
          <Text style={[
            styles.tabText,
            activeTab === tab.type && styles.activeText
          ]}>
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  tabIconContainer: {
    position: 'relative',
    marginBottom: 4,
  },
  unreadBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3154A5',
  },
  tabText: {
    fontSize: 12,
    color: '#6B7280',
  },
  activeText: {
    color: '#3154A5',
    fontWeight: 'bold',
  },
});

export default ChatTabs;
