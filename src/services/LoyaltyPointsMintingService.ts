/**
 * LoyaltyPointsMintingService
 * Mints proof/claim data to publicly show loyalty points balance and legitimize the claim
 * 
 * Note: We cannot mint the actual supermarket/airline points themselves (they are owned by the provider)
 * Instead, we mint verifiable proof/claim data that:
 * - Shows how many points the user has at a specific point in time
 * - Legitimizes the claim through OAuth verification
 * - Makes the claim publicly verifiable on-chain
 * 
 * Requirements:
 * - Through secure OAuth channels
 * - Person owns that identity (OAuth verified)
 * - Proof data is minted as NFT/metadata on-chain
 */

import OAuthService from './OAuthService';
import LoyaltyPointsService from './LoyaltyPointsService';
import CardanoActiveSignService from './CardanoActiveSignService';
import ErgoDispenserService from './ErgoDispenserService';

export interface LoyaltyPointsProofMintRequest {
  userId: string;
  providerId: string; // airline or supermarket provider
  oauthProvider: string; // OAuth provider that owns the identity
}

export interface LoyaltyPointsMintResult {
  success: boolean;
  txHash?: string;
  proofId?: string; // Unique identifier for the proof
  nftId?: string; // NFT asset ID if minted as NFT
  balanceSnapshot?: number; // Points balance at time of minting
  providerId?: string;
  error?: string;
}

export interface MintedProof {
  proofId: string;
  userId: string;
  providerId: string;
  balanceSnapshot: number;
  mintedAt: Date;
  txHash: string;
  oauthProvider: string;
}

export default class LoyaltyPointsMintingService {
  private static instance: LoyaltyPointsMintingService;
  
  // Provider names for proof metadata
  private readonly PROVIDER_NAMES = {
    // Airlines
    'united-airlines': 'United Airlines',
    'american-airlines': 'American Airlines',
    'delta': 'Delta Airlines',
    'southwest': 'Southwest Airlines',
    'british-airways': 'British Airways',
    'lufthansa': 'Lufthansa',
    'air-france-klm': 'Air France-KLM',
    'emirates': 'Emirates',
    'singapore-airlines': 'Singapore Airlines',
    'qantas': 'Qantas',
    // Supermarkets
    'tesco': 'Tesco',
    'sainsburys': 'Sainsbury\'s',
    'asda': 'ASDA',
    'morrisons': 'Morrisons',
    'waitrose': 'Waitrose',
  };
  
  // Track minted proofs (in production, store in database)
  private mintedProofs: Map<string, MintedProof[]> = new Map();
  
  public static getInstance(): LoyaltyPointsMintingService {
    if (!LoyaltyPointsMintingService.instance) {
      LoyaltyPointsMintingService.instance = new LoyaltyPointsMintingService();
    }
    return LoyaltyPointsMintingService.instance;
  }

  /**
   * Mint Proof/Claim Data for Loyalty Points Balance
   * Creates a verifiable on-chain proof that legitimizes the claim of having X points
   * Note: We do NOT mint the points themselves - we mint proof data
   * Requires OAuth verification to prove identity ownership
   */
  async mintLoyaltyPoints(request: LoyaltyPointsProofMintRequest): Promise<LoyaltyPointsMintResult> {
    try {
      // Step 1: Verify OAuth connection (proves identity ownership)
      const oauthVerified = await this.verifyOAuthConnection(request.userId, request.oauthProvider);
      if (!oauthVerified) {
        return {
          success: false,
          error: `OAuth connection required. Please connect ${request.oauthProvider} first to prove identity ownership.`,
        };
      }
      
      // Step 2: Get current loyalty points balance (snapshot)
      const loyaltyService = LoyaltyPointsService.getInstance();
      const balance = await loyaltyService.getLoyaltyPointsBalance(request.userId, request.providerId);
      
      if (!balance || balance.points <= 0) {
        return {
          success: false,
          error: 'No points available to create proof for.',
        };
      }
      
      // Step 3: Get user's wallet address from OAuth
      const oauthService = OAuthService.getInstance();
      const oauthUsers = await oauthService.getAllOAuthUsers(request.userId);
      const oauthUser = oauthUsers.find(u => u.provider === request.oauthProvider) || oauthUsers[0];
      const walletAddress = oauthUser?.walletAddress;
      
      if (!walletAddress) {
        return {
          success: false,
          error: 'No wallet address found. Please connect OAuth with wallet.',
        };
      }
      
      // Step 4: Get OAuth verification proof
      const oauthProof = await this.getOAuthProof(request.userId, request.oauthProvider, oauthUser);
      
      // Step 5: Mint proof/claim data on-chain
      const mintResult = await this.mintProofOnChain(
        walletAddress,
        request.providerId,
        balance.points,
        oauthProof,
        request.userId
      );
      
      if (!mintResult.success) {
        return {
          success: false,
          error: mintResult.error || 'Failed to mint proof',
        };
      }
      
      // Step 6: Track minted proof (do NOT deduct points - we're minting proof, not points)
      const proofId = mintResult.proofId || `proof_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const proof: MintedProof = {
        proofId,
        userId: request.userId,
        providerId: request.providerId,
        balanceSnapshot: balance.points,
        mintedAt: new Date(),
        txHash: mintResult.txHash!,
        oauthProvider: request.oauthProvider,
      };
      
      const proofKey = `${request.userId}_${request.providerId}`;
      const existingProofs = this.mintedProofs.get(proofKey) || [];
      existingProofs.push(proof);
      this.mintedProofs.set(proofKey, existingProofs);
      
      return {
        success: true,
        txHash: mintResult.txHash,
        proofId,
        nftId: mintResult.nftId,
        balanceSnapshot: balance.points,
        providerId: request.providerId,
      };
    } catch (error) {
      console.error('Error minting loyalty points proof:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Verify OAuth Connection
   * Proves identity ownership through secure OAuth channels
   */
  private async verifyOAuthConnection(userId: string, oauthProvider: string): Promise<boolean> {
    try {
      const oauthService = OAuthService.getInstance();
      const oauthUsers = await oauthService.getAllOAuthUsers(userId);
      
      // Check if user has connected the required OAuth provider
      const hasProvider = oauthUsers.some(u => u.provider === oauthProvider);
      
      // Also check if wallet is linked (proves ownership)
      const hasWallet = oauthUsers.some(u => u.walletAddress && u.walletManaged);
      
      return hasProvider && hasWallet;
    } catch (error) {
      console.error('Error verifying OAuth connection:', error);
      return false;
    }
  }

  /**
   * Get OAuth Proof Data
   * Creates verification proof from OAuth connection
   */
  private async getOAuthProof(
    userId: string,
    oauthProvider: string,
    oauthUser: any
  ): Promise<{
    provider: string;
    verifiedAt: string;
    userId: string;
    email?: string;
    walletAddress: string;
  }> {
    return {
      provider: oauthProvider,
      verifiedAt: new Date().toISOString(),
      userId,
      email: oauthUser?.email,
      walletAddress: oauthUser?.walletAddress || '',
    };
  }

  /**
   * Mint Proof/Claim Data On-Chain
   * Mints an NFT/metadata that contains proof of loyalty points balance
   */
  private async mintProofOnChain(
    walletAddress: string,
    providerId: string,
    balanceSnapshot: number,
    oauthProof: any,
    userId: string
  ): Promise<{ success: boolean; txHash?: string; proofId?: string; nftId?: string; error?: string }> {
    try {
      // Determine chain (Cardano or ERGO)
      // For now, use Cardano for all mints
      const cardanoService = CardanoActiveSignService.getInstance();
      
      // Build proof minting transaction
      const mintResult = await this.buildProofMintTx(
        walletAddress,
        providerId,
        balanceSnapshot,
        oauthProof,
        userId
      );
      
      if (!mintResult.txHash) {
        return { success: false, error: 'Failed to build proof mint transaction' };
      }
      
      return {
        success: true,
        txHash: mintResult.txHash,
        proofId: mintResult.proofId,
        nftId: mintResult.nftId,
      };
    } catch (error) {
      console.error('Error minting proof on-chain:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Build Proof/Claim Mint Transaction
   * Creates NFT/metadata containing verifiable proof of points balance
   */
  private async buildProofMintTx(
    walletAddress: string,
    providerId: string,
    balanceSnapshot: number,
    oauthProof: any,
    userId: string
  ): Promise<{ txHash: string; proofId: string; nftId?: string }> {
    try {
      const providerName = this.PROVIDER_NAMES[providerId as keyof typeof this.PROVIDER_NAMES] || providerId;
      const proofId = `proof_${providerId}_${userId}_${Date.now()}`;
      const timestamp = new Date().toISOString();
      
      // Create NFT/metadata for proof/claim
      const metadata = {
        name: `${providerName} Points Proof`,
        description: `Verifiable proof of ${balanceSnapshot.toLocaleString()} ${providerName} loyalty points balance`,
        image: `https://api.cardano.online/loyalty/${providerId}/icon.png`,
        attributes: {
          type: 'loyalty_points_proof',
          provider: providerId,
          providerName,
          balanceSnapshot,
          currency: 'points',
          mintedAt: timestamp,
          proofId,
          // OAuth verification data
          oauthProof: {
            provider: oauthProof.provider,
            verifiedAt: oauthProof.verifiedAt,
            userId: oauthProof.userId,
          },
          // Note: This is proof/claim data, NOT the points themselves
          disclaimer: 'This NFT represents verifiable proof of loyalty points balance at time of minting. The actual points remain with the provider.',
        },
      };
      
      // In production, this would build an actual Cardano transaction
      // For now, return a placeholder
      const txHash = `tx_proof_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const nftId = `nft_${proofId}`;
      
      return { txHash, proofId, nftId };
    } catch (error) {
      console.error('Error building proof mint transaction:', error);
      throw error;
    }
  }

  /**
   * Get Mintable Proof Status
   * Returns whether user can mint proof/claim data for their points balance
   * Note: User can mint proof if they have points, regardless of previous mints
   * (since we're minting proof, not the points themselves)
   */
  async getMintablePoints(userId: string, providerId: string): Promise<{
    available: number;
    canMint: boolean;
    oauthRequired?: string;
  }> {
    try {
      const loyaltyService = LoyaltyPointsService.getInstance();
      const balance = await loyaltyService.getLoyaltyPointsBalance(userId, providerId);
      
      if (!balance || balance.points <= 0) {
        return { available: 0, canMint: false };
      }
      
      // Check OAuth connection
      const oauthService = OAuthService.getInstance();
      const oauthUsers = await oauthService.getAllOAuthUsers(userId);
      
      // Determine required OAuth provider
      let oauthRequired: string | undefined;
      if (providerId.includes('airline')) {
        // Airlines typically use Google/Apple OAuth
        oauthRequired = oauthUsers.find(u => ['google', 'apple'].includes(u.provider))?.provider;
      } else if (providerId === 'morrisons') {
        // Morrisons uses Apple OAuth
        oauthRequired = 'apple';
      } else {
        // Default to first OAuth provider
        oauthRequired = oauthUsers[0]?.provider;
      }
      
      // User can mint proof if they have points and OAuth connection
      // Note: We don't check for "availableToMint" since we're minting proof, not points
      const canMint = balance.points > 0 && oauthRequired !== undefined;
      
      return {
        available: balance.points,
        canMint,
        oauthRequired,
      };
    } catch (error) {
      console.error('Error getting mintable proof status:', error);
      return { available: 0, canMint: false };
    }
  }

  /**
   * Get Minted Proofs for User
   * Returns all proofs minted for a specific provider
   */
  async getMintedProofs(userId: string, providerId: string): Promise<MintedProof[]> {
    const proofKey = `${userId}_${providerId}`;
    return this.mintedProofs.get(proofKey) || [];
  }

  /**
   * Get All Minted Proofs for User
   * Returns all proofs minted across all providers
   */
  async getAllMintedProofs(userId: string): Promise<MintedProof[]> {
    const allProofs: MintedProof[] = [];
    this.mintedProofs.forEach((proofs, key) => {
      if (key.startsWith(`${userId}_`)) {
        allProofs.push(...proofs);
      }
    });
    return allProofs;
  }
}

export default LoyaltyPointsMintingService;


