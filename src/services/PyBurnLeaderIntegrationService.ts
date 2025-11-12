/**
 * Py Burn Leader Integration Service
 * 
 * Integrates Py burn operations with Leader allocation system
 * When Py is burned, 20% goes to allocated Leader
 * Records all Py burns for Leader earnings
 */

import WalletOptInVotingService from './WalletOptInVotingService';

export default class PyBurnLeaderIntegrationService {
  private static instance: PyBurnLeaderIntegrationService;
  private votingService: WalletOptInVotingService;

  private constructor() {
    this.votingService = WalletOptInVotingService.getInstance();
  }

  public static getInstance(): PyBurnLeaderIntegrationService {
    if (!PyBurnLeaderIntegrationService.instance) {
      PyBurnLeaderIntegrationService.instance = new PyBurnLeaderIntegrationService();
    }
    return PyBurnLeaderIntegrationService.instance;
  }

  /**
   * Record Py burn and allocate to Leader if applicable
   * This should be called whenever Py is burned
   */
  async recordPyBurn(params: {
    walletAddress: string;
    pyBurned: number;
    transactionHash: string;
    context?: string; // e.g., 'voting', 'season', 'proposal'
  }): Promise<{ success: boolean; leaderEarned?: number; error?: string }> {
    try {
      // Record burn with voting service
      // This will automatically allocate 20% to Leader if wallet has allocated to one
      const result = await this.votingService.recordPyBurn({
        walletAddress: params.walletAddress,
        pyBurned: params.pyBurned,
        transactionHash: params.transactionHash,
      });

      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record Py burn',
      };
    }
  }

  /**
   * Check if wallet has allocated to a Leader
   */
  async hasLeaderAllocation(walletAddress: string): Promise<boolean> {
    const wallet = this.votingService.getOptedInWallet(walletAddress);
    return wallet?.allocatedLeader !== undefined;
  }

  /**
   * Get Leader earnings from Py burns
   */
  async getLeaderEarnings(leaderAddress: string): Promise<{
    totalEarned: number;
    pot: number;
    spent: number;
    allocations: number;
  } | null> {
    const stats = this.votingService.getLeaderStats(leaderAddress);
    if (!stats) return null;

    return {
      totalEarned: stats.totalEarned,
      pot: stats.pot,
      spent: stats.spent,
      allocations: stats.allocations,
    };
  }
}

