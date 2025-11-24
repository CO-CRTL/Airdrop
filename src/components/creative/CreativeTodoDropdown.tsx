/**
 * Creative Todo Dropdown Component
 * Shows in header when chat/prompt isn't visible
 * Displays all OAuth connection todos and allows visualization of the process
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { useOAuthProviderManager } from '../../hooks/useOAuthProviderManager';
import { OAUTH_PROVIDERS, getProviderConfig } from '../../config/OAuthProviderConfig';
import RemindersService from '../../services/RemindersService';
import OAuthService from '../../services/OAuthService';

interface CreativeTodoDropdownProps {
  visible: boolean;
  onClose: () => void;
  chatVisible?: boolean;
  promptVisible?: boolean;
}

const CreativeTodoDropdown: React.FC<CreativeTodoDropdownProps> = ({
  visible,
  onClose,
  chatVisible = false,
  promptVisible = false,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { connectOAuth, providerSetup } = useOAuthProviderManager();
  const [todos, setTodos] = useState<any[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (visible && user?.userId) {
      loadTodos();
      loadConnectedProviders();
    }
  }, [visible, user?.userId, providerSetup]);

  const loadTodos = async () => {
    if (!user?.userId) return;

    try {
      const remindersService = RemindersService.getInstance();
      const allTodos = await remindersService.list(user.userId);
      // Filter for OAuth-related todos
      const oauthTodos = allTodos.filter(todo =>
        todo.title.toLowerCase().includes('oauth') ||
        todo.title.toLowerCase().includes('connect') ||
        OAUTH_PROVIDERS.some(p => todo.title.toLowerCase().includes(p.name.toLowerCase()))
      );
      setTodos(oauthTodos);
    } catch (error) {
      console.error('Error loading todos:', error);
    }
  };

  const loadConnectedProviders = async () => {
    if (!user?.userId) return;

    try {
      if (providerSetup?.oauthConnections && providerSetup.oauthConnections.length > 0) {
        setConnectedProviders(new Set(providerSetup.oauthConnections));
      } else {
        setConnectedProviders(new Set());
      }
    } catch (error) {
      console.error('Error loading connected providers:', error);
    }
  };

  const handleConnectProvider = async (providerId: string) => {
    if (!user?.userId) return;

    setLoading(providerId);
    try {
      const oauthService = OAuthService.getInstance();
      let result;

      // Try the hook's connectOAuth first
      if (connectOAuth) {
        result = await connectOAuth(providerId as any);
      } else {
        // Fallback to direct OAuthService methods
        const methodMap: Record<string, () => Promise<any>> = {
          google: () => oauthService.signInWithGoogle(),
          discord: () => oauthService.signInWithDiscord(),
          github: () => oauthService.signInWithGitHub(),
          microsoft: () => oauthService.signInWithMicrosoft(),
          // Add more as needed
        };

        const method = methodMap[providerId];
        if (method) {
          const oauthResult = await method();
          result = { success: oauthResult.success, error: oauthResult.error };
        } else {
          result = { success: false, error: `OAuth method not available for ${providerId}` };
        }
      }

      if (result.success) {
        await loadConnectedProviders();
        await loadTodos();
        // Auto-start building/generating after connection
        await triggerAutoBuild();
      }
    } catch (error) {
      console.error('Error connecting provider:', error);
    } finally {
      setLoading(null);
    }
  };

  const triggerAutoBuild = async () => {
    // This will trigger the creation process to start building/generating
    // The models will choose which free providers to use
    console.log('OAuth connected - triggering auto-build process');
    
    // Get available free providers
    const availableProviders = providerSetup?.oauthConnections || [];
    const freeProviders = availableProviders.filter(p => 
      ['google', 'github', 'discord', 'microsoft', 'apple'].includes(p)
    );
    
    if (freeProviders.length > 0) {
      // Models can choose from multiple free providers
      // This would trigger the actual creative board generation
      // The AI models will select which providers to use based on availability
      try {
        // TODO: Call CreativeAIService or ModelBuilderService to start generation
        // The service will intelligently choose which free providers to use
        console.log('Auto-building with available free providers:', freeProviders);
        
        // Create a notification todo about the build starting
        if (user?.userId) {
          const remindersService = RemindersService.getInstance();
          await remindersService.create(user.userId, {
            title: `🚀 Creative board generation started`,
            notes: `Using ${freeProviders.length} free OAuth provider(s): ${freeProviders.join(', ')}. Models are choosing optimal providers for your creative board.`,
          });
        }
      } catch (error) {
        console.error('Error triggering auto-build:', error);
      }
    }
  };

  const createOAuthTodos = async () => {
    if (!user?.userId) return;

    try {
      const remindersService = RemindersService.getInstance();
      const existingTodos = await remindersService.list(user.userId);
      const existingTitles = new Set(existingTodos.map(t => t.title.toLowerCase()));

      // Create todos for all OAuth providers that aren't connected
      for (const provider of OAUTH_PROVIDERS) {
        const isConnected = connectedProviders.has(provider.id);
        if (isConnected) continue;

        const todoTitle = `Connect ${provider.displayName} OAuth`;
        if (existingTitles.has(todoTitle.toLowerCase())) continue;

        await remindersService.create(user.userId, {
          title: todoTitle,
          notes: `${provider.description}. Required for Creative boards features.`,
        });
      }

      await loadTodos();
    } catch (error) {
      console.error('Error creating OAuth todos:', error);
    }
  };

  const getProviderFromTodo = (todo: any): string | null => {
    for (const provider of OAUTH_PROVIDERS) {
      if (todo.title.toLowerCase().includes(provider.name.toLowerCase()) ||
          todo.title.toLowerCase().includes(provider.displayName.toLowerCase())) {
        return provider.id;
      }
    }
    return null;
  };

  // Only show if chat and prompt aren't visible
  if (chatVisible || promptVisible || !visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View
          style={[styles.dropdown, { backgroundColor: theme.colors.surface }]}
          onStartShouldSetResponder={() => true}
        >
          <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
            <View style={styles.headerLeft}>
              <Ionicons name="checkmark-done-circle" size={24} color={theme.colors.primary} />
              <Text style={[styles.title, { color: theme.colors.text }]}>
                OAuth Connection Todos
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
              onPress={createOAuthTodos}
            >
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Add All OAuth Providers</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.todosList}>
            {todos.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-circle-outline" size={48} color={theme.colors.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  No OAuth connection todos
                </Text>
                <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
                  Tap "Add All OAuth Providers" to create todos for all available OAuth connections
                </Text>
              </View>
            ) : (
              todos.map((todo) => {
                const providerId = getProviderFromTodo(todo);
                const providerConfig = providerId ? getProviderConfig(providerId) : null;
                const isConnected = providerId ? connectedProviders.has(providerId) : false;
                const isLoading = loading === providerId;

                return (
                  <View
                    key={todo.id}
                    style={[
                      styles.todoItem,
                      {
                        backgroundColor: isConnected
                          ? theme.colors.primary + '10'
                          : theme.colors.background,
                        borderColor: isConnected ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                  >
                    <View style={styles.todoContent}>
                      <View style={styles.todoHeader}>
                        {providerConfig && (
                          <Ionicons
                            name={providerConfig.icon as any}
                            size={20}
                            color={isConnected ? theme.colors.primary : theme.colors.textSecondary}
                          />
                        )}
                        <Text
                          style={[
                            styles.todoTitle,
                            {
                              color: isConnected ? theme.colors.primary : theme.colors.text,
                              textDecorationLine: isConnected ? 'line-through' : 'none',
                            },
                          ]}
                        >
                          {todo.title}
                        </Text>
                        {isConnected && (
                          <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                        )}
                      </View>
                      {todo.notes && (
                        <Text style={[styles.todoNotes, { color: theme.colors.textSecondary }]}>
                          {todo.notes}
                        </Text>
                      )}
                    </View>
                    {providerId && !isConnected && (
                      <TouchableOpacity
                        style={[
                          styles.connectButton,
                          { backgroundColor: theme.colors.primary },
                        ]}
                        onPress={() => handleConnectProvider(providerId)}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <Ionicons name="hourglass" size={16} color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons name="link" size={16} color="#FFFFFF" />
                            <Text style={styles.connectButtonText}>Connect</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 100,
  },
  dropdown: {
    width: 400,
    maxHeight: '80%',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  actions: {
    padding: 16,
    paddingTop: 0,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  todosList: {
    maxHeight: 500,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  todoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 12,
  },
  todoContent: {
    flex: 1,
  },
  todoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  todoTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  todoNotes: {
    fontSize: 12,
    marginTop: 4,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 6,
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default CreativeTodoDropdown;

