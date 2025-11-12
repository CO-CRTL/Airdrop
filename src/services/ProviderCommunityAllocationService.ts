/**
 * Provider + Community Allocation Service
 * 
 * Allocation system:
 * - 10% VII, VI, V, IV, III, II (Provider tier)
 * - 30% I (Everyone green)
 * - 20% Vote on green grant for everyone (public decides if you're green)
 * 
 * Total: 60% allocated, 40% reserved
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import QualityPointsService from './QualityPointsService';

const client = generateClient<Schema>();

export type QualityTier = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII';

export interface AllocationPool {
  tier: QualityTier;
  percentage: number;
  totalAllocated: number;
  recipients: Array<{
    userId: string;
    allocatedQP: number;
    reason: string;
  }>;
}

export interface GreenGrantVote {
  userId: string;
  proposalId: string;
  votesFor: number;
  votesAgainst: number;
  status: 'pending' | 'approved' | 'rejected';
  totalVotes: number;
  approvalPercentage: number;
}

export interface ProviderCommunityAllocation {
  epoch: number;
  totalQP: number;
  pools: {
    providerTier: AllocationPool; // 10% for VII-VI-V-IV-III-II
    everyoneGreen: AllocationPool; // 30% for I (everyone green)
    greenGrant: {
      percentage: number; // 20%
      votes: GreenGrantVote[];
      totalAllocated: number;
    };
  };
  allocatedAt: Date;
}

export default class ProviderCommunityAllocationService {
  private static instance: ProviderCommunityAllocationService;
  private allocations: Map<number, ProviderCommunityAllocation> = new Map();

  private constructor() {}

  public static getInstance(): ProviderCommunityAllocationService {
    if (!ProviderCommunityAllocationService.instance) {
      ProviderCommunityAllocationService.instance =
        new ProviderCommunityAllocationService();
    }
    return ProviderCommunityAllocationService.instance;
  }

  /**
   * Calculate allocation pools for an epoch
   */
  async calculateAllocationPools(
    epoch: number,
    totalQP: number
  ): Promise<ProviderCommunityAllocation> {
    // Provider tier allocation (10% for VII-VI-V-IV-III-II)
    const providerTierPercentage = 10;
    const providerTierQP = (totalQP * providerTierPercentage) / 100;

    // Everyone green allocation (30% for I tier)
    const everyoneGreenPercentage = 30;
    const everyoneGreenQP = (totalQP * everyoneGreenPercentage) / 100;

    // Green grant allocation (20% - voted on by public)
    const greenGrantPercentage = 20;
    const greenGrantQP = (totalQP * greenGrantPercentage) / 100;

    // Get users by tier
    const qpService = QualityPointsService.getInstance();

    // Provider tier users (VII-VI-V-IV-III-II)
    const providerTierUsers: Array<{ userId: string; tier: QualityTier; qp: number }> = [];
    // In production, would query users by tier

    // Everyone green users (I tier)
    const everyoneGreenUsers: Array<{ userId: string; qp: number }> = [];
    // In production, would query all users with I tier

    // Distribute provider tier QP
    const providerTierRecipients = providerTierUsers.map((user) => ({
      userId: user.userId,
      allocatedQP: providerTierQP / providerTierUsers.length,
      reason: `Provider tier ${user.tier}`,
    }));

    // Distribute everyone green QP (equal to all I tier users)
    const everyoneGreenRecipients = everyoneGreenUsers.map((user) => ({
      userId: user.userId,
      allocatedQP: everyoneGreenQP / everyoneGreenUsers.length,
      reason: 'Everyone green (I tier)',
    }));

    // Get green grant votes
    const greenGrantVotes = await this.getGreenGrantVotes(epoch);

    // Distribute green grant QP based on votes
    const greenGrantRecipients = this.distributeGreenGrantQP(
      greenGrantVotes,
      greenGrantQP
    );

    const allocation: ProviderCommunityAllocation = {
      epoch,
      totalQP,
      pools: {
        providerTier: {
          tier: 'VII', // Represents VII-VI-V-IV-III-II
          percentage: providerTierPercentage,
          totalAllocated: providerTierQP,
          recipients: providerTierRecipients,
        },
        everyoneGreen: {
          tier: 'I',
          percentage: everyoneGreenPercentage,
          totalAllocated: everyoneGreenQP,
          recipients: everyoneGreenRecipients,
        },
        greenGrant: {
          percentage: greenGrantPercentage,
          votes: greenGrantVotes,
          totalAllocated: greenGrantQP,
        },
      },
      allocatedAt: new Date(),
    };

    this.allocations.set(epoch, allocation);
    return allocation;
  }

  /**
   * Get green grant votes for an epoch
   * Public decides if you're green
   */
  async getGreenGrantVotes(epoch: number): Promise<GreenGrantVote[]> {
    try {
      // In production, would query votes from database
      // const { data } = await client.models.GreenGrantVote.list({
      //   filter: { epoch: { eq: epoch } },
      // });
      // return data || [];

      return [];
    } catch (error) {
      console.error('Error getting green grant votes:', error);
      return [];
    }
  }

  /**
   * Vote on green grant proposal
   */
  async voteOnGreenGrant(params: {
    userId: string;
    proposalId: string;
    vote: 'for' | 'against';
  }): Promise<{ success: boolean; error?: string }> {
    try {
      // In production, would save vote to database
      // await client.models.GreenGrantVote.create({
      //   userId: params.userId,
      //   proposalId: params.proposalId,
      //   vote: params.vote,
      //   epoch: currentEpoch,
      // });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to vote',
      };
    }
  }

  /**
   * Distribute green grant QP based on votes
   */
  private distributeGreenGrantQP(
    votes: GreenGrantVote[],
    totalQP: number
  ): Array<{ userId: string; allocatedQP: number; reason: string }> {
    const approved = votes.filter((v) => v.status === 'approved');
    const totalVotes = approved.reduce((sum, v) => sum + v.totalVotes, 0);

    if (totalVotes === 0) {
      return [];
    }

    return approved.map((vote) => ({
      userId: vote.userId,
      allocatedQP: (totalQP * vote.totalVotes) / totalVotes,
      reason: `Green grant approved (${vote.approvalPercentage.toFixed(1)}% approval)`,
    }));
  }

  /**
   * Get allocation for a user in an epoch
   */
  async getUserAllocation(
    userId: string,
    epoch: number
  ): Promise<{
    providerTier?: number;
    everyoneGreen?: number;
    greenGrant?: number;
    total: number;
  }> {
    const allocation = this.allocations.get(epoch);
    if (!allocation) {
      return { total: 0 };
    }

    const providerTier = allocation.pools.providerTier.recipients.find(
      (r) => r.userId === userId
    )?.allocatedQP;

    const everyoneGreen = allocation.pools.everyoneGreen.recipients.find(
      (r) => r.userId === userId
    )?.allocatedQP;

    const greenGrantVotes = await this.getGreenGrantVotes(epoch);
    const greenGrantRecipients = this.distributeGreenGrantQP(
      greenGrantVotes,
      allocation.pools.greenGrant.totalAllocated
    );
    const greenGrant = greenGrantRecipients.find(
      (r) => r.userId === userId
    )?.allocatedQP;

    return {
      providerTier,
      everyoneGreen,
      greenGrant,
      total: (providerTier || 0) + (everyoneGreen || 0) + (greenGrant || 0),
    };
  }
}

