import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import EutxoStream, { BlockSample } from '../components/EutxoStream';
import BlockfrostService from '../services/BlockfrostService';
import ErgoBlockchainService from '../services/ErgoBlockchainService';

type CommunityTab = 'ADA' | 'ERG' | 'DEV';

const sources = [
  { label: 'ERGO APIs', url: 'https://api.ergoplatform.com/' },
  { label: 'TapTools', url: 'https://www.taptools.io/' },
  { label: 'Blockfrost', url: 'https://blockfrost.io/' },
  { label: 'ErgoDEX', url: 'https://app.ergodex.io/' },
  { label: 'Rosen Bridge', url: 'https://rosen.tech/' },
  { label: 'jpg.store (NFTs)', url: 'https://www.jpg.store/' },
  { label: 'ergoauctions.org (NFTs)', url: 'https://ergoauctions.org/' },
  { label: 'Expo', url: 'https://expo.dev/' },
  { label: 'Nord', url: 'https://nordvpn.com/' },
  { label: 'Cursor', url: 'https://cursor.sh/' },
  { label: 'AWS (Cloud compute)', url: 'https://aws.amazon.com/' },
];

const CommunityScreen: React.FC = () => {
  const { theme } = useTheme();
  const [active, setActive] = useState<CommunityTab>('ADA');
  const [adaBlock, setAdaBlock] = useState<BlockSample | null>(null);
  const [ergBlock, setErgBlock] = useState<BlockSample | null>(null);

  // Poll latest blocks for visualization
  useEffect(() => {
    let timer: any;
    const tick = async () => {
      try {
        const [ada, erg] = await Promise.all([
          BlockfrostService.getLatestBlock().catch(() => null),
          ErgoBlockchainService.getLatestBlock().catch(() => null),
        ]);
        if (ada) setAdaBlock({ id: ada.hash, height: ada.height, time: ada.time, sizeBytes: ada.size, txCount: ada.tx_count });
        if (erg) setErgBlock({ id: erg.id, height: erg.height, time: erg.timestamp, sizeBytes: erg.size, txCount: erg.txsCount });
      } catch {}
      timer = setTimeout(tick, 8000);
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  const tabs: Array<{ key: CommunityTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = useMemo(() => ([
    { key: 'ADA', label: 'ADA', icon: 'logo-web-component' },
    { key: 'ERG', label: 'ERG', icon: 'flame' },
    { key: 'DEV', label: 'DEV', icon: 'code-slash' },
  ]), []);

  const renderTabs = () => (
    <View style={[styles.tabRow, { backgroundColor: theme.colors.surface }]}>
      {tabs.map(t => (
        <TouchableOpacity key={t.key} style={[styles.tabBtn, active === t.key && { borderBottomColor: theme.colors.primary, borderBottomWidth: 2 }]} onPress={() => setActive(t.key)}>
          <Ionicons name={t.icon} size={18} color={active === t.key ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.tabText, { color: active === t.key ? theme.colors.primary : theme.colors.textSecondary }]}>{t.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderSources = () => (
    <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Sources & Integrations</Text>
      <View style={styles.sourceList}>
        {sources.map(s => (
          <TouchableOpacity key={s.label} style={styles.sourceItem} onPress={() => Linking.openURL(s.url)}>
            <Ionicons name="link" size={16} color={theme.colors.primary} />
            <Text style={[styles.sourceText, { color: theme.colors.primary }]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderADA = () => (
    <>
      <EutxoStream chain="ADA" latestBlock={adaBlock || undefined} />
      {renderSources()}
    </>
  );

  const renderERG = () => (
    <>
      <EutxoStream chain="ERG" latestBlock={ergBlock || undefined} />
      {renderSources()}
    </>
  );

  const renderDEV = () => (
    <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Developer Activity</Text>
      <Text style={[styles.muted, { color: theme.colors.textSecondary }]}>GitHub/Lab commits feed (coming soon)</Text>
      {renderSources()}
    </View>
  );


  return (
    <View style={styles.container}>
      {renderTabs()}
      <ScrollView contentContainerStyle={styles.content}>
        {active === 'ADA' && renderADA()}
        {active === 'ERG' && renderERG()}
        {active === 'DEV' && renderDEV()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabRow: { flexDirection: 'row', paddingHorizontal: 12, gap: 16, paddingVertical: 8 },
  tabBtn: { paddingVertical: 8, alignItems: 'center' },
  tabText: { fontSize: 12, marginTop: 4 },
  content: { padding: 12, gap: 12 },
  card: { borderRadius: 12, padding: 12 },
  cardTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  muted: { fontSize: 12 },
  sourceList: { gap: 8 },
  sourceItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});

export default CommunityScreen;


