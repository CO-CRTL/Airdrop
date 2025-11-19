/**
 * CustomPieChart - Customizable pie chart for coin data
 * Supports multiple API fields as slices
 */

import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import { APIDataField } from '../../services/CoinMarketCustomizationService';

interface PieChartData {
  field: APIDataField;
  value: number;
  color: string;
  label: string;
}

interface CustomPieChartProps {
  data: PieChartData[];
  showPercentages?: boolean;
  showLabels?: boolean;
  startAngle?: number;
  size?: number;
}

const CustomPieChart: React.FC<CustomPieChartProps> = ({
  data,
  showPercentages = true,
  showLabels = true,
  startAngle = 0,
  size = 200,
}) => {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 20;

  const total = data.reduce((sum, item) => sum + item.value, 0);

  const describeArc = (
    cx: number,
    cy: number,
    r: number,
    startAngle: number,
    endAngle: number
  ): string => {
    const start = {
      x: cx + r * Math.cos((startAngle * Math.PI) / 180),
      y: cy + r * Math.sin((startAngle * Math.PI) / 180),
    };
    const end = {
      x: cx + r * Math.cos((endAngle * Math.PI) / 180),
      y: cy + r * Math.sin((endAngle * Math.PI) / 180),
    };
    const large = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y} Z`;
  };

  let currentAngle = startAngle;
  const arcs = data.map((item, index) => {
    const percentage = (item.value / total) * 100;
    const angle = (percentage / 100) * 360;
    const start = currentAngle;
    const end = currentAngle + angle;
    currentAngle = end;

    const midAngle = (start + end) / 2;
    const labelRadius = radius * 0.7;
    const labelX = cx + labelRadius * Math.cos((midAngle * Math.PI) / 180);
    const labelY = cy + labelRadius * Math.sin((midAngle * Math.PI) / 180);

    return (
      <G key={index}>
        <Path
          d={describeArc(cx, cy, radius, start, end)}
          fill={item.color}
          stroke="#FFF"
          strokeWidth={2}
        />
        {showLabels && percentage > 5 && (
          <SvgText
            x={labelX}
            y={labelY}
            fontSize="12"
            fill="#FFF"
            textAnchor="middle"
            fontWeight="600"
          >
            {showPercentages ? `${percentage.toFixed(1)}%` : item.label}
          </SvgText>
        )}
      </G>
    );
  });

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <G>{arcs}</G>
      </Svg>
      <View style={styles.legend}>
        {data.map((item, index) => {
          const percentage = ((item.value / total) * 100).toFixed(1);
          return (
            <View key={index} style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: item.color }]} />
              <Text style={styles.legendLabel}>{item.label}</Text>
              {showPercentages && <Text style={styles.legendValue}>{percentage}%</Text>}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 16,
  },
  legend: {
    marginTop: 16,
    width: '100%',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 4,
    marginRight: 8,
  },
  legendLabel: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
  },
  legendValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
});

export default CustomPieChart;

