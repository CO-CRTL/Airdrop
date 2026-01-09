/**
 * Unified Command Popup
 * Shows / commands with filtering, scroll, and keyboard navigation
 * Create command always in 4th slot
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import UnifiedCommandService, { PlatformCommand } from '../../services/UnifiedCommandService';

interface UnifiedCommandPopupProps {
  visible: boolean;
  query: string;
  userId: string;
  chatId?: string;
  onSelectCommand: (command: string) => void;
  onClose: () => void;
}

const UnifiedCommandPopup: React.FC<UnifiedCommandPopupProps> = ({
  visible,
  query,
  userId,
  chatId,
  onSelectCommand,
  onClose,
}) => {
  const { theme } = useTheme();
  const [commands, setCommands] = useState<PlatformCommand[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (visible && userId) {
      loadCommands();
    }
  }, [visible, query, userId, chatId]);

  useEffect(() => {
    // Scroll to selected item
    if (selectedIndex >= 0 && listRef.current) {
      listRef.current.scrollToIndex({ index: selectedIndex, animated: true });
    }
  }, [selectedIndex]);

  const loadCommands = async () => {
    try {
      // Load OAuth commands
      await UnifiedCommandService.loadOAuthCommands(userId);

      // Get filtered commands
      const filtered = UnifiedCommandService.getFilteredCommands(
        query,
        { userId, chatId },
        10
      );

      setCommands(filtered);
      setSelectedIndex(0);
    } catch (error) {
      console.error('Error loading commands:', error);
    }
  };

  const handleSelect = (command: PlatformCommand) => {
    onSelectCommand(command.command);
  };

  const renderCommand = ({ item, index }: { item: PlatformCommand; index: number }) => {
    const isSelected = index === selectedIndex;
    const isCreateCommand = item.command === 'create';

    return (
      <TouchableOpacity
        style={[
          styles.commandItem,
          isSelected && styles.commandItemSelected,
          isCreateCommand && styles.createCommandItem,
        ]}
        onPress={() => handleSelect(item)}
      >
        <View style={styles.commandContent}>
          <Text style={[styles.commandName, { color: theme.colors.text }]}>
            /{item.command}
          </Text>
          <Text style={[styles.commandDescription, { color: theme.colors.textSecondary }]}>
            {item.description}
          </Text>
          {item.estimatedOutput && (
            <Text style={[styles.estimatedOutput, { color: theme.colors.textSecondary }]}>
              → {item.estimatedOutput}
            </Text>
          )}
        </View>
        {item.source === 'oauth' && item.oauthProvider && (
          <View style={styles.oauthBadge}>
            <Text style={styles.oauthBadgeText}>{item.oauthProvider}</Text>
          </View>
        )}
        {isCreateCommand && (
          <Ionicons name="add-circle" size={20} color={theme.colors.primary} />
        )}
      </TouchableOpacity>
    );
  };

  if (!visible || commands.length === 0) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        ref={listRef}
        data={commands}
        renderItem={renderCommand}
        keyExtractor={(item) => item.command}
        style={styles.list}
        showsVerticalScrollIndicator={true}
        onScrollToIndexFailed={(info) => {
          // Handle scroll failure gracefully
          setTimeout(() => {
            listRef.current?.scrollToIndex({ index: info.index, animated: true });
          }, 100);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    maxHeight: 300,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    marginTop: 4,
  },
  list: {
    maxHeight: 300,
  },
  commandItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commandItemSelected: {
    backgroundColor: '#EFF6FF',
  },
  createCommandItem: {
    backgroundColor: '#F0FDF4',
    borderTopWidth: 2,
    borderTopColor: '#10B981',
  },
  commandContent: {
    flex: 1,
  },
  commandName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  commandDescription: {
    fontSize: 14,
    marginBottom: 2,
  },
  estimatedOutput: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  oauthBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  oauthBadgeText: {
    fontSize: 10,
    color: '#1E40AF',
    fontWeight: '600',
  },
});

export default UnifiedCommandPopup;












