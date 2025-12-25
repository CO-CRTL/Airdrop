/**
 * Hotbar Component
 * Always visible bar with Back/Forward actions and popular tools
 * Can share tools with Right Bar
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { ToolSlot } from '../../services/CreativeLoadoutService';

interface HotbarProps {
  tools: ToolSlot[];
  connectedOAuth: string[];
  onBack: () => void;
  onForward: () => void;
  onClose?: () => void; // Add this
}

const Hotbar: React.FC<HotbarProps> = ({ tools, connectedOAuth, onBack, onForward, onClose }) => {
  const { theme } = useTheme();

  // Order tools by popularity (OAuth first)
  const orderedTools = [...tools].sort((a, b) => {
    const aIsOAuth = a.oauthProvider ? 1 : 0;
    const bIsOAuth = b.oauthProvider ? 1 : 0;
    return bIsOAuth - aIsOAuth;
  });

  return (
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

      {/* Tools (ordered by popularity) */}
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

      {/* Close Button */}
      {onClose && (
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
        >
          <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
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
  closeButton: {
    padding: 8,
    marginLeft: 8,
  },
});

export default Hotbar;


