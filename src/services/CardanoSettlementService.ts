import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import CardanoBlockchainService, { OnChainSettlement } from './CardanoBlockchainService';
import MiningVerificationService from './MiningVerificationService';
import RewardCalculationService from './RewardCalculationService';

export interface SettlementResult {
  success: boolean;
  txHash?: string;
  error?: string;
  usersSettled: number;
  totalCO: number;
}

export interface UserSettlement {
  userId: string;
  address: string;
  coEarned: number;
  date: string;
}

class CardanoSettlementService {
  private static instance: CardanoSettlementService;
  private cardanoService: CardanoBlockchainService;
  private miningVerificationService: MiningVerificationService;
  private rewardService: RewardCalculationService;
  private readonly DAILY_RESET_HOUR = 2; // 02:00 UTC

  private constructor() {
    this.cardanoService = CardanoBlockchainService;
    this.miningVerificationService = MiningVerificationService.getInstance();
    this.rewardService = RewardCalculationService.getInstance();
  }

  public static getInstance(): CardanoSettlementService {
    if (!CardanoSettlementService.instance) {
      CardanoSettlementService.instance = new CardanoSettlementService();
    }
    return CardanoSettlementService.instance;
  }

  /**
   * Process daily settlement for all verified users
   * This should be triggered by a scheduled Lambda function at 02:00 UTC
   */
  public async processDailySettlement(date?: string): Promise<SettlementResult> {
    try {
      const settlementDate = date || new Date().toISOString().split('T')[0];
      console.log(`Processing daily settlement for ${settlementDate}`);

      // 1. Get all verified mining sessions for the day
      const { data: verifiedSessions } = await client.models.MiningVerification.list({
        filter: {
          date: { eq: settlementDate },
          isVerified: { eq: true }
        }
      });

      if (verifiedSessions.length === 0) {
        return {
          success: false,
          error: 'No verified sessions found for settlement',
          usersSettled: 0,
          totalCO: 0
        };
      }

      // 2. Prepare settlement data for each user
      const userSettlements: UserSettlement[] = [];
      let totalCO = 0;

      for (const session of verifiedSessions) {
        // Get user's wallet address
        const { data: walletConnections } = await client.models.WalletConnection.list({
          filter: {
            userId: { eq: session.userId },
            isActive: { eq: true }
          },
          limit: 1
        });

        if (walletConnections.length === 0) {
          console.log(`User ${session.userId} has no connected wallet, skipping settlement`);
          continue;
        }

        const walletAddress = walletConnections[0].walletAddress;
        
        // Add to settlements list
        userSettlements.push({
          userId: session.userId,
          address: walletAddress,
          coEarned: session.coEarned || 0,
          date: settlementDate
        });

        totalCO += session.coEarned || 0;
      }

      if (userSettlements.length === 0) {
        return {
          success: false,
          error: 'No users with connected wallets found for settlement',
          usersSettled: 0,
          totalCO: 0
        };
      }

      // 3. Create on-chain settlement data
      const settlementData: OnChainSettlement = {
        txHash: '',
        timestamp: new Date().toISOString(),
        users: userSettlements.map(u => ({
          userId: u.userId,
          address: u.address,
          coReward: u.coEarned
        })),
        totalCO,
        lockPeriod: 365 // 365-day lock period
      };

      // 4. Submit settlement to Cardano blockchain using plu-ts
      const txHash = await this.cardanoService.submitSettlement(settlementData);

      if (!txHash) {
        throw new Error('Failed to submit settlement to blockchain');
      }

      // 5. Update settlement status for all users
      for (const user of userSettlements) {
        await client.models.MiningVerification.update({
          id: `${user.userId}-${user.date}`,
          settlementStatus: 'settled',
          settlementTxHash: txHash
        });
      }

      return {
        success: true,
        txHash,
        usersSettled: userSettlements.length,
        totalCO
      };
    } catch (error) {
      console.error('Error processing daily settlement:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        usersSettled: 0,
        totalCO: 0
      };
    }
  }

  /**
   * Check if it's time for daily reset (02:00 UTC)
   */
  public isDailyResetTime(): boolean {
    const now = new Date();
    const utcHour = now.getUTCHours();
    return utcHour === this.DAILY_RESET_HOUR;
  }

  /**
   * Get time until next daily reset
   */
  public getTimeUntilNextReset(): { hours: number; minutes: number; seconds: number } {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(this.DAILY_RESET_HOUR, 0, 0, 0);
    
    // If it's before reset time today, set to today's reset
    if (now.getUTCHours() < this.DAILY_RESET_HOUR) {
      tomorrow.setUTCDate(now.getUTCDate());
    }
    
    const diffMs = tomorrow.getTime() - now.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
    
    return { hours, minutes, seconds };
  }

  /**
   * Calculate user's airdrop allocation based on CO balance
   * Formula: UserCOBalance/TotalCO = UserAirdrop/Window
   */
  public async calculateUserAirdropAllocation(
    userId: string,
    tokenPolicyId: string,
    tokenName: string
  ): Promise<number> {
    try {
      // Get user's CO balance
      const { data: userData } = await client.models.User.list({
        filter: { id: { eq: userId } }
      });
      
      if (userData.length === 0) {
        return 0;
      }
      
      const userCOBalance = userData[0].totalCOEarned || 0;
      
      // Get total CO supply
      const { data: globalStats } = await client.models.GlobalStats.list({
        limit: 1
      });
      
      if (globalStats.length === 0) {
        return 0;
      }
      
      const totalCOSupply = globalStats[0].totalCOCirculating || 1; // Avoid division by zero
      
      // Get airdrop info
      const { data: airdrops } = await client.models.AirdropClaim.list({
        filter: {
          tokenPolicyId: { eq: tokenPolicyId },
          tokenName: { eq: tokenName },
          isActive: { eq: true }
        },
        limit: 1
      });
      
      if (airdrops.length === 0) {
        return 0;
      }
      
      const airdropAmount = airdrops[0].dailyAmount || 0;
      
      // Calculate user's share
      const userShare = userCOBalance / totalCOSupply;
      const userAirdropAmount = airdropAmount * userShare;
      
      return userAirdropAmount;
    } catch (error) {
      console.error('Error calculating airdrop allocation:', error);
      return 0;
    }
  }

  /**
   * Implement the settlement using plu-ts for Cardano smart contracts
   * This is a placeholder that would be replaced with actual plu-ts implementation
   */
  public async buildSettlementTransaction(settlementData: OnChainSettlement): Promise<string> {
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

      // Define the validator script
      const validator = makeValidator(
        pfn([
          PScriptContext.type
        ], PBool)
        (ctx => {
          // Implement the settlement logic here
          // Check that the transaction is valid for settlement
          // Verify that the CO tokens are being minted correctly
          // Ensure the 365-day lock period is enforced
          
          return true; // If all checks pass
        })
      );

      // Compile the validator
      const compiledScript = compile(validator);

      // Create the transaction
      const tx = buildTx({
        inputs: [...],
        outputs: settlementData.users.map(user => ({
          address: user.address,
          value: Value.add(
            Value.lovelaces(2_000_000), // 2 ADA minimum
            Value.singleton(
              "co_policy_id", 
              "CO", 
              user.coReward
            )
          )
        })),
        mint: Value.singleton(
          "co_policy_id",
          "CO",
          settlementData.totalCO
        ),
        validityRange: {
          invalidBefore: now,
          invalidAfter: now + 3600 // 1 hour validity
        }
      });
      */
      
      // For now, return a mock transaction hash
      return `plu-ts-settlement-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    } catch (error) {
      console.error('Error building settlement transaction:', error);
      throw error;
    }
  }
}

export default CardanoSettlementService.getInstance();
