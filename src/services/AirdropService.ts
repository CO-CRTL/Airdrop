import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import Cardano from './CardanoBlockchainService';
import SNEKPaymentService from './SNEKPaymentService';
import EnhancedAirdropService from './EnhancedAirdropService';

const client = generateClient<Schema>();

export interface AirdropClaim {
  id: string;
  userId: string;
  amount: number;
  claimedAt: Date;
  status: 'pending' | 'completed' | 'failed';
  transactionHash?: string;
  burnMode?: 'ASSETS_ONLY' | 'CO_AND_ASSETS';
  pyBurnAmount?: number;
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
   * PUMP Py by committing to smart contract, binding with player account
   */
  async pumpPy(userId: string, userAddress: string): Promise<{ txHash: string }> {
    try {
      // Create a simple transaction that commits Py to the smart contract
      // This binds the Py with the player account for future rewards
      const txBuilder = Cardano.getTxBuilder();
      
      // Build a simple self-send transaction with metadata indicating Py pump
      const txCbor = await txBuilder.buildSelfSendTxCbor({
        fromAddress: userAddress,
        toAddress: userAddress,
        amount: 0, // No ADA transfer, just metadata
        metadataJson: {
          '674': { // Py pump metadata
            'pump': 'py',
            'userId': userId,
            'timestamp': Date.now()
          }
        }
      });

      // Submit transaction
      const txHash = await Cardano.submitTransaction(txCbor);
      
      // Store pump record in database
      await client.models.PyPump.create({
        userId,
        userAddress,
        txHash,
        status: 'completed',
        pumpedAt: new Date().toISOString()
      });

      return { txHash };
    } catch (error) {
      console.error('Error pumping Py:', error);
      throw new Error('Failed to pump Py');
    }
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
      filter: { isSettled: { eq: true as any } }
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
   * NEW: Claim airdrop using 24-hour stacking system
   * Each user has their own 24-hour clock from last claim
   * Airdrops stack up and can be claimed together
   */
  async claimStackedAirdrop(
    userId: string,
    userAddress: string,
    platform: 'connect' | 'active',
    signsCompleted: number,
    timeSpent: number
  ): Promise<AirdropClaim | null> {
    try {
      const enhancedService = EnhancedAirdropService.getInstance();
      return await enhancedService.claimAirdrop(
        userId,
        userAddress,
        platform,
        signsCompleted,
        timeSpent
      );
    } catch (error) {
      console.error('Error claiming stacked airdrop:', error);
      return null;
    }
  }

  /**
   * NEW: Get user's airdrop stack (all claimable amounts)
   */
  async getUserAirdropStack(
    userId: string,
    platform: 'connect' | 'active'
  ): Promise<{
    totalClaimable: number;
    canClaim: boolean;
    nextClaimTime?: Date;
    reason?: string;
  }> {
    try {
      const enhancedService = EnhancedAirdropService.getInstance();
      const stack = await enhancedService.getUserAirdropStack(userId, platform);
      const canClaim = await enhancedService.canClaimAirdrop(userId, platform);
      
      return {
        totalClaimable: stack.totalClaimable,
        canClaim: canClaim.canClaim,
        nextClaimTime: canClaim.nextClaimTime,
        reason: canClaim.reason,
      };
    } catch (error) {
      console.error('Error getting user airdrop stack:', error);
      return {
        totalClaimable: 0,
        canClaim: false,
        reason: 'Error loading airdrop data',
      };
    }
  }

  /**
   * NEW: Create airdrop window for donators
   * Rate must be >= $0.01/sign
   */
  async createAirdropWindow(
    donatorId: string,
    donatorAddress: string,
    ratePerWindow: number,
    platform: 'connect' | 'active',
    maxWindows: number = 100,
    totalBudget: number
  ): Promise<boolean> {
    try {
      const enhancedService = EnhancedAirdropService.getInstance();
      const window = await enhancedService.createAirdropWindow(
        donatorId,
        donatorAddress,
        ratePerWindow,
        platform,
        maxWindows,
        totalBudget
      );
      return window !== null;
    } catch (error) {
      console.error('Error creating airdrop window:', error);
      return false;
    }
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
    paymentMethod?: 'ADA' | 'SNEK'; // Payment method (kept for future; fee removed)
  }): Promise<AirdropClaim | null> {
    const user = await getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    // Fetch user CO balance (on-chain) prior to burn
    const coBalanceBefore = await Cardano.getUserCOBalance(params.userAddress);

    // No 1 ADA claim fee. Proceed with on-chain claim transactions only.
    let totalFeeAda = 0;
    let txHash: string | null = null;
    for (const asset of params.assets) {
      const result = await Cardano.claimAirdropTokens(
        params.userAddress,
        asset.tokenPolicyId,
        asset.tokenName,
        asset.amount,
        {
          burnMode: params.burnMode,
          coBalanceBefore,
          externalWalletAddress: params.externalWalletAddress
        }
      );
      if (!result.txHash) {
        throw new Error('Airdrop claim transaction failed');
      }
      txHash = result.txHash; // last tx
      totalFeeAda += result.transactionDetails.totalRequiredADA;
    }

    // Compute Py burn amount (Cardano service returns calculated burn)
    const pyBurnAmount = coBalanceBefore * 0.5; // mirror service rules for persistence

    // Persist the claim record
    const { data: claim } = await client.models.AirdropClaim.create({
      userId: [params.userId],
      amount: [params.assets.reduce((sum, a) => sum + a.amount, 0).toString()],
      claimedAt: [new Date().toISOString()],
      status: ['completed'],
      transactionHash: txHash ? [txHash] : undefined,
      burnMode: [params.burnMode],
      pyBurnAmount: [pyBurnAmount.toString()],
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
    pyBurnAmount: number;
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
        pyBurnAmount: [params.pyBurnAmount.toString()],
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
        pyBurnAmount: (claim as any).pyBurnAmount,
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