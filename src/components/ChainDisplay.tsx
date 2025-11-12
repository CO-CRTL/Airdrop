/**
 * Chain Display Component
 * 
 * ADA+IAG (Default), ERG, ADA
 * ADA+IAG with ADA logo on top and IAG behind
 * As more layers stack, display like this
 * Hover to see chain name
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export type ChainType = 'ada+iag' | 'erg' | 'ada' | 'iagon' | 'filecoin' | 'custom';

export interface ChainLayer {
  chain: ChainType;
  name: string;
  logo: string;
  order: number; // Display order (0 = top, higher = behind)
}

interface ChainDisplayProps {
  chains: ChainLayer[];
  defaultChain?: ChainType;
  onChainPress?: (chain: ChainType) => void;
  showTooltip?: boolean;
}

const ChainDisplay: React.FC<ChainDisplayProps> = ({
  chains,
  defaultChain = 'ada+iag',
  onChainPress,
  showTooltip = true,
}) => {
  const { theme } = useTheme();
  const [hoveredChain, setHoveredChain] = useState<ChainType | null>(null);

  // Sort chains by order (0 = top, higher = behind)
  const sortedChains = [...chains].sort((a, b) => a.order - b.order);

  const getChainIcon = (chain: ChainType): keyof typeof Ionicons.glyphMap => {
    switch (chain) {
      case 'ada':
      case 'ada+iag':
        return 'logo-bitcoin'; // Cardano logo
      case 'erg':
        return 'diamond';
      case 'iagon':
        return 'cloud';
      case 'filecoin':
        return 'server';
      default:
        return 'link';
    }
  };

  const getChainColor = (chain: ChainType): string => {
    switch (chain) {
      case 'ada':
      case 'ada+iag':
        return '#0033AD'; // Cardano blue
      case 'erg':
        return '#FF6B35'; // Ergo orange
      case 'iagon':
        return '#4A90E2'; // Iagon blue
      case 'filecoin':
        return '#0090FF'; // Filecoin blue
      default:
        return theme.colors.primary;
    }
  };

  const getChainName = (chain: ChainType): string => {
    switch (chain) {
      case 'ada+iag':
        return 'Cardano + Iagon';
      case 'ada':
        return 'Cardano';
      case 'erg':
        return 'Ergo';
      case 'iagon':
        return 'Iagon';
      case 'filecoin':
        return 'Filecoin';
      default:
        return 'Custom Chain';
    }
  };

  return (
    <View style={styles.container}>
      {sortedChains.map((layer, index) => {
        const isTop = index === 0;
        const isHovered = hoveredChain === layer.chain;
        
        return (
          <TouchableOpacity
            key={layer.chain}
            style={[
              styles.chainLayer,
              {
                zIndex: sortedChains.length - index, // Top layer has highest z-index
                backgroundColor: getChainColor(layer.chain),
                opacity: isTop ? 1 : 0.7, // Behind layers are more transparent
                transform: [
                  { translateX: index * 2 }, // Slight offset for layered effect
                  { translateY: index * 2 },
                  { scale: isTop ? 1 : 0.95 - (index * 0.05) }, // Behind layers are smaller
                ],
              },
              isHovered && styles.hovered,
            ]}
            onPress={() => onChainPress?.(layer.chain)}
            onPressIn={() => setHoveredChain(layer.chain)}
            onPressOut={() => setHoveredChain(null)}
          >
            <Ionicons 
              name={getChainIcon(layer.chain)} 
              size={isTop ? 24 : 20 - (index * 2)} 
              color="#FFFFFF" 
            />
            {showTooltip && isHovered && (
              <View style={styles.tooltip}>
                <Text style={styles.tooltipText}>{getChainName(layer.chain)}</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    width: 40,
    height: 40,
  },
  chainLayer: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  hovered: {
    transform: [{ scale: 1.1 }],
  },
  tooltip: {
    position: 'absolute',
    bottom: -30,
    left: '50%',
    transform: [{ translateX: -50 }],
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    zIndex: 1000,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
});

export default ChainDisplay;


