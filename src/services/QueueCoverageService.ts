/**
 * Queue Coverage Service
 * 
 * Another stream for covering Queues outside Raiding content
 * Leaders can provide queue coverage
 * Tracks coverage provided by leaders
 */

import WalletOptInVotingService from './WalletOptInVotingService';

export interface QueueCoverage {
  coverageId: string;
  leaderAddress: string;
  queueId: string;
  coverageAmount: number;
  timestamp: string;
  status: 'active' | 'completed' | 'cancelled';
}

export default class QueueCoverageService {
  private static instance: QueueCoverageService;
  private votingService: WalletOptInVotingService;
  private coverages: Map<string, QueueCoverage> = new Map();

  private constructor() {
    this.votingService = WalletOptInVotingService.getInstance();
  }

  public static getInstance(): QueueCoverageService {
    if (!QueueCoverageService.instance) {
      QueueCoverageService.instance = new QueueCoverageService();
    }
    return QueueCoverageService.instance;
  }

  /**
   * Provide queue coverage (outside Raiding content)
   */
  async provideQueueCoverage(params: {
    leaderAddress: string;
    queueId: string;
    coverageAmount: number;
  }): Promise<{ success: boolean; coverageId?: string; error?: string }> {
    try {
      // Check leader exists
      const leader = this.votingService.getLeader(params.leaderAddress);
      if (!leader) {
        return { success: false, error: 'Leader not found' };
      }

      // Create coverage record
      const coverageId = `coverage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const coverage: QueueCoverage = {
        coverageId,
        leaderAddress: params.leaderAddress,
        queueId: params.queueId,
        coverageAmount: params.coverageAmount,
        timestamp: new Date().toISOString(),
        status: 'active',
      };

      this.coverages.set(coverageId, coverage);

      // Update leader queue coverage
      await this.votingService.addQueueCoverage(
        params.leaderAddress,
        params.coverageAmount
      );

      return { success: true, coverageId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to provide queue coverage',
      };
    }
  }

  /**
   * Get queue coverage by queue ID
   */
  getQueueCoverage(queueId: string): QueueCoverage[] {
    return Array.from(this.coverages.values()).filter(
      c => c.queueId === queueId && c.status === 'active'
    );
  }

  /**
   * Get leader's queue coverage
   */
  getLeaderQueueCoverage(leaderAddress: string): QueueCoverage[] {
    return Array.from(this.coverages.values()).filter(
      c => c.leaderAddress === leaderAddress
    );
  }

  /**
   * Complete queue coverage
   */
  async completeCoverage(coverageId: string): Promise<{ success: boolean; error?: string }> {
    const coverage = this.coverages.get(coverageId);
    if (!coverage) {
      return { success: false, error: 'Coverage not found' };
    }

    coverage.status = 'completed';
    this.coverages.set(coverageId, coverage);

    return { success: true };
  }
}

