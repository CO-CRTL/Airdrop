/**
 * Symbol GIF Button Component
 * 
 * Add symbols next to GIFs in chat box
 * Symbol changes each time in "Notch style" load ups to advertise when switching screens
 * Symbols (not emojis) - big in gaming spheres
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import SymbolService from '../../services/SymbolService';

interface SymbolGIFButtonProps {
  onPress: () => void;
  onScreenSwitch?: () => void; // Called when screen switches to rotate symbol
}

const SymbolGIFButton: React.FC<SymbolGIFButtonProps> = ({
  onPress,
  onScreenSwitch,
}) => {
  const { theme } = useTheme();
  const symbolService = SymbolService.getInstance();
  const [currentSymbol, setCurrentSymbol] = useState(symbolService.getCurrentSymbol());

  // Rotate symbol on screen switch (Notch style)
  useEffect(() => {
    if (onScreenSwitch) {
      const rotatedSymbol = symbolService.rotateSymbol();
      setCurrentSymbol(rotatedSymbol);
    }
  }, [onScreenSwitch]);

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
    >
      <View style={styles.content}>
        {/* Symbol (changes on screen switch) */}
        <Text style={styles.symbol}>{currentSymbol.symbol}</Text>
        {/* GIF Icon */}
        <Ionicons name="images" size={20} color={theme.colors.primary} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  symbol: {
    fontSize: 18,
    fontWeight: '600',
  },
});

export default SymbolGIFButton;


