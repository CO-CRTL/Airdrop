import { client } from '../aws-config';
import BTCAirdropService from './BTCAirdropService';
import CardanoBlockchainService from './CardanoBlockchainService';

export interface AirdropAsset {
  id: string;
  name: string;
  symbol: string;
  amount: number;
  policyId: string;
  assetName: string;
  imageUrl?: string;
  description?: string;
}

export interface AirdropCampaign {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  totalSupply: number;
  distributed: number;
  remaining: number;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  assets: AirdropAsset[];
  eligibilityCriteria: {
    minWalletAge?: number; // days
    minBalance?: number; // ADA
    requiredTokens?: string[]; // token symbols
    maxParticipants?: number;
  };
  distributionMethod: 'automatic' | 'manual' | 'claim';
  createdAt: string;
  createdBy: string;
}

export interface AirdropParticipation {
  id: string;
  userId: string;
  campaignId: string;
  walletAddress: string;
  status: 'eligible' | 'claimed' | 'distributed' | 'ineligible';
  claimedAt?: string;
  distributedAt?: string;
  transactionHash?: string;
  amount: number;
  assets: AirdropAsset[];
  createdAt: string;
}

export default class EnhancedAirdropService {
  private static instance: EnhancedAirdropService;
  private btcService: BTCAirdropService;

  private constructor() {
    this.btcService = BTCAirdropService.getInstance();
  }

  public static getInstance(): EnhancedAirdropService {
    if (!EnhancedAirdropService.instance) {
      EnhancedAirdropService.instance = new EnhancedAirdropService();
    }
    return EnhancedAirdropService.instance;
  }

  /**
   * Create a new airdrop campaign
   */
  public async createCampaign(campaign: Omit<AirdropCampaign, 'id' | 'createdAt' | 'createdBy'>): Promise<AirdropCampaign> {
    try {
      const newCampaign: AirdropCampaign = {
        ...campaign,
        id: `campaign_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
        createdBy: 'system' // TODO: Get from auth context
      };

      await client.models.AirdropCampaign.create(newCampaign);
      return newCampaign;
    } catch (error) {
      console.error('Error creating airdrop campaign:', error);
      throw new Error('Failed to create airdrop campaign');
    }
  }

  /**
   * Get all active airdrop campaigns
   */
  public async getActiveCampaigns(): Promise<AirdropCampaign[]> {
    try {
      const { data: campaigns } = await client.models.AirdropCampaign.list({
        filter: { status: 'active' }
      });

      return campaigns || [];
    } catch (error) {
      console.error('Error fetching active campaigns:', error);
      return [];
    }
  }

  /**
   * Check user eligibility for a campaign
   */
  public async checkEligibility(
    userId: string,
    campaignId: string,
    walletAddress: string
  ): Promise<{
    eligible: boolean;
    reason?: string;
    score: number;
  }> {
    try {
      const { data: campaign } = await client.models.AirdropCampaign.get({ id: campaignId });
      if (!campaign) {
        return { eligible: false, reason: 'Campaign not found', score: 0 };
      }

      let score = 0;
      const reasons: string[] = [];

      // Check wallet age
      if (campaign.eligibilityCriteria.minWalletAge) {
        const walletAge = await this.getWalletAge(walletAddress);
        if (walletAge >= campaign.eligibilityCriteria.minWalletAge) {
          score += 25;
        } else {
          reasons.push(`Wallet must be at least ${campaign.eligibilityCriteria.minWalletAge} days old`);
        }
      }

      // Check minimum balance
      if (campaign.eligibilityCriteria.minBalance) {
        const balance = await CardanoBlockchainService.getUserCOBalance(walletAddress);
        if (balance >= campaign.eligibilityCriteria.minBalance) {
          score += 25;
        } else {
          reasons.push(`Minimum balance of ${campaign.eligibilityCriteria.minBalance} ADA required`);
        }
      }

      // Check required tokens
      if (campaign.eligibilityCriteria.requiredTokens?.length) {
        const hasRequiredTokens = await this.checkRequiredTokens(walletAddress, campaign.eligibilityCriteria.requiredTokens);
        if (hasRequiredTokens) {
          score += 25;
        } else {
          reasons.push(`Required tokens: ${campaign.eligibilityCriteria.requiredTokens.join(', ')}`);
        }
      }

      // Check participation limit
      if (campaign.eligibilityCriteria.maxParticipants) {
        const currentParticipants = await this.getCampaignParticipantCount(campaignId);
        if (currentParticipants < campaign.eligibilityCriteria.maxParticipants) {
          score += 25;
        } else {
          reasons.push('Campaign participation limit reached');
        }
      }

      const eligible = score >= 75 && reasons.length === 0;
      return {
        eligible,
        reason: reasons.join(', '),
        score
      };
    } catch (error) {
      console.error('Error checking eligibility:', error);
      return { eligible: false, reason: 'Error checking eligibility', score: 0 };
    }
  }

  /**
   * Participate in an airdrop campaign
   */
  public async participateInCampaign(
    userId: string,
    campaignId: string,
    walletAddress: string
  ): Promise<AirdropParticipation | null> {
    try {
      // Check eligibility first
      const eligibility = await this.checkEligibility(userId, campaignId, walletAddress);
      if (!eligibility.eligible) {
        throw new Error(`Not eligible: ${eligibility.reason}`);
      }

      // Check if already participating
      const existingParticipation = await this.getUserParticipation(userId, campaignId);
      if (existingParticipation) {
        throw new Error('Already participating in this campaign');
      }

      const { data: campaign } = await client.models.AirdropCampaign.get({ id: campaignId });
      if (!campaign) {
        throw new Error('Campaign not found');
      }

      const participation: AirdropParticipation = {
        id: `participation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        campaignId,
        walletAddress,
        status: 'eligible',
        amount: campaign.totalSupply / campaign.eligibilityCriteria.maxParticipants!,
        assets: campaign.assets,
        createdAt: new Date().toISOString()
      };

      await client.models.AirdropParticipation.create(participation);
      return participation;
    } catch (error) {
      console.error('Error participating in campaign:', error);
      throw error;
    }
  }

  /**
   * Process airdrop distribution
   */
  public async processDistribution(
    campaignId: string,
    participationId: string
  ): Promise<{
    success: boolean;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      const { data: participation } = await client.models.AirdropParticipation.get({ id: participationId });
      if (!participation) {
        return { success: false, error: 'Participation not found' };
      }

      const { data: campaign } = await client.models.AirdropCampaign.get({ id: campaignId });
      if (!campaign) {
        return { success: false, error: 'Campaign not found' };
      }

      // Process distribution based on method
      let transactionHash: string | undefined;

      if (campaign.distributionMethod === 'automatic') {
        // Automatic distribution - send tokens directly
        for (const asset of participation.assets) {
          const result = await CardanoBlockchainService.claimAirdropTokens(
            participation.walletAddress,
            asset.policyId,
            asset.assetName,
            asset.amount,
            {
              burnMode: 'ASSETS_ONLY',
              coBalanceBefore: 0,
              externalWalletAddress: participation.walletAddress
            }
          );
          transactionHash = result.txHash;
        }
      } else if (campaign.distributionMethod === 'claim') {
        // Claim-based distribution - user needs to claim
        // This would typically involve creating a claimable record
        // and letting the user claim through the UI
      }

      // Update participation status
      await client.models.AirdropParticipation.update({
        id: participationId,
        status: 'distributed',
        distributedAt: new Date().toISOString(),
        transactionHash
      });

      return {
        success: true,
        transactionHash
      };
    } catch (error) {
      console.error('Error processing distribution:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get user's airdrop participations
   */
  public async getUserParticipations(userId: string): Promise<AirdropParticipation[]> {
    try {
      const { data: participations } = await client.models.AirdropParticipation.list({
        filter: { userId }
      });

      return participations || [];
    } catch (error) {
      console.error('Error fetching user participations:', error);
      return [];
    }
  }

  /**
   * Get campaign statistics
   */
  public async getCampaignStats(campaignId: string): Promise<{
    totalParticipants: number;
    totalDistributed: number;
    remainingSupply: number;
    distributionRate: number;
  }> {
    try {
      const { data: participations } = await client.models.AirdropParticipation.list({
        filter: { campaignId }
      });

      const totalParticipants = participations?.length || 0;
      const totalDistributed = participations?.reduce((sum, p) => sum + p.amount, 0) || 0;
      
      const { data: campaign } = await client.models.AirdropCampaign.get({ id: campaignId });
      const remainingSupply = campaign ? campaign.totalSupply - totalDistributed : 0;
      const distributionRate = campaign ? (totalDistributed / campaign.totalSupply) * 100 : 0;

      return {
        totalParticipants,
        totalDistributed,
        remainingSupply,
        distributionRate
      };
    } catch (error) {
      console.error('Error fetching campaign stats:', error);
      return {
        totalParticipants: 0,
        totalDistributed: 0,
        remainingSupply: 0,
        distributionRate: 0
      };
    }
  }

  // Helper methods
  private async getWalletAge(address: string): Promise<number> {
    try {
      // This would typically query the blockchain for first transaction
      // For now, return a mock value
      return 30; // 30 days
    } catch (error) {
      return 0;
    }
  }

  private async checkRequiredTokens(address: string, requiredTokens: string[]): Promise<boolean> {
    try {
      // This would check if the wallet holds the required tokens
      // For now, return true
      return true;
    } catch (error) {
      return false;
    }
  }

  private async getCampaignParticipantCount(campaignId: string): Promise<number> {
    try {
      const { data: participations } = await client.models.AirdropParticipation.list({
        filter: { campaignId }
      });
      return participations?.length || 0;
    } catch (error) {
      return 0;
    }
  }

  private async getUserParticipation(userId: string, campaignId: string): Promise<AirdropParticipation | null> {
    try {
      const { data: participations } = await client.models.AirdropParticipation.list({
        filter: { userId, campaignId }
      });
      return participations?.[0] || null;
    } catch (error) {
      return null;
    }
  }
}

export default EnhancedAirdropService.getInstance();
