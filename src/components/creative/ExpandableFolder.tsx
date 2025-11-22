/**
 * Expandable Folder Component
 * Displays folders that expand from 1x7 → 7x7 → pages
 * Shows status indicators (green/orange/red/gray flashing)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { FolderItem, FolderStatus } from '../../services/FolderManagementService';
import PromptIconGeneratorService from '../../services/PromptIconGenerator';

interface ExpandableFolderProps {
  folder: FolderItem;
  onItemSelect?: (item: FolderItem) => void;
  onFolderExpand?: (folderId: string) => void;
  maxRows?: number; // Max rows before converting to pages (default: 7)
  maxCols?: number; // Max columns (default: 7)
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SLOT_SIZE = (SCREEN_WIDTH - 32) / 7; // 7 columns
const MAX_ROWS = 7;
const MAX_COLS = 7;

const ExpandableFolder: React.FC<ExpandableFolderProps> = ({
  folder,
  onItemSelect,
  onFolderExpand,
  maxRows = MAX_ROWS,
  maxCols = MAX_COLS,
}) => {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [iconData, setIconData] = useState<{ icon: string; emoji: string; color: string } | null>(null);
  const flashAnimation = useRef(new Animated.Value(1)).current;
  const expandAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Generate icon for folder if it's a prompt-based folder
    if (folder.metadata?.promptText) {
      PromptIconGeneratorService.getInstance().generateIcon(folder.metadata.promptText).then((result) => {
        if (result.success) {
          setIconData({
            icon: result.icon || 'folder',
            emoji: result.emoji || '📁',
            color: result.color || theme.colors.primary,
          });
        }
      });
    }

    // Animate flashing for processing status
    if (folder.status === 'processing') {
      const flash = Animated.loop(
        Animated.sequence([
          Animated.timing(flashAnimation, {
            toValue: 0.3,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnimation, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      flash.start();
      return () => flash.stop();
    }
  }, [folder.status, folder.metadata?.promptText]);

  useEffect(() => {
    // Animate expansion
    Animated.timing(expandAnimation, {
      toValue: expanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [expanded]);

  const handleToggleExpand = () => {
    setExpanded(!expanded);
    onFolderExpand?.(folder.id);
  };

  const getStatusColor = (status: FolderStatus): string => {
    switch (status) {
      case 'done':
        return '#10B981'; // Green
      case 'warning':
        return '#F59E0B'; // Orange
      case 'error':
        return '#EF4444'; // Red
      case 'processing':
        return '#6B7280'; // Gray (flashing)
      case 'pending':
        return '#9CA3AF'; // Light gray
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusIcon = (status: FolderStatus): string => {
    switch (status) {
      case 'done':
        return 'checkmark-circle';
      case 'warning':
        return 'warning';
      case 'error':
        return 'close-circle';
      case 'processing':
        return 'sync';
      case 'pending':
        return 'time';
      default:
        return 'folder';
    }
  };

  const items = folder.children || [];
  const totalItems = items.length;
  const itemsPerPage = maxCols * maxRows; // 7x7 = 49 items per page
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const showAsPages = totalItems > itemsPerPage;

  // Get items for current view
  const getVisibleItems = (): FolderItem[] => {
    if (!expanded) return [];
    if (showAsPages) {
      const start = currentPage * itemsPerPage;
      return items.slice(start, start + itemsPerPage);
    }
    // Show all items in grid (up to 7x7)
    return items;
  };

  const visibleItems = getVisibleItems();
  const rows = Math.ceil(visibleItems.length / maxCols);

  return (
    <View style={styles.container}>
      {/* Folder Header */}
      <TouchableOpacity
        style={[styles.folderHeader, { backgroundColor: theme.colors.surface }]}
        onPress={handleToggleExpand}
      >
        <View style={styles.folderHeaderLeft}>
          {/* Status Indicator */}
          <Animated.View
            style={[
              styles.statusIndicator,
              {
                backgroundColor: getStatusColor(folder.status),
                opacity: folder.status === 'processing' ? flashAnimation : 1,
              },
            ]}
          >
            <Ionicons
              name={getStatusIcon(folder.status)}
              size={16}
              color="#fff"
            />
          </Animated.View>

          {/* Folder Icon */}
          {iconData ? (
            <View style={[styles.iconContainer, { backgroundColor: iconData.color + '20' }]}>
              <Text style={styles.emojiIcon}>{iconData.emoji}</Text>
            </View>
          ) : (
            <Ionicons
              name="folder"
              size={24}
              color={theme.colors.primary}
            />
          )}

          {/* Folder Name */}
          <View style={styles.folderInfo}>
            <Text style={[styles.folderName, { color: theme.colors.text }]} numberOfLines={1}>
              {folder.name}
            </Text>
            {folder.model && (
              <Text style={[styles.folderMeta, { color: theme.colors.textSecondary }]}>
                {folder.model} • {totalItems} items
              </Text>
            )}
          </View>
        </View>

        {/* Expand/Collapse Icon */}
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.colors.textSecondary}
        />
      </TouchableOpacity>

      {/* Expanded Content */}
      {expanded && (
        <Animated.View
          style={[
            styles.expandedContent,
            {
              maxHeight: expandAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [0, rows * SLOT_SIZE + 40], // Height based on rows
              }),
              opacity: expandAnimation,
            },
          ]}
        >
          <ScrollView
            style={styles.itemsGrid}
            contentContainerStyle={styles.itemsGridContent}
            showsVerticalScrollIndicator={false}
          >
            {visibleItems.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.itemSlot,
                  {
                    width: SLOT_SIZE - 8,
                    height: SLOT_SIZE - 8,
                    backgroundColor: theme.colors.background,
                  },
                ]}
                onPress={() => onItemSelect?.(item)}
              >
                {/* Item Status Indicator */}
                <View
                  style={[
                    styles.itemStatusDot,
                    { backgroundColor: getStatusColor(item.status) },
                  ]}
                />

                {/* Item Icon */}
                {item.icon ? (
                  <Ionicons
                    name={item.icon as any}
                    size={32}
                    color={theme.colors.primary}
                  />
                ) : (
                  <Ionicons
                    name={item.type === 'folder' ? 'folder' : 'document'}
                    size={32}
                    color={theme.colors.textSecondary}
                  />
                )}

                {/* Item Name */}
                <Text
                  style={[styles.itemName, { color: theme.colors.text }]}
                  numberOfLines={2}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Page Navigation (if showing as pages) */}
          {showAsPages && (
            <View style={styles.pageNavigation}>
              <TouchableOpacity
                style={[styles.pageButton, { backgroundColor: theme.colors.surface }]}
                onPress={() => setCurrentPage(Math.max(0, currentPage - 1))}
                disabled={currentPage === 0}
              >
                <Ionicons
                  name="chevron-back"
                  size={20}
                  color={currentPage === 0 ? theme.colors.textSecondary : theme.colors.primary}
                />
              </TouchableOpacity>

              <Text style={[styles.pageInfo, { color: theme.colors.text }]}>
                Page {currentPage + 1} of {totalPages}
              </Text>

              <TouchableOpacity
                style={[styles.pageButton, { backgroundColor: theme.colors.surface }]}
                onPress={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                disabled={currentPage >= totalPages - 1}
              >
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={currentPage >= totalPages - 1 ? theme.colors.textSecondary : theme.colors.primary}
                />
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  folderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  folderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  statusIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emojiIcon: {
    fontSize: 24,
  },
  folderInfo: {
    flex: 1,
  },
  folderName: {
    fontSize: 14,
    fontWeight: '600',
  },
  folderMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  expandedContent: {
    overflow: 'hidden',
    marginTop: 4,
  },
  itemsGrid: {
    maxHeight: MAX_ROWS * SLOT_SIZE,
  },
  itemsGridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 8,
  },
  itemSlot: {
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  itemStatusDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  itemName: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 4,
  },
  pageNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 8,
  },
  pageButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageInfo: {
    fontSize: 12,
  },
});

export default ExpandableFolder;

