import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export interface TxRow { id: string; type: 'in'|'out'|'claim'|'zap_in'|'zap_out'|'reinvest'; adaAmount: number; timestamp: string; }

interface Props { rows: TxRow[]; }

const PortfolioTransactions: React.FC<Props> = ({ rows }) => {
  return (
    <View>
      {rows.map(r => (
        <View key={r.id} style={styles.row}>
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
          <Text style={styles.amount}>{r.adaAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })} ADA</Text>
          <Text style={styles.date}>{new Date(r.timestamp).toUTCString()}</Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 10, marginBottom: 8, backgroundColor: '#fff' },
  type: { fontWeight: '700' },
  in: { color: '#10B981' },
  out: { color: '#EF4444' },
  claim: { color: '#3154A5' },
  zapIn: { color: '#8B5CF6' },
  zapOut: { color: '#F59E0B' },
  reinvest: { color: '#06B6D4' },
  amount: { color: '#111827' },
  date: { color: '#6B7280', fontSize: 12 },
});

export default PortfolioTransactions;


