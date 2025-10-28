import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface TxRow { 
  id: string; 
  type: 'in'|'out'|'claim'|'zap_in'|'zap_out'|'reinvest'; 
  adaAmount?: number;
  ergAmount?: number;
  chain?: 'cardano' | 'ergo';
  timestamp: string; 
}

interface Props { rows: TxRow[]; }

const PortfolioTransactions: React.FC<Props> = ({ rows }) => {
  return (
    <View>
      {rows.map(r => {
        // Determine chain and amount
        const chain = r.chain || 'cardano';
        const amount = chain === 'ergo' ? (r.ergAmount || 0) : (r.adaAmount || 0);
        const symbol = chain === 'ergo' ? 'ERG' : 'ADA';
        const chainColor = chain === 'ergo' ? '#FF6B35' : '#0047FF';
        const chainIcon = chain === 'ergo' ? 'flash' : 'logo-bitcoin';

        return (
          <View key={r.id} style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={[styles.chainBadge, { backgroundColor: chainColor }]}>
                <Ionicons name={chainIcon as any} size={12} color="#FFFFFF" />
              </View>
              <Text style={[
                styles.type, 
                r.type === 'in' ? styles.in : 
                r.type === 'out' ? styles.out : 
                r.type === 'claim' ? styles.claim :
                r.type === 'zap_in' ? styles.zapIn :
                r.type === 'zap_out' ? styles.zapOut :
                r.type === 'reinvest' ? styles.reinvest :
                styles.claim
              ]}>
                {r.type === 'zap_in' ? 'ZAP-IN' :
                 r.type === 'zap_out' ? 'ZAP-OUT' :
                 r.type === 'reinvest' ? 'REINVEST' :
                 r.type.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.amount}>
              {amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} {symbol}
            </Text>
            <Text style={styles.date}>{new Date(r.timestamp).toUTCString()}</Text>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { 
    flexDirection: 'column',
    borderWidth: 1, 
    borderColor: '#E5E7EB', 
    borderRadius: 8, 
    padding: 10, 
    marginBottom: 8, 
    backgroundColor: '#fff' 
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  chainBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  type: { fontWeight: '700' },
  in: { color: '#10B981' },
  out: { color: '#EF4444' },
  claim: { color: '#3154A5' },
  zapIn: { color: '#8B5CF6' },
  zapOut: { color: '#F59E0B' },
  reinvest: { color: '#06B6D4' },
  amount: { 
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4
  },
  date: { 
    color: '#6B7280', 
    fontSize: 12,
    marginTop: 2
  },
});

export default PortfolioTransactions;


