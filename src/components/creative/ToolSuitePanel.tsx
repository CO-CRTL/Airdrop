/**
 * Tool Suite Panel
 * Right bar transformed into a terminal-like interface with all header systems
 * Shows OAuth tools, settings, Page modal selector, and chats
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { Loadout, ToolSlot } from '../../services/CreativeLoadoutService';
import OAuthService from '../../services/OAuthService';
import { OAUTH_PROVIDERS } from '../../config/OAuthProviderConfig';
import AIChatService from '../../services/AIChatService';

interface ToolSuitePanelProps {
  loadout: Loadout | null;
  connectedOAuth: string[];
  onToolSelect: (tool: ToolSlot) => void;
  onClose?: () => void; // Add this
  pageMode?: 'quick' | 'chats';
  onPageModeChange?: (mode: 'quick' | 'chats') => void;
}

interface TerminalMessage {
  type: 'system' | 'oauth' | 'command' | 'output';
  content: string;
  timestamp: Date;
  provider?: string;
}

interface PastChat {
  id: string;
  name: string;
  lastMessage?: string;
  timestamp: Date;
}

const ToolSuitePanel: React.FC<ToolSuitePanelProps> = ({ 
  loadout, 
  connectedOAuth, 
  onToolSelect,
  onClose,
  pageMode = 'quick',
  onPageModeChange,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [messages, setMessages] = useState<TerminalMessage[]>([]);
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState<'quick' | 'oauth' | 'systems' | 'chats'>('quick');
  const [showPageModal, setShowPageModal] = useState(false);
  const [pastChats, setPastChats] = useState<PastChat[]>([]);
  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const oauthService = OAuthService.getInstance();

  useEffect(() => {
    // Initialize with welcome message and OAuth status
    const welcome: TerminalMessage = {
      type: 'system',
      content: 'Welcome to Creative Terminal. Access OAuth tools and systems here.',
      timestamp: new Date(),
    };
    
    const oauthStatus: TerminalMessage = {
      type: 'system',
      content: `Connected OAuth providers: ${connectedOAuth.length > 0 ? connectedOAuth.join(', ') : 'None'}`,
      timestamp: new Date(),
    };

    setMessages([welcome, oauthStatus]);
  }, [connectedOAuth]);

  useEffect(() => {
    // Auto-scroll to bottom
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  useEffect(() => {
    // Update active tab based on page mode
    if (pageMode === 'chats') {
      setActiveTab('chats');
    } else if (activeTab === 'chats') {
      setActiveTab('quick');
    }
  }, [pageMode]);

  useEffect(() => {
    if (user?.userId && (activeTab === 'chats' || pageMode === 'chats')) {
      loadPastChats();
    }
  }, [user?.userId, activeTab, pageMode]);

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

  const handleSend = () => {
    if (!input.trim()) return;

    const command: TerminalMessage = {
      type: 'command',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, command]);

    // Process command
    processCommand(input.trim());

    setInput('');
  };

  const processCommand = (command: string) => {
    const lowerCommand = command.toLowerCase();

    // OAuth commands
    if (lowerCommand.startsWith('/oauth ') || lowerCommand.startsWith('/connect ')) {
      const provider = command.split(' ')[1];
      handleOAuthConnect(provider);
    } else if (lowerCommand.startsWith('/list oauth') || lowerCommand === '/oauth') {
      listOAuthProviders();
    } else if (lowerCommand.startsWith('/disconnect ')) {
      const provider = command.split(' ')[1];
      handleOAuthDisconnect(provider);
    } else {
      // Default: show help
      const help: TerminalMessage = {
        type: 'output',
        content: 'Available commands:\n/oauth [provider] - Connect OAuth provider\n/list oauth - List all OAuth providers\n/disconnect [provider] - Disconnect provider\n/help - Show this help',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, help]);
    }
  };

  const handleOAuthConnect = async (provider: string) => {
    try {
      const output: TerminalMessage = {
        type: 'output',
        content: `Connecting to ${provider}...`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, output]);

      // Map provider name to OAuthService method
      const providerMap: { [key: string]: () => Promise<any> } = {
        'google': () => oauthService.signInWithGoogle(),
        'discord': () => oauthService.signInWithDiscord(),
        'github': () => oauthService.signInWithGitHub(),
        'microsoft': () => oauthService.signInWithMicrosoft(),
        'outlook': () => oauthService.signInWithOutlook(),
        'twitch': () => oauthService.signInWithTwitch(),
        'facebook': () => oauthService.signInWithFacebook(),
        'shopify': () => oauthService.signInWithShopify(),
        'slack': () => oauthService.signInWithSlack(),
        'zoom': () => oauthService.signInWithZoom(),
        'notion': () => oauthService.signInWithNotion(),
      };

      const signInMethod = providerMap[provider.toLowerCase()];
      if (!signInMethod) {
        throw new Error(`Provider ${provider} not supported`);
      }

      const result = await signInMethod();
      
      if (result.success) {
        const success: TerminalMessage = {
          type: 'oauth',
          content: `Successfully connected to ${provider}`,
          timestamp: new Date(),
          provider,
        };
        setMessages(prev => [...prev, success]);
      } else {
        throw new Error(result.error || 'Connection failed');
      }
    } catch (error: any) {
      const errorMsg: TerminalMessage = {
        type: 'output',
        content: `Error connecting to ${provider}: ${error.message || error}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  const handleOAuthDisconnect = async (provider: string) => {
    try {
      // Note: OAuthService doesn't have a generic disconnect method
      const success: TerminalMessage = {
        type: 'output',
        content: `Disconnect functionality for ${provider} - to be implemented`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, success]);
    } catch (error: any) {
      const errorMsg: TerminalMessage = {
        type: 'output',
        content: `Error disconnecting from ${provider}: ${error.message || error}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  const listOAuthProviders = () => {
    const providers = OAUTH_PROVIDERS.slice(0, 20); // Show first 20
    const providerList = providers.map(p => `  • ${p.displayName} (${p.id})`).join('\n');
    
    const output: TerminalMessage = {
      type: 'output',
      content: `Available OAuth Providers:\n${providerList}\n\nUse /oauth [provider] to connect`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, output]);
  };

  const handleQuickAccessTool = (provider: string) => {
    const tool = loadout?.tools.find(t => t.oauthProvider === provider);
    if (tool) {
      onToolSelect(tool);
    } else {
      // Add to terminal
      const msg: TerminalMessage = {
        type: 'oauth',
        content: `Accessing ${provider}...`,
        timestamp: new Date(),
        provider,
      };
      setMessages(prev => [...prev, msg]);
    }
  };

  const handlePageModeSelect = (mode: 'quick' | 'chats') => {
    onPageModeChange?.(mode);
    setShowPageModal(false);
    if (mode === 'chats') {
      setActiveTab('chats');
    } else {
      setActiveTab('quick');
    }
  };

  const renderMessage = (message: TerminalMessage, index: number) => {
    const isCommand = message.type === 'command';
    const isOAuth = message.type === 'oauth';
    const isSystem = message.type === 'system';

    return (
      <View key={index} style={styles.messageContainer}>
        {isCommand && (
          <Text style={[styles.prompt, { color: theme.colors.primary }]}>
            {'> '}
          </Text>
        )}
        {isOAuth && message.provider && (
          <Ionicons 
            name="link" 
            size={14} 
            color={theme.colors.primary} 
            style={styles.messageIcon}
          />
        )}
        {isSystem && (
          <Ionicons 
            name="information-circle" 
            size={14} 
            color={theme.colors.textSecondary} 
            style={styles.messageIcon}
          />
        )}
        <Text
          style={[
            styles.messageText,
            {
              color: isCommand
                ? theme.colors.primary
                : isOAuth
                ? theme.colors.primary
                : theme.colors.text,
              fontFamily: isCommand ? 'monospace' : undefined,
            },
          ]}
        >
          {message.content}
        </Text>
      </View>
    );
  };

  // Get connected OAuth providers for quick access
  const connectedProviders = OAUTH_PROVIDERS.filter(p => 
    connectedOAuth.includes(p.id)
  ).slice(0, 21); // 3x7 = 21 slots

  const gridSize = loadout?.gridSize || { rows: 3, cols: 7 };

  return (
    <>
      <View style={[styles.panel, { backgroundColor: theme.colors.surface, borderLeftColor: theme.colors.border }]}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.title, { color: theme.colors.text }]}>Tool Suite</Text>
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              {gridSize.rows}x{gridSize.cols}
            </Text>
          </View>
          {onClose && (
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
            >
              <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Header with Tabs */}
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'quick' && styles.tabActive]}
              onPress={() => setActiveTab('quick')}
            >
              <Text style={[styles.tabText, { color: activeTab === 'quick' ? theme.colors.primary : theme.colors.textSecondary }]}>
                Quick
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'oauth' && styles.tabActive]}
              onPress={() => setActiveTab('oauth')}
            >
              <Text style={[styles.tabText, { color: activeTab === 'oauth' ? theme.colors.primary : theme.colors.textSecondary }]}>
                OAuth
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'systems' && styles.tabActive]}
              onPress={() => setActiveTab('systems')}
            >
              <Text style={[styles.tabText, { color: activeTab === 'systems' ? theme.colors.primary : theme.colors.textSecondary }]}>
                Systems
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'chats' && styles.tabActive]}
              onPress={() => {
                setActiveTab('chats');
                if (onPageModeChange) {
                  onPageModeChange('chats');
                }
              }}
            >
              <Text style={[styles.tabText, { color: activeTab === 'chats' ? theme.colors.primary : theme.colors.textSecondary }]}>
                Chats
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Content Area */}
        {activeTab === 'quick' && (
          <ScrollView style={styles.gridContainer}>
            <View style={styles.grid}>
              {Array.from({ length: gridSize.rows }).map((_, rowIndex) => (
                <View key={rowIndex} style={styles.gridRow}>
                  {Array.from({ length: gridSize.cols }).map((_, colIndex) => {
                    const index = rowIndex * gridSize.cols + colIndex;
                    const provider = connectedProviders[index];
                    return (
                      <TouchableOpacity
                        key={colIndex}
                        style={[
                          styles.toolSlot,
                          {
                            backgroundColor: provider ? (provider.color || theme.colors.background) : theme.colors.background,
                            borderColor: provider ? theme.colors.primary : theme.colors.border,
                          },
                        ]}
                        onPress={() => provider && handleQuickAccessTool(provider.id)}
                      >
                        {provider ? (
                          <>
                            <Ionicons
                              name={provider.icon as any}
                              size={20}
                              color={provider.color || theme.colors.text}
                            />
                            <Text style={[styles.toolName, { color: theme.colors.text }]} numberOfLines={1}>
                              {provider.displayName}
                            </Text>
                          </>
                        ) : (
                          <Ionicons name="add" size={16} color={theme.colors.textSecondary} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        )}

        {activeTab === 'oauth' && (
          <View style={styles.terminalContainer}>
            <ScrollView
              ref={scrollViewRef}
              style={styles.terminalScroll}
              showsVerticalScrollIndicator={true}
            >
              {messages.map((message, index) => renderMessage(message, index))}
            </ScrollView>

            <View style={[styles.inputContainer, { borderTopColor: theme.colors.border }]}>
              <Text style={[styles.inputPrefix, { color: theme.colors.primary }]}>{'>'}</Text>
              <TextInput
                ref={inputRef}
                style={[styles.input, { color: theme.colors.text }]}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={handleSend}
                placeholder="Type a command... (/oauth, /list oauth, /help)"
                placeholderTextColor={theme.colors.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
                <Ionicons
                  name="send"
                  size={18}
                  color={input.trim() ? theme.colors.primary : theme.colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {activeTab === 'systems' && (
          <ScrollView style={styles.systemsContainer}>
            <View style={styles.systemSection}>
              <Text style={[styles.systemTitle, { color: theme.colors.text }]}>OAuth Tools</Text>
              {connectedProviders.map((provider) => (
                <TouchableOpacity
                  key={provider.id}
                  style={[styles.systemItem, { backgroundColor: theme.colors.background }]}
                  onPress={() => handleQuickAccessTool(provider.id)}
                >
                  <Ionicons name={provider.icon as any} size={20} color={provider.color} />
                  <Text style={[styles.systemItemText, { color: theme.colors.text }]}>
                    {provider.displayName}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.systemSection}>
              <Text style={[styles.systemTitle, { color: theme.colors.text }]}>Header Systems</Text>
              <TouchableOpacity style={[styles.systemItem, { backgroundColor: theme.colors.background }]}>
                <Ionicons name="settings" size={20} color={theme.colors.text} />
                <Text style={[styles.systemItemText, { color: theme.colors.text }]}>Settings</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.systemItem, { backgroundColor: theme.colors.background }]}>
                <Ionicons name="notifications" size={20} color={theme.colors.text} />
                <Text style={[styles.systemItemText, { color: theme.colors.text }]}>Notifications</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.systemItem, { backgroundColor: theme.colors.background }]}>
                <Ionicons name="language" size={20} color={theme.colors.text} />
                <Text style={[styles.systemItemText, { color: theme.colors.text }]}>Language</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.systemItem, { backgroundColor: theme.colors.background }]}>
                <Ionicons name="color-palette" size={20} color={theme.colors.text} />
                <Text style={[styles.systemItemText, { color: theme.colors.text }]}>Theme</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {activeTab === 'chats' && (
          <ScrollView style={styles.chatsContainer}>
            {pastChats.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="chatbubbles-outline" size={48} color={theme.colors.textSecondary} />
                <Text style={[styles.emptyStateText, { color: theme.colors.textSecondary }]}>
                  No past chats
                </Text>
              </View>
            ) : (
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
                scrollEnabled={false}
              />
            )}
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
              onPress={() => handlePageModeSelect('quick')}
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
              onPress={() => handlePageModeSelect('chats')}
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
                  data={pastChats.slice(0, 5)}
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
                  scrollEnabled={false}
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
  panel: {
    width: 300,
    borderLeftWidth: 1,
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
  },
  closeButton: {
    padding: 4,
  },
  tabs: {
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
  },
  tab: {
    flex: 1,
    minWidth: 60,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#3B82F620',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
  },
  gridContainer: {
    flex: 1,
  },
  grid: {
    padding: 8,
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  toolSlot: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 8,
    padding: 4,
  },
  toolName: {
    fontSize: 9,
    marginTop: 4,
    textAlign: 'center',
  },
  terminalContainer: {
    flex: 1,
  },
  terminalScroll: {
    flex: 1,
    padding: 12,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  messageIcon: {
    marginRight: 6,
    marginTop: 2,
  },
  prompt: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
  },
  messageText: {
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
  },
  inputPrefix: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'monospace',
  },
  sendButton: {
    padding: 4,
    marginLeft: 8,
  },
  systemsContainer: {
    flex: 1,
  },
  systemSection: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  systemTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  systemItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    gap: 12,
  },
  systemItemText: {
    flex: 1,
    fontSize: 14,
  },
  chatsContainer: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    marginTop: 12,
    fontSize: 14,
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
  minimizedBar: {
    position: 'absolute',
    zIndex: 1000,
  },
  leftMinimizedBar: {
    left: 0,
    top: '50%',
    transform: [{ translateY: -20 }],
  },
  minimizedSquare: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
});

export default ToolSuitePanel;
