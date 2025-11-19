/**
 * EDI Shape Visual Component
 * 9-color star visualization: Outline, Purple, Indigo, Blue, Green, Yellow, Orange, Red, Gold, Diamond
 * Hover each corner to see Chain breakdown, hover on color to see Wallet breakdown
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TrueEDIScore, EDIColor } from '../../services/EdinburghDecentralisationIndexService';

interface EDIShapeVisualProps {
  trueEDI: TrueEDIScore;
  size?: number;
  onQuadrantHover?: (component: string, breakdown: any) => void;
  onColorHover?: (component: string, walletBreakdown: any) => void;
}

const EDIShapeVisual: React.FC<EDIShapeVisualProps> = ({
  trueEDI,
  size = 200,
  onQuadrantHover,
  onColorHover,
}) => {
  const [hoveredQuadrant, setHoveredQuadrant] = useState<string | null>(null);
  const [hoveredColor, setHoveredColor] = useState<string | null>(null);

  const getColorValue = (color: EDIColor): string => {
    switch (color) {
      case 'outline': return '#E5E7EB'; // Gray outline
      case 'purple': return '#9333EA'; // Purple
      case 'indigo': return '#4F46E5'; // Indigo
      case 'blue': return '#2563EB'; // Blue
      case 'green': return '#10B981'; // Green
      case 'yellow': return '#F59E0B'; // Yellow
      case 'orange': return '#F97316'; // Orange
      case 'red': return '#EF4444'; // Red
      case 'gold': return '#FCD34D'; // Gold
      case 'diamond': return '#67E8F9'; // Baby blue (Diamond)
      default: return '#E5E7EB';
    }
  };

  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size * 0.4;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View style={styles.shapeContainer}>
        {/* Center circle showing TRUE EDI score */}
        <View style={[styles.centerCircle, { width: size * 0.3, height: size * 0.3 }]}>
          <Text style={styles.centerScore}>{Math.round(trueEDI.trueEDI)}</Text>
          <Text style={styles.centerLabel}>TRUE EDI</Text>
        </View>

        {/* Star quadrants */}
        {trueEDI.ediShape.quadrants.map((quadrant, index) => {
          const angle = (index * 2 * Math.PI) / 5 - Math.PI / 2;
          const x = centerX + radius * Math.cos(angle);
          const y = centerY + radius * Math.sin(angle);
          const isHovered = hoveredQuadrant === quadrant.component || hoveredColor === quadrant.component;

          return (
            <TouchableOpacity
              key={quadrant.component}
              style={[
                styles.quadrant,
                {
                  left: x - 20,
                  top: y - 20,
                  backgroundColor: getColorValue(quadrant.color),
                  opacity: isHovered ? 1 : 0.8,
                  transform: [{ scale: isHovered ? 1.2 : 1 }],
                },
              ]}
              onPressIn={() => {
                setHoveredQuadrant(quadrant.component);
                onQuadrantHover?.(quadrant.component, trueEDI.chainsBreakdown);
              }}
              onPressOut={() => {
                setHoveredQuadrant(null);
              }}
              onLongPress={() => {
                setHoveredColor(quadrant.component);
                onColorHover?.(quadrant.component, trueEDI.walletBreakdown);
              }}
            >
              <Text style={styles.quadrantScore}>{Math.round(quadrant.score)}</Text>
              <Text style={styles.quadrantLabel}>
                {quadrant.component.charAt(0).toUpperCase()}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* Connecting lines (star shape) */}
        {trueEDI.ediShape.quadrants.map((quadrant, index) => {
          const angle = (index * 2 * Math.PI) / 5 - Math.PI / 2;
          const x = centerX + radius * Math.cos(angle);
          const y = centerY + radius * Math.sin(angle);
          const nextIndex = (index + 1) % 5;
          const nextAngle = (nextIndex * 2 * Math.PI) / 5 - Math.PI / 2;
          const nextX = centerX + radius * Math.cos(nextAngle);
          const nextY = centerY + radius * Math.sin(nextAngle);

          return (
            <View
              key={`line-${index}`}
              style={[
                styles.starLine,
                {
                  left: centerX,
                  top: centerY,
                  width: Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2)),
                  transform: [{ rotate: `${angle}rad` }],
                },
              ]}
            />
          );
        })}
      </View>

      {/* Hover tooltip */}
      {hoveredQuadrant && (
        <View style={styles.tooltip}>
          <Text style={styles.tooltipTitle}>Chain Breakdown: {hoveredQuadrant}</Text>
          <Text style={styles.tooltipText}>
            {trueEDI.chainsBreakdown[hoveredQuadrant as keyof typeof trueEDI.chainsBreakdown]?.toFixed(1)}%
          </Text>
        </View>
      )}

      {hoveredColor && (
        <View style={styles.tooltip}>
          <Text style={styles.tooltipTitle}>Wallet Breakdown: {hoveredColor}</Text>
          <Text style={styles.tooltipText}>
            {trueEDI.walletBreakdown[hoveredColor as keyof typeof trueEDI.walletBreakdown]?.toFixed(1)}%
          </Text>
        </View>
      )}

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>EDI Colors:</Text>
        <View style={styles.legendRow}>
          {(['outline', 'purple', 'indigo', 'blue', 'green', 'yellow', 'orange', 'red', 'gold', 'diamond'] as EDIColor[]).map((color) => (
            <View key={color} style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: getColorValue(color) }]} />
              <Text style={styles.legendText}>{color}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  shapeContainer: {
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  centerCircle: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -60,
    marginTop: -60,
    borderRadius: 60,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  centerScore: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  centerLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 2,
  },
  quadrant: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    zIndex: 5,
  },
  quadrantScore: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quadrantLabel: {
    fontSize: 8,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  starLine: {
    position: 'absolute',
    height: 2,
    backgroundColor: '#D1D5DB',
    opacity: 0.3,
    zIndex: 1,
  },
  tooltip: {
    position: 'absolute',
    bottom: -40,
    backgroundColor: '#111827',
    padding: 8,
    borderRadius: 6,
    minWidth: 150,
  },
  tooltipTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  tooltipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#67E8F9',
    marginTop: 2,
  },
  legend: {
    marginTop: 20,
    width: '100%',
  },
  legendTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  legendText: {
    fontSize: 10,
    color: '#6B7280',
  },
});

export default EDIShapeVisual;

