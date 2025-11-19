/**
 * Custom Widget Taskbar Icon Component
 * Shows Folder/Individual icon on task bar
 * Disappears when you leave unless you save
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { CustomWidgetPageIcon } from '../../services/CustomWidgetDangerZoneService';

interface CustomWidgetTaskbarIconProps {
  pageIcon: CustomWidgetPageIcon;
  onPress: () => void;
  onRemove?: () => void;
}

const CustomWidgetTaskbarIcon: React.FC<CustomWidgetTaskbarIconProps> = ({
  pageIcon,
  onPress,
  onRemove,
}) => {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      onLongPress={onRemove}
    >
      <View style={[styles.iconContainer, { backgroundColor: pageIcon.color || theme.colors.primary }]}>
        <Ionicons
          name={pageIcon.iconType === 'folder' ? 'folder' : 'document'}
          size={20}
          color="#fff"
        />
      </View>
      <Text style={[styles.label, { color: theme.colors.text }]} numberOfLines={1}>
        {pageIcon.label}
      </Text>
      {!pageIcon.saved && (
        <View style={styles.unsavedIndicator}>
          <Ionicons name="close-circle" size={12} color="#EF4444" />
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 8,
    minWidth: 60,
    position: 'relative',
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  label: {
    fontSize: 10,
    textAlign: 'center',
    maxWidth: 60,
  },
  unsavedIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
});

export default CustomWidgetTaskbarIcon;

