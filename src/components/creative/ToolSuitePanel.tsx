/**
 * Tool Suite Panel
 * Right bar with 3x7 grid of tools from OAuth providers
 * Can expand/reduce grid, color code slots, edit emoji/symbols
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { Loadout, ToolSlot } from '../../services/CreativeLoadoutService';

interface ToolSuitePanelProps {
  loadout: Loadout | null;
  connectedOAuth: string[];
  onToolSelect: (tool: ToolSlot) => void;
}

const ToolSuitePanel: React.FC<ToolSuitePanelProps> = ({ loadout, connectedOAuth, onToolSelect }) => {
  const { theme } = useTheme();

  const gridSize = loadout?.gridSize || { rows: 3, cols: 7 };
  const tools = loadout?.tools || [];

  // Create grid
  const grid: (ToolSlot | null)[][] = [];
  for (let row = 0; row < gridSize.rows; row++) {
    grid[row] = [];
    for (let col = 0; col < gridSize.cols; col++) {
      const tool = tools.find(t => t.position.row === row && t.position.col === col);
      grid[row][col] = tool || null;
    }
  }

  return (
    <View style={[styles.panel, { backgroundColor: theme.colors.surface, borderLeftColor: theme.colors.border }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Tool Suite</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          {gridSize.rows}x{gridSize.cols}
        </Text>
      </View>

      <ScrollView style={styles.gridContainer}>
        <View style={styles.grid}>
          {grid.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.gridRow}>
              {row.map((tool, colIndex) => (
                <TouchableOpacity
                  key={`${rowIndex}-${colIndex}`}
                  style={[
                    styles.toolSlot,
                    {
                      backgroundColor: tool?.color || theme.colors.background,
                      borderColor: tool ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                  onPress={() => tool && onToolSelect(tool)}
                >
                  {tool ? (
                    <>
                      {tool.emoji ? (
                        <Text style={styles.toolEmoji}>{tool.emoji}</Text>
                      ) : tool.symbol ? (
                        <Text style={styles.toolSymbol}>{tool.symbol}</Text>
                      ) : (
                        <Ionicons
                          name="cube"
                          size={20}
                          color={tool.oauthProvider ? theme.colors.primary : theme.colors.text}
                        />
                      )}
                      <Text style={[styles.toolName, { color: theme.colors.text }]} numberOfLines={1}>
                        {tool.toolName}
                      </Text>
                    </>
                  ) : (
                    <Ionicons name="add" size={16} color={theme.colors.textSecondary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Page arrows at bottom corners */}
      <View style={styles.pageArrows}>
        <TouchableOpacity style={styles.pageArrow}>
          <Ionicons name="chevron-back" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.pageArrow}>
          <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  panel: {
    width: 250,
    borderLeftWidth: 1,
  },
  header: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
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
  },
  toolSlot: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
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
    fontSize: 9,
    marginTop: 2,
    textAlign: 'center',
  },
  pageArrows: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  pageArrow: {
    padding: 4,
  },
});

export default ToolSuitePanel;


