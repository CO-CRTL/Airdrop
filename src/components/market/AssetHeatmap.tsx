/**
 * AssetHeatmap - Per asset heatmap visualization
 * Shows multiple coins/assets with color-coded values
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { APIDataField } from '../../services/CoinMarketCustomizationService';

interface AssetData {
  coinId: string;
  coinSymbol: string;
  values: Record<APIDataField, number>;
}

interface AssetHeatmapProps {
  assets: AssetData[];
  field: APIDataField;
  colorScale?: 'linear' | 'logarithmic';
  minColor?: string;
  maxColor?: string;
  onAssetPress?: (coinId: string) => void;
}

const AssetHeatmap: React.FC<AssetHeatmapProps> = ({
  assets,
  field,
  colorScale = 'linear',
  minColor = '#10B981',
  maxColor = '#EF4444',
  onAssetPress,
}) => {
  // Calculate min and max values
  const values = assets.map((asset) => asset.values[field]).filter((v) => v != null);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const range = maxValue - minValue;

  // Convert hex to RGB
  const hexToRgb = (hex: string): [number, number, number] => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
      : [0, 0, 0];
  };

  // Interpolate between two colors
  const interpolateColor = (value: number, min: number, max: number): string => {
    if (range === 0) return minColor;

    let normalized: number;
    if (colorScale === 'logarithmic') {
      normalized = Math.log(value - min + 1) / Math.log(max - min + 1);
    } else {
      normalized = (value - min) / range;
    }

    const [r1, g1, b1] = hexToRgb(minColor);
    const [r2, g2, b2] = hexToRgb(maxColor);

    const r = Math.round(r1 + (r2 - r1) * normalized);
    const g = Math.round(g1 + (g2 - g1) * normalized);
    const b = Math.round(b1 + (b2 - b1) * normalized);

    return `rgb(${r}, ${g}, ${b})`;
  };

  // Format value for display
  const formatValue = (value: number): string => {
    if (field.includes('price') || field.includes('market_cap') || field.includes('volume')) {
      if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
      if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
      if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
      return `$${value.toFixed(2)}`;
    }
    if (field.includes('change') || field.includes('percent')) {
      return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
    }
    return value.toLocaleString();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Asset Heatmap - {field.replace('_', ' ').toUpperCase()}</Text>
        <View style={styles.legend}>
          <View style={[styles.legendItem, { backgroundColor: minColor }]}>
            <Text style={styles.legendText}>Low</Text>
          </View>
          <View style={[styles.legendItem, { backgroundColor: maxColor }]}>
            <Text style={styles.legendText}>High</Text>
          </View>
        </View>
      </View>
      <View style={styles.grid}>
        {assets.map((asset) => {
          const value = asset.values[field];
          const color = interpolateColor(value, minValue, maxValue);
          const textColor = value > (minValue + maxValue) / 2 ? '#FFF' : '#000';

          return (
            <TouchableOpacity
              key={asset.coinId}
              style={[styles.cell, { backgroundColor: color }]}
              onPress={() => onAssetPress?.(asset.coinId)}
            >
              <Text style={[styles.cellSymbol, { color: textColor }]}>{asset.coinSymbol}</Text>
              <Text style={[styles.cellValue, { color: textColor }]}>{formatValue(value)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#1F2937',
  },
  legend: {
    flexDirection: 'row',
    gap: 12,
  },
  legendItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFF',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cell: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 8,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 100,
  },
  cellSymbol: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  cellValue: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default AssetHeatmap;

