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
  Animated,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CloudNetworkService, { Operator } from '../services/CloudNetworkService';
import X402AcceptService from '../services/X402AcceptService';
import FairAirdropQueueService from '../services/FairAirdropQueueService';
import { Ionicons } from '@expo/vector-icons';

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

interface IncomingTransaction {
  id: string;
  coinSymbol: string;
  chain: string;
  amount: number;
  fromAddress: string;
  toAddress: string;
  transactionHash: string;
  timestamp: Date;
  isX402: boolean; // Whether this coin is set as x402 (cloud feature)
  eventType: 'airdrop' | 'collection' | 'transfer' | 'mining' | 'queue' | 'other';
}

interface X402Coin {
  symbol: string;
  chain: string;
  totalFees: number;
  transactionCount: number;
  lastUpdated: Date;
  isX402Enabled: boolean; // Cloud feature - requires cloud connection
}

const OperatorBlocksScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [operators, setOperators] = useState<Operator[]>([]);
  const [blocks, setBlocks] = useState<OperatorBlock[]>([]);
  const [x402Coins, setX402Coins] = useState<X402Coin[]>([]);
  const [incomingTransactions, setIncomingTransactions] = useState<IncomingTransaction[]>([]);
  const [allCoins, setAllCoins] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalEvents, setTotalEvents] = useState(0); // All events (transactions, airdrops, collections, etc.)
  const [pulseCount, setPulseCount] = useState(0);
  const [hasCloudConnection, setHasCloudConnection] = useState(false);
  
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
    // Calculate pulse count: each 10 events = +1 pulse
    // Events include: transactions, airdrops, collections, queue entries, etc.
    const newPulseCount = Math.floor(totalEvents / 10);
    const cappedPulseCount = Math.min(newPulseCount, 7); // Cap at 7 pulses (70+ events)
    setPulseCount(cappedPulseCount);
    
    // Initialize pulse animations for all pulses
    while (pulseAnimations.current.length < cappedPulseCount) {
      pulseAnimations.current.push(new Animated.Value(0));
    }
    
    // Remove excess animations if count decreased
    if (pulseAnimations.current.length > cappedPulseCount) {
      pulseAnimations.current = pulseAnimations.current.slice(0, cappedPulseCount);
    }
  }, [totalEvents]);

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

      // Check cloud connection (required for x402)
      const x402Service = X402AcceptService;
      const hasCloud = user?.userId ? await x402Service.hasCloudConnection(user.userId) : false;
      setHasCloudConnection(hasCloud);

      // Load all incoming transactions for all coins
      const transactions = await loadIncomingTransactions();
      setIncomingTransactions(transactions);
      
      // Extract all unique coins from transactions
      const uniqueCoins = Array.from(new Set(transactions.map(tx => tx.coinSymbol)));
      setAllCoins(uniqueCoins);

      // Count all events (every transaction is an event)
      setTotalEvents(transactions.length);

      // Load x402 coins (cloud feature - only if cloud connected)
      if (hasCloud && user?.userId) {
        const coins = await loadX402Coins(user.userId, transactions);
        setX402Coins(coins);
      } else {
        setX402Coins([]);
      }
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

  const loadIncomingTransactions = async (): Promise<IncomingTransaction[]> => {
    if (!user?.userId) return [];

    // Get all incoming transactions from queues (x402 can read from facilitator positions)
    const queueService = FairAirdropQueueService.getInstance();
    const queueStatus = await queueService.getQueueStatus();
    
    // Get transactions from all coins (ADA, ERG, BTC, IAG, BASE, SNEK, QP, PY, CO, COIN, etc.)
    const allCoins = ['ADA', 'ERG', 'BTC', 'IAG', 'BASE', 'SNEK', 'QP', 'PY', 'CO', 'COIN'];
    
    // Build transactions from queue status (position determines rewards)
    // Note: getQueue() is private, so we use queue status to estimate transactions
    const estimatedQueueSize = queueStatus.totalPlayers || 0;
    const transactions: IncomingTransaction[] = [];
    
    // Create transactions based on queue status
    for (let i = 0; i < Math.min(estimatedQueueSize, 50); i++) {
      // Determine coin from common tokens
      const coinSymbol = ['PY', 'QP', 'CO', 'COIN'][i % 4];
      const chain = i % 2 === 0 ? 'cardano' : 'ergo';
      
      transactions.push({
        id: `tx_queue_${i}`,
        coinSymbol,
        chain,
        amount: 0, // Would be calculated from queue position
        fromAddress: '', // Operator/facilitator address
        toAddress: `addr_${i}`,
        transactionHash: `pending_queue_${i}`,
        timestamp: new Date(Date.now() - i * 60000), // Staggered timestamps
        isX402: false, // Will be set based on cloud feature
        eventType: 'queue' as const,
      });
    }

    // Add mock incoming transactions for all coins
    allCoins.forEach((coin, coinIndex) => {
      for (let i = 0; i < 5; i++) {
        transactions.push({
          id: `tx_${coin}_${coinIndex}_${i}`,
          coinSymbol: coin,
          chain: coin === 'BTC' ? 'bitcoin' : coin === 'ERG' ? 'ergo' : 'cardano',
          amount: Math.random() * 1000,
          fromAddress: `addr_${Math.random().toString(36).substr(2, 9)}`,
          toAddress: `addr_${Math.random().toString(36).substr(2, 9)}`,
          transactionHash: `0x${Math.random().toString(16).substr(2, 64)}`,
          timestamp: new Date(Date.now() - Math.random() * 3600000), // Last hour
          isX402: false,
          eventType: ['airdrop', 'collection', 'transfer', 'mining'][Math.floor(Math.random() * 4)] as any,
        });
      }
    });

    return transactions.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  };

  const loadX402Coins = async (userId: string, transactions: IncomingTransaction[]): Promise<X402Coin[]> => {
    const x402Service = X402AcceptService;
    const settings = await x402Service.getAcceptAllSettings(userId);
    
    // Get all coins from incoming transactions
    const allCoinSymbols = Array.from(new Set(transactions.map(tx => tx.coinSymbol)));
    
    // Get coins covered in x402 fees (cloud feature)
    const coreCoins = ['ADA', 'ERG', 'BTC', 'IAG', 'BASE'];
    const x402EnabledCoins = Array.from(new Set([...coreCoins, ...settings.acceptedTokens]));

    const coins: X402Coin[] = allCoinSymbols.map(symbol => {
      const isX402Enabled = x402EnabledCoins.includes(symbol);
      const coinTxs = transactions.filter(tx => tx.coinSymbol === symbol);
      
      return {
        symbol,
        chain: symbol === 'BTC' ? 'bitcoin' : symbol === 'ERG' ? 'ergo' : 'cardano',
        totalFees: coinTxs.length * 0.01, // Calculate from actual transactions
        transactionCount: coinTxs.length,
        lastUpdated: new Date(),
        isX402Enabled, // Cloud feature - requires cloud connection
      };
    });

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
              Total Events
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {totalEvents.toLocaleString()}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Incoming Txs
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {incomingTransactions.length.toLocaleString()}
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

      {/* All Coins - Incoming Transactions Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          All Coins - Incoming Transactions
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.coinsGrid}>
            {allCoins.map((coin, index) => {
              const coinTxs = incomingTransactions.filter(tx => tx.coinSymbol === coin);
              const x402Coin = x402Coins.find(c => c.symbol === coin);
              
              return (
                <View
                  key={coin}
                  style={[
                    styles.coinCard,
                    {
                      backgroundColor: theme.colors.surface || theme.colors.background,
                      borderColor: rainbowColors[index % rainbowColors.length],
                      borderWidth: x402Coin?.isX402Enabled ? 3 : 2,
                    },
                  ]}
                >
                  <View style={styles.coinHeader}>
                    <Text style={[styles.coinSymbol, { color: rainbowColors[index % rainbowColors.length] }]}>
                      {coin}
                    </Text>
                    {x402Coin?.isX402Enabled && (
                      <View style={[styles.x402Badge, { backgroundColor: rainbowColors[index % rainbowColors.length] }]}>
                        <Text style={styles.x402BadgeText}>X402</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.coinChain, { color: theme.colors.textSecondary }]}>
                    {coinTxs[0]?.chain || 'cardano'}
                  </Text>
                  <Text style={[styles.coinFees, { color: theme.colors.text }]}>
                    {coinTxs.length} incoming
                  </Text>
                  {x402Coin && (
                    <Text style={[styles.coinTxs, { color: theme.colors.textSecondary }]}>
                      ${x402Coin.totalFees.toFixed(2)} fees
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* X402 Coins Section (Cloud Feature) */}
      {hasCloudConnection ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              X402 Coins (Cloud Feature)
            </Text>
            <View style={styles.cloudBadge}>
              <Ionicons name="cloud" size={16} color={theme.colors.primary} />
              <Text style={[styles.cloudBadgeText, { color: theme.colors.primary }]}>
                Cloud Required
              </Text>
            </View>
          </View>
          {x402Coins.length > 0 ? (
            <View style={styles.coinsGrid}>
              {x402Coins.filter(c => c.isX402Enabled).map((coin, index) => (
                <View
                  key={coin.symbol}
                  style={[
                    styles.coinCard,
                    {
                      backgroundColor: theme.colors.surface || theme.colors.background,
                      borderColor: rainbowColors[index % rainbowColors.length],
                      borderWidth: 3,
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
          ) : (
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No coins set as X402. Enable X402 for coins in settings (requires cloud connection).
            </Text>
          )}
        </View>
      ) : (
        <View style={styles.section}>
          <View style={styles.cloudRequiredCard}>
            <Ionicons name="cloud-outline" size={32} color={theme.colors.textSecondary} />
            <Text style={[styles.cloudRequiredText, { color: theme.colors.text }]}>
              X402 is a Cloud Feature
            </Text>
            <Text style={[styles.cloudRequiredDescription, { color: theme.colors.textSecondary }]}>
              Connect a cloud provider (OAuth, rent, or hardware) to enable X402 coin settings.
            </Text>
          </View>
        </View>
      )}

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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cloudBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  cloudBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  coinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  x402Badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  x402BadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    padding: 16,
  },
  cloudRequiredCard: {
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.05)',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  cloudRequiredText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  cloudRequiredDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default OperatorBlocksScreen;

