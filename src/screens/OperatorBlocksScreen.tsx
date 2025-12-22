/**
 * Operator Blocks Screen
 * Web page for seeing incoming blocks from each operator and coins covered in x402 fees
 * 
 * Features:
 * - Shows blocks from each operator
 * - Displays coins covered in x402 fees
 * - Pulsing animation: each 10 people airdropped = +1 pulse
 * - Each pulse is 3 seconds
 * - Rainbow color flow (Purple, Indigo, Blue, Green, Yellow, Orange, Red) - same as Play
 * - Caps out at 70+ recipients
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CloudNetworkService, { Operator } from '../services/CloudNetworkService';
import X402AcceptService from '../services/X402AcceptService';
import FairAirdropQueueService from '../services/FairAirdropQueueService';
import { Animated } from 'react-native';

interface OperatorBlock {
  operatorId: string;
  operatorName: string;
  blockHeight: number;
  blockHash: string;
  timestamp: Date;
  transactionCount: number;
  coinsCovered: string[]; // Coins covered in x402 fees
  x402Fee: number;
}

interface X402Coin {
  symbol: string;
  chain: string;
  totalFees: number;
  transactionCount: number;
  lastUpdated: Date;
}

const OperatorBlocksScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [operators, setOperators] = useState<Operator[]>([]);
  const [blocks, setBlocks] = useState<OperatorBlock[]>([]);
  const [x402Coins, setX402Coins] = useState<X402Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalAirdropRecipients, setTotalAirdropRecipients] = useState(0);
  const [totalCoinCollections, setTotalCoinCollections] = useState(0);
  const [pulseCount, setPulseCount] = useState(0);
  
  // Animation refs
  const pulseAnimations = useRef<Animated.Value[]>([]);
  const colorAnimation = useRef(new Animated.Value(0)).current;

  // Rainbow colors (same as Play): Purple, Indigo, Blue, Green, Yellow, Orange, Red
  const rainbowColors = [
    '#8B5CF6', // Purple
    '#6366F1', // Indigo
    '#3B82F6', // Blue
    '#10B981', // Green
    '#EAB308', // Yellow
    '#F97316', // Orange
    '#EF4444', // Red
  ];

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Calculate pulse count: each 10 events (airdrop recipients + coin collections) = +1 pulse
    const pulseBasis = totalAirdropRecipients + totalCoinCollections;
    const newPulseCount = Math.floor(pulseBasis / 10);
    const cappedPulseCount = Math.min(newPulseCount, 7); // Cap at 7 pulses (70+ recipients)
    setPulseCount(cappedPulseCount);
    
    // Initialize pulse animations for all pulses
    while (pulseAnimations.current.length < cappedPulseCount) {
      pulseAnimations.current.push(new Animated.Value(0));
    }
    
    // Remove excess animations if count decreased
    if (pulseAnimations.current.length > cappedPulseCount) {
      pulseAnimations.current = pulseAnimations.current.slice(0, cappedPulseCount);
    }
  }, [totalAirdropRecipients, totalCoinCollections]);

  useEffect(() => {
    // Start pulse animations (each pulse is 3 seconds)
    pulseAnimations.current.forEach((anim, index) => {
      // Stop any existing animation
      anim.stopAnimation();
      anim.setValue(0);
      
      // Start new animation with 3 second cycle
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 1,
            duration: 1500, // Half of 3 seconds (1.5s up)
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 1500, // Half of 3 seconds (1.5s down)
            useNativeDriver: true,
          }),
        ])
      ).start();
    });

    // Start rainbow color animation (cycling through all colors)
    colorAnimation.stopAnimation();
    colorAnimation.setValue(0);
    
    Animated.loop(
      Animated.sequence(
        rainbowColors.map((_, index) =>
          Animated.timing(colorAnimation, {
            toValue: index + 1,
            duration: 1000,
            useNativeDriver: false,
          })
        )
      )
    ).start();
  }, [pulseCount]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load operators from all clouds
      const cloudNetworkService = CloudNetworkService.getInstance();
      const allClouds = await cloudNetworkService.getAllCloudNetworks('revenue');
      
      // Collect all operators from all clouds
      const allOperators: Operator[] = [];
      for (const cloud of allClouds) {
        const cloudOperators = await cloudNetworkService.getCloudOperators(cloud.cloudId);
        allOperators.push(...cloudOperators);
      }
      
      // If no operators found, create mock data
      if (allOperators.length === 0) {
        allOperators.push(
          {
            id: 'op1',
            name: 'Operator 1',
            downtime: 0.1,
            uptime: 99.9,
            profits: 10000,
            blocks: 5000,
            fees: 0.01,
            chains: ['cardano', 'ergo'],
            qp: 5000,
            coinsEarned: 100,
            airdropsValidated: 50,
            rank: 1,
          },
          {
            id: 'op2',
            name: 'Operator 2',
            downtime: 0.2,
            uptime: 99.8,
            profits: 8000,
            blocks: 4000,
            fees: 0.01,
            chains: ['cardano'],
            qp: 4000,
            coinsEarned: 80,
            airdropsValidated: 40,
            rank: 2,
          }
        );
      }
      
      setOperators(allOperators);

      // Load recent blocks from operators
      const recentBlocks = await loadOperatorBlocks();
      setBlocks(recentBlocks);

      // Load x402 coins
      const coins = await loadX402Coins();
      setX402Coins(coins);
      setTotalCoinCollections(
        coins.reduce((sum, c) => sum + (c.transactionCount || 0), 0)
      );

      // Load airdrop recipients count
      const queueService = FairAirdropQueueService.getInstance();
      const queueStatus = await queueService.getQueueStatus();
      const queue = await queueService.getQueue();
      setTotalAirdropRecipients(queue.length);
    } catch (error) {
      console.error('Error loading operator blocks:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadOperatorBlocks = async (): Promise<OperatorBlock[]> => {
    // In production, this would fetch from blockchain/operator APIs
    const mockBlocks: OperatorBlock[] = operators.map((op, index) => ({
      operatorId: op.id,
      operatorName: op.name,
      blockHeight: 1000000 + index,
      blockHash: `0x${Math.random().toString(16).substr(2, 64)}`,
      timestamp: new Date(),
      transactionCount: Math.floor(Math.random() * 100) + 10,
      coinsCovered: ['ADA', 'ERG', 'BTC', 'IAG', 'BASE', 'SNEK', 'QP', 'PY', 'CO', 'COIN'],
      x402Fee: 0.01,
    }));

    return mockBlocks;
  };

  const loadX402Coins = async (): Promise<X402Coin[]> => {
    if (!user?.userId) return [];

    const x402Service = X402AcceptService.getInstance();
    const settings = await x402Service.getAcceptAllSettings(user.userId);
    
    // Get coins covered in x402 fees (prioritize ADA, ERG, BTC, IAG, BASE + accepted list)
    const coreCoins = ['ADA', 'ERG', 'BTC', 'IAG', 'BASE'];
    const allSymbols = Array.from(new Set([...coreCoins, ...settings.acceptedTokens]));

    const coins: X402Coin[] = allSymbols.map(symbol => ({
      symbol,
      chain: symbol === 'BTC' ? 'bitcoin' : symbol === 'ERG' ? 'ergo' : 'cardano',
      totalFees: Math.random() * 1000,
      transactionCount: Math.floor(Math.random() * 10000),
      lastUpdated: new Date(),
    }));

    return coins;
  };

  const getCurrentColor = (): string => {
    const currentValue = colorAnimation._value || 0;
    const colorIndex = Math.floor(currentValue) % rainbowColors.length;
    return rainbowColors[colorIndex] || rainbowColors[0];
  };

  const getPulseScale = (index: number): Animated.AnimatedInterpolation => {
    if (index >= pulseAnimations.current.length) {
      return new Animated.Value(1);
    }
    return pulseAnimations.current[index].interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.2],
    });
  };

  const getPulseOpacity = (index: number): Animated.AnimatedInterpolation => {
    if (index >= pulseAnimations.current.length) {
      return new Animated.Value(1);
    }
    return pulseAnimations.current[index].interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 1],
    });
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Operator Blocks & X402 Fees
        </Text>
        <View style={styles.liveBadge}>
          <Text style={[styles.liveDot, { backgroundColor: getCurrentColor() }]} />
          <Text style={[styles.liveText, { color: theme.colors.text }]}>LIVE</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Total Recipients
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {totalAirdropRecipients}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Coin Collections
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {totalCoinCollections.toLocaleString()}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Active Pulses
            </Text>
            <Text style={[styles.statValue, { color: getCurrentColor() }]}>
              {pulseCount}
            </Text>
          </View>
        </View>
      </View>

      {/* Pulsing Indicator */}
      <View style={styles.pulseContainer}>
        {Array.from({ length: pulseCount }).map((_, index) => (
          <Animated.View
            key={index}
            style={[
              styles.pulseCircle,
              {
                backgroundColor: rainbowColors[index % rainbowColors.length],
                transform: [{ scale: getPulseScale(index) }],
                opacity: getPulseOpacity(index),
              },
            ]}
          />
        ))}
      </View>

      {/* X402 Coins Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Coins Covered in X402 Fees
        </Text>
        <View style={styles.coinsGrid}>
          {x402Coins.map((coin, index) => (
            <View
              key={coin.symbol}
              style={[
                styles.coinCard,
                {
                  backgroundColor: theme.colors.surface || theme.colors.background,
                  borderColor: rainbowColors[index % rainbowColors.length],
                },
              ]}
            >
              <Text style={[styles.coinSymbol, { color: rainbowColors[index % rainbowColors.length] }]}>
                {coin.symbol}
              </Text>
              <Text style={[styles.coinChain, { color: theme.colors.textSecondary }]}>
                {coin.chain}
              </Text>
              <Text style={[styles.coinFees, { color: theme.colors.text }]}>
                ${coin.totalFees.toFixed(2)}
              </Text>
              <Text style={[styles.coinTxs, { color: theme.colors.textSecondary }]}>
                {coin.transactionCount.toLocaleString()} txs
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Operator Blocks Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Incoming Blocks from Operators
        </Text>
        {operators.map((operator) => {
          const operatorBlocks = blocks.filter(b => b.operatorId === operator.id);
          return (
            <View
              key={operator.id}
              style={[
                styles.operatorCard,
                { backgroundColor: theme.colors.surface || theme.colors.background },
              ]}
            >
              <View style={styles.operatorHeader}>
                <Text style={[styles.operatorName, { color: theme.colors.text }]}>
                  {operator.name}
                </Text>
                <Text style={[styles.operatorRank, { color: theme.colors.primary }]}>
                  Rank #{operator.rank}
                </Text>
              </View>
              
              <View style={styles.operatorStats}>
                <View style={styles.operatorStat}>
                  <Text style={[styles.operatorStatLabel, { color: theme.colors.textSecondary }]}>
                    Blocks
                  </Text>
                  <Text style={[styles.operatorStatValue, { color: theme.colors.text }]}>
                    {operator.blocks.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.operatorStat}>
                  <Text style={[styles.operatorStatLabel, { color: theme.colors.textSecondary }]}>
                    Fees
                  </Text>
                  <Text style={[styles.operatorStatValue, { color: theme.colors.text }]}>
                    {operator.fees.toFixed(4)}%
                  </Text>
                </View>
                <View style={styles.operatorStat}>
                  <Text style={[styles.operatorStatLabel, { color: theme.colors.textSecondary }]}>
                    Chains
                  </Text>
                  <Text style={[styles.operatorStatValue, { color: theme.colors.text }]}>
                    {operator.chains.join(', ')}
                  </Text>
                </View>
              </View>

              {/* Recent Blocks */}
              <View style={styles.blocksList}>
                {operatorBlocks.slice(0, 5).map((block) => (
                  <View
                    key={block.blockHash}
                    style={[
                      styles.blockItem,
                      { borderLeftColor: rainbowColors[Math.floor(Math.random() * rainbowColors.length)] },
                    ]}
                  >
                    <View style={styles.blockHeader}>
                      <Text style={[styles.blockHeight, { color: theme.colors.text }]}>
                        Block #{block.blockHeight}
                      </Text>
                      <Text style={[styles.blockTime, { color: theme.colors.textSecondary }]}>
                        {block.timestamp.toLocaleTimeString()}
                      </Text>
                    </View>
                    <Text style={[styles.blockHash, { color: theme.colors.textSecondary }]}>
                      {block.blockHash.substring(0, 16)}...
                    </Text>
                    <View style={styles.blockDetails}>
                      <Text style={[styles.blockDetail, { color: theme.colors.textSecondary }]}>
                        {block.transactionCount} transactions
                      </Text>
                      <Text style={[styles.blockDetail, { color: theme.colors.textSecondary }]}>
                        X402 Fee: ${block.x402Fee.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.coinsList}>
                      {block.coinsCovered.map((coin) => (
                        <View
                          key={coin}
                          style={[
                            styles.coinBadge,
                            {
                              backgroundColor: rainbowColors[coin.charCodeAt(0) % rainbowColors.length] + '20',
                              borderColor: rainbowColors[coin.charCodeAt(0) % rainbowColors.length],
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.coinBadgeText,
                              { color: rainbowColors[coin.charCodeAt(0) % rainbowColors.length] },
                            ]}
                          >
                            {coin}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  pulseContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginBottom: 32,
    minHeight: 60,
  },
  pulseCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  coinsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  coinCard: {
    width: '30%',
    minWidth: 100,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  coinSymbol: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  coinChain: {
    fontSize: 12,
    marginBottom: 8,
  },
  coinFees: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  coinTxs: {
    fontSize: 12,
  },
  operatorCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  operatorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  operatorName: {
    fontSize: 18,
    fontWeight: '700',
  },
  operatorRank: {
    fontSize: 14,
    fontWeight: '600',
  },
  operatorStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  operatorStat: {
    flex: 1,
  },
  operatorStatLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  operatorStatValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  blocksList: {
    gap: 12,
  },
  blockItem: {
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  blockHeight: {
    fontSize: 16,
    fontWeight: '600',
  },
  blockTime: {
    fontSize: 12,
  },
  blockHash: {
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  blockDetails: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  blockDetail: {
    fontSize: 12,
  },
  coinsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  coinBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
  },
  coinBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
});

export default OperatorBlocksScreen;

