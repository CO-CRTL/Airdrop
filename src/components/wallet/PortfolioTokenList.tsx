import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export interface TokenRow { id: string; symbol: string; name?: string; adaValue?: number; changePct?: number; level?: number; }

interface Props {
  tokens: TokenRow[];
  onPress: (token: TokenRow) => void;
}

const PortfolioTokenList: React.FC<Props> = ({ tokens, onPress }) => {
  return (
    <View>
      {tokens.map(t => (
        <TouchableOpacity key={t.id} style={styles.row} onPress={() => onPress(t)}>
          <View>
            <Text style={styles.symbol}>{t.symbol}</Text>
            {!!t.name && <Text style={styles.name}>{t.name}</Text>}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            {t.adaValue !== undefined && <Text style={styles.value}>{t.adaValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} ADA</Text>}
            {t.changePct !== undefined && (
              <Text style={[styles.change, { color: (t.changePct || 0) >= 0 ? '#10B981' : '#EF4444' }]}>
                {(t.changePct >= 0 ? '+' : '') + t.changePct.toFixed(2)}%
              </Text>
            )}
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  symbol: { fontWeight: '700', color: '#111827' },
  name: { color: '#6B7280', fontSize: 12 },
  value: { color: '#111827', fontWeight: '600' },
  change: { fontSize: 12 },
});

export default PortfolioTokenList;


