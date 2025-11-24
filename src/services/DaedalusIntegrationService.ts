/**
 * Daedalus Wallet Integration Service
 * Integrates Daedalus wallet for validator management and app integration
 * Daedalus can go on apps - enables validator functionality through wallet
 */

import CrossChainValidatorService from './CrossChainValidatorService';
import ValidatorNotificationService from './ValidatorNotificationService';

export interface DaedalusConfig {
  walletId: string;
  walletName: string;
  cardanoAddress: string;
  isValidator: boolean;
  validatorId?: string;
  validatorAddress?: string;
  connectedAt: Date;
  lastSyncedAt?: Date;
}

export interface DaedalusValidatorStatus {
  isActive: boolean;
  stakeAmount: number;
  chainsValidated: string[];
  lastValidatedAt?: string;
  rewardsEarned: number;
}

class DaedalusIntegrationService {
  private static instance: DaedalusIntegrationService;
  private daedalusWallets: Map<string, DaedalusConfig> = new Map();
  private validatorService = CrossChainValidatorService;
  private notificationService = ValidatorNotificationService.getInstance();

  private constructor() {}

  public static getInstance(): DaedalusIntegrationService {
    if (!DaedalusIntegrationService.instance) {
      DaedalusIntegrationService.instance = new DaedalusIntegrationService();
    }
    return DaedalusIntegrationService.instance;
  }

  /**
   * Connect Daedalus wallet to app
   * Daedalus can go on apps - this enables the connection
   */
  async connectDaedalusWallet(
    walletId: string,
    walletName: string,
    cardanoAddress: string
  ): Promise<{
    success: boolean;
    config?: DaedalusConfig;
    error?: string;
  }> {
    try {
      const config: DaedalusConfig = {
        walletId,
        walletName,
        cardanoAddress,
        isValidator: false,
        connectedAt: new Date(),
      };

      this.daedalusWallets.set(walletId, config);

      return {
        success: true,
        config,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect Daedalus wallet',
      };
    }
  }

  /**
   * Register Daedalus wallet as validator
   * Activates validator functionality for the wallet
   */
  async registerAsValidator(
    walletId: string,
    stakeAmount: number,
    chainsToValidate: string[],
    babelFeeToken: string = 'IAG'
  ): Promise<{
    success: boolean;
    validatorId?: string;
    error?: string;
  }> {
    try {
      const config = this.daedalusWallets.get(walletId);
      if (!config) {
        return { success: false, error: 'Daedalus wallet not connected' };
      }

      // Register as validator through CrossChainValidatorService
      const result = await this.validatorService.becomeValidator(
        config.cardanoAddress,
        stakeAmount,
        chainsToValidate,
        babelFeeToken
      );

      if (!result.success) {
        return {
          success: false,
          error: result.error,
        };
      }

      // Update config
      config.isValidator = true;
      config.validatorId = result.validatorId;
      config.validatorAddress = config.cardanoAddress;
      config.lastSyncedAt = new Date();
      
      this.daedalusWallets.set(walletId, config);

      // Notify validator about successful registration
      await this.notificationService.notifyAllValidators({
        type: 'validator_registered',
        title: 'Validator Registration Successful',
        message: `Daedalus wallet ${config.walletName} has been registered as a validator`,
        urgency: 'low',
      });

      return {
        success: true,
        validatorId: result.validatorId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register as validator',
      };
    }
  }

  /**
   * Get Daedalus wallet config
   */
  getWalletConfig(walletId: string): DaedalusConfig | null {
    return this.daedalusWallets.get(walletId) || null;
  }

  /**
   * Get validator status for Daedalus wallet
   */
  async getValidatorStatus(walletId: string): Promise<DaedalusValidatorStatus | null> {
    const config = this.daedalusWallets.get(walletId);
    if (!config || !config.isValidator) {
      return null;
    }

    const validator = this.validatorService.getValidator(config.cardanoAddress);
    if (!validator) {
      return null;
    }

    const rewards = this.validatorService.getValidatorRewards(config.cardanoAddress);

    return {
      isActive: true,
      stakeAmount: validator.stakeAmount,
      chainsValidated: validator.chainsValidated,
      lastValidatedAt: validator.lastValidatedAt,
      rewardsEarned: rewards.totalRewards,
    };
  }

  /**
   * Sync Daedalus wallet with validator service
   */
  async syncWallet(walletId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const config = this.daedalusWallets.get(walletId);
      if (!config) {
        return { success: false, error: 'Daedalus wallet not connected' };
      }

      if (!config.isValidator) {
        return { success: false, error: 'Wallet is not registered as validator' };
      }

      // Sync validator status
      const validator = this.validatorService.getValidator(config.cardanoAddress);
      if (validator) {
        config.lastSyncedAt = new Date();
        this.daedalusWallets.set(walletId, config);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync wallet',
      };
    }
  }

  /**
   * Get all connected Daedalus wallets
   */
  getAllWallets(): DaedalusConfig[] {
    return Array.from(this.daedalusWallets.values());
  }

  /**
   * Get all validator wallets
   */
  getValidatorWallets(): DaedalusConfig[] {
    return Array.from(this.daedalusWallets.values()).filter(w => w.isValidator);
  }

  /**
   * Disconnect Daedalus wallet
   */
  disconnectWallet(walletId: string): void {
    this.daedalusWallets.delete(walletId);
  }
}

export default DaedalusIntegrationService.getInstance();

