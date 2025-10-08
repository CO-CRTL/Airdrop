import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ADAPanelsProps {
  playsAda: number; // ADA-equivalent earned from plays (unclaimed + claimed)
  holdingsAda: number; // ADA currently held in wallet
  timesClaimed: number; // number of successful claim/redeem actions
}

const formatAda = (n: number) => {
  if (!isFinite(n)) return '0';
  return `${n.toFixed(2)} ADA`;
};

const ADAPanels: React.FC<ADAPanelsProps> = ({ playsAda, holdingsAda, timesClaimed }) => {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={[styles.iconBubble, { backgroundColor: '#3154A520' }]}>
          <Ionicons name="stats-chart-outline" size={18} color="#3154A5" />
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>Plays vs Holdings</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Plays</Text>
            <Text style={styles.value}>{formatAda(playsAda)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Holdings</Text>
            <Text style={styles.value}>{formatAda(holdingsAda)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.iconBubble, { backgroundColor: '#10B98120' }]}>
          <Ionicons name="checkmark-done-outline" size={18} color="#10B981" />
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>Times Claimed</Text>
          <Text style={styles.bigValue}>{timesClaimed}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { fontSize: 12, color: '#6B7280' },
  value: { fontSize: 14, fontWeight: '600', color: '#111827' },
  bigValue: { fontSize: 24, fontWeight: '800', color: '#111827' },
});

export default ADAPanels;






