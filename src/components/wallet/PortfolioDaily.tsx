import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { DailyEntry } from '../../services/PortfolioService';

interface Props {
  rows: DailyEntry[];
  onItemPress?: (itemId: string) => void;
}

const PortfolioDaily: React.FC<Props> = ({ rows, onItemPress }) => {
  return (
    <View>
      {rows.map(r => (
        <View key={r.dateUtc} style={styles.dayBlock}>
          <View style={styles.dayHeader}>
            <Text style={styles.dayTitle}>{r.dateUtc}</Text>
            <Text style={styles.dayTotal}>{r.totalAda.toLocaleString(undefined, { maximumFractionDigits: 2 })} ADA</Text>
          </View>
          {r.items.map(it => (
            <TouchableOpacity key={it.id} style={styles.itemRow} onPress={() => onItemPress?.(it.id)}>
              <Text style={styles.itemLabel}>{it.label}</Text>
              <View style={styles.itemRight}>
                <Text style={styles.itemAmount}>{it.adaAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })} ADA</Text>
                <Text style={styles.itemDate}>{new Date(it.at).toUTCString()}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  dayBlock: { backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 12 },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  dayTitle: { fontWeight: '700', color: '#111827' },
  dayTotal: { fontWeight: '600', color: '#111827' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  itemLabel: { color: '#111827' },
  itemRight: { alignItems: 'flex-end' },
  itemAmount: { fontWeight: '600', color: '#111827' },
  itemDate: { fontSize: 12, color: '#6B7280' },
});

export default PortfolioDaily;


