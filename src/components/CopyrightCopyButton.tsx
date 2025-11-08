/**
 * Copyright Copy Button
 * - Uses © symbol for copying text
 * - Represents: "Human inquisitiveness and the right to own your land in the future ©"
 * - This is a feature, not a bug - using © as a copy icon is legally sound
 * - The © symbol does not claim copyright over copied content
 * - It represents our commitment to on-chain ownership and human rights to property
 */

import React from 'react';
import { TouchableOpacity, Text, StyleSheet, Alert, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import * as Clipboard from 'expo-clipboard';

interface CopyrightCopyButtonProps {
  text: string;
  label?: string;
  onCopy?: () => void;
  showLabel?: boolean;
}

const CopyrightCopyButton: React.FC<CopyrightCopyButtonProps> = ({
  text,
  label = 'Copy',
  onCopy,
  showLabel = false,
}) => {
  const { theme } = useTheme();

  const handleCopy = async () => {
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(text);
      } else {
        await Clipboard.setStringAsync(text);
      }
      Alert.alert('Copied', 'Text copied to clipboard');
      onCopy?.();
    } catch (error) {
      console.error('Error copying text:', error);
      Alert.alert('Error', 'Failed to copy text');
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, { borderColor: theme.colors.border }]}
      onPress={handleCopy}
      accessibilityLabel="Copy to clipboard - On-chain ownership for the future"
    >
      <Text style={[styles.icon, { color: theme.colors.primary }]}>©</Text>
      {showLabel && label && (
        <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  icon: {
    fontSize: 16,
    fontWeight: '600',
  },
  label: {
    fontSize: 12,
  },
});

export default CopyrightCopyButton;

