/**
 * PYChatTab - 24-hour rewards display in chat format
 * 
 * Features:
 * - Chat-style display of rewards from last 24 hours
 * - Shows ECO, LITE, OP rewards
 * - Real-time updates
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import MiningService from '../../services/MiningService';
import WalletInfluxService from '../../services/WalletInfluxService';

interface PYChatTabProps {
  walletAddress?: string;
}

const PYChatTab: React.FC<PYChatTabProps> = ({ walletAddress }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [rewards, setRewards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const miningService = MiningService.getInstance();
  const influxService = WalletInfluxService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      load24HourRewards();
      // Refresh every 30 seconds
      const interval = setInterval(load24HourRewards, 30000);
      return () => clearInterval(interval);
    }
  }, [user?.userId, walletAddress]);

  const load24HourRewards = async () => {
    if (!user?.userId || !walletAddress) return;

    try {
      setLoading(true);
      
      // Get mining rewards
      const miningRewards = await miningService.getRecentRewards(user.userId, 100);
      
      // Get wallet influx (24-hour window)
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const influx = await influxService.getWalletInflux(
        user.userId,
        walletAddress,
        yesterday.toISOString().split('T')[0],
        now.toISOString().split('T')[0]
      );

      // Combine and format rewards
      const allRewards: any[] = [];

      // Add mining rewards
      miningRewards.forEach((reward) => {
        allRewards.push({
          id: `mining_${reward.timestamp.getTime()}`,
          type: 'mining',
          nodeType: reward.nodeType,
          amount: reward.amount,
          token: 'QP',
          timestamp: reward.timestamp,
          description: `${reward.nodeType.toUpperCase()} Node reward`,
        });
      });

      // Add influx rewards
      influx.items.forEach((item) => {
        allRewards.push({
          id: item.id,
          type: item.type,
          amount: item.amount,
          token: 'PY',
          timestamp: new Date(item.timestamp),
          description: item.description,
          adaValue: item.adaValue,
        });
      });

      // Sort by timestamp (newest first)
      allRewards.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

      setRewards(allRewards);
    } catch (error) {
      console.error('Error loading 24-hour rewards:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (date: Date): string => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `${hours}h ago`;
    } else if (minutes > 0) {
      return `${minutes}m ago`;
    } else {
      return 'Just now';
    }
  };

  const getNodeIcon = (nodeType: string): string => {
    switch (nodeType) {
      case 'eco':
        return 'leaf';
      case 'lite':
        return 'flash';
      case 'operator':
        return 'server';
      default:
        return 'diamond';
    }
  };

  const getNodeColor = (nodeType: string): string => {
    switch (nodeType) {
      case 'eco':
        return '#10B981';
      case 'lite':
        return '#F59E0B';
      case 'operator':
        return '#3B82F6';
      default:
        return theme.colors.primary;
    }
  };

  const styles = createStyles(theme);

  if (loading && rewards.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Ionicons name="time-outline" size={20} color={theme.colors.textSecondary} />
        <Text style={[styles.headerText, { color: theme.colors.text }]}>
          Last 24 Hours
        </Text>
      </View>

      {rewards.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No rewards in the last 24 hours
          </Text>
        </View>
      ) : (
        rewards.map((reward) => (
          <View key={reward.id} style={styles.rewardMessage}>
            <View style={styles.messageHeader}>
              <View style={styles.messageLeft}>
                {reward.nodeType && (
                  <Ionicons
                    name={getNodeIcon(reward.nodeType) as any}
                    size={16}
                    color={getNodeColor(reward.nodeType)}
                  />
                )}
                <Text style={[styles.rewardType, { color: theme.colors.text }]}>
                  {reward.nodeType ? reward.nodeType.toUpperCase() : reward.type.toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.timestamp, { color: theme.colors.textSecondary }]}>
                {formatTime(reward.timestamp)}
              </Text>
            </View>
            <Text style={[styles.rewardDescription, { color: theme.colors.text }]}>
              {reward.description}
            </Text>
            <View style={styles.rewardAmount}>
              <Text style={[styles.amountText, { color: theme.colors.primary }]}>
                +{reward.amount.toFixed(4)} {reward.token}
              </Text>
              {reward.adaValue && (
                <Text style={[styles.adaValue, { color: theme.colors.textSecondary }]}>
                  {reward.adaValue.toFixed(4)} ADA
                </Text>
              )}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      padding: 16,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 16,
    },
    headerText: {
      fontSize: 16,
      fontWeight: '600',
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 48,
    },
    emptyText: {
      fontSize: 14,
      marginTop: 16,
    },
    rewardMessage: {
      backgroundColor: theme.colors.cardBackground || theme.colors.background,
      borderRadius: 12,
      padding: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    messageHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    messageLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    rewardType: {
      fontSize: 12,
      fontWeight: '600',
    },
    timestamp: {
      fontSize: 11,
    },
    rewardDescription: {
      fontSize: 14,
      marginBottom: 8,
    },
    rewardAmount: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    amountText: {
      fontSize: 16,
      fontWeight: '700',
    },
    adaValue: {
      fontSize: 12,
    },
  });

export default PYChatTab;





