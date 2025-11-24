/**
 * Validator Network Manager
 * Main integration service that activates validator functionality
 * Works on any flow but activates specifically for validators
 * Coordinates all validator-related services
 */

import ValidatorNotificationService from './ValidatorNotificationService';
import NetworkSecurityService from './NetworkSecurityService';
import NetworkFixProposalService from './NetworkFixProposalService';
import DaedalusIntegrationService from './DaedalusIntegrationService';
import CrossChainValidatorService from './CrossChainValidatorService';

export interface ValidatorNetworkConfig {
  enableBlockScanning: boolean;
  enableAttackDetection: boolean;
  enableAutoFixProposals: boolean;
  networks: ('cardano' | 'creative' | 'all')[];
  scanInterval: number; // milliseconds
}

class ValidatorNetworkManager {
  private static instance: ValidatorNetworkManager;
  private securityService = NetworkSecurityService.getInstance();
  private notificationService = ValidatorNotificationService.getInstance();
  private fixService = NetworkFixProposalService.getInstance();
  private daedalusService = DaedalusIntegrationService.getInstance();
  private validatorService = CrossChainValidatorService;
  private config: ValidatorNetworkConfig = {
    enableBlockScanning: true,
    enableAttackDetection: true,
    enableAutoFixProposals: true,
    networks: ['creative'],
    scanInterval: 30000,
  };

  private constructor() {}

  public static getInstance(): ValidatorNetworkManager {
    if (!ValidatorNetworkManager.instance) {
      ValidatorNetworkManager.instance = new ValidatorNetworkManager();
    }
    return ValidatorNetworkManager.instance;
  }

  /**
   * Initialize validator network management
   * Activates all validator services
   */
  async initialize(config?: Partial<ValidatorNetworkConfig>): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      if (config) {
        this.config = { ...this.config, ...config };
      }

      // Check if there are any validators
      const validators = this.validatorService.getAllValidators();
      if (validators.length === 0) {
        console.log('No validators registered. Services will activate when validators are added.');
        return { success: true };
      }

      // Start block scanning if enabled
      if (this.config.enableBlockScanning) {
        for (const network of this.config.networks) {
          await this.securityService.startBlockScanning(network);
        }
      }

      console.log('Validator Network Manager initialized');
      console.log(`Active validators: ${validators.length}`);
      console.log(`Block scanning: ${this.config.enableBlockScanning ? 'Enabled' : 'Disabled'}`);
      console.log(`Networks: ${this.config.networks.join(', ')}`);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initialize validator network',
      };
    }
  }

  /**
   * Activate validator services for a new validator
   * Called when a validator registers
   */
  async activateForValidator(validatorAddress: string): Promise<void> {
    try {
      const validator = this.validatorService.getValidator(validatorAddress);
      if (!validator) {
        return;
      }

      // Notify validator about active services
      await this.notificationService.notifyAllValidators({
        type: 'validator_activated',
        title: 'Validator Services Activated',
        message: 'Your validator has been activated. You will receive notifications about network updates, hardforks, and security alerts.',
        urgency: 'low',
      });

      // Ensure block scanning is active
      if (this.config.enableBlockScanning) {
        for (const network of this.config.networks) {
          if (!this.securityService.isScanningActive(network)) {
            await this.securityService.startBlockScanning(network);
          }
        }
      }
    } catch (error) {
      console.error(`Error activating services for validator ${validatorAddress}:`, error);
    }
  }

  /**
   * Announce node update to all validators
   */
  async announceNodeUpdate(params: {
    version: string;
    requiredVersion: string;
    description: string;
    urgency: 'low' | 'medium' | 'high' | 'critical';
    deadline: Date;
    changelog: string[];
    downloadUrl?: string;
    network?: string;
  }): Promise<{
    success: boolean;
    updateId?: string;
    notifiedCount?: number;
  }> {
    return await this.notificationService.announceNodeUpdate(params);
  }

  /**
   * Propose hardfork for validator voting
   */
  async proposeHardfork(params: {
    name: string;
    description: string;
    proposedBy: string;
    blockHeight: number;
    estimatedDate: Date;
    votingDeadline: Date;
    requiredApprovalPercentage: number;
    network?: string;
  }): Promise<{
    success: boolean;
    proposalId?: string;
    notifiedCount?: number;
  }> {
    return await this.notificationService.proposeHardfork(params);
  }

  /**
   * Get network status
   */
  getNetworkStatus(): {
    activeValidators: number;
    blockScanningActive: boolean;
    recentAlerts: number;
    activeHardforkProposals: number;
    pendingNodeUpdates: number;
  } {
    const validators = this.validatorService.getAllValidators();
    const blockScanningActive = this.config.networks.some(network => 
      this.securityService.isScanningActive(network)
    );
    const recentAlerts = this.securityService.getRecentAlerts(undefined, 10).length;
    const activeHardforkProposals = this.notificationService.getActiveHardforkProposals().length;
    const pendingNodeUpdates = Array.from(
      new Map(this.notificationService.getPendingUpdates('')).entries()
    ).length;

    return {
      activeValidators: validators.length,
      blockScanningActive,
      recentAlerts,
      activeHardforkProposals,
      pendingNodeUpdates,
    };
  }

  /**
   * Get recent attack alerts
   */
  getRecentAlerts(network?: string, limit: number = 10) {
    return this.securityService.getRecentAlerts(network, limit);
  }

  /**
   * Get active hardfork proposals
   */
  getActiveHardforkProposals(network?: string) {
    return this.notificationService.getActiveHardforkProposals(network);
  }

  /**
   * Get pending node updates
   */
  getPendingNodeUpdates(validatorAddress: string, network?: string) {
    return this.notificationService.getPendingUpdates(validatorAddress, network);
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<ValidatorNetworkConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): ValidatorNetworkConfig {
    return { ...this.config };
  }
}

export default ValidatorNetworkManager.getInstance();

