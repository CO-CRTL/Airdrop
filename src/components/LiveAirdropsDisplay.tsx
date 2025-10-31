/**
 * Live Airdrops Display Component
 * Shows recent airdrops and how far they progressed through the queue
 * Helps users understand their position relative to airdrop distribution
 */

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import FairAirdropQueueService from '../services/FairAirdropQueueService';
import { MultiChainAirdropBatch } from '../services/FairAirdropQueueService';

interface LiveAirdropsDisplayProps {
  currentUserId?: string;
  userQueuePosition?: number;
  totalPlayers?: number;
}

interface AirdropDisplayData {
  batch: MultiChainAirdropBatch;
  progress: {
    startPosition: number;
    endPosition: number;
    totalRecipients: number;
    maxQueuePosition: number;
  };
  relevanceToUser: 'upcoming' | 'passed' | 'current';
}

const LiveAirdropsDisplay: React.FC<LiveAirdropsDisplayProps> = ({
  currentUserId,
  userQueuePosition,
  totalPlayers
}) => {
  const { theme } = useTheme();
  const [airdrops, setAirdrops] = useState<AirdropDisplayData[]>([]);
  const [loading, setLoading] = useState(true);
  const queueService = FairAirdropQueueService.getInstance();

  useEffect(() => {
    loadLiveAirdrops();
    const interval = setInterval(loadLiveAirdrops, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, [currentUserId, userQueuePosition]);

  const loadLiveAirdrops = async () => {
    try {
      setLoading(true);
      const batches = await queueService.getRecentBatches(10);
      
      const airdropsData: AirdropDisplayData[] = [];
      
      for (const batch of batches) {
        const progress = await queueService.getAirdropQueueProgress(batch.batchId);
        
        if (progress) {
          let relevanceToUser: 'upcoming' | 'passed' | 'current' = 'passed';
          
          if (userQueuePosition !== undefined) {
            if (userQueuePosition <= progress.endPosition && userQueuePosition >= progress.startPosition) {
              relevanceToUser = 'current';
            } else if (userQueuePosition > progress.endPosition) {
              relevanceToUser = 'passed';
            } else {
              relevanceToUser = 'upcoming';
            }
          }
          
          airdropsData.push({
            batch,
            progress,
            relevanceToUser
          });
        }
      }
      
      setAirdrops(airdropsData);
    } catch (error) {
      console.error('Error loading live airdrops:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRelevanceColor = (relevance: string) => {
    switch (relevance) {
      case 'current':
        return '#10B981'; // Green - airdrop covered user
      case 'upcoming':
        return '#3B82F6'; // Blue - airdrop hasn't reached user yet
      case 'passed':
        return '#6B7280'; // Gray - airdrop already passed user
      default:
        return theme.colors.textSecondary;
    }
  };

  const getRelevanceIcon = (relevance: string) => {
    switch (relevance) {
      case 'current':
        return 'checkmark-circle';
      case 'upcoming':
        return 'arrow-forward-circle';
      case 'passed':
        return 'checkmark-done-circle';
      default:
        return 'information-circle';
    }
  };

  const styles = createStyles(theme);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading airdrops...</Text>
      </View>
    );
  }

  if (airdrops.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>No recent airdrops</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="gift" size={20} color={theme.colors.primary} />
        <Text style={styles.title}>Live Airdrops</Text>
      </View>
      
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        horizontal={true}
        showsHorizontalScrollIndicator={false}
      >
        {airdrops.map((airdrop, index) => {
          const progressPercent = totalPlayers 
            ? ((airdrop.progress.maxQueuePosition / totalPlayers) * 100).toFixed(1)
            : '0';
          
          return (
            <View key={index} style={styles.airdropCard}>
              <View style={styles.airdropHeader}>
                <View style={[
                  styles.relevanceBadge,
                  { backgroundColor: getRelevanceColor(airdrop.relevanceToUser) + '20' }
                ]}>
                  <Ionicons 
                    name={getRelevanceIcon(airdrop.relevanceToUser) as any} 
                    size={16} 
                    color={getRelevanceColor(airdrop.relevanceToUser)} 
                  />
                  <Text style={[
                    styles.relevanceText,
                    { color: getRelevanceColor(airdrop.relevanceToUser) }
                  ]}>
                    {airdrop.relevanceToUser.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.timestamp}>
                  {new Date(airdrop.batch.createdAt).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </Text>
              </View>

              <View style={styles.progressInfo}>
                <Text style={styles.progressLabel}>Queue Progress</Text>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill,
                      { 
                        width: `${progressPercent}%`,
                        backgroundColor: getRelevanceColor(airdrop.relevanceToUser)
                      }
                    ]} 
                  />
                  {userQueuePosition !== undefined && (
                    <View 
                      style={[
                        styles.userPositionMarker,
                        { 
                          left: `${(userQueuePosition / (totalPlayers || 1)) * 100}%`
                        }
                      ]} 
                    />
                  )}
                </View>
                <Text style={styles.progressText}>
                  Position {airdrop.progress.startPosition} - {airdrop.progress.endPosition}
                  {userQueuePosition !== undefined && (
                    <Text style={styles.userPositionText}>
                      {' '}(You: {userQueuePosition})
                    </Text>
                  )}
                </Text>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Ionicons name="people" size={14} color={theme.colors.textSecondary} />
                  <Text style={styles.statText}>{airdrop.progress.totalRecipients} recipients</Text>
                </View>
                <View style={styles.stat}>
                  <Ionicons name="flash" size={14} color={theme.colors.textSecondary} />
                  <Text style={styles.statText}>
                    {airdrop.batch.chainDistribution.cardano.recipients + airdrop.batch.chainDistribution.ergo.recipients} chains
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 20,
  },
  scrollView: {
    flexDirection: 'row',
  },
  airdropCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    minWidth: 200,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  airdropHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  relevanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  relevanceText: {
    fontSize: 10,
    fontWeight: '700',
  },
  timestamp: {
    fontSize: 10,
    color: theme.colors.textSecondary,
  },
  progressInfo: {
    marginBottom: 12,
  },
  progressLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginBottom: 6,
  },
  progressBar: {
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  userPositionMarker: {
    position: 'absolute',
    top: -2,
    width: 3,
    height: 12,
    backgroundColor: '#FF0080',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 11,
    color: theme.colors.text,
    fontFamily: 'monospace',
  },
  userPositionText: {
    fontWeight: '700',
    color: '#FF0080',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 10,
    color: theme.colors.textSecondary,
  },
});

export default LiveAirdropsDisplay;

