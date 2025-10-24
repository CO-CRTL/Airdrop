import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import SwapButton from '../SwapButton';

export interface TokenRow { id: string; symbol: string; name?: string; adaValue?: number; changePct?: number; level?: number; }

interface Props {
  tokens: TokenRow[];
  onPress: (token: TokenRow) => void;
  onSwapComplete?: (provider: string, transaction: any) => void;
}

const PortfolioTokenList: React.FC<Props> = ({ tokens, onPress, onSwapComplete }) => {
  return (
    <View>
      {tokens.map(t => (
        <TouchableOpacity key={t.id} style={styles.row} onPress={() => onPress(t)}>
          <View style={styles.tokenInfo}>
            <Text style={styles.symbol}>{t.symbol}</Text>
            {!!t.name && <Text style={styles.name}>{t.name}</Text>}
          </View>
          <View style={styles.tokenActions}>
            <View style={styles.tokenValues}>
              {t.adaValue !== undefined && <Text style={styles.value}>{t.adaValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} ADA</Text>}
              {t.changePct !== undefined && (
                <Text style={[styles.change, { color: (t.changePct || 0) >= 0 ? '#10B981' : '#EF4444' }]}>
                  {(t.changePct >= 0 ? '+' : '') + t.changePct.toFixed(2)}%
                </Text>
              )}
            </View>
            <SwapButton
              tokenSymbol={t.symbol}
              tokenName={t.name}
              variant="small"
              onSwapComplete={onSwapComplete}
            />
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingVertical: 12, 
    paddingHorizontal: 16,
    borderBottomWidth: 1, 
    borderBottomColor: '#E5E7EB' 
  },
  tokenInfo: {
    flex: 1,
  },
  symbol: { fontWeight: '700', color: '#111827', fontSize: 16 },
  name: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  tokenActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tokenValues: {
    alignItems: 'flex-end',
  },
  value: { color: '#111827', fontWeight: '600', fontSize: 14 },
  change: { fontSize: 12, marginTop: 2 },
});

export default PortfolioTokenList;


