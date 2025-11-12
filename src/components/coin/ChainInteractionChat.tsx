/**
 * Chain Interaction Chat Component
 * Shows how a coin/token interacts with other chains
 * Custom chat on coin page showing chain relationships
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ChainInteractionChatService, { ChainInteractionMessage } from '../../services/ChainInteractionChatService';
import MultiChainBridgeService from '../../services/MultiChainBridgeService';

interface ChainInteractionChatProps {
  coinSymbol: string;
  coinName: string;
}

const ChainInteractionChat: React.FC<ChainInteractionChatProps> = ({ coinSymbol, coinName }) => {
  const [messages, setMessages] = useState<ChainInteractionMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{
    totalChains: number;
    totalVolume24h: number;
    totalTransactions: number;
    bridgeProtocols: string[];
  } | null>(null);

  const chatService = ChainInteractionChatService;
  const bridgeService = MultiChainBridgeService;

  useEffect(() => {
    loadInteractions();
  }, [coinSymbol]);

  const loadInteractions = async () => {
    try {
      setLoading(true);
      const [interactionMessages, interactionStats] = await Promise.all([
        chatService.getInteractionMessages(coinSymbol),
        chatService.getInteractionStats(coinSymbol)
      ]);
      setMessages(interactionMessages);
      setStats(interactionStats);
    } catch (error) {
      console.error('Error loading chain interactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInteractionIcon = (type: ChainInteractionMessage['interactionType']) => {
    switch (type) {
      case 'bridge':
        return 'swap-horizontal';
      case 'swap':
        return 'repeat';
      case 'airdrop':
        return 'gift';
      case 'migration':
        return 'arrow-forward';
      case 'wrapped':
        return 'cube';
      default:
        return 'link';
    }
  };

  const getInteractionColor = (type: ChainInteractionMessage['interactionType']) => {
    switch (type) {
      case 'bridge':
        return '#3B82F6'; // Blue
      case 'swap':
        return '#10B981'; // Green
      case 'airdrop':
        return '#F59E0B'; // Amber
      case 'migration':
        return '#8B5CF6'; // Purple
      case 'wrapped':
        return '#EF4444'; // Red
      default:
        return '#6B7280'; // Gray
    }
  };

  const formatVolume = (volume?: number) => {
    if (!volume) return 'N/A';
    if (volume >= 1e9) return `$${(volume / 1e9).toFixed(2)}B`;
    if (volume >= 1e6) return `$${(volume / 1e6).toFixed(2)}M`;
    if (volume >= 1e3) return `$${(volume / 1e3).toFixed(2)}K`;
    return `$${volume.toFixed(2)}`;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#3154A5" />
      </View>
    );
  }

  if (messages.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>
          No chain interactions found for {coinName}
        </Text>
        <Text style={styles.emptySubtext}>
          This coin may not have bridged or interacted with other chains yet
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Stats Header */}
      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.totalChains}</Text>
            <Text style={styles.statLabel}>Chains</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatVolume(stats.totalVolume24h)}</Text>
            <Text style={styles.statLabel}>24h Volume</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.totalTransactions.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Transactions</Text>
          </View>
          {stats.bridgeProtocols.length > 0 && (
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.bridgeProtocols.length}</Text>
              <Text style={styles.statLabel}>Bridges</Text>
            </View>
          )}
        </View>
      )}

      {/* Chat Messages */}
      <ScrollView 
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
      >
        {messages.map((message) => {
          const color = getInteractionColor(message.interactionType);
          const icon = getInteractionIcon(message.interactionType);

          return (
            <View key={message.id} style={styles.messageBubble}>
              <View style={styles.messageHeader}>
                <View style={[styles.chainBadge, { backgroundColor: `${color}20` }]}>
                  <Ionicons name={icon as any} size={16} color={color} />
                  <Text style={[styles.chainName, { color }]}>
                    {message.chainName}
                  </Text>
                </View>
                <Text style={styles.timestamp}>
                  {new Date(message.timestamp).toLocaleTimeString()}
                </Text>
              </View>
              
              <Text style={styles.messageText}>{message.message}</Text>
              
              {message.data && (
                <View style={styles.messageData}>
                  {message.data.volume && (
                    <View style={styles.dataItem}>
                      <Ionicons name="trending-up" size={12} color="#6B7280" />
                      <Text style={styles.dataText}>
                        {formatVolume(message.data.volume)} 24h
                      </Text>
                    </View>
                  )}
                  {message.data.transactions && (
                    <View style={styles.dataItem}>
                      <Ionicons name="swap-horizontal" size={12} color="#6B7280" />
                      <Text style={styles.dataText}>
                        {message.data.transactions.toLocaleString()} txs
                      </Text>
                    </View>
                  )}
                  {message.data.bridgeProtocol && (
                    <View style={styles.dataItem}>
                      <Ionicons name="link" size={12} color="#6B7280" />
                      <Text style={styles.dataText}>
                        {message.data.bridgeProtocol}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Add Interaction Button */}
      <TouchableOpacity 
        style={styles.addButton}
        onPress={() => {
          // Open modal to add new chain interaction
        }}
      >
        <Ionicons name="add-circle-outline" size={20} color="#3154A5" />
        <Text style={styles.addButtonText}>Add Chain Interaction</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    color: '#6B7280',
    textTransform: 'uppercase',
  },
  messagesContainer: {
    maxHeight: 400,
  },
  messagesContent: {
    gap: 12,
  },
  messageBubble: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#3154A5',
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  chainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chainName: {
    fontSize: 12,
    fontWeight: '600',
  },
  timestamp: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  messageText: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
    marginBottom: 8,
  },
  messageData: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  dataItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dataText: {
    fontSize: 11,
    color: '#6B7280',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
});

export default ChainInteractionChat;

