/**
 * Queue Airdrop Speed Service
 * 
 * Calculates dynamic button speed based on 24-hour airdrop amounts
 * Speed ranges from 1s to 3s based on QP ranges (+50%/-50%)
 */

import CustomQueueService from './CustomQueueService';
import QualityPointsService from './QualityPointsService';

export interface AirdropSpeedConfig {
  baseSpeed: number; // Base speed in seconds (1-3s range)
  qpRange: {
    min: number; // Minimum QP for -50% speed (1s)
    max: number; // Maximum QP for +50% speed (3s)
  };
  reverseTrailCorrelation: boolean; // Trail effect reverse correlated
}

export interface AirdropSpeedResult {
  buttonSpeed: number; // Calculated speed in seconds (1-3s)
  trailSpeed: number; // Trail effect speed (reverse correlated if enabled)
  qpAmount: number; // Current QP amount
  qpPercentage: number; // QP percentage in range (0-100%)
}

class QueueAirdropSpeedService {
  private static instance: QueueAirdropSpeedService;
  private readonly WINDOW_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

  private constructor() {}

  public static getInstance(): QueueAirdropSpeedService {
    if (!QueueAirdropSpeedService.instance) {
      QueueAirdropSpeedService.instance = new QueueAirdropSpeedService();
    }
    return QueueAirdropSpeedService.instance;
  }

  /**
   * Calculate dynamic speed based on 24h airdrop amount and QP
   */
  async calculateSpeed(
    queueId: string,
    walletAddress: string,
    config: AirdropSpeedConfig
  ): Promise<AirdropSpeedResult> {
    try {
      // Get 24-hour airdrop amount for this queue
      const airdropAmount = await this.get24HourAirdropAmount(queueId);
      
      // Get QP for wallet
      const qpService = QualityPointsService.getInstance();
      const qpAmount = await qpService.getTotalQP(walletAddress) || 0;

      // Calculate QP percentage in range
      const qpRange = config.qpRange.max - config.qpRange.min;
      const qpOffset = qpAmount - config.qpRange.min;
      const qpPercentage = Math.max(0, Math.min(100, (qpOffset / qpRange) * 100)));

      // Calculate button speed: 1s (min) to 3s (max) based on QP
      // +50% QP = 3s, -50% QP = 1s
      // Linear interpolation: speed = 1 + (qpPercentage / 100) * 2
      const buttonSpeed = 1 + (qpPercentage / 100) * 2; // 1s to 3s

      // Trail speed: reverse correlated if enabled
      // +50% QP = 3s trail, -50% QP = 1s trail
      let trailSpeed = buttonSpeed;
      if (config.reverseTrailCorrelation) {
        trailSpeed = 3 - (qpPercentage / 100) * 2; // Reverse: 3s to 1s
      }

      return {
        buttonSpeed: Math.max(1, Math.min(3, buttonSpeed)),
        trailSpeed: Math.max(1, Math.min(3, trailSpeed)),
        qpAmount,
        qpPercentage,
      };
    } catch (error) {
      console.error('Error calculating speed:', error);
      // Return default speed
      return {
        buttonSpeed: config.baseSpeed,
        trailSpeed: config.baseSpeed,
        qpAmount: 0,
        qpPercentage: 50, // Middle of range
      };
    }
  }

  /**
   * Get 24-hour airdrop amount for a queue
   */
  private async get24HourAirdropAmount(queueId: string): Promise<number> {
    try {
      const customQueueService = CustomQueueService.getInstance();
      const queue = customQueueService.getQueue(queueId);
      
      if (!queue) {
        return 0;
      }

      // Get queue entries
      const entries = customQueueService.getQueueEntries(queueId);
      const now = new Date();
      const windowStart = new Date(now.getTime() - this.WINDOW_DURATION_MS);

      // Calculate total airdrop amount in last 24 hours
      // This would need to integrate with actual airdrop tracking
      // For now, return a mock value based on queue size
      const recentEntries = entries.filter(e => {
        const entryDate = new Date(e.joinedAt);
        return entryDate >= windowStart;
      });

      // Mock calculation: assume each entry represents some airdrop amount
      // In real implementation, this would track actual airdrop transactions
      return recentEntries.length * 100; // Placeholder
    } catch (error) {
      console.error('Error getting 24h airdrop amount:', error);
      return 0;
    }
  }
}

export default QueueAirdropSpeedService;




