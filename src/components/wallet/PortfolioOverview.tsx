import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Timeframe } from '../../services/PortfolioService';
import { buildGoogleCalendarUrl, buildOutlookCalendarUrl, generateIcs } from '../../services/CalendarExportService';

interface Props {
  walletType: 'Cardano' | 'OAuth' | 'None';
  walletAddress?: string;
  totalAda: number;
  pnlAda: number;
  lifetimeInterestAda: number;
  lastEpochReward?: number; // New: reward from last epoch
  currentEpoch?: number; // New: current epoch number
  totalPlay: number;
  timesClaimed: number;
  timeframe: Timeframe;
  onTimeframeChange: (t: Timeframe) => void;
  onStakePress: () => void;
  // New: toggles for value source (Holdings vs Plays)
  valueSource?: 'wallet' | 'unclaimed';
  onValueSourceChange?: (s: 'wallet' | 'unclaimed') => void;
  // Portfolio mode: PY (default) or BAR (value tracking over time)
  portfolioMode?: 'PY' | 'BAR';
  onPortfolioModeChange?: (mode: 'PY' | 'BAR') => void;
  // OAuth stats
  oauthStats?: {
    connected: number;
    total: number;
    onPress: () => void;
  };
}

const tfLabels: Timeframe[] = ['1D', '7D', '1M', 'ALL'];

const PortfolioOverview: React.FC<Props> = ({
  walletType,
  walletAddress,
  totalAda,
  pnlAda,
  lifetimeInterestAda,
  lastEpochReward = 0,
  currentEpoch,
  totalPlay,
  timesClaimed,
  timeframe,
  onTimeframeChange,
  onStakePress,
  valueSource = 'wallet',
  onValueSourceChange,
  portfolioMode = 'PY',
  onPortfolioModeChange,
  oauthStats,
}) => {
  const pnlColor = useMemo(() => (pnlAda >= 0 ? '#10B981' : '#EF4444'), [pnlAda]);

  const displayValue = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

  const addMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60000);

  const onAddGoogleCalendar = () => {
    const start = new Date();
    const end = addMinutes(start, 30);
    const url = buildGoogleCalendarUrl({
      title: 'Portfolio Review — CO INDEX',
      description: 'Review your Wallet → Portfolio, update plays, and check rewards.',
      location: 'CO INDEX Wallet',
      start,
      end,
    });
    Linking.openURL(url).catch(() => {});
  };

  const onDownloadIcs = () => {
    const start = new Date();
    const end = addMinutes(start, 30);
    const ics = generateIcs({
      title: 'Portfolio Review — CO INDEX',
      description: 'Review your Wallet → Portfolio, update plays, and check rewards.',
      location: 'CO INDEX Wallet',
      start,
      end,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    Linking.openURL(url).catch(() => {});
  };

  const onAddOutlook = () => {
    const start = new Date();
    const end = addMinutes(start, 30);
    const url = buildOutlookCalendarUrl({
      title: 'Portfolio Review — CO INDEX',
      description: 'Review your Wallet → Portfolio, update plays, and check rewards.',
      location: 'CO INDEX Wallet',
      start,
      end,
    });
    Linking.openURL(url).catch(() => {});
  };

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

      {/* Portfolio mode toggle (PY/BAR) */}
      {onPortfolioModeChange && (
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleBtn, portfolioMode === 'PY' && styles.toggleActive]}
            onPress={() => onPortfolioModeChange('PY')}
          >
            <Text style={[styles.toggleText, portfolioMode === 'PY' && styles.toggleTextActive]}>PY</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, portfolioMode === 'BAR' && styles.toggleActive]}
            onPress={() => onPortfolioModeChange('BAR')}
          >
            <Text style={[styles.toggleText, portfolioMode === 'BAR' && styles.toggleTextActive]}>BAR</Text>
          </TouchableOpacity>
        </View>
      )}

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
        <View style={styles.lifetimeInterestCard}>
          <Text style={styles.lifetimeInterestLabel}>Life time interest in ADA</Text>
          <Text style={styles.lifetimeInterestValue}>‡{displayValue(lifetimeInterestAda)}</Text>
          <Text style={styles.lastEpochText}>
            Last Epoch: ‡{displayValue(lastEpochReward)}
          </Text>
        </View>
        {oauthStats && (
          <TouchableOpacity 
            style={[styles.metric, styles.oauthStatsCard]} 
            onPress={oauthStats.onPress}
          >
            <Text style={styles.oauthStatsLabel}>OAuth Connections</Text>
            <Text style={styles.oauthStatsValue}>
              {oauthStats.connected}/{oauthStats.total}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </TouchableOpacity>
        )}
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

      <View style={styles.metricsRow}>
        <TouchableOpacity style={[styles.metric, styles.exportBtn]} onPress={onAddGoogleCalendar}>
          <Ionicons name="logo-google" size={16} color="#EA4335" />
          <Text style={styles.exportText}>Add to Google Calendar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.metric, styles.exportBtn]} onPress={onAddOutlook}>
          <Ionicons name="logo-microsoft" size={16} color="#2563EB" />
          <Text style={styles.exportText}>Add to Outlook</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.metric, styles.exportBtn]} onPress={onDownloadIcs}>
          <Ionicons name="calendar" size={16} color="#2563EB" />
          <Text style={styles.exportText}>Download .ics</Text>
        </TouchableOpacity>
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
  exportBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  exportText: { marginLeft: 6, color: '#111827', fontWeight: '600' },
  lifetimeInterestCard: {
    flex: 1,
    padding: 16,
    backgroundColor: '#000000',
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifetimeInterestLabel: {
    fontSize: 12,
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  lifetimeInterestValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
    textAlign: 'center',
  },
  lastEpochText: {
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  oauthStatsCard: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  oauthStatsLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    textAlign: 'center',
  },
  oauthStatsValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
    textAlign: 'center',
  },
});

export default PortfolioOverview;


