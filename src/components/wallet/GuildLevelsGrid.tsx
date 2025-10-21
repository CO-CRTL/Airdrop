import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import StarsTrophyService from '../../services/StarsTrophyService';
import PlatformRankingService from '../../services/PlatformRankingService';

interface GuildLevelsGridProps {
  userId: string;
  onSelectPlatform?: (platformId: string) => void;
}

type PlatformLevelRow = {
  platformId: string;
  platformName: string;
  level: number;
  rank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
};

const MAX_ITEMS = 21; // 3 x 7 grid

const GuildLevelsGrid: React.FC<GuildLevelsGridProps> = ({ userId, onSelectPlatform }) => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<PlatformLevelRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const starsService = StarsTrophyService.getInstance();
        const platforms = PlatformRankingService.getInstance().getAllPlatformRanks();
        const results: PlatformLevelRow[] = [];
        for (const p of platforms) {
          try {
            const level = await starsService.getPlatformLevel(userId, p.platformId);
            results.push({
              platformId: p.platformId,
              platformName: p.platformName,
              level: level.level,
              rank: level.rank,
            });
          } catch {}
        }
        // Sort by level desc, then by rank value
        const rankOrder: Record<string, number> = { diamond: 5, platinum: 4, gold: 3, silver: 2, bronze: 1 };
        results.sort((a, b) => {
          if (b.level !== a.level) return b.level - a.level;
          return (rankOrder[b.rank] || 0) - (rankOrder[a.rank] || 0);
        });
        if (mounted) setRows(results.slice(0, MAX_ITEMS));
      } finally {
        if (mounted) setLoading(false);
      }
    };
    if (userId) load();
    return () => { mounted = false; };
  }, [userId]);

  const items = useMemo(() => rows, [rows]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="shield" size={18} color={theme.colors.primary} />
          <Text style={[styles.title, { color: theme.colors.text }]}>Guild Levels</Text>
        </View>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>Top 21 by level (tap Lv. X in chat to expand)</Text>
      </View>

      {loading ? (
        <Text style={[styles.loading, { color: theme.colors.textSecondary }]}>Loading…</Text>
      ) : (
        <View style={styles.grid}>
          {items.map((it) => (
            <TouchableOpacity
              key={it.platformId}
              style={[styles.cell, { borderColor: theme.colors.border }]}
              onPress={() => onSelectPlatform && onSelectPlatform(it.platformId)}
              activeOpacity={0.8}
            >
              <Text style={[styles.cellTitle, { color: theme.colors.text }]} numberOfLines={1}>
                {it.platformName}
              </Text>
              <View style={styles.levelRow}>
                <Text style={[styles.levelText, { color: theme.colors.primary }]}>Lv. {it.level}</Text>
                <View style={[styles.rankPill, rankPillStyle(it.rank)]}>
                  <Text style={styles.rankText}>{rankLabel(it.rank)}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

function rankPillStyle(rank: PlatformLevelRow['rank']): any {
  switch (rank) {
    case 'diamond': return { backgroundColor: 'rgba(0, 208, 255, 0.15)', borderColor: 'rgba(0, 208, 255, 0.35)' };
    case 'platinum': return { backgroundColor: 'rgba(180, 180, 200, 0.15)', borderColor: 'rgba(180, 180, 200, 0.35)' };
    case 'gold': return { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: 'rgba(245, 158, 11, 0.35)' };
    case 'silver': return { backgroundColor: 'rgba(156, 163, 175, 0.15)', borderColor: 'rgba(156, 163, 175, 0.35)' };
    default: return { backgroundColor: 'rgba(120, 113, 108, 0.15)', borderColor: 'rgba(120, 113, 108, 0.35)' };
  }
}

function rankLabel(rank: PlatformLevelRow['rank']): string {
  switch (rank) {
    case 'diamond': return 'Diamond';
    case 'platinum': return 'Platinum';
    case 'gold': return 'Gold';
    case 'silver': return 'Silver';
    default: return 'Bronze';
  }
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  } as any,
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  subtitle: {
    fontSize: 12,
  },
  loading: {
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  cell: {
    width: '33.333%',
    padding: 6,
  },
  cellTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  levelRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
  },
  rankPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  rankText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#111827',
  },
});

export default GuildLevelsGrid;


