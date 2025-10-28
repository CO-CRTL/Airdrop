import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

type Chain = 'ADA' | 'ERG';

export interface BlockSample {
  id: string;
  height: number;
  time: number; // unix seconds
  txCount?: number;
  sizeBytes?: number;
  difficulty?: number;
}

interface EutxoStreamProps {
  chain: Chain;
  latestBlock?: BlockSample | null;
  samples?: BlockSample[];
}

const MAX_SAMPLES = 24;

const EutxoStream: React.FC<EutxoStreamProps> = ({ chain, latestBlock, samples }) => {
  const { theme } = useTheme();
  const [stream, setStream] = useState<BlockSample[]>(() => (samples || []).slice(-MAX_SAMPLES));
  const lastIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!latestBlock) return;
    if (lastIdRef.current === latestBlock.id) return;
    lastIdRef.current = latestBlock.id;
    setStream(prev => {
      const next = [...prev, latestBlock];
      while (next.length > MAX_SAMPLES) next.shift();
      return next;
    });
  }, [latestBlock]);

  const chainColor = useMemo(() => (chain === 'ADA' ? '#3B82F6' : '#F59E0B'), [chain]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name={chain === 'ADA' ? 'logo-web-component' : 'flame'} size={18} color={chainColor} />
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {chain} EUTXO Stream
          </Text>
        </View>
        {latestBlock && (
          <Text style={[styles.latest, { color: theme.colors.textSecondary }]}>h#{latestBlock.height}</Text>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {stream.map((b) => (
          <View key={b.id} style={[styles.block, { borderColor: chainColor }] }>
            <View style={[styles.dot, { backgroundColor: chainColor }]} />
            <Text style={[styles.blockHeight, { color: theme.colors.text }]} numberOfLines={1}>
              {b.height}
            </Text>
            <Text style={[styles.blockMeta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
              {b.txCount ?? '-'} tx
            </Text>
            {!!b.sizeBytes && (
              <Text style={[styles.blockMeta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                {(b.sizeBytes / 1024).toFixed(0)} KB
              </Text>
            )}
          </View>
        ))}
        {stream.length === 0 && (
          <Text style={{ color: theme.colors.textSecondary }}>Waiting for blocks…</Text>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
  },
  latest: {
    fontSize: 12,
  },
  row: {
    alignItems: 'stretch',
    gap: 8,
  },
  block: {
    width: 84,
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 6,
  },
  blockHeight: {
    fontSize: 12,
    fontWeight: '600',
  },
  blockMeta: {
    fontSize: 11,
  },
});

export default EutxoStream;


