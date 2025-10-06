import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

interface Slice { label: string; value: number; color: string; }
interface Props { slices: Slice[]; }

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

const PortfolioPie: React.FC<Props> = ({ slices }) => {
  const total = slices.reduce((s, v) => s + v.value, 0) || 1;
  let start = 0;
  const cx = 60, cy = 60, r = 55;
  const arcs = slices.map((s, i) => {
    const angle = (s.value / total) * 360;
    const d = describeArc(cx, cy, r, start, start + angle);
    const color = s.color || colors[i % colors.length];
    start += angle;
    return <Path key={i} d={d} stroke={color} strokeWidth={10} fill="none" />;
  });

  const legends = slices.slice(0, 6).map((s, i) => (
    <View key={i} style={styles.legendRow}>
      <View style={[styles.legendDot, { backgroundColor: s.color || colors[i % colors.length] }]} />
      <Text style={styles.legendText}>{s.label} — {((s.value / total) * 100).toFixed(1)}%</Text>
    </View>
  ));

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


