/**
 * Medal Badge Component
 * Displays transaction medal with polygon shape and color based on volume
 */

import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '../../services/BadgesService';
import DonationMedalService, { TransactionMedal } from '../../services/DonationMedalService';
import { useTheme } from '@react-navigation/native';
import MedalTooltip from './MedalTooltip';

interface MedalBadgeProps {
  badge: Badge;
  size?: number;
  showLabel?: boolean;
  medal?: TransactionMedal; // Optional: pass medal data for tooltip
}

const MedalBadge: React.FC<MedalBadgeProps> = ({ 
  badge, 
  size = 32,
  showLabel = false,
  medal 
}) => {
  const theme = useTheme();
  const medalService = DonationMedalService;
  const [hovering, setHovering] = React.useState(false);

  if (!badge.meta?.medalShape || badge.meta.medalShape === 'none') {
    return null;
  }

  const shape = badge.meta.medalShape;
  const color = badge.meta.medalColor || 'outline';
  const isDarkMode = theme.dark;
  const colorHex = medalService.getColorHex(color, isDarkMode);
  const iconName = medalService.getShapeIconName(shape);

  // For outline, use stroke only
  const isOutline = color === 'outline';
  const fillColor = isOutline ? 'transparent' : colorHex;
  const strokeColor = isOutline ? theme.colors.text : colorHex;

  return (
    <View style={styles.container}>
      <View
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <View 
          style={[
            styles.medalContainer,
            { 
              width: size, 
              height: size,
              borderColor: strokeColor,
              borderWidth: isOutline ? 2 : 0,
              backgroundColor: fillColor,
            }
          ]}
        >
          <Ionicons 
            name={iconName as any} 
            size={size * 0.6} 
            color={isOutline ? strokeColor : '#FFFFFF'} 
          />
          
          {/* Special indicator for MAX Decentralization */}
          {badge.meta.isMaxDecentralization && (
            <View style={styles.maxIndicator}>
              <Text style={styles.maxText}>MAX</Text>
            </View>
          )}
        </View>

        {/* Tooltip on hover */}
        {hovering && medal && (
          <MedalTooltip medal={medal} visible={hovering} />
        )}
      </View>
      
      {showLabel && badge.meta.title && (
        <Text style={[styles.label, { color: theme.colors.text }]}>
          {badge.meta.title}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalContainer: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  maxIndicator: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#FFD700',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#FFA500',
  },
  maxText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#000',
  },
  label: {
    fontSize: 10,
    marginTop: 4,
    textAlign: 'center',
  },
});

export default MedalBadge;

