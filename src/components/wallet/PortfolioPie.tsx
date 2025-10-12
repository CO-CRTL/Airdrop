import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
// @ts-ignore
import { Animated } from 'react-native';

interface Slice { label: string; value: number; color: string; }
interface Props { 
  slices: Slice[]; 
  autoCycle?: boolean;
  cycleDuration?: number;
  highlightDuration?: number;
}

function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  const a = ((angle - 90) * Math.PI) / 180.0;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const large = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`;
}

const colors = ['#3154A5', '#10B981', '#F59E0B', '#EC4899', '#6366F1', '#22D3EE', '#84CC16'];

const PortfolioPie: React.FC<Props> = ({ 
  slices, 
  autoCycle = true, 
  cycleDuration = 3000, 
  highlightDuration = 800 
}) => {
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const highlightAnimations = useRef<any[]>([]);
  const cycleInterval = useRef<NodeJS.Timeout | null>(null);
  
  const total = slices.reduce((s, v) => s + v.value, 0) || 1;
  
  // Sort slices by value (most rewarded first) for cycling
  const sortedSlices = [...slices].sort((a, b) => b.value - a.value);
  
  // Initialize highlight animations for each slice
  useEffect(() => {
    highlightAnimations.current = sortedSlices.map(() => new Animated.Value(0));
  }, [sortedSlices.length]);

  // Auto-cycling effect
  useEffect(() => {
    if (!autoCycle || sortedSlices.length === 0) return;

    const startCycling = () => {
      let currentIndex = 0;
      
      const cycle = () => {
        // Reset previous highlight
        if (highlightedIndex >= 0) {
          Animated.timing(highlightAnimations.current[highlightedIndex], {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }).start();
        }
        
        // Set new highlight
        setHighlightedIndex(currentIndex);
        
        // Animate highlight
        Animated.sequence([
          Animated.timing(highlightAnimations.current[currentIndex], {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.delay(highlightDuration),
          Animated.timing(highlightAnimations.current[currentIndex], {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
        
        // Move to next slice
        currentIndex = (currentIndex + 1) % sortedSlices.length;
      };
      
      // Start cycling
      cycle();
      cycleInterval.current = setInterval(cycle, cycleDuration);
    };

    startCycling();

    return () => {
      if (cycleInterval.current) {
        clearInterval(cycleInterval.current);
      }
    };
  }, [autoCycle, sortedSlices.length, cycleDuration, highlightDuration, highlightedIndex]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cycleInterval.current) {
        clearInterval(cycleInterval.current);
      }
    };
  }, []);

  let start = 0;
  const cx = 60, cy = 60, r = 55;
  
  const arcs = sortedSlices.map((s, i) => {
    const angle = (s.value / total) * 360;
    const d = describeArc(cx, cy, r, start, start + angle);
    const color = s.color || colors[i % colors.length];
    const isHighlighted = highlightedIndex === i;
    const scale = highlightAnimations.current[i]?.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.15],
    }) || 1;
    
    start += angle;
    
    return (
      <Animated.View key={i} style={{ transform: [{ scale }] }}>
        <Path 
          d={d} 
          stroke={color} 
          strokeWidth={isHighlighted ? 15 : 10} 
          fill="none"
          opacity={isHighlighted ? 1 : 0.8}
        />
      </Animated.View>
    );
  });

  const legends = sortedSlices.slice(0, 6).map((s, i) => {
    const isHighlighted = highlightedIndex === i;
    const scale = highlightAnimations.current[i]?.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.05],
    }) || 1;
    
    return (
      <Animated.View key={i} style={[styles.legendRow, { transform: [{ scale }] }]}>
        <View style={[
          styles.legendDot, 
          { 
            backgroundColor: s.color || colors[i % colors.length],
            opacity: isHighlighted ? 1 : 0.7,
            transform: [{ scale: isHighlighted ? 1.2 : 1 }]
          }
        ]} />
        <Text style={[
          styles.legendText,
          { 
            fontWeight: isHighlighted ? '700' : '400',
            color: isHighlighted ? '#1F2937' : '#6B7280'
          }
        ]}>
          {s.label} — {((s.value / total) * 100).toFixed(1)}%
        </Text>
      </Animated.View>
    );
  });

  return (
    <View style={styles.container}>
      <Svg width={120} height={120}>
        <G>{arcs}</G>
      </Svg>
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Py Chart</Text>
        {legends}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center' },
  legend: { marginLeft: 12, flex: 1 },
  legendTitle: { fontSize: 12, fontWeight: '700', color: '#111827', marginBottom: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  legendText: { fontSize: 12, color: '#111827' },
});

export default PortfolioPie;


