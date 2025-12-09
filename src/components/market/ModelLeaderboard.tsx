import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import UnifiedTokenService, { ModelLevel } from '../../services/UnifiedTokenService';
import CreativeBoardService from '../../services/CreativeBoardService';

type Timeframe = '24h' | '7d' | '30d' | 'all';

interface LeaderboardEntry extends ModelLevel {
  walletAddress: string;
  modelName: string;
  creativeBoardId?: string;
  creativeBoardType?: string;
}

interface ModelLeaderboardProps {
  visible: boolean;
  onClose?: () => void;
}

const ModelLeaderboard: React.FC<ModelLeaderboardProps> = ({ visible, onClose }) => {
  const { theme } = useTheme();
  const [timeframe, setTimeframe] = useState<Timeframe>('7d');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const tokenService = UnifiedTokenService.getInstance();
  const creativeBoardService = CreativeBoardService.getInstance();

  useEffect(() => {
    if (visible) {
      loadLeaderboard();
    }
  }, [visible, timeframe]);

  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      const data = await tokenService.getModelLeaderboard(timeframe, 100);
      setLeaderboard(data);
    } catch (error) {
      console.error('Error loading leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankColor = (rank: number): string => {
    if (rank === 1) return '#FFD700'; // Gold
    if (rank === 2) return '#C0C0C0'; // Silver
    if (rank === 3) return '#CD7F32'; // Bronze
    return theme.colors.textSecondary;
  };

  const getRankIcon = (rank: number): string => {
    if (rank === 1) return 'trophy';
    if (rank === 2) return 'medal';
    if (rank === 3) return 'medal-outline';
    return 'ellipse-outline';
  };

  if (!visible) return null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>MODELS Leaderboard</Text>
        {onClose && (
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        )}
      </View>

      {/* Timeframe Selector */}
      <View style={[styles.timeframeContainer, { backgroundColor: theme.colors.surface }]}>
        {(['24h', '7d', '30d', 'all'] as Timeframe[]).map((tf) => (
          <TouchableOpacity
            key={tf}
            style={[
              styles.timeframeButton,
              {
                backgroundColor: timeframe === tf ? theme.colors.primary : theme.colors.background,
                borderColor: theme.colors.border,
              },
            ]}
            onPress={() => setTimeframe(tf)}
          >
            <Text
              style={[
                styles.timeframeText,
                { color: timeframe === tf ? theme.colors.background : theme.colors.text },
              ]}
            >
              {tf === 'all' ? 'All Time' : tf.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Leaderboard List */}
      <ScrollView style={styles.list}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
              Loading leaderboard...
            </Text>
          </View>
        ) : leaderboard.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="trophy-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No models on leaderboard yet
            </Text>
          </View>
        ) : (
          leaderboard.map((entry, index) => {
            const rank = index + 1;
            return (
              <View
                key={entry.modelId}
                style={[styles.leaderboardEntry, { backgroundColor: theme.colors.surface }]}
              >
                {/* Rank */}
                <View style={styles.rankContainer}>
                  <Ionicons
                    name={getRankIcon(rank) as any}
                    size={24}
                    color={getRankColor(rank)}
                  />
                  <Text style={[styles.rankText, { color: getRankColor(rank) }]}>
                    #{rank}
                  </Text>
                </View>

                {/* Model Info */}
                <View style={styles.modelInfo}>
                  <Text style={[styles.modelName, { color: theme.colors.text }]}>
                    {entry.modelName}
                  </Text>
                  <Text style={[styles.walletAddress, { color: theme.colors.textSecondary }]}>
                    {entry.walletAddress.substring(0, 8)}...{entry.walletAddress.substring(entry.walletAddress.length - 6)}
                  </Text>
                </View>

                {/* Level & Creative Board */}
                <View style={styles.levelContainer}>
                  <View style={styles.levelBadge}>
                    <Text style={[styles.levelText, { color: theme.colors.primary }]}>
                      Lv. {entry.level}
                    </Text>
                  </View>
                  {entry.creativeBoardId && (
                    <View style={styles.creativeBoardBadge}>
                      <Ionicons
                        name="grid-outline"
                        size={16}
                        color={theme.colors.primary}
                      />
                      <Text style={[styles.creativeBoardText, { color: theme.colors.textSecondary }]}>
                        {entry.creativeBoardType}
                      </Text>
                    </View>
                  )}
                </View>

                {/* XP */}
                <View style={styles.xpContainer}>
                  <Text style={[styles.xpText, { color: theme.colors.textSecondary }]}>
                    {entry.xp.toLocaleString()} XP
                  </Text>
                  <Text style={[styles.hpText, { color: theme.colors.textSecondary }]}>
                    {entry.hp.toLocaleString()} HP
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  timeframeContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  timeframeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  timeframeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  leaderboardEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 12,
  },
  rankContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 60,
    gap: 4,
  },
  rankText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  modelInfo: {
    flex: 1,
  },
  modelName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  walletAddress: {
    fontSize: 12,
  },
  levelContainer: {
    alignItems: 'flex-end',
    gap: 4,
  },
  levelBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
  },
  levelText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  creativeBoardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  creativeBoardText: {
    fontSize: 10,
    textTransform: 'capitalize',
  },
  xpContainer: {
    alignItems: 'flex-end',
    width: 80,
  },
  xpText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  hpText: {
    fontSize: 11,
  },
});

export default ModelLeaderboard;

