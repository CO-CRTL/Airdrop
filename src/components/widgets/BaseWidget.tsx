import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { Widget, WidgetType } from '../../types/customPages';

interface BaseWidgetProps {
  widget: Widget;
  onPress?: () => void;
  onLongPress?: () => void;
  onRemove?: () => void;
  isEditing?: boolean;
  children?: React.ReactNode;
}

const BaseWidget: React.FC<BaseWidgetProps> = ({
  widget,
  onPress,
  onLongPress,
  onRemove,
  isEditing = false,
  children,
}) => {
  const { theme } = useTheme();
  const gridSize = 50; // Base grid unit size

  const widgetStyle = {
    width: widget.position.width * gridSize,
    height: widget.position.height * gridSize,
    backgroundColor: widget.style.backgroundColor || theme.colors.surface,
    borderColor: widget.style.borderColor || theme.colors.border,
    borderRadius: widget.style.borderRadius || 12,
    opacity: widget.style.opacity ?? 1,
  };

  if (!widget.visible) return null;

  return (
    <TouchableOpacity
      style={[styles.container, widgetStyle]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.8}
    >
      {/* Widget content */}
      <View style={styles.content}>{children}</View>

      {/* Edit mode controls */}
      {isEditing && (
        <>
          <TouchableOpacity
            style={[styles.removeButton, { backgroundColor: theme.colors.error }]}
            onPress={onRemove}
          >
            <Ionicons name="close" size={16} color={theme.colors.background} />
          </TouchableOpacity>
          <View style={styles.resizeHandle} />
        </>
      )}

      {/* Widget title */}
      {widget.title && (
        <Text
          style={[
            styles.title,
            {
              color: widget.style.textColor || theme.colors.text,
              fontSize: widget.style.fontSize || 12,
            },
          ]}
        >
          {widget.title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    padding: 8,
  },
  title: {
    fontWeight: '600',
    marginBottom: 4,
  },
  removeButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  resizeHandle: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderTopLeftRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
});

export default BaseWidget;

