/**
 * FearGreedBadge - Displays fear & greed index as a visual badge
 * 
 * Features:
 * - Color-coded by score (red=fear, green=greed)
 * - Small and large variants
 * - Speed-dial style icon
 * - Responsive to theme
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { FearGreedValue } from '../../services/FearGreedIndexService';

interface FearGreedBadgeProps {
  value: FearGreedValue;
  size?: 'small' | 'large';
}

const FearGreedBadge: React.FC<FearGreedBadgeProps> = ({ value, size = 'small' }) => {
  // Color mapping based on score ranges
  const getColor = (score: number): string => {
    if (score < 25) return '#EF4444';      // Extreme Fear - Red
    if (score < 45) return '#F97316';      // Fear - Orange
    if (score < 55) return '#9CA3AF';      // Neutral - Gray
    if (score < 75) return '#10B981';      // Greed - Green
    return '#22C55E';                      // Extreme Greed - Bright Green
  };

  const color = getColor(value.score);
  const iconSize = size === 'large' ? 16 : 12;
  const fontSize = size === 'large' ? 12 : 11;

  return (
    <View
      style={[
        styles.container,
        size === 'large' && styles.containerLarge,
        {
          backgroundColor: `${color}22`, // 22 = ~13% opacity
          borderColor: color,
        },
      ]}
    >
      <Ionicons name="speedometer-outline" size={iconSize} color={color} />
      <Text style={[styles.score, { color, fontSize }]}>{value.score}</Text>
      {size === 'large' && (
        <Text style={[styles.label, { color }]} numberOfLines={1}>
          {value.label}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  containerLarge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  score: {
    fontWeight: '700',
    marginLeft: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 4,
    maxWidth: 100,
  },
});

export default FearGreedBadge;



