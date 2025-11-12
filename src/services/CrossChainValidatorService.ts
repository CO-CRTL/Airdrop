/**
 * Cross-Chain Validator Service
 * Validators run multiple chains, pay babel fees on ADA, earn rewards from all chains
 * All rewards settle on Cardano
 */

import BASEOnCardanoService from './BASEOnCardanoService';
import BabelFeeService from './BabelFeeService';

export interface ValidatorConfig {
  validatorId: string;
  cardanoAddress: string;
  stakeAmount: number;
  babelFeeToken: string; // IAG or other tokens
  chainsValidated: string[]; // All chains this validator validates
  rewardsEarned: CrossChainValidatorReward[];
  totalRewardsEarned: number;
  registeredAt: string;
  lastValidatedAt?: string;
}

export interface CrossChainValidatorReward {
  chain: string;
  rewardAmount: number;
  rewardToken: string;
  validatedAt: string;
  cardanoSettlementTx: string; // Settles on Cardano
  txHash: string; // Original transaction hash
}

export interface ValidationResult {
  success: boolean;
  validated: number;
  rewards: CrossChainValidatorReward[];
  totalRewards: number;
  cardanoSettlementTx: string;
  babelFeePaid: number;
  babelFeeToken: string;
}

class CrossChainValidatorService {
  private static instance: CrossChainValidatorService;
  private validators: Map<string, ValidatorConfig> = new Map();
  private baseService = BASEOnCardanoService;
  private babelFeeService = BabelFeeService.getInstance();
  
  private constructor() {}
  
  public static getInstance(): CrossChainValidatorService {
    if (!CrossChainValidatorService.instance) {
      CrossChainValidatorService.instance = new CrossChainValidatorService();
    }
    return CrossChainValidatorService.instance;
  }

  /**
   * Become a cross-chain validator
   * Pay babel fees on Cardano, validate multiple chains, earn rewards
   */
  async becomeValidator(
    cardanoAddress: string,
    stakeAmount: number,
    chainsToValidate: string[],
    babelFeeToken: string = 'IAG'
  ): Promise<{
    success: boolean;
    validatorId: string;
    cardanoTxHash?: string;
    error?: string;
  }> {
    try {
      // Register as validator on BASE (deployed on Cardano)
      const baseResult = await this.baseService.registerCrossChainValidator(
        cardanoAddress,
        chainsToValidate,
        stakeAmount,
        babelFeeToken
      );
      
      if (!baseResult.success) {
        return {
          success: false,
          validatorId: '',
          error: baseResult.error,
        };
      }
      
      // Create validator config
      const validatorConfig: ValidatorConfig = {
        validatorId: baseResult.validatorId,
        cardanoAddress,
        stakeAmount,
        babelFeeToken,
        chainsValidated: chainsToValidate,
        rewardsEarned: [],
        totalRewardsEarned: 0,
        registeredAt: new Date().toISOString(),
      };
      
      this.validators.set(cardanoAddress, validatorConfig);
      
      return {
        success: true,
        validatorId: baseResult.validatorId,
        cardanoTxHash: baseResult.cardanoTxHash,
      };
    } catch (error) {
      return {
        success: false,
        validatorId: '',
        error: error instanceof Error ? error.message : 'Failed to become validator',
      };
    }
  }

  /**
   * Earn rewards from validating multiple chains
   * All rewards settle on Cardano
   */
  async earnCrossChainRewards(
    validatorAddress: string,
    validations: Array<{
      chain: string;
      txHash: string;
      reward: number;
    }>
  ): Promise<ValidationResult> {
    try {
      const validator = this.validators.get(validatorAddress);
      
      if (!validator) {
        return {
          success: false,
          validated: 0,
          rewards: [],
          totalRewards: 0,
          cardanoSettlementTx: '',
          babelFeePaid: 0,
          babelFeeToken: '',
        };
      }
      
      // Validate transactions across chains
      const validationResult = await this.baseService.validateCrossChain(
        validatorAddress,
        validations.map(v => ({
          chain: v.chain,
          txHash: v.txHash,
          data: {},
        }))
      );
      
      if (!validationResult.success) {
        return {
          success: false,
          validated: 0,
          rewards: [],
          totalRewards: 0,
          cardanoSettlementTx: '',
          babelFeePaid: 0,
          babelFeeToken: validator.babelFeeToken,
        };
      }
      
      // Update validator rewards
      validator.rewardsEarned.push(...validationResult.rewards);
      validator.totalRewardsEarned += validationResult.rewards.reduce((sum, r) => sum + r.rewardAmount, 0);
      validator.lastValidatedAt = new Date().toISOString();
      
      this.validators.set(validatorAddress, validator);
      
      // Calculate babel fee paid
      const babelFeePaid = await this.calculateBabelFee(validator.babelFeeToken, validations.length);
      
      return {
        success: true,
        validated: validationResult.validated,
        rewards: validationResult.rewards,
        totalRewards: validator.totalRewardsEarned,
        cardanoSettlementTx: validationResult.cardanoSettlementTx || '',
        babelFeePaid,
        babelFeeToken: validator.babelFeeToken,
      };
    } catch (error) {
      return {
        success: false,
        validated: 0,
        rewards: [],
        totalRewards: 0,
        cardanoSettlementTx: '',
        babelFeePaid: 0,
        babelFeeToken: '',
      };
    }
  }

  /**
   * Calculate babel fee for validation
   */
  private async calculateBabelFee(babelFeeToken: string, validationCount: number): Promise<number> {
    // Calculate babel fee based on token and validation count
    // In production, this would query actual babel fee rates
    
    const feePerValidation = 0.0001; // Very low fees
    return feePerValidation * validationCount;
  }

  /**
   * Get validator config
   */
  getValidator(validatorAddress: string): ValidatorConfig | null {
    return this.validators.get(validatorAddress) || null;
  }

  /**
   * Get all validators
   */
  getAllValidators(): ValidatorConfig[] {
    return Array.from(this.validators.values());
  }

  /**
   * Get validator rewards summary
   */
  getValidatorRewards(validatorAddress: string): {
    totalRewards: number;
    rewardsByChain: Record<string, number>;
    rewards: CrossChainValidatorReward[];
  } {
    const validator = this.validators.get(validatorAddress);
    
    if (!validator) {
      return {
        totalRewards: 0,
        rewardsByChain: {},
        rewards: [],
      };
    }
    
    const rewardsByChain: Record<string, number> = {};
    validator.rewardsEarned.forEach(reward => {
      rewardsByChain[reward.chain] = (rewardsByChain[reward.chain] || 0) + reward.rewardAmount;
    });
    
    return {
      totalRewards: validator.totalRewardsEarned,
      rewardsByChain,
      rewards: validator.rewardsEarned,
    };
  }
}

export default CrossChainValidatorService.getInstance();

