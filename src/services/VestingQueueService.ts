/**
 * Vesting Queue Service
 * 
 * Instead of pools (which go to discount), use vesting schedules
 * Vesting schedules can go STRAIGHT into queues OR be manually airdropped
 * Suppresses pumps/dumps and rug pools
 * Community-driven mechanics and call-outs
 */

export interface VestingSchedule {
  scheduleId: string;
  tokenAssetId: string;
  policyId?: string;
  totalAmount: number;
  vestingPeriod: number; // Days
  releaseSchedule: 'linear' | 'cliff' | 'custom';
  distributionMethod: 'queue' | 'manual_airdrop' | 'both'; // Can go to queue OR manual airdrop
  queueId?: string; // Goes directly into queue if distributionMethod includes 'queue'
  createdAt: Date;
  startDate: Date;
  endDate: Date;
  releasedAmount: number;
  remainingAmount: number;
  communityCallouts: string[]; // Community-driven mechanics
  antiRugMechanisms: {
    maxWithdrawPerPeriod: number;
    cooldownPeriod: number;
    communityVoteRequired: boolean;
  };
  status: 'active' | 'completed' | 'paused' | 'cancelled';
}

export interface VestingRelease {
  releaseId: string;
  scheduleId: string;
  amount: number;
  releaseDate: Date;
  distributionMethod: 'queue' | 'manual_airdrop';
  queueId?: string;
  airdropRecipients?: string[]; // For manual airdrop
  txHash?: string;
  status: 'pending' | 'completed' | 'failed';
}

class VestingQueueService {
  private static instance: VestingQueueService;
  private schedules: Map<string, VestingSchedule> = new Map(); // scheduleId -> VestingSchedule
  private releases: Map<string, VestingRelease[]> = new Map(); // scheduleId -> Releases[]

  private constructor() {}

  public static getInstance(): VestingQueueService {
    if (!VestingQueueService.instance) {
      VestingQueueService.instance = new VestingQueueService();
    }
    return VestingQueueService.instance;
  }

  /**
   * Create vesting schedule
   * Can go to queue OR manual airdrop
   */
  async createVestingSchedule(params: {
    tokenAssetId: string;
    policyId?: string;
    totalAmount: number;
    vestingPeriod: number;
    releaseSchedule: 'linear' | 'cliff' | 'custom';
    distributionMethod: 'queue' | 'manual_airdrop' | 'both';
    queueId?: string;
    startDate: Date;
    communityCallouts?: string[];
    antiRugMechanisms?: {
      maxWithdrawPerPeriod: number;
      cooldownPeriod: number;
      communityVoteRequired: boolean;
    };
  }): Promise<VestingSchedule> {
    const scheduleId = `vesting_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const endDate = new Date(params.startDate);
    endDate.setDate(endDate.getDate() + params.vestingPeriod);

    const schedule: VestingSchedule = {
      scheduleId,
      tokenAssetId: params.tokenAssetId,
      policyId: params.policyId,
      totalAmount: params.totalAmount,
      vestingPeriod: params.vestingPeriod,
      releaseSchedule: params.releaseSchedule,
      distributionMethod: params.distributionMethod,
      queueId: params.distributionMethod.includes('queue') ? params.queueId : undefined,
      createdAt: new Date(),
      startDate: params.startDate,
      endDate,
      releasedAmount: 0,
      remainingAmount: params.totalAmount,
      communityCallouts: params.communityCallouts || [],
      antiRugMechanisms: params.antiRugMechanisms || {
        maxWithdrawPerPeriod: params.totalAmount * 0.1, // 10% max per period
        cooldownPeriod: 7, // 7 days
        communityVoteRequired: false,
      },
      status: 'active',
    };

    this.schedules.set(scheduleId, schedule);
    return schedule;
  }

  /**
   * Release vested tokens
   * Can go to queue OR manual airdrop
   */
  async releaseVestedTokens(
    scheduleId: string,
    distributionMethod: 'queue' | 'manual_airdrop',
    airdropRecipients?: string[]
  ): Promise<{ success: boolean; release?: VestingRelease; error?: string }> {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) {
      return { success: false, error: 'Vesting schedule not found' };
    }

    if (schedule.status !== 'active') {
      return { success: false, error: 'Vesting schedule is not active' };
    }

    if (!schedule.distributionMethod.includes(distributionMethod)) {
      return {
        success: false,
        error: `Distribution method ${distributionMethod} not allowed for this schedule`,
      };
    }

    // Calculate release amount based on schedule
    const now = new Date();
    if (now < schedule.startDate) {
      return { success: false, error: 'Vesting has not started yet' };
    }

    if (now > schedule.endDate) {
      // Release all remaining
      const releaseAmount = schedule.remainingAmount;
      return this.executeRelease(scheduleId, releaseAmount, distributionMethod, airdropRecipients);
    }

    // Calculate based on release schedule
    let releaseAmount = 0;
    const daysElapsed = Math.floor(
      (now.getTime() - schedule.startDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (schedule.releaseSchedule === 'linear') {
      const dailyRelease = schedule.totalAmount / schedule.vestingPeriod;
      releaseAmount = dailyRelease * daysElapsed - schedule.releasedAmount;
    } else if (schedule.releaseSchedule === 'cliff') {
      if (daysElapsed >= schedule.vestingPeriod) {
        releaseAmount = schedule.remainingAmount;
      } else {
        releaseAmount = 0; // Nothing until cliff
      }
    }

    // Apply anti-rug mechanisms
    if (releaseAmount > schedule.antiRugMechanisms.maxWithdrawPerPeriod) {
      releaseAmount = schedule.antiRugMechanisms.maxWithdrawPerPeriod;
    }

    if (releaseAmount <= 0) {
      return { success: false, error: 'No tokens available for release' };
    }

    return this.executeRelease(scheduleId, releaseAmount, distributionMethod, airdropRecipients);
  }

  /**
   * Execute release
   */
  private async executeRelease(
    scheduleId: string,
    amount: number,
    distributionMethod: 'queue' | 'manual_airdrop',
    airdropRecipients?: string[]
  ): Promise<{ success: boolean; release?: VestingRelease; error?: string }> {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) {
      return { success: false, error: 'Schedule not found' };
    }

    if (amount > schedule.remainingAmount) {
      return { success: false, error: 'Insufficient remaining tokens' };
    }

    const releaseId = `release_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const release: VestingRelease = {
      releaseId,
      scheduleId,
      amount,
      releaseDate: new Date(),
      distributionMethod,
      queueId: distributionMethod === 'queue' ? schedule.queueId : undefined,
      airdropRecipients: distributionMethod === 'manual_airdrop' ? airdropRecipients : undefined,
      status: 'pending',
    };

    const releases = this.releases.get(scheduleId) || [];
    releases.push(release);
    this.releases.set(scheduleId, releases);

    // Update schedule
    schedule.releasedAmount += amount;
    schedule.remainingAmount -= amount;

    if (schedule.remainingAmount <= 0) {
      schedule.status = 'completed';
    }

    this.schedules.set(scheduleId, schedule);

    // If going to queue, add to queue
    if (distributionMethod === 'queue' && schedule.queueId) {
      try {
        const CustomQueueService = (await import('./CustomQueueService')).default;
        // Add to queue - would need proper integration
        // This is a placeholder for the actual queue integration
      } catch (error) {
        console.error('Error adding to queue:', error);
      }
    }

    return { success: true, release };
  }

  /**
   * Get vesting schedule
   */
  getSchedule(scheduleId: string): VestingSchedule | null {
    return this.schedules.get(scheduleId) || null;
  }

  /**
   * Get all schedules for token
   */
  getTokenSchedules(tokenAssetId: string): VestingSchedule[] {
    return Array.from(this.schedules.values()).filter(
      s => s.tokenAssetId === tokenAssetId
    );
  }

  /**
   * Get releases for schedule
   */
  getScheduleReleases(scheduleId: string): VestingRelease[] {
    return this.releases.get(scheduleId) || [];
  }
}

export default VestingQueueService.getInstance();

