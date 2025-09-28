import { Platform } from 'react-native';

export interface MiningStats {
  totalSteps: number;
  totalClicks: number;
  totalCoEarned: number;
  totalUsers: number;
  totalSettlements: number;
  averageStepsPerUser: number;
  averageClicksPerUser: number;
  averageCoPerUser: number;
  lastSettlementDate: Date;
  nextSettlementDate: Date;
}

export interface UserMiningData {
  userId: string;
  walletAddress: string;
  totalSteps: number;
  totalClicks: number;
  totalCoEarned: number;
  lastMiningDate: Date;
  isActive: boolean;
}

export interface SettlementData {
  settlementId: string;
  date: Date;
  totalCoDistributed: number;
  totalUsers: number;
  averageCoPerUser: number;
  onChainTxHash?: string;
  status: 'pending' | 'completed' | 'failed';
}

export default class MiningStatsService {
  private static instance: MiningStatsService;
  private stats: MiningStats | null = null;
  private lastUpdate: Date | null = null;

  private constructor() {}

  public static getInstance(): MiningStatsService {
    if (!MiningStatsService.instance) {
      MiningStatsService.instance = new MiningStatsService();
    }
    return MiningStatsService.instance;
  }

  /**
   * Get platform-wide mining statistics
   */
  public async getPlatformStats(): Promise<MiningStats> {
    try {
      // Check if we have recent cached data
      if (this.stats && this.lastUpdate && this.isDataFresh()) {
        return this.stats;
      }

      // Fetch fresh data from CloudWatch and database
      const stats = await this.fetchPlatformStats();
      this.stats = stats;
      this.lastUpdate = new Date();

      return stats;
    } catch (error) {
      console.error('Error fetching platform stats:', error);
      // Return cached data if available, otherwise return default
      return this.stats || this.getDefaultStats();
    }
  }

  /**
   * Get user-specific mining data
   */
  public async getUserMiningData(userId: string): Promise<UserMiningData | null> {
    try {
      // In a real implementation, this would query your database
      // For now, return mock data
      return {
        userId,
        walletAddress: 'addr1...', // Would be fetched from user profile
        totalSteps: 15420,
        totalClicks: 3420,
        totalCoEarned: 1250.75,
        lastMiningDate: new Date(),
        isActive: true
      };
    } catch (error) {
      console.error('Error fetching user mining data:', error);
      return null;
    }
  }

  /**
   * Get settlement history
   */
  public async getSettlementHistory(limit: number = 10): Promise<SettlementData[]> {
    try {
      // In a real implementation, this would query your database
      // For now, return mock data
      return [
        {
          settlementId: 'settlement_001',
          date: new Date('2024-01-15'),
          totalCoDistributed: 50000,
          totalUsers: 150,
          averageCoPerUser: 333.33,
          onChainTxHash: '0x123...',
          status: 'completed'
        },
        {
          settlementId: 'settlement_002',
          date: new Date('2024-01-14'),
          totalCoDistributed: 48000,
          totalUsers: 145,
          averageCoPerUser: 331.03,
          onChainTxHash: '0x456...',
          status: 'completed'
        }
      ];
    } catch (error) {
      console.error('Error fetching settlement history:', error);
      return [];
    }
  }

  /**
   * Get next settlement time (02:00 UTC daily)
   */
  public getNextSettlementTime(): Date {
    const now = new Date();
    const nextSettlement = new Date();
    nextSettlement.setUTCHours(2, 0, 0, 0);
    
    // If it's already past 02:00 UTC today, set for tomorrow
    if (now.getTime() > nextSettlement.getTime()) {
      nextSettlement.setUTCDate(nextSettlement.getUTCDate() + 1);
    }
    
    return nextSettlement;
  }

  /**
   * Get time until next settlement
   */
  public getTimeUntilNextSettlement(): {
    hours: number;
    minutes: number;
    seconds: number;
    totalMs: number;
  } {
    const now = new Date();
    const nextSettlement = this.getNextSettlementTime();
    const diffMs = nextSettlement.getTime() - now.getTime();
    
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
    
    return {
      hours,
      minutes,
      seconds,
      totalMs: diffMs
    };
  }

  /**
   * Fetch platform stats from CloudWatch and database
   */
  private async fetchPlatformStats(): Promise<MiningStats> {
    try {
      // In a real implementation, you would:
      // 1. Query CloudWatch for on-chain CO rewards data
      // 2. Query your database for aggregated mining data
      // 3. Calculate statistics
      
      // Mock implementation
      const totalSteps = 1250000;
      const totalClicks = 280000;
      const totalCoEarned = 50000;
      const totalUsers = 150;
      const totalSettlements = 45;
      
      return {
        totalSteps,
        totalClicks,
        totalCoEarned,
        totalUsers,
        totalSettlements,
        averageStepsPerUser: Math.round(totalSteps / totalUsers),
        averageClicksPerUser: Math.round(totalClicks / totalUsers),
        averageCoPerUser: Math.round(totalCoEarned / totalUsers),
        lastSettlementDate: new Date('2024-01-15T02:00:00Z'),
        nextSettlementDate: this.getNextSettlementTime()
      };
    } catch (error) {
      console.error('Error fetching platform stats:', error);
      throw error;
    }
  }

  /**
   * Get CloudWatch metrics for on-chain CO rewards
   */
  private async getCloudWatchMetrics(): Promise<any> {
    try {
      // In a real implementation, you would use AWS SDK to query CloudWatch
      // This would fetch metrics from your Lambda functions that handle settlements
      
      if (Platform.OS === 'web') {
        // Use AWS SDK for web
        // const cloudwatch = new AWS.CloudWatch();
        // return await cloudwatch.getMetricStatistics(params).promise();
      } else {
        // For mobile, you might need to use a backend API endpoint
        // that queries CloudWatch on your behalf
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching CloudWatch metrics:', error);
      return null;
    }
  }

  /**
   * Check if cached data is still fresh (less than 5 minutes old)
   */
  private isDataFresh(): boolean {
    if (!this.lastUpdate) return false;
    
    const fiveMinutesAgo = new Date();
    fiveMinutesAgo.setMinutes(fiveMinutesAgo.getMinutes() - 5);
    
    return this.lastUpdate > fiveMinutesAgo;
  }

  /**
   * Get default stats when data is unavailable
   */
  private getDefaultStats(): MiningStats {
    return {
      totalSteps: 0,
      totalClicks: 0,
      totalCoEarned: 0,
      totalUsers: 0,
      totalSettlements: 0,
      averageStepsPerUser: 0,
      averageClicksPerUser: 0,
      averageCoPerUser: 0,
      lastSettlementDate: new Date(),
      nextSettlementDate: this.getNextSettlementTime()
    };
  }

  /**
   * Format large numbers for display
   */
  public formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  /**
   * Format CO amount for display
   */
  public formatCoAmount(amount: number): string {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  /**
   * Get settlement status
   */
  public getSettlementStatus(): 'pending' | 'in-progress' | 'completed' | 'failed' {
    const now = new Date();
    const nextSettlement = this.getNextSettlementTime();
    const lastSettlement = new Date(nextSettlement);
    lastSettlement.setUTCDate(lastSettlement.getUTCDate() - 1);
    
    // Check if we're within 1 hour of settlement time
    const oneHourBefore = new Date(nextSettlement);
    oneHourBefore.setUTCHours(oneHourBefore.getUTCHours() - 1);
    
    if (now >= oneHourBefore && now < nextSettlement) {
      return 'in-progress';
    } else if (now >= nextSettlement) {
      return 'pending';
    } else {
      return 'completed';
    }
  }
}

