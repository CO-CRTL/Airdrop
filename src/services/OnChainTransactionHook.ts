/**
 * On-Chain Transaction Hook Service
 * 
 * Centralized hook for post-transaction processing:
 * - Validates appliance logs after any CONTRIBUTING transaction
 * - Can be extended for other post-transaction actions
 */

import HouseholdApplianceService from './HouseholdApplianceService';

export type TransactionType = 
  | 'contribution' 
  | 'stake' 
  | 'transfer' 
  | 'mint' 
  | 'burn'
  | 'vote'
  | 'swap'
  | 'zap'
  | 'airdrop';

/**
 * Hook to call after any successful on-chain transaction
 * Validates appliance logs and performs other post-transaction actions
 */
export async function onChainTransactionHook(
  userId: string,
  txHash: string,
  txType: TransactionType
): Promise<{
  success: boolean;
  applianceValidation?: {
    validatedAppliances: number;
    validatedQP: number;
  };
  error?: string;
}> {
  try {
    // Validate appliance logs via this transaction
    const applianceService = HouseholdApplianceService.getInstance();
    const validationResult = await applianceService.validateAppliancesOnChain(
      userId,
      txHash,
      txType
    );

    // TODO: Add other post-transaction hooks here:
    // - Update user stats
    // - Trigger notifications
    // - Update leaderboards
    // etc.

    return {
      success: true,
      applianceValidation: {
        validatedAppliances: validationResult.validatedAppliances,
        validatedQP: validationResult.validatedQP,
      },
    };
  } catch (error) {
    console.error('Error in on-chain transaction hook:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export default { onChainTransactionHook };

