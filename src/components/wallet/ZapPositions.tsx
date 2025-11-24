import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import Button from '../Button';
import ZapService, { ZapPosition } from '../../services/ZapService';

interface ZapPositionsProps {
  walletAddress: string;
}

const ZapPositions: React.FC<ZapPositionsProps> = ({ walletAddress }) => {
  const [positions, setPositions] = useState<ZapPosition[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const zapService = ZapService.getInstance();

  useEffect(() => {
    loadPositions();
  }, [walletAddress]);

  const loadPositions = async () => {
    try {
      setLoading(true);
      const positionsData = await zapService.getUserPositions(walletAddress);
      setPositions(positionsData);
    } catch (error) {
      console.error('Error loading positions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPositions();
    setRefreshing(false);
  };

  const handleWithdraw = async (poolId: string, lpTokens: number) => {
    try {
      Alert.alert(
        'ZAP-OUT (Withdraw)',
        '⚠️ IMPORTANT: You can withdraw at ANY TIME!\n\n• You will receive 50% ADA + 50% TOKEN back to your wallet\n• You will STOP earning yield on this position\n• Tokens returned are subject to normal 50% PY burn on claim\n\nContinue with withdrawal?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'ZAP-OUT (Withdraw)',
            style: 'destructive',
            onPress: async () => {
              try {
                const txHash = await zapService.executeZapOut(walletAddress, poolId, lpTokens);
                Alert.alert(
                  'Success!',
                  `ZAP-OUT transaction submitted!\nTx Hash: ${txHash.substring(0, 20)}...\n\nYou will receive your tokens back shortly.`
                );
                await loadPositions(); // Refresh positions
              } catch (error) {
                Alert.alert('Error', error.message || 'Failed to withdraw');
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error withdrawing:', error);
    }
  };

  const handleReinvest = async (poolId: string, harvestedAmount: number) => {
    try {
      Alert.alert(
        'ENHANCE (Reinvest Fees)',
        'Reinvest your harvested fees back into this liquidity position?\n\n• Fees will be split 50/50 for the token pair\n• Reinvested amount will earn additional yield\n• This compounds your earnings over time\n• NO platform fees - only DEX and on-chain fees',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'REINVEST',
            onPress: async () => {
              try {
                const txHash = await zapService.executeReinvest(walletAddress, poolId, harvestedAmount);
                Alert.alert(
                  'Success!',
                  `ENHANCE transaction submitted!\nTx Hash: ${txHash.substring(0, 20)}...\n\nYour fees have been reinvested for compound growth. NO platform fees - only DEX and on-chain fees.`
                );
                await loadPositions(); // Refresh positions
              } catch (error) {
                Alert.alert('Error', error.message || 'Failed to reinvest');
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error reinvesting:', error);
    }
  };

  const getAprColor = (apr: number) => {
    if (apr < 5) return '#EF4444';
    if (apr < 20) return '#F59E0B';
    return '#10B981';
  };

  const getAprBand = (apr: number) => {
    if (apr < 5) return 'Low';
    if (apr < 20) return 'Medium';
    return 'High';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading positions...</Text>
      </View>
    );
  }

  if (positions.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="water" size={48} color="#6B7280" />
        <Text style={styles.emptyTitle}>No ZAP Positions</Text>
        <Text style={styles.emptyText}>
          You don't have any active liquidity positions yet. Start by ZAP-IN some tokens to earn yield!
        </Text>
        <Text style={styles.emptySubtext}>
          💡 Remember: You can withdraw at ANY TIME - no lock-in period!
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <View style={styles.positionsList}>
        {positions.map((position) => (
          <Card key={position.poolId} style={styles.positionCard}>
            <View style={styles.positionHeader}>
              <View style={styles.positionInfo}>
                <Text style={styles.positionTokens}>
                  {position.tokenA}/{position.tokenB}
                </Text>
                <Text style={styles.positionPoolId} numberOfLines={1}>
                  Pool: {position.poolId}
                </Text>
              </View>
              <View style={styles.positionApr}>
                <Text
                  style={[
                    styles.aprValue,
                    { color: getAprColor(position.apr) }
                  ]}
                >
                  {position.apr.toFixed(1)}%
                </Text>
                <Text style={styles.aprBand}>
                  {getAprBand(position.apr)}
                </Text>
              </View>
            </View>

            <View style={styles.positionStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>LP Tokens</Text>
                <Text style={styles.statValue}>
                  {position.lpTokens.toFixed(6)}
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Total Value</Text>
                <Text style={styles.statValue}>
                  {position.totalValue.toFixed(2)} ADA
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Accrued Fees</Text>
                <Text style={styles.statValue}>
                  {position.accruedFees.toFixed(6)} ADA
                </Text>
              </View>
            </View>

            <View style={styles.positionActions}>
              <Button
                title="ZAP-IN More"
                onPress={() => {/* TODO: Navigate to ZAP-IN modal */}}
                style={styles.zapInButton}
              />
              {position.accruedFees > 0 && (
                <Button
                  title="ENHANCE (Reinvest)"
                  onPress={() => handleReinvest(position.poolId, position.accruedFees)}
                  style={styles.reinvestButton}
                />
              )}
              <Button
                title="ZAP-OUT (Withdraw)"
                onPress={() => handleWithdraw(position.poolId, position.lpTokens)}
                style={styles.withdrawButton}
              />
            </View>

            <View style={styles.positionFooter}>
              <Text style={styles.positionDate}>
                Added: {new Date(position.timestamp).toLocaleDateString()}
              </Text>
            </View>
          </Card>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  positionsList: {
    gap: 16,
  },
  positionCard: {
    padding: 16,
  },
  positionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  positionInfo: {
    flex: 1,
  },
  positionTokens: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  positionPoolId: {
    fontSize: 12,
    color: '#6B7280',
  },
  positionApr: {
    alignItems: 'flex-end',
  },
  aprValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 2,
  },
  aprBand: {
    fontSize: 12,
    color: '#6B7280',
  },
  positionStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  positionActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  zapInButton: {
    flex: 1,
    backgroundColor: '#8B5CF6',
  },
  reinvestButton: {
    flex: 1,
    backgroundColor: '#06B6D4',
  },
  withdrawButton: {
    flex: 1,
    backgroundColor: '#EF4444',
  },
  positionFooter: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
  },
  positionDate: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default ZapPositions;
