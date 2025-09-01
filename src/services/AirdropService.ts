import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface AirdropClaim {
  id: string;
  userId: string;
  amount: number;
  claimedAt: Date;
  status: 'pending' | 'completed' | 'failed';
}

export default class AirdropService {
  private static instance: AirdropService;

  private constructor() {}

  public static getInstance(): AirdropService {
    if (!AirdropService.instance) {
      AirdropService.instance = new AirdropService();
    }
    return AirdropService.instance;
  }

  async getUserAirdropClaims(userId: string): Promise<AirdropClaim[]> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Query airdrop claims from Amplify
      const { data: claims } = await client.models.AirdropClaim.list({
        filter: { userId: { eq: userId } }
      });

      return claims.map(claim => ({
        id: claim.id,
        userId: claim.userId,
        amount: claim.amount,
        claimedAt: claim.claimedAt ? new Date(claim.claimedAt) : new Date(),
        status: claim.status as 'pending' | 'completed' | 'failed'
      }));
    } catch (error) {
      console.error('Error fetching airdrop claims:', error);
      return [];
    }
  }

  async claimAirdrop(userId: string, amount: number): Promise<AirdropClaim | null> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Create airdrop claim in Amplify
      const { data: claim } = await client.models.AirdropClaim.create({
        userId,
        amount,
        claimedAt: new Date().toISOString(),
        status: 'completed'
      });

      if (claim) {
        return {
          id: claim.id,
          userId: claim.userId,
          amount: claim.amount,
          claimedAt: claim.claimedAt ? new Date(claim.claimedAt) : new Date(),
          status: claim.status as 'pending' | 'completed' | 'failed'
        };
      }

      return null;
    } catch (error) {
      console.error('Error claiming airdrop:', error);
      return null;
    }
  }

  async createReferralReward(referrerId: string, referredId: string, rewardAmount: number): Promise<boolean> {
    try {
      await client.models.ReferralReward.create({
        referrerId,
        referredId,
        rewardAmount,
        status: 'completed',
        createdAt: new Date().toISOString()
      });

      return true;
    } catch (error) {
      console.error('Error creating referral reward:', error);
      return false;
    }
  }

  async getUserReferralRewards(userId: string): Promise<any[]> {
    try {
      const { data: rewards } = await client.models.ReferralReward.list({
        filter: { referrerId: { eq: userId } }
      });

      return rewards || [];
    } catch (error) {
      console.error('Error fetching referral rewards:', error);
      return [];
    }
  }
}
