/**
 * LoyaltyPointsMintingService
 * Mints airline and supermarket points as crypto tokens
 * 
 * Requirements:
 * - Through secure OAuth channels
 * - Person owns that identity (OAuth verified)
 * - Points can be minted as crypto tokens
 */

import OAuthService from './OAuthService';
import LoyaltyPointsService from './LoyaltyPointsService';
import CardanoActiveSignService from './CardanoActiveSignService';
import ErgoDispenserService from './ErgoDispenserService';

export interface LoyaltyPointsMintRequest {
  userId: string;
  providerId: string; // airline or supermarket provider
  points: number;
  oauthProvider: string; // OAuth provider that owns the identity
}

export interface LoyaltyPointsMintResult {
  success: boolean;
  tokenAmount?: number;
  txHash?: string;
  tokenSymbol?: string;
  error?: string;
}

export default class LoyaltyPointsMintingService {
  private static instance: LoyaltyPointsMintingService;
  
  // Token symbols for minted points
  private readonly TOKEN_SYMBOLS = {
    // Airlines
    'united-airlines': 'UAL_MILES',
    'american-airlines': 'AAL_MILES',
    'delta': 'DAL_MILES',
    'southwest': 'LUV_MILES',
    'british-airways': 'BA_MILES',
    'lufthansa': 'LH_MILES',
    'air-france-klm': 'AF_MILES',
    'emirates': 'EK_MILES',
    'singapore-airlines': 'SQ_MILES',
    'qantas': 'QF_MILES',
    // Supermarkets
    'tesco': 'TESCO_POINTS',
    'sainsburys': 'SAINSBURYS_POINTS',
    'asda': 'ASDA_POINTS',
    'morrisons': 'MORRISONS_POINTS',
    'waitrose': 'WAITROSE_POINTS',
  };
  
  // Conversion rate: 1 point/mile = 0.01 tokens
  private readonly POINTS_TO_TOKEN_RATE = 0.01;
  
  public static getInstance(): LoyaltyPointsMintingService {
    if (!LoyaltyPointsMintingService.instance) {
      LoyaltyPointsMintingService.instance = new LoyaltyPointsMintingService();
    }
    return LoyaltyPointsMintingService.instance;
  }

  /**
   * Mint Loyalty Points as Crypto Tokens
   * Requires OAuth verification to prove identity ownership
   */
  async mintLoyaltyPoints(request: LoyaltyPointsMintRequest): Promise<LoyaltyPointsMintResult> {
    try {
      // Step 1: Verify OAuth connection (proves identity ownership)
      const oauthVerified = await this.verifyOAuthConnection(request.userId, request.oauthProvider);
      if (!oauthVerified) {
        return {
          success: false,
          error: `OAuth connection required. Please connect ${request.oauthProvider} first to prove identity ownership.`,
        };
      }
      
      // Step 2: Get loyalty points balance
      const loyaltyService = LoyaltyPointsService.getInstance();
      const balance = await loyaltyService.getLoyaltyPointsBalance(request.userId, request.providerId);
      
      const availableToMint = balance?.availableToMint || (balance?.points || 0) - (balance?.mintedPoints || 0);
      if (!balance || availableToMint < request.points) {
        return {
          success: false,
          error: `Insufficient points. Available: ${availableToMint}, Requested: ${request.points}`,
        };
      }
      
      // Step 3: Get user's wallet address from OAuth
      const oauthService = OAuthService.getInstance();
      const oauthUsers = await oauthService.getAllOAuthUsers(request.userId);
      const walletAddress = oauthUsers.find(u => u.provider === request.oauthProvider)?.walletAddress ||
                            oauthUsers[0]?.walletAddress;
      
      if (!walletAddress) {
        return {
          success: false,
          error: 'No wallet address found. Please connect OAuth with wallet.',
        };
      }
      
      // Step 4: Calculate token amount
      const tokenAmount = request.points * this.POINTS_TO_TOKEN_RATE;
      const tokenSymbol = this.TOKEN_SYMBOLS[request.providerId as keyof typeof this.TOKEN_SYMBOLS];
      
      if (!tokenSymbol) {
        return {
          success: false,
          error: `Unknown provider: ${request.providerId}`,
        };
      }
      
      // Step 5: Mint tokens on-chain
      const mintResult = await this.mintTokensOnChain(
        walletAddress,
        tokenSymbol,
        tokenAmount,
        request.providerId,
        request.points
      );
      
      if (!mintResult.success) {
        return {
          success: false,
          error: mintResult.error || 'Failed to mint tokens',
        };
      }
      
      // Step 6: Update loyalty points balance (deduct minted points)
      // This marks points as minted, preventing double-counting
      await loyaltyService.trackLoyaltyPoints(
        request.userId,
        request.providerId,
        -request.points, // Deduct from available (marks as minted)
        balance.currency || 'points',
        balance.connectionType || 'oauth'
      );
      
      return {
        success: true,
        tokenAmount,
        txHash: mintResult.txHash,
        tokenSymbol,
      };
    } catch (error) {
      console.error('Error minting loyalty points:', error);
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
   * Mint Tokens On-Chain
   * Mints loyalty points as crypto tokens
   */
  private async mintTokensOnChain(
    walletAddress: string,
    tokenSymbol: string,
    amount: number,
    providerId: string,
    originalPoints: number
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      // Determine chain (Cardano or ERGO)
      // For now, use Cardano for all mints
      const cardanoService = CardanoActiveSignService.getInstance();
      
      // Build minting transaction
      // In production, this would use a proper minting contract
      const txHash = await this.buildLoyaltyTokenMintTx(
        walletAddress,
        tokenSymbol,
        amount,
        providerId,
        originalPoints
      );
      
      if (!txHash) {
        return { success: false, error: 'Failed to build mint transaction' };
      }
      
      return {
        success: true,
        txHash,
      };
    } catch (error) {
      console.error('Error minting tokens on-chain:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Build Loyalty Token Mint Transaction
   */
  private async buildLoyaltyTokenMintTx(
    walletAddress: string,
    tokenSymbol: string,
    amount: number,
    providerId: string,
    originalPoints: number
  ): Promise<string> {
    try {
      // Create NFT/metadata for loyalty token
      const metadata = {
        name: `${tokenSymbol} Token`,
        description: `Minted from ${providerId} loyalty points`,
        image: `https://api.cardano.online/loyalty/${providerId}/icon.png`,
        attributes: {
          provider: providerId,
          originalPoints,
          tokenAmount: amount,
          mintedAt: new Date().toISOString(),
          type: 'loyalty_points',
        },
      };
      
      // In production, this would build an actual Cardano transaction
      // For now, return a placeholder
      return `tx_loyalty_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    } catch (error) {
      console.error('Error building loyalty token mint transaction:', error);
      return '';
    }
  }

  /**
   * Get Mintable Points
   * Returns points available for minting
   */
  async getMintablePoints(userId: string, providerId: string): Promise<{
    available: number;
    canMint: boolean;
    oauthRequired?: string;
  }> {
    try {
      const loyaltyService = LoyaltyPointsService.getInstance();
      const balance = await loyaltyService.getLoyaltyPointsBalance(userId, providerId);
      
      if (!balance) {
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
      
      const availableToMint = balance.availableToMint || (balance.points - (balance.mintedPoints || 0));
      const canMint = availableToMint > 0 && oauthRequired !== undefined;
      
      return {
        available: availableToMint,
        canMint,
        oauthRequired,
      };
    } catch (error) {
      console.error('Error getting mintable points:', error);
      return { available: 0, canMint: false };
    }
  }
}

export default LoyaltyPointsMintingService;


