/**
 * Airdrop Visualization Bar Component
 * Shows overlapping airdrops on a timeline with hover details
 * Displays ADA/ERG values, wallet counts, and holder stats
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import FairAirdropQueueService from '../services/FairAirdropQueueService';
import { MultiChainAirdropBatch } from '../services/FairAirdropQueueService';

interface AirdropVisualizationBarProps {
  userId?: string;
  userQueuePosition?: number;
  totalPlayers?: number;
  chain?: 'ada' | 'erg' | 'all';
}

interface AirdropSegment {
  batch: MultiChainAirdropBatch;
  startPercent: number;
  endPercent: number;
  adaValue: number;
  ergValue: number;
  uniqueWallets: number;
  holders: number;
  startPosition: number;
  endPosition: number;
  chain: 'ada' | 'erg' | 'both';
}

interface HoverState {
  visible: boolean;
  x: number;
  y: number;
  data: AirdropSegment | null;
}

const AirdropVisualizationBar: React.FC<AirdropVisualizationBarProps> = ({
  userId,
  userQueuePosition,
  totalPlayers,
  chain = 'all'
}) => {
  const { theme } = useTheme();
  const [segments, setSegments] = useState<AirdropSegment[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoverState, setHoverState] = useState<HoverState>({
    visible: false,
    x: 0,
    y: 0,
    data: null
  });
  const barRef = useRef<View>(null);

  const queueService = FairAirdropQueueService.getInstance();

  useEffect(() => {
    loadAirdrops();
    const interval = setInterval(loadAirdrops, 10000);
    return () => clearInterval(interval);
  }, [chain, totalPlayers]);

  const loadAirdrops = async () => {
    try {
      setLoading(true);
      const batches = await queueService.getRecentBatches(20);
      
      const airdropSegments: AirdropSegment[] = [];
      
      for (const batch of batches) {
        // Filter by chain
        if (chain !== 'all') {
          if (chain === 'ada' && batch.chainDistribution.cardano.recipients === 0) continue;
          if (chain === 'erg' && batch.chainDistribution.ergo.recipients === 0) continue;
        }

        const progress = await queueService.getAirdropQueueProgress(batch.batchId);
        
        if (progress && totalPlayers) {
          const startPercent = (progress.startPosition / totalPlayers) * 100;
          const endPercent = (progress.endPosition / totalPlayers) * 100;
          
          // Calculate unique wallets (recipients)
          const uniqueWallets = batch.recipients.length;
          
          // Calculate holders (estimate based on tokens)
          const totalTokens = batch.tokens.reduce((sum, t) => sum + t.quantity, 0);
          const holders = uniqueWallets; // Each recipient is a holder
          
          // Get ADA and ERG values
          const adaValue = batch.chainDistribution.cardano.amount || 0;
          const ergValue = batch.chainDistribution.ergo.amount || 0;
          
          const batchChain: 'ada' | 'erg' | 'both' = 
            batch.chainDistribution.cardano.recipients > 0 && batch.chainDistribution.ergo.recipients > 0 ? 'both' :
            batch.chainDistribution.cardano.recipients > 0 ? 'ada' : 'erg';
          
          airdropSegments.push({
            batch,
            startPercent: Math.max(0, startPercent),
            endPercent: Math.min(100, endPercent),
            adaValue,
            ergValue,
            uniqueWallets,
            holders,
            startPosition: progress.startPosition,
            endPosition: progress.endPosition,
            chain: batchChain
          });
        }
      }
      
      // Sort by start position (newest on top)
      airdropSegments.sort((a, b) => 
        b.batch.createdAt.getTime() - a.batch.createdAt.getTime()
      );
      
      setSegments(airdropSegments);
    } catch (error) {
      console.error('Error loading airdrops:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBarPress = (event: any, segment: AirdropSegment) => {
    const { pageX, pageY } = event.nativeEvent;
    setHoverState({
      visible: true,
      x: pageX,
      y: pageY - 150, // Position above the bar
      data: segment
    });

    // Auto-hide after 5 seconds
    setTimeout(() => {
      setHoverState(prev => ({ ...prev, visible: false }));
    }, 5000);
  };

  // Rainbow colors for queue visualization (happiness and joy theme)
  const rainbowColors = [
    '#FF0080', '#FF4DA6', '#FF7FCC', '#FF99D9', 
    '#FFB3E6', '#FFCCF2', '#FFE5F9', '#FFFFFF',
    '#E5F9FF', '#CCF2FF', '#B3E6FF', '#99D9FF',
    '#7FCCFF', '#4DA6FF', '#0080FF', '#0066FF'
  ];

  const getSegmentColor = (segmentChain: string, opacity: number = 1, index: number = 0) => {
    // Use rainbow colors for visual appeal
    const rainbowIndex = index % rainbowColors.length;
    const baseColor = rainbowColors[rainbowIndex];
    
    // Convert hex to rgba with opacity
    const r = parseInt(baseColor.slice(1, 3), 16);
    const g = parseInt(baseColor.slice(3, 5), 16);
    const b = parseInt(baseColor.slice(5, 7), 16);
    
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  const styles = createStyles(theme);

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading airdrops...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="pulse" size={16} color={theme.colors.primary} />
        <Text style={styles.title}>Airdrop Timeline</Text>
        {userQueuePosition !== undefined && totalPlayers && (
          <View style={styles.userPositionBadge}>
            <Text style={styles.userPositionText}>
              Your Position: {userQueuePosition} / {totalPlayers}
            </Text>
          </View>
        )}
      </View>

      <View 
        style={styles.barContainer}
        ref={barRef}
      >
        {/* Background bar with rainbow border */}
        <View 
          style={[
            styles.backgroundBar,
            {
              borderColor: rainbowColors[0],
              borderWidth: 2,
            }
          ]}
        >
          {/* User position marker - rainbow colored */}
          {userQueuePosition !== undefined && totalPlayers && (
            <View 
              style={[
                styles.userMarker,
                { 
                  left: `${(userQueuePosition / totalPlayers) * 100}%`,
                  backgroundColor: rainbowColors[(userQueuePosition % rainbowColors.length)],
                  shadowColor: rainbowColors[(userQueuePosition % rainbowColors.length)],
                }
              ]} 
            />
          )}

          {/* Airdrop segments - overlapping */}
          {segments.map((segment, index) => {
            const width = Math.max(1, segment.endPercent - segment.startPercent);
            const left = segment.startPercent;
            
            return (
              <TouchableOpacity
                key={segment.batch.batchId}
                style={[
                  styles.segment,
                  {
                    left: `${left}%`,
                    width: `${width}%`,
                    backgroundColor: getSegmentColor(segment.chain, 0.8 - (index * 0.03), index),
                    zIndex: segments.length - index, // Newest on top
                    borderColor: getSegmentColor(segment.chain, 1, index),
                    borderWidth: 2,
                    minHeight: 20 + (index * 3), // Overlap effect - creates rainbow stack
                  }
                ]}
                onPress={(e) => handleBarPress(e, segment)}
                activeOpacity={0.8}
              >
                {index === 0 && (
                  <View style={styles.segmentLabel}>
                    <Ionicons 
                      name={segment.chain === 'both' ? 'apps' : segment.chain === 'ada' ? 'logo-bitcoin' : 'flash'} 
                      size={10} 
                      color="#FFFFFF" 
                    />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {/* Position labels */}
          <View style={styles.positionLabels}>
            <Text style={styles.positionLabel}>0</Text>
            <Text style={styles.positionLabel}>
              {totalPlayers ? Math.floor(totalPlayers / 2) : '...'}
            </Text>
            <Text style={styles.positionLabel}>{totalPlayers || '...'}</Text>
          </View>
        </View>
      </View>

      {/* Hover Tooltip */}
      {hoverState.visible && hoverState.data && (
        <View 
          style={[
            styles.tooltip,
            { 
              left: hoverState.x - 150,
              top: hoverState.y,
            }
          ]}
        >
          <View style={styles.tooltipHeader}>
            <Ionicons 
              name={hoverState.data.chain === 'both' ? 'apps' : hoverState.data.chain === 'ada' ? 'logo-bitcoin' : 'flash'} 
              size={16} 
              color={getSegmentColor(hoverState.data.chain, 1)} 
            />
            <Text style={styles.tooltipTitle}>Airdrop Details</Text>
          </View>

          <View style={styles.tooltipSection}>
            <Text style={styles.tooltipLabel}>Chain:</Text>
            <Text style={styles.tooltipValue}>
              {hoverState.data.chain === 'both' ? 'Cardano + ERGO' : 
               hoverState.data.chain === 'ada' ? 'Cardano (ADA)' : 'ERGO'}
            </Text>
          </View>

          <View style={styles.tooltipRow}>
            <View style={styles.tooltipStat}>
              <Text style={styles.tooltipLabel}>ADA Value</Text>
              <Text style={[styles.tooltipValue, styles.adaValue]}>
                {hoverState.data.adaValue > 0 ? `${hoverState.data.adaValue.toFixed(2)} ADA` : 'N/A'}
              </Text>
            </View>
            <View style={styles.tooltipStat}>
              <Text style={styles.tooltipLabel}>ERG Value</Text>
              <Text style={[styles.tooltipValue, styles.ergValue]}>
                {hoverState.data.ergValue > 0 ? `${hoverState.data.ergValue.toFixed(2)} ERG` : 'N/A'}
              </Text>
            </View>
          </View>

          <View style={styles.tooltipRow}>
            <View style={styles.tooltipStat}>
              <Text style={styles.tooltipLabel}>Unique Wallets</Text>
              <Text style={styles.tooltipValue}>{hoverState.data.uniqueWallets}</Text>
            </View>
            <View style={styles.tooltipStat}>
              <Text style={styles.tooltipLabel}>Holders</Text>
              <Text style={styles.tooltipValue}>{hoverState.data.holders}</Text>
            </View>
          </View>

          <View style={styles.tooltipSection}>
            <Text style={styles.tooltipLabel}>Queue Range:</Text>
            <Text style={styles.tooltipValue}>
              Position {hoverState.data.startPosition} - {hoverState.data.endPosition}
            </Text>
          </View>

          <View style={styles.tooltipSection}>
            <Text style={styles.tooltipLabel}>Time:</Text>
            <Text style={styles.tooltipValue}>
              {new Date(hoverState.data.batch.createdAt).toLocaleString()}
            </Text>
          </View>
        </View>
      )}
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
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
    flex: 1,
  },
  userPositionBadge: {
    backgroundColor: '#FF008020',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  userPositionText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FF0080',
  },
  loadingText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 20,
  },
  barContainer: {
    position: 'relative',
    height: 80,
  },
  backgroundBar: {
    position: 'relative',
    width: '100%',
    height: 60,
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'visible',
  },
  userMarker: {
    position: 'absolute',
    top: -5,
    width: 3,
    height: 70,
    backgroundColor: '#FF0080',
    borderRadius: 2,
    zIndex: 1000,
    shadowColor: '#FF0080',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 10,
  },
  segment: {
    position: 'absolute',
    top: 0,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentLabel: {
    position: 'absolute',
    top: 4,
    left: 4,
  },
  positionLabels: {
    position: 'absolute',
    bottom: -20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  positionLabel: {
    fontSize: 9,
    color: theme.colors.textSecondary,
    fontFamily: 'monospace',
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 12,
    minWidth: 250,
    maxWidth: 300,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 10000,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tooltipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  tooltipTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  tooltipSection: {
    marginBottom: 8,
  },
  tooltipRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  tooltipStat: {
    flex: 1,
  },
  tooltipLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  tooltipValue: {
    fontSize: 12,
    color: theme.colors.text,
    fontFamily: 'monospace',
  },
  adaValue: {
    color: '#0047FF',
    fontWeight: '700',
  },
  ergValue: {
    color: '#FF6B35',
    fontWeight: '700',
  },
});

export default AirdropVisualizationBar;

