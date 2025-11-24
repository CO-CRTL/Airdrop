/**
 * Hotbar Component
 * Always visible bar with Back/Forward actions and popular tools
 * Can share tools with Right Bar
 * Main place to access OAuth tools with AI and visualize all in one
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { ToolSlot } from '../../services/CreativeLoadoutService';
import AIChatService from '../../services/AIChatService';

interface HotbarProps {
  tools: ToolSlot[];
  connectedOAuth: string[];
  onBack: () => void;
  onForward: () => void;
}

interface PastChat {
  id: string;
  name: string;
  lastMessage?: string;
  timestamp: Date;
}

const Hotbar: React.FC<HotbarProps> = ({ tools, connectedOAuth, onBack, onForward }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showPageModal, setShowPageModal] = useState(false);
  const [pageMode, setPageMode] = useState<'quick' | 'chats'>('quick');
  const [pastChats, setPastChats] = useState<PastChat[]>([]);

  // Order tools by popularity (OAuth first)
  const orderedTools = [...tools].sort((a, b) => {
    const aIsOAuth = a.oauthProvider ? 1 : 0;
    const bIsOAuth = b.oauthProvider ? 1 : 0;
    return bIsOAuth - aIsOAuth;
  });

  useEffect(() => {
    if (user?.userId && pageMode === 'chats') {
      loadPastChats();
    }
  }, [user?.userId, pageMode]);

  const loadPastChats = async () => {
    try {
      const sessions = await AIChatService.getSessions(user!.userId);
      const chats: PastChat[] = sessions.map(session => ({
        id: session.id,
        name: session.name || 'Untitled Chat',
        lastMessage: session.messages[session.messages.length - 1]?.content,
        timestamp: new Date(session.updatedAt),
      }));
      setPastChats(chats.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()));
    } catch (error) {
      console.error('Error loading past chats:', error);
      setPastChats([]);
    }
  };

  const handlePageToggle = () => {
    setShowPageModal(true);
  };

  const handleSelectMode = (mode: 'quick' | 'chats') => {
    setPageMode(mode);
    setShowPageModal(false);
  };

  return (
    <>
      <View style={[styles.hotbar, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
        {/* Back/Forward */}
        <View style={styles.navigation}>
          <TouchableOpacity
            style={[styles.navButton, { backgroundColor: theme.colors.background }]}
            onPress={onBack}
          >
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.navButton, { backgroundColor: theme.colors.background }]}
            onPress={onForward}
          >
            <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Page Button */}
        <TouchableOpacity
          style={[styles.pageButton, { backgroundColor: theme.colors.background }]}
          onPress={handlePageToggle}
        >
          <Ionicons name="document-text" size={18} color={theme.colors.primary} />
          <Text style={[styles.pageButtonText, { color: theme.colors.text }]}>Page</Text>
        </TouchableOpacity>

        {/* Content Area - Quick Access or Past Chats */}
        {pageMode === 'quick' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.toolsContainer}>
            {orderedTools.slice(0, 10).map((tool) => (
              <TouchableOpacity
                key={tool.id}
                style={[
                  styles.toolButton,
                  { backgroundColor: tool.color || theme.colors.background },
                ]}
              >
                {tool.emoji ? (
                  <Text style={styles.toolEmoji}>{tool.emoji}</Text>
                ) : tool.symbol ? (
                  <Text style={styles.toolSymbol}>{tool.symbol}</Text>
                ) : (
                  <Ionicons name="cube" size={20} color={theme.colors.text} />
                )}
                <Text style={[styles.toolName, { color: theme.colors.text }]} numberOfLines={1}>
                  {tool.toolName}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.toolsContainer}>
            {pastChats.slice(0, 10).map((chat) => (
              <TouchableOpacity
                key={chat.id}
                style={[styles.chatButton, { backgroundColor: theme.colors.background }]}
              >
                <Ionicons name="chatbubble" size={18} color={theme.colors.primary} />
                <Text style={[styles.chatName, { color: theme.colors.text }]} numberOfLines={1}>
                  {chat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Page Mode Selector Modal */}
      <Modal
        visible={showPageModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Select Page Mode</Text>
            
            <TouchableOpacity
              style={[
                styles.modeOption,
                pageMode === 'quick' && styles.modeOptionActive,
                { backgroundColor: pageMode === 'quick' ? theme.colors.primary + '20' : theme.colors.background },
              ]}
              onPress={() => handleSelectMode('quick')}
            >
              <Ionicons name="flash" size={24} color={theme.colors.primary} />
              <View style={styles.modeOptionText}>
                <Text style={[styles.modeOptionTitle, { color: theme.colors.text }]}>Quick Access</Text>
                <Text style={[styles.modeOptionDesc, { color: theme.colors.textSecondary }]}>
                  Access OAuth tools and popular items
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeOption,
                pageMode === 'chats' && styles.modeOptionActive,
                { backgroundColor: pageMode === 'chats' ? theme.colors.primary + '20' : theme.colors.background },
              ]}
              onPress={() => handleSelectMode('chats')}
            >
              <Ionicons name="chatbubbles" size={24} color={theme.colors.primary} />
              <View style={styles.modeOptionText}>
                <Text style={[styles.modeOptionTitle, { color: theme.colors.text }]}>Past Chats</Text>
                <Text style={[styles.modeOptionDesc, { color: theme.colors.textSecondary }]}>
                  View and access previous chat sessions
                </Text>
              </View>
            </TouchableOpacity>

            {pageMode === 'chats' && pastChats.length > 0 && (
              <View style={styles.chatsListContainer}>
                <Text style={[styles.chatsListTitle, { color: theme.colors.text }]}>Recent Chats</Text>
                <FlatList
                  data={pastChats}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[styles.chatItem, { backgroundColor: theme.colors.background }]}
                    >
                      <Ionicons name="chatbubble-outline" size={20} color={theme.colors.textSecondary} />
                      <View style={styles.chatItemText}>
                        <Text style={[styles.chatItemName, { color: theme.colors.text }]}>{item.name}</Text>
                        {item.lastMessage && (
                          <Text style={[styles.chatItemPreview, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                            {item.lastMessage}
                          </Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  )}
                  style={styles.chatsList}
                />
              </View>
            )}

            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => setShowPageModal(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  hotbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    gap: 12,
  },
  navigation: {
    flexDirection: 'row',
    gap: 8,
  },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toolsContainer: {
    flex: 1,
  },
  toolButton: {
    width: 60,
    height: 60,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    padding: 4,
  },
  toolEmoji: {
    fontSize: 24,
  },
  toolSymbol: {
    fontSize: 20,
    fontWeight: '600',
  },
  toolName: {
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },
  pageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
    marginRight: 8,
  },
  pageButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    gap: 6,
    minWidth: 100,
  },
  chatName: {
    fontSize: 11,
    maxWidth: 80,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    maxHeight: '80%',
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    gap: 12,
  },
  modeOptionActive: {
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  modeOptionText: {
    flex: 1,
  },
  modeOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  modeOptionDesc: {
    fontSize: 12,
  },
  chatsListContainer: {
    marginTop: 16,
    maxHeight: 300,
  },
  chatsListTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  chatsList: {
    maxHeight: 250,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  chatItemText: {
    flex: 1,
  },
  chatItemName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  chatItemPreview: {
    fontSize: 12,
  },
  closeButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default Hotbar;


