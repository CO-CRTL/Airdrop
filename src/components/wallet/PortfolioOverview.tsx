import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Timeframe } from '../../services/PortfolioService';

interface Props {
  walletType: 'Cardano' | 'OAuth' | 'None';
  walletAddress?: string;
  totalAda: number;
  pnlAda: number;
  lifetimeInterestAda: number;
  totalPlay: number;
  timesClaimed: number;
  timeframe: Timeframe;
  onTimeframeChange: (t: Timeframe) => void;
  onStakePress: () => void;
  // New: toggles for value source (Holdings vs Plays)
  valueSource?: 'wallet' | 'unclaimed';
  onValueSourceChange?: (s: 'wallet' | 'unclaimed') => void;
}

const tfLabels: Timeframe[] = ['1D', '7D', '1M', 'ALL'];

const PortfolioOverview: React.FC<Props> = ({
  walletType,
  walletAddress,
  totalAda,
  pnlAda,
  lifetimeInterestAda,
  totalPlay,
  timesClaimed,
  timeframe,
  onTimeframeChange,
  onStakePress,
  valueSource = 'wallet',
  onValueSourceChange,
}) => {
  const pnlColor = useMemo(() => (pnlAda >= 0 ? '#10B981' : '#EF4444'), [pnlAda]);

  const displayValue = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

  return (
    <View>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.walletType}>{walletType} Wallet</Text>
          {walletAddress ? <Text style={styles.address}>{walletAddress}</Text> : null}
        </View>
      </View>

      <View style={styles.totalCard}>
        <Text style={styles.totalValue}>{displayValue(totalAda)} ADA</Text>
        <Text style={[styles.pnl, { color: pnlColor }]}> {pnlAda >= 0 ? '+' : ''}{displayValue(Math.abs(pnlAda))}</Text>
      </View>

      <View style={styles.tfRow}>
        {tfLabels.map(t => (
          <TouchableOpacity key={t} style={[styles.tfBtn, timeframe === t && styles.tfBtnActive]} onPress={() => onTimeframeChange(t)}>
            <Text style={[styles.tfText, timeframe === t && styles.tfTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Value source toggle (Holdings vs Plays) */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, valueSource === 'wallet' && styles.toggleActive]}
          onPress={() => onValueSourceChange?.('wallet')}
        >
          <Text style={[styles.toggleText, valueSource === 'wallet' && styles.toggleTextActive]}>Holdings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, valueSource === 'unclaimed' && styles.toggleActive]}
          onPress={() => onValueSourceChange?.('unclaimed')}
        >
          <Text style={[styles.toggleText, valueSource === 'unclaimed' && styles.toggleTextActive]}>Plays</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Lifetime Interest</Text>
          <Text style={styles.metricValue}>{displayValue(lifetimeInterestAda)} ADA</Text>
        </View>
        <TouchableOpacity style={[styles.metric, styles.stakeBtn]} onPress={onStakePress}>
          <Ionicons name="trending-up-outline" size={16} color="#fff" />
          <Text style={styles.stakeText}>Stake</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Total PLAY</Text>
          <Text style={styles.metricValue}>{displayValue(totalPlay)}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Times Claimed</Text>
          <Text style={styles.metricValue}>{timesClaimed}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  walletType: { fontSize: 12, color: '#6B7280' },
  address: { fontSize: 12, color: '#111827' },
  totalCard: { marginBottom: 12 },
  totalValue: { fontSize: 28, fontWeight: '700', color: '#111827' },
  pnl: { fontSize: 14, marginTop: 4 },
  tfRow: { flexDirection: 'row', marginBottom: 12 },
  tfBtn: { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#F3F4F6', borderRadius: 6, marginRight: 8 },
  tfBtnActive: { backgroundColor: '#3154A5' },
  tfText: { fontSize: 12, color: '#374151' },
  tfTextActive: { color: '#fff' },
  toggleRow: { flexDirection: 'row', marginBottom: 12 },
  toggleBtn: { flex: 1, paddingVertical: 8, backgroundColor: '#F3F4F6', borderRadius: 6, marginRight: 8, alignItems: 'center' },
  toggleActive: { backgroundColor: '#3154A5' },
  toggleText: { color: '#374151', fontSize: 12, fontWeight: '600' },
  toggleTextActive: { color: '#fff' },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  metric: { flex: 1, padding: 10, backgroundColor: '#FFFFFF', borderRadius: 8, marginRight: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  metricLabel: { fontSize: 12, color: '#6B7280' },
  metricValue: { fontSize: 16, fontWeight: '600', color: '#111827' },
  stakeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#3154A5' },
  stakeText: { color: '#fff', marginLeft: 6, fontWeight: '600' },
});

export default PortfolioOverview;


