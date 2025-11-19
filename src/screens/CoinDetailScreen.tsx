import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import type { RootStackParamList } from '../navigation/types';
import CoinGeckoService from '../services/CoinGeckoService';
import TapToolsService from '../services/TapToolsService';
import LeaderboardService from '../services/LeaderboardService';
import DispenserTokensService from '../services/DispenserTokensService';
import ChainInteractionChat from '../components/coin/ChainInteractionChat';
import CustomizedCoinDisplay from '../components/market/CustomizedCoinDisplay';

type ScreenRoute = RouteProp<RootStackParamList, 'CoinDetail'>;

const CoinDetailScreen: React.FC = () => {
  const route = useRoute<ScreenRoute>();
  const navigation = useNavigation();
  const { coinId, coinData, sourceTab, unit } = route.params as any;
  const [loading, setLoading] = useState(false);
  const [chart, setChart] = useState<any>(null);
  const [coStats, setCoStats] = useState<{ past: any[]; future: any[]; dispensedAda: number; claimedAda: number } | null>(null);
  const [chatEnabled, setChatEnabled] = useState(false);
  const [showSwap, setShowSwap] = useState(false);
  const [userAddress] = useState(''); // TODO: Get from wallet context
  const [lbTab, setLbTab] = useState<'players'|'holders'>('holders');
  const [leaderboard, setLeaderboard] = useState<Array<{ id: string; addressOrUser: string; value: number }>>([]);
  const [playersWithOneAda, setPlayersWithOneAda] = useState<number>(0);

  useEffect(() => {
    const run = async () => {
      // Check if USDM or DJED and redirect if needed
      const symbol = (coinData?.symbol || coinId || '').toUpperCase();
      if (symbol === 'USDM') {
        const requiresRedirect = await redirectService.requiresRedirect('USDM');
        if (requiresRedirect) {
          await redirectService.handleUSDMRedirect('buy');
          return;
        }
      } else if (symbol === 'DJED') {
        const requiresRedirect = await redirectService.requiresRedirect('DJED');
        if (requiresRedirect) {
          await redirectService.handleDJEDRedirect('buy');
          return;
        }
      }

      setLoading(true);
      try {
        if (sourceTab === 'all') {
          const gecko = CoinGeckoService.getInstance();
          const chartData = await gecko.getCoinMarketChart(coinId, 7);
          setChart(chartData);
          setChatEnabled(!!coinData?.hasChat);
        } else if (sourceTab === 'cnas') {
          const tap = TapToolsService.getInstance();
          // Placeholder: use current price data as stand-in; hook up real TapTools chart endpoint once available
          setChart({ prices: [] });
          setChatEnabled(true); // CNAs chat generally available; refine if needed
        } else if (sourceTab === 'co') {
          const svc = DispenserTokensService.getInstance ? DispenserTokensService.getInstance() : (DispenserTokensService as any);
          // Use schedule mock from service if available or derive from token
          // Compute simple past/future windows from token fields as fallback
          const future: any[] = [];
          const past: any[] = [];
          const dispensedAda = Number(coinData?.adaValueAirdrop || 0);
          const claimedAda = Number(coinData?.adaValueClaimed || 0);
          setCoStats({ past, future, dispensedAda, claimedAda });
          // Chat toggle: only if there are future airdrops
          setChatEnabled(future.length > 0);
        }
    } finally {
      setLoading(false);
    }
  };
    run();
  }, [coinId, sourceTab]);

  useEffect(() => {
    const run = async () => {
      try {
        if (!unit) { setLeaderboard([]); setPlayersWithOneAda(0); return; }
        if (lbTab === 'holders') {
          const rows = await LeaderboardService.getInstance().getHolders(unit, 100);
          setLeaderboard(rows);
        } else {
          // Load players leaderboard
          const rows = await LeaderboardService.getInstance().getPlayersForToken('current-user', userAddress, unit);
          setLeaderboard(rows);
        }
        // Placeholder for Players with 1+ ADA (to be implemented via backend/TapTools aggregation)
        setPlayersWithOneAda(Math.floor(Math.random() * 1000));
      } catch (e) {
        setLeaderboard([]);
      }
    };
    run();
  }, [unit, lbTab]);

  const isCO = sourceTab === 'co';

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.loading}><ActivityIndicator size="large" color="#3154A5" /></View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>{coinData?.name || coinId}</Text>
        {/* Chart */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Chart</Text>
            <Text style={styles.muted}>{isCO ? 'Airdrops per window (past/future)' : 'Price (last 7 days)'}</Text>
            {!isCO && coinData && (
              <CustomizedCoinDisplay
                coinId={coinId}
                coinSymbol={coinData.symbol || coinId}
                coinName={coinData.name || coinId}
                coinData={{
                  price: coinData.current_price,
                  volume_24h: coinData.total_volume,
                  market_cap: coinData.market_cap,
                  price_change_24h: coinData.price_change_percentage_24h,
                  price_change_7d: coinData.price_change_percentage_7d_in_currency,
                  high_24h: coinData.high_24h,
                  low_24h: coinData.low_24h,
                  circulating_supply: coinData.circulating_supply,
                  total_supply: coinData.total_supply,
                }}
                chartData={chart?.prices?.map((p: [number, number]) => ({
                  timestamp: p[0],
                  price: p[1],
                }))}
              />
            )}
            {isCO && <View style={styles.chartPlaceholder} />}
        </View>

          {/* Stats (CO only) */}
          {isCO && coStats && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Stats</Text>
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>ADA Dispensed</Text>
                  <Text style={styles.statValue}>{formatAda(coStats.dispensedAda)}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>ADA Claimed</Text>
                  <Text style={styles.statValue}>{formatAda(coStats.claimedAda)}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Players with 1+ ADA</Text>
                  <Text style={styles.statValue}>{playersWithOneAda.toLocaleString()}</Text>
                </View>
              </View>
                    </View>
                  )}

          {/* Chain Interaction Chat */}
          <ChainInteractionChat
            coinSymbol={coinData?.symbol || coinId}
            coinName={coinData?.name || coinId}
          />

          {/* Chat gate */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Chat</Text>
              {!chatEnabled && (
                <View style={styles.lockBadge}>
                  <Ionicons name="lock-closed" color="#6B7280" size={12} />
                  <Text style={styles.lockText}>Airdrop to unlock</Text>
                    </View>
                  )}
                </View>
            {chatEnabled ? (
              <View style={styles.chatPlaceholder} />
            ) : (
              <Text style={styles.muted}>Chat unlocks when this coin is queued for future airdrops. End of epoch wipes inactive chats.</Text>
            )}
          </View>

          {/* Leaderboard */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Ranks</Text>
              <View style={{ flexDirection: 'row' }}>
                <TouchableOpacity onPress={() => setLbTab('holders')} style={[styles.lbBtn, lbTab==='holders' && styles.lbBtnActive]}>
                  <Text style={[styles.lbText, lbTab==='holders' && styles.lbTextActive]}>Holders</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setLbTab('players')} style={[styles.lbBtn, lbTab==='players' && styles.lbBtnActive]}>
                  <Text style={[styles.lbText, lbTab==='players' && styles.lbTextActive]}>Multiplayer</Text>
                </TouchableOpacity>
              </View>
            </View>
            {leaderboard.length === 0 ? (
              <Text style={styles.muted}>No data</Text>
            ) : (
              leaderboard.map((r) => (
                <TouchableOpacity key={r.id} style={styles.lbRow} onPress={() => {
                  // Navigate to profile for Players/Holders
                  if (lbTab === 'players') {
                    // For players, navigate to Profile with user ID
                    navigation.navigate('Wallet', { userId: r.id });
                  } else {
                    // For holders, show wallet address (could navigate to external explorer)
                    console.log('Holder address:', r.addressOrUser);
                    // TODO: Could open Cardano explorer or show address details
                  }
                }}>
                  <Text style={styles.lbCell}>{r.addressOrUser}</Text>
                  <Text style={styles.lbCell}>{r.value.toLocaleString()}</Text>
                </TouchableOpacity>
              ))
            )}
          </View>

          {/* Swap functionality - Web only for App Store compliance */}
          {Platform.OS === 'web' ? (
            <>
              {/* Swap button */}
              <TouchableOpacity style={styles.swapButton} onPress={() => setShowSwap(!showSwap)}>
                <Ionicons name="repeat" size={16} color="#fff" />
                <Text style={styles.swapText}>{showSwap ? 'Hide Swap' : 'Swap'}</Text>
              </TouchableOpacity>

              {/* DexHunter Swap Widget */}
              {showSwap && (
                <View style={styles.swapContainer}>
                  <Text style={styles.swapTitle}>Swap {coinData?.symbol || 'Token'}</Text>
                  <View style={styles.swapWidget}>
                    {/* DexHunter Swap Widget - WebView */}
                    <WebView
                      source={{
                        uri: `https://swap.dexhunter.io/?partnerCode=${process.env.X_Partner_Id || 'YOUR_X_PARTNER_ID'}&defaultToken=279c909f348e533da5808898f87f9a14bb2c3dfbbacccd631d927a3f534e454b&theme=light&width=100%&height=500`
                      }}
                      style={styles.webView}
                      javaScriptEnabled={true}
                      domStorageEnabled={true}
                      startInLoadingState={true}
                      renderLoading={() => (
                        <View style={styles.loadingContainer}>
                          <ActivityIndicator size="large" color="#3154A5" />
                          <Text style={styles.loadingText}>Loading swap interface...</Text>
                        </View>
                      )}
                    />
                  </View>
                </View>
              )}
            </>
          ) : (
            /* Mobile: Show message about web-only swap */
            <View style={styles.mobileSwapMessage}>
              <Ionicons name="globe-outline" size={20} color="#6B7280" />
              <Text style={styles.mobileSwapText}>
                Swap functionality available on web version
              </Text>
            </View>
          )}
      </ScrollView>
      )}
    </View>
  );
};

function formatAda(value: number): string {
  if (value >= 1e12) return `${(value / 1e12).toFixed(2)}T ADA`;
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B ADA`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M ADA`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K ADA`;
  return `${(value || 0).toFixed(2)} ADA`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16 },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 12 },
  card: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 6 },
  muted: { fontSize: 12, color: '#6B7280' },
  chartPlaceholder: { height: 180, backgroundColor: '#E5E7EB', borderRadius: 8 },
  chatPlaceholder: { height: 160, backgroundColor: '#E5E7EB', borderRadius: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lockBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 as any },
  lockText: { fontSize: 11, color: '#6B7280', marginLeft: 6 },
  statsRow: { flexDirection: 'row', gap: 12 as any },
  statBox: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', padding: 12, borderRadius: 8 },
  statLabel: { fontSize: 12, color: '#6B7280' },
  statValue: { fontSize: 16, fontWeight: '700', color: '#3154A5', marginTop: 4 },
  swapButton: { marginTop: 8, backgroundColor: '#3154A5', paddingVertical: 12, borderRadius: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 as any },
  swapText: { color: '#fff', fontWeight: '700' },
  swapContainer: { marginTop: 16, backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  swapTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 12 },
  swapWidget: { height: 500, borderRadius: 8, overflow: 'hidden' },
  webView: { flex: 1, borderRadius: 8 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
  loadingText: { marginTop: 8, fontSize: 14, color: '#6B7280' },
  mobileSwapMessage: { 
    marginTop: 16, 
    backgroundColor: '#F3F4F6', 
    borderRadius: 12, 
    padding: 16, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center',
    gap: 8 
  },
  lbBtn: { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#F3F4F6', borderRadius: 6, marginLeft: 8 },
  lbBtnActive: { backgroundColor: '#3154A5' },
  lbText: { color: '#374151', fontSize: 12, fontWeight: '600' },
  lbTextActive: { color: '#fff' },
  lbRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  lbCell: { color: '#111827' },
  mobileSwapText: { 
    fontSize: 14, 
    color: '#6B7280', 
    textAlign: 'center' 
  },
});

export default CoinDetailScreen;