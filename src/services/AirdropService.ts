import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import Cardano from './CardanoBlockchainService';
import SNEKPaymentService from './SNEKPaymentService';

const client = generateClient<Schema>();

export interface AirdropClaim {
  id: string;
  userId: string;
  amount: number;
  claimedAt: Date;
  status: 'pending' | 'completed' | 'failed';
  transactionHash?: string;
  burnMode?: 'ASSETS_ONLY' | 'CO_AND_ASSETS';
  coBurnAmount?: number;
  totalFeeAda?: number;
  windowIds?: string[];
}

export interface ClaimAsset {
  unit: string; // policyId+tokenName unit
  tokenPolicyId: string;
  tokenName: string;
  amount: number; // token units to claim
  valueAda: number; // ADA value for 1 ADA threshold logic
}

export interface ClaimBuild {
  settledWindowIds: string[];
  preselected: ClaimAsset[]; // value >= 1 ADA
  optional: ClaimAsset[]; // value < 1 ADA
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

  /**
   * Types for claim building
   */
  public static readonly BURN_MODES = {
    ASSETS_ONLY: 'ASSETS_ONLY',
    CO_AND_ASSETS: 'CO_AND_ASSETS'
  } as const;

  /**
   * Fetch settled windows and build the claim sets.
   * Only settled balances (post 02:00 UTC) are included.
   * Preselect assets with value >= 1 ADA; expose sub-1 ADA for manual add.
   */
  async buildClaim(userId: string, userAddress: string): Promise<ClaimBuild> {
    // 1) Get settled windows
    const { data: windows } = await client.models.SettlementWindow.list({
      filter: { isSettled: { eq: 'true' } }
    });
    const settledWindowIds = (windows || []).map(w => w.id);

    // 2) From chain/service, get available airdrops (already settled context on UI)
    const chainAirdrops = await Cardano.getAvailableAirdrops(userAddress);
    const allAssets: ClaimAsset[] = (chainAirdrops || []).map(a => ({
      unit: `${a.tokenPolicyId}.${a.tokenName}`,
      tokenPolicyId: a.tokenPolicyId,
      tokenName: a.tokenName,
      amount: a.amount,
      valueAda: a.value ?? 0
    }));

    const preselected = allAssets.filter(a => a.valueAda >= 1);
    const optional = allAssets.filter(a => a.valueAda < 1);

    return { settledWindowIds, preselected, optional };
  }

  /**
   * Execute claim for selected assets with chosen burn mode.
   * - Enforces fee-on-top (does not reduce the 50 ADA window minimum)
   * - Option A: burn 50% CO
   * - Option B: burn 50% CO + withdraw remaining 50% (final CO = 0)
   * - Records AirdropClaim with extended bookkeeping
   * - Uses external wallet for sending tokens
   * - Supports SNEK payment for 1 ADA claim fees
   */
  async submitClaim(params: {
    userId: string;
    userAddress: string;
    externalWalletAddress: string; // External wallet to receive tokens
    assets: ClaimAsset[];
    burnMode: 'ASSETS_ONLY' | 'CO_AND_ASSETS';
    windowIds: string[];
    paymentMethod?: 'ADA' | 'SNEK'; // Payment method for claim fees
  }): Promise<AirdropClaim | null> {
    const user = await getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    // Fetch user CO balance (on-chain) prior to burn
    const coBalanceBefore = await Cardano.getUserCOBalance(params.userAddress);

    // Handle payment method for claim fees
    const paymentMethod = params.paymentMethod || 'ADA';
    let totalFeeAda = 0;
    let txHash: string | null = null;

    if (paymentMethod === 'SNEK') {
      // Process SNEK payment for 1 ADA claim fees
      const snekService = SNEKPaymentService.getInstance();
      const snekAmount = await snekService.calculateSNEKAmount(1); // 1 ADA claim fee using live rate
      
      const snekResult = await snekService.processSNEKPayment({
        userAddress: params.userAddress,
        externalWalletAddress: params.externalWalletAddress,
        amountAda: 1, // Fixed 1 ADA claim fee
        snekAmount,
        burnAddress: snekService.getBurnAddress()
      });

      if (!snekResult.success) {
        throw new Error(`SNEK payment failed: ${snekResult.message}`);
      }

      totalFeeAda = 1; // 1 ADA equivalent
      txHash = snekResult.transactionHash || null;
    } else {
      // Standard ADA payment processing
      for (const asset of params.assets) {
        const result = await Cardano.claimAirdropTokens(
          params.userAddress,
          asset.tokenPolicyId,
          asset.tokenName,
          asset.amount,
          {
            burnMode: params.burnMode,
            coBalanceBefore,
            externalWalletAddress: params.externalWalletAddress // Send to external wallet
          }
        );
        if (!result.txHash) {
          throw new Error('Airdrop claim transaction failed');
        }
        txHash = result.txHash; // last tx (or aggregate hash if batched in future)
        totalFeeAda += result.transactionDetails.totalRequiredADA;
      }
    }

    // Compute CO burn amount (Cardano service returns calculated burn)
    const coBurnAmount = coBalanceBefore * 0.5; // mirror service rules for persistence

    // Persist the claim record
    const { data: claim } = await client.models.AirdropClaim.create({
      userId: [params.userId],
      amount: [params.assets.reduce((sum, a) => sum + a.amount, 0).toString()],
      claimedAt: [new Date().toISOString()],
      status: ['completed'],
      transactionHash: txHash ? [txHash] : undefined,
      burnMode: [params.burnMode],
      coBurnAmount: [coBurnAmount.toString()],
      totalFeeAda: [totalFeeAda.toString()],
      windowIds: params.windowIds
    });

    if (!claim) return null;

    return {
      id: claim.id,
      userId: claim.userId,
      amount: claim.amount,
      claimedAt: claim.claimedAt ? new Date(claim.claimedAt) : new Date(),
      status: claim.status as 'pending' | 'completed' | 'failed'
    };
  }

  /**
   * Build a claim set from settled windows only, applying the Select-All ≥ 1 ADA rule.
   * - settledAssets: array of assets already settled and available to claim
   * - selectAll: if true, preselect assets with value >= 1 ADA
   * - extraSelections: asset ids to include even if < 1 ADA
   */
  public buildClaimSelection(
    settledAssets: Array<{ id: string; valueAda: number; amount: number; policyId: string; name: string; windowId: string }>,
    selectAll: boolean,
    extraSelections: string[] = []
  ): Array<{ id: string; valueAda: number; amount: number; policyId: string; name: string; windowId: string }> {
    const preselected = selectAll
      ? settledAssets.filter(a => a.valueAda >= 1)
      : [];
    const extra = settledAssets.filter(a => extraSelections.includes(a.id));
    const byId = new Map<string, typeof preselected[number]>();
    [...preselected, ...extra].forEach(a => byId.set(a.id, a));
    return Array.from(byId.values());
  }

  /**
   * Create an AirdropClaim record after on-chain success.
   */
  public async recordClaim(params: {
    userId: string;
    totalAmount: number;
    txHash: string;
    burnMode: 'ASSETS_ONLY' | 'CO_AND_ASSETS';
    coBurnAmount: number;
    totalFeeAda: number;
    windowIds: string[];
  }): Promise<AirdropClaim | null> {
    try {
      const user = await getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      const { data: claim } = await client.models.AirdropClaim.create({
        userId: [params.userId],
        amount: [params.totalAmount.toString()],
        claimedAt: [new Date().toISOString()],
        status: ['completed'],
        transactionHash: [params.txHash],
        burnMode: [params.burnMode],
        coBurnAmount: [params.coBurnAmount.toString()],
        totalFeeAda: [params.totalFeeAda.toString()],
        windowIds: params.windowIds,
      });

      if (!claim) return null;

      return {
        id: claim.id,
        userId: claim.userId,
        amount: claim.amount,
        claimedAt: claim.claimedAt ? new Date(claim.claimedAt) : new Date(),
        status: claim.status as 'pending' | 'completed' | 'failed',
        transactionHash: claim.transactionHash ?? undefined,
        burnMode: claim.burnMode as any,
        coBurnAmount: (claim as any).coBurnAmount,
        totalFeeAda: (claim as any).totalFeeAda,
        windowIds: (claim as any).windowIds,
      };
    } catch (error) {
      console.error('Error recording airdrop claim:', error);
      return null;
    }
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

  /**
   * Submit a pool contribution to a specific window (no CoT barrier; min 50 ADA checked in chain service)
   */
  async submitAirdropPool(params: {
    windowId: string; // YYYY-MM-DD
    tokenPolicyId?: string;
    tokenName?: string;
    amountAda: number;
  }): Promise<boolean> {
    try {
      // Write to pool model immediately
      await client.models.AirdropPool.create({
        windowId: [params.windowId],
        tokenPolicyId: [params.tokenPolicyId],
        tokenName: [params.tokenName],
        amountAda: [params.amountAda.toString()],
        createdAt: [new Date().toISOString()]
      });
      return true;
    } catch (e) {
      console.error('Error submitting airdrop pool:', e);
      return false;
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
      userId: [userId],
      amount: [amount.toString()],
      claimedAt: [new Date().toISOString()],
      status: ['completed']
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
        referrerId: [referrerId],
        referredId: [referredId],
        rewardAmount: [rewardAmount.toString()],
        status: ['completed'],
        createdAt: [new Date().toISOString()]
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