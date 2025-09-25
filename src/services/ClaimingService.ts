import CardanoBlockchainService, { ClaimingTransactionDetails } from './CardanoBlockchainService';

/**
 * Service for handling token claiming with real-time fee calculation
 */
export default class ClaimingService {
  private static instance: ClaimingService;
  private cardanoService: typeof CardanoBlockchainService;

  private constructor() {
    this.cardanoService = CardanoBlockchainService;
  }

  public static getInstance(): ClaimingService {
    if (!ClaimingService.instance) {
      ClaimingService.instance = new ClaimingService();
    }
    return ClaimingService.instance;
  }

  /**
   * Get real-time claiming transaction details for UI display
   */
  public async getClaimingTransactionDetails(): Promise<ClaimingTransactionDetails> {
    try {
      console.log('Fetching real-time claiming transaction details...');
      
      const details = await this.cardanoService.calculateClaimingTransactionDetails();
      
      console.log('Claiming transaction details:', {
        totalRequired: `${details.totalRequiredADA} ADA`,
        breakdown: {
          networkFee: `${details.breakdown.networkFee} ADA`,
          serviceFee: `${details.breakdown.serviceFee} ADA`,
          securityValue: `${details.breakdown.securityValue} ADA`
        }
      });
      
      return details;
    } catch (error) {
      console.error('Error getting claiming transaction details:', error);
      throw error;
    }
  }

  /**
   * Process a token claim with real-time fee validation
   */
  public async processTokenClaim(
    userAddress: string,
    tokenPolicyId: string,
    tokenName: string,
    amount: number,
    userSentAmount: number
  ): Promise<{
    success: boolean;
    txHash?: string;
    transactionDetails: ClaimingTransactionDetails;
    validation: any;
    message: string;
  }> {
    try {
      console.log('Processing token claim with real-time validation...');
      
      // Claim tokens with validation
      const result = await this.cardanoService.claimAirdropTokens(
        userAddress,
        tokenPolicyId,
        tokenName,
        amount,
        userSentAmount
      );

      if (!result.txHash) {
        return {
          success: false,
          transactionDetails: result.transactionDetails,
          validation: result.validation,
          message: 'Failed to process claim transaction'
        };
      }

      return {
        success: true,
        txHash: result.txHash,
        transactionDetails: result.transactionDetails,
        validation: result.validation,
        message: 'Token claim processed successfully'
      };
    } catch (error) {
      console.error('Error processing token claim:', error);
      return {
        success: false,
        transactionDetails: await this.cardanoService.calculateClaimingTransactionDetails(),
        validation: null,
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Get current network fee information for display
   */
  public async getNetworkFeeInfo() {
    try {
      const networkFees = await this.cardanoService.fetchNetworkFees();
      
      return {
        minFeeADA: (networkFees.minFee / 1000000).toFixed(6),
        maxFeeADA: (networkFees.maxFee / 1000000).toFixed(6),
        averageFeeADA: (networkFees.averageFee / 1000000).toFixed(6),
        feePerByte: networkFees.feePerByte,
        lastUpdated: networkFees.lastUpdated
      };
    } catch (error) {
      console.error('Error fetching network fee info:', error);
      return null;
    }
  }

  /**
   * Validate a user's transaction amount before processing
   */
  public async validateTransactionAmount(
    userSentAmount: number,
    expectedAmount?: number
  ): Promise<{ isValid: boolean; message: string; expectedAmount: number }> {
    try {
      if (expectedAmount === undefined) {
        const details = await this.cardanoService.calculateClaimingTransactionDetails();
        expectedAmount = details.totalRequiredADA;
      }

      const validation = await this.cardanoService.validateClaimingTransaction(
        userSentAmount,
        expectedAmount
      );

      return {
        isValid: validation.isValid,
        message: validation.message,
        expectedAmount
      };
    } catch (error) {
      console.error('Error validating transaction amount:', error);
      return {
        isValid: false,
        message: 'Failed to validate transaction amount',
        expectedAmount: 0
      };
    }
  }
}

export { ClaimingService };
