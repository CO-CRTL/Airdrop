/**
 * Decentralization Compass Component
 * Visual indicator of decentralization level based on EDI score
 * Used on wallet, business, and country cards
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { EDIScore } from '../../services/EdinburghDecentralisationIndexService';

interface DecentralizationCompassProps {
  edi: EDIScore;
  size?: 'small' | 'medium' | 'large';
  showScore?: boolean;
}

const DecentralizationCompass: React.FC<DecentralizationCompassProps> = ({ 
  edi, 
  size = 'medium',
  showScore = true
}) => {
  // Convert EDI score to angle (0-360 degrees)
  // Higher score = more decentralized = points more "north"
  const angle = (edi.score / 100) * 360;
  
  // Normalize angle so 0 is north, 90 is east, etc.
  const normalizedAngle = angle - 90; // Rotate so 0 is at top

  const getLevelColor = (level: EDIScore['level']) => {
    switch (level) {
      case 'high':
        return '#10B981'; // Green
      case 'medium':
        return '#F59E0B'; // Amber
      case 'low':
        return '#EF4444'; // Red
    }
  };

  const sizeStyles = {
    small: { width: 32, height: 32, fontSize: 8 },
    medium: { width: 48, height: 48, fontSize: 10 },
    large: { width: 64, height: 64, fontSize: 12 }
  };

  const currentSize = sizeStyles[size];
  const color = getLevelColor(edi.level);

  return (
    <View style={[styles.container, { width: currentSize.width, height: currentSize.height }]}>
      {/* Compass ring */}
      <View style={[styles.compassRing, { borderColor: color }]}>
        {/* Cardinal directions */}
        <View style={[styles.directionMarker, styles.north]}>
          <Text style={[styles.directionText, { fontSize: currentSize.fontSize * 0.6 }]}>N</Text>
        </View>
        <View style={[styles.directionMarker, styles.east]}>
          <Text style={[styles.directionText, { fontSize: currentSize.fontSize * 0.6 }]}>E</Text>
        </View>
        <View style={[styles.directionMarker, styles.south]}>
          <Text style={[styles.directionText, { fontSize: currentSize.fontSize * 0.6 }]}>S</Text>
        </View>
        <View style={[styles.directionMarker, styles.west]}>
          <Text style={[styles.directionText, { fontSize: currentSize.fontSize * 0.6 }]}>W</Text>
        </View>

        {/* Compass needle pointing based on EDI score */}
        <View 
          style={[
            styles.needle,
            { 
              transform: [{ rotate: `${normalizedAngle}deg` }],
              borderBottomColor: color
            }
          ]}
        />
        
        {/* Center dot */}
        <View style={[styles.centerDot, { backgroundColor: color }]} />
      </View>

      {/* Score display (optional) */}
      {showScore && (
        <View style={styles.scoreContainer}>
          <Text style={[styles.scoreText, { fontSize: currentSize.fontSize, color }]}>
            {edi.score}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  compassRing: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    borderWidth: 2,
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  directionMarker: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  north: {
    top: 2,
    left: '50%',
    transform: [{ translateX: -6 }],
  },
  east: {
    right: 2,
    top: '50%',
    transform: [{ translateY: -6 }],
  },
  south: {
    bottom: 2,
    left: '50%',
    transform: [{ translateX: -6 }],
  },
  west: {
    left: 2,
    top: '50%',
    transform: [{ translateY: -6 }],
  },
  directionText: {
    fontWeight: '700',
    color: '#6B7280',
  },
  needle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 0,
    height: 0,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderBottomWidth: 20,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    transformOrigin: 'center',
    transform: [{ translateX: -3 }, { translateY: -20 }],
  },
  centerDot: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 6,
    height: 6,
    borderRadius: 3,
    transform: [{ translateX: -3 }, { translateY: -3 }],
  },
  scoreContainer: {
    position: 'absolute',
    bottom: -16,
    left: '50%',
    transform: [{ translateX: -12 }],
  },
  scoreText: {
    fontWeight: '700',
    textAlign: 'center',
  },
});

export default DecentralizationCompass;


