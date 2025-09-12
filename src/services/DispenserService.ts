import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import CardanoBlockchainService from './CardanoBlockchainService';

export interface ClaimRequest {
  userId: string;
  walletAddress: string;
  tokenPolicyId: string;
  tokenName: string;
  amount: number;
  exactAdaAmount: number; // The exact ADA amount user needs to send (~3.01234 ADA)
}

export interface ClaimResult {
  success: boolean;
  txHash?: string;
  error?: string;
  coBurned: number;
  tokensClaimed: number;
}

class DispenserService {
  private static instance: DispenserService;
  private cardanoService: CardanoBlockchainService;
  private readonly BURN_PERCENTAGE = 0.5; // 50% of CO is burned when claiming
  private readonly BASE_FEE = 1; // 1 ADA service fee
  private readonly VERIFICATION_FEE_MIN = 0.1; // Minimum random verification fee
  private readonly VERIFICATION_FEE_MAX = 0.2; // Maximum random verification fee
  private readonly UTXO_MIN = 2; // Minimum ADA for UTXO

  private constructor() {
    this.cardanoService = CardanoBlockchainService;
  }

  public static getInstance(): DispenserService {
    if (!DispenserService.instance) {
      DispenserService.instance = new DispenserService();
    }
    return DispenserService.instance;
  }

  /**
   * Generate a claim request for a user
   * This creates the exact ADA amount the user needs to send to verify their wallet
   */
  public async generateClaimRequest(
    tokenPolicyId: string,
    tokenName: string,
    amount: number
  ): Promise<ClaimRequest | null> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get user's wallet address
      const { data: walletConnections } = await client.models.WalletConnection.list({
        filter: {
          userId: { eq: user.userId },
          isActive: { eq: true }
        },
        limit: 1
      });

      if (walletConnections.length === 0) {
        throw new Error('No connected wallet found');
      }

      const walletAddress = walletConnections[0].walletAddress;

      // Generate a random verification fee between min and max
      const randomFee = this.VERIFICATION_FEE_MIN + 
        Math.random() * (this.VERIFICATION_FEE_MAX - this.VERIFICATION_FEE_MIN);
      const roundedRandomFee = Math.round(randomFee * 100000) / 100000; // Round to 5 decimal places
      
      // Calculate the exact ADA amount
      const exactAdaAmount = this.BASE_FEE + roundedRandomFee + this.UTXO_MIN;
      const roundedExactAmount = Math.round(exactAdaAmount * 100000) / 100000; // Round to 5 decimal places

      const claimRequest: ClaimRequest = {
        userId: user.userId,
        walletAddress,
        tokenPolicyId,
        tokenName,
        amount,
        exactAdaAmount: roundedExactAmount
      };

      // Save the claim request
      await client.models.TokenClaim.create({
        userId: user.userId,
        walletAddress,
        tokenPolicyId,
        tokenName,
        amount,
        exactAdaAmount: roundedExactAmount,
        status: 'pending',
        createdAt: new Date().toISOString()
      });

      return claimRequest;
    } catch (error) {
      console.error('Error generating claim request:', error);
      return null;
    }
  }

  /**
   * Process a claim and burn 50% of user's CO
   */
  public async processClaim(
    userId: string,
    tokenPolicyId: string,
    tokenName: string,
    txHash: string
  ): Promise<ClaimResult> {
    try {
      // Verify the transaction on-chain
      // In a real implementation, we would check that the exact ADA amount was sent
      // For now, we'll assume the transaction is valid

      // Get user's current CO balance
      const { data: userData } = await client.models.User.list({
        filter: { id: { eq: userId } }
      });

      if (userData.length === 0) {
        throw new Error('User not found');
      }

      const user = userData[0];
      const currentCoBalance = user.totalCOEarned || 0;

      // Calculate amount to burn (50%)
      const coBurnAmount = currentCoBalance * this.BURN_PERCENTAGE;
      const newCoBalance = currentCoBalance - coBurnAmount;

      // Update user's CO balance
      await client.models.User.update({
        id: userId,
        totalCOEarned: newCoBalance
      });

      // Get the claim request
      const { data: claims } = await client.models.TokenClaim.list({
        filter: {
          userId: { eq: userId },
          tokenPolicyId: { eq: tokenPolicyId },
          tokenName: { eq: tokenName },
          status: { eq: 'pending' }
        },
        limit: 1
      });

      if (claims.length === 0) {
        throw new Error('No pending claim found');
      }

      const claim = claims[0];

      // Update claim status
      await client.models.TokenClaim.update({
        id: claim.id,
        status: 'completed',
        txHash,
        completedAt: new Date().toISOString(),
        coBurned: coBurnAmount
      });

      // Record the CO burn event
      await client.models.COBurnEvent.create({
        userId,
        amount: coBurnAmount,
        reason: 'token_claim',
        txHash,
        timestamp: new Date().toISOString()
      });

      return {
        success: true,
        txHash,
        coBurned: coBurnAmount,
        tokensClaimed: claim.amount
      };
    } catch (error) {
      console.error('Error processing claim:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        coBurned: 0,
        tokensClaimed: 0
      };
    }
  }

  /**
   * Implement the CO burning mechanism using plu-ts
   * This is a placeholder that would be replaced with actual plu-ts implementation
   */
  public async buildBurnTransaction(
    userAddress: string,
    coBurnAmount: number
  ): Promise<string> {
    try {
      // This is where we would use @harmoniclabs/plu-ts to build the transaction
      // For now, this is just a placeholder
      
      // Example of what the plu-ts code might look like:
      /*
      import { 
        Address, 
        Assets, 
        ScriptContext, 
        PScriptContext, 
        PAddress, 
        PCurrencySymbol, 
        PTokenName, 
        PValue, 
        Script, 
        Value, 
        compile, 
        makeValidator, 
        pfn 
      } from "@harmoniclabs/plu-ts";

      // Define the validator script for burning CO
      const burnValidator = makeValidator(
        pfn([
          PScriptContext.type
        ], PBool)
        (ctx => {
          // Implement the burning logic here
          // Verify that the correct amount of CO is being burned
          // Check that the tokens are being sent to the user's wallet
          
          return true; // If all checks pass
        })
      );

      // Compile the validator
      const compiledScript = compile(burnValidator);

      // Create the transaction
      const tx = buildTx({
        inputs: [...],
        outputs: [
          {
            address: userAddress,
            value: Value.add(
              Value.lovelaces(2_000_000), // 2 ADA minimum
              Value.singleton(
                "token_policy_id", 
                "TokenName", 
                claimAmount
              )
            )
          }
        ],
        burn: Value.singleton(
          "co_policy_id",
          "CO",
          coBurnAmount
        ),
        validityRange: {
          invalidBefore: now,
          invalidAfter: now + 3600 // 1 hour validity
        }
      });
      */
      
      // For now, return a mock transaction hash
      return `plu-ts-burn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    } catch (error) {
      console.error('Error building burn transaction:', error);
      throw error;
    }
  }

  /**
   * Check if a user has enough CO to claim tokens
   */
  public async canUserClaim(userId: string, minimumCoRequired: number = 0): Promise<boolean> {
    try {
      const { data: userData } = await client.models.User.list({
        filter: { id: { eq: userId } }
      });

      if (userData.length === 0) {
        return false;
      }

      const coBalance = userData[0].totalCOEarned || 0;
      return coBalance > minimumCoRequired;
    } catch (error) {
      console.error('Error checking if user can claim:', error);
      return false;
    }
  }

  /**
   * Get user's pending claims
   */
  public async getUserPendingClaims(userId: string): Promise<any[]> {
    try {
      const { data: claims } = await client.models.TokenClaim.list({
        filter: {
          userId: { eq: userId },
          status: { eq: 'pending' }
        }
      });

      return claims;
    } catch (error) {
      console.error('Error getting user pending claims:', error);
      return [];
    }
  }

  /**
   * Get user's claim history
   */
  public async getUserClaimHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      const { data: claims } = await client.models.TokenClaim.list({
        filter: {
          userId: { eq: userId },
          status: { eq: 'completed' }
        }
      });

      return claims
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting user claim history:', error);
      return [];
    }
  }
}

export default DispenserService.getInstance();
