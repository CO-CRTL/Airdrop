/**
 * Airdrop Snapshot Service
 * Tracks and manages airdrop distributions for transparency and analytics
 * 
 * Key Features:
 * - Complete distribution history
 * - Donator tracking
 * - Recipient analytics
 * - Fee transparency
 * - Windows score correlation
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AirdropSnapshot } from './MultiTokenAirdropService';

export interface SnapshotAnalytics {
  totalSnapshots: number;
  totalRecipients: number;
  totalTokensDistributed: number;
  totalFeesPaid: number;
  averageBatchSize: number;
  topDonators: Array<{
    address: string;
    totalDonations: number;
    totalRecipients: number;
  }>;
  distributionByToken: Array<{
    tokenName: string;
    totalDistributed: number;
    totalRecipients: number;
  }>;
  queueEfficiency: {
    averageQueuePosition: number;
    fastestDistribution: number;
    slowestDistribution: number;
  };
}

export interface SnapshotFilter {
  startDate?: Date;
  endDate?: Date;
  donatorAddress?: string;
  tokenName?: string;
  minRecipients?: number;
}

class AirdropSnapshotService {
  private static instance: AirdropSnapshotService;
  private readonly SNAPSHOTS_KEY = 'airdrop_snapshots';
  private readonly ANALYTICS_KEY = 'snapshot_analytics';
  
  private constructor() {}

  public static getInstance(): AirdropSnapshotService {
    if (!AirdropSnapshotService.instance) {
      AirdropSnapshotService.instance = new AirdropSnapshotService();
    }
    return AirdropSnapshotService.instance;
  }

  /**
   * Get all snapshots with optional filtering
   */
  public async getSnapshots(filter?: SnapshotFilter): Promise<AirdropSnapshot[]> {
    try {
      const stored = await AsyncStorage.getItem(this.SNAPSHOTS_KEY);
      if (!stored) return [];

      let snapshots = JSON.parse(stored).map((snapshot: any) => ({
        ...snapshot,
        timestamp: new Date(snapshot.timestamp)
      }));

      // Apply filters
      if (filter) {
        if (filter.startDate) {
          snapshots = snapshots.filter(s => s.timestamp >= filter.startDate!);
        }
        if (filter.endDate) {
          snapshots = snapshots.filter(s => s.timestamp <= filter.endDate!);
        }
        if (filter.donatorAddress) {
          snapshots = snapshots.filter(s => s.donatorAddress === filter.donatorAddress);
        }
        if (filter.tokenName) {
          snapshots = snapshots.filter(s => 
            s.tokensDistributed.some(token => token.assetName === filter.tokenName)
          );
        }
        if (filter.minRecipients) {
          snapshots = snapshots.filter(s => s.totalRecipients >= filter.minRecipients!);
        }
      }

      return snapshots;
    } catch (error) {
      console.error('Error getting snapshots:', error);
      return [];
    }
  }

  /**
   * Get snapshot by ID
   */
  public async getSnapshot(snapshotId: string): Promise<AirdropSnapshot | null> {
    try {
      const snapshots = await this.getSnapshots();
      return snapshots.find(s => s.snapshotId === snapshotId) || null;
    } catch (error) {
      console.error('Error getting snapshot:', error);
      return null;
    }
  }

  /**
   * Get analytics for snapshots
   */
  public async getAnalytics(filter?: SnapshotFilter): Promise<SnapshotAnalytics> {
    try {
      const snapshots = await this.getSnapshots(filter);
      
      if (snapshots.length === 0) {
        return {
          totalSnapshots: 0,
          totalRecipients: 0,
          totalTokensDistributed: 0,
          totalFeesPaid: 0,
          averageBatchSize: 0,
          topDonators: [],
          distributionByToken: [],
          queueEfficiency: {
            averageQueuePosition: 0,
            fastestDistribution: 0,
            slowestDistribution: 0
          }
        };
      }

      // Calculate basic metrics
      const totalRecipients = snapshots.reduce((sum, s) => sum + s.totalRecipients, 0);
      const totalFeesPaid = snapshots.reduce((sum, s) => sum + s.feePaid, 0);
      const totalTokensDistributed = snapshots.reduce((sum, s) => 
        sum + s.tokensDistributed.reduce((tokenSum, token) => tokenSum + token.quantity, 0), 0
      );

      // Top donators
      const donatorMap = new Map<string, { totalDonations: number; totalRecipients: number }>();
      snapshots.forEach(snapshot => {
        const existing = donatorMap.get(snapshot.donatorAddress) || { totalDonations: 0, totalRecipients: 0 };
        donatorMap.set(snapshot.donatorAddress, {
          totalDonations: existing.totalDonations + 1,
          totalRecipients: existing.totalRecipients + snapshot.totalRecipients
        });
      });

      const topDonators = Array.from(donatorMap.entries())
        .map(([address, data]) => ({ address, ...data }))
        .sort((a, b) => b.totalRecipients - a.totalRecipients)
        .slice(0, 10);

      // Distribution by token
      const tokenMap = new Map<string, { totalDistributed: number; totalRecipients: number }>();
      snapshots.forEach(snapshot => {
        snapshot.tokensDistributed.forEach(token => {
          const existing = tokenMap.get(token.assetName) || { totalDistributed: 0, totalRecipients: 0 };
          tokenMap.set(token.assetName, {
            totalDistributed: existing.totalDistributed + token.quantity,
            totalRecipients: existing.totalRecipients + snapshot.totalRecipients
          });
        });
      });

      const distributionByToken = Array.from(tokenMap.entries())
        .map(([tokenName, data]) => ({ tokenName, ...data }))
        .sort((a, b) => b.totalDistributed - a.totalDistributed);

      // Queue efficiency
      const queuePositions = snapshots.map(s => s.queuePosition).filter(p => p >= 0);
      const averageQueuePosition = queuePositions.length > 0 
        ? queuePositions.reduce((sum, pos) => sum + pos, 0) / queuePositions.length 
        : 0;

      return {
        totalSnapshots: snapshots.length,
        totalRecipients,
        totalTokensDistributed,
        totalFeesPaid,
        averageBatchSize: totalRecipients / snapshots.length,
        topDonators,
        distributionByToken,
        queueEfficiency: {
          averageQueuePosition,
          fastestDistribution: Math.min(...queuePositions),
          slowestDistribution: Math.max(...queuePositions)
        }
      };
    } catch (error) {
      console.error('Error getting analytics:', error);
      return {
        totalSnapshots: 0,
        totalRecipients: 0,
        totalTokensDistributed: 0,
        totalFeesPaid: 0,
        averageBatchSize: 0,
        topDonators: [],
        distributionByToken: [],
        queueEfficiency: {
          averageQueuePosition: 0,
          fastestDistribution: 0,
          slowestDistribution: 0
        }
      };
    }
  }

  /**
   * Get recent snapshots
   */
  public async getRecentSnapshots(limit: number = 10): Promise<AirdropSnapshot[]> {
    try {
      const snapshots = await this.getSnapshots();
      return snapshots
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting recent snapshots:', error);
      return [];
    }
  }

  /**
   * Get snapshots by donator
   */
  public async getSnapshotsByDonator(donatorAddress: string): Promise<AirdropSnapshot[]> {
    try {
      return await this.getSnapshots({ donatorAddress });
    } catch (error) {
      console.error('Error getting snapshots by donator:', error);
      return [];
    }
  }

  /**
   * Get snapshots by date range
   */
  public async getSnapshotsByDateRange(startDate: Date, endDate: Date): Promise<AirdropSnapshot[]> {
    try {
      return await this.getSnapshots({ startDate, endDate });
    } catch (error) {
      console.error('Error getting snapshots by date range:', error);
      return [];
    }
  }

  /**
   * Get distribution statistics
   */
  public async getDistributionStats(): Promise<{
    totalDistributions: number;
    totalValue: number;
    averageValue: number;
    mostActiveDay: string;
    peakHour: number;
  }> {
    try {
      const snapshots = await this.getSnapshots();
      
      if (snapshots.length === 0) {
        return {
          totalDistributions: 0,
          totalValue: 0,
          averageValue: 0,
          mostActiveDay: '',
          peakHour: 0
        };
      }

      const totalValue = snapshots.reduce((sum, s) => sum + s.feePaid, 0);
      const averageValue = totalValue / snapshots.length;

      // Find most active day
      const dayCounts = new Map<string, number>();
      snapshots.forEach(snapshot => {
        const day = snapshot.timestamp.toDateString();
        dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
      });
      const mostActiveDay = Array.from(dayCounts.entries())
        .sort((a, b) => b[1] - a[1])[0]?.[0] || '';

      // Find peak hour
      const hourCounts = new Map<number, number>();
      snapshots.forEach(snapshot => {
        const hour = snapshot.timestamp.getHours();
        hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
      });
      const peakHour = Array.from(hourCounts.entries())
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 0;

      return {
        totalDistributions: snapshots.length,
        totalValue,
        averageValue,
        mostActiveDay,
        peakHour
      };
    } catch (error) {
      console.error('Error getting distribution stats:', error);
      return {
        totalDistributions: 0,
        totalValue: 0,
        averageValue: 0,
        mostActiveDay: '',
        peakHour: 0
      };
    }
  }

  /**
   * Export snapshots data
   */
  public async exportSnapshots(): Promise<string> {
    try {
      const snapshots = await this.getSnapshots();
      return JSON.stringify(snapshots, null, 2);
    } catch (error) {
      console.error('Error exporting snapshots:', error);
      return '[]';
    }
  }

  /**
   * Clear old snapshots (cleanup)
   */
  public async clearOldSnapshots(daysToKeep: number = 30): Promise<{ removed: number; message: string }> {
    try {
      const snapshots = await this.getSnapshots();
      const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
      
      const initialCount = snapshots.length;
      const filteredSnapshots = snapshots.filter(s => s.timestamp >= cutoffDate);
      const removed = initialCount - filteredSnapshots.length;
      
      if (removed > 0) {
        await AsyncStorage.setItem(this.SNAPSHOTS_KEY, JSON.stringify(filteredSnapshots));
      }

      return {
        removed,
        message: `Removed ${removed} old snapshots`
      };
    } catch (error) {
      console.error('Error clearing old snapshots:', error);
      return { removed: 0, message: 'Failed to clear old snapshots' };
    }
  }
}

export default AirdropSnapshotService;
