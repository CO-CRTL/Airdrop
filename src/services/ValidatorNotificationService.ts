/**
 * Validator Notification Service
 * Notifies validators about node updates, hardforks, and network issues
 * Works across any flow/network but activates specifically for validators
 * Integrates with Daedalus wallet for validator management
 */

import CrossChainValidatorService from './CrossChainValidatorService';
import NotificationService from './NotificationService';
import ValidatorNotificationPreferencesService from './ValidatorNotificationPreferencesService';

export interface NodeStandardUpdate {
  id: string;
  version: string;
  requiredVersion: string;
  description: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  deadline: Date;
  changelog: string[];
  downloadUrl?: string;
  network?: string; // 'cardano' | 'creative' | 'all'
  notifiedValidators: string[];
  createdAt: Date;
}

export interface HardforkProposal {
  id: string;
  name: string;
  description: string;
  proposedBy: string; // Validator address
  blockHeight: number;
  estimatedDate: Date;
  votingDeadline: Date;
  status: 'proposed' | 'voting' | 'approved' | 'rejected' | 'scheduled' | 'activated';
  votesFor: number;
  votesAgainst: number;
  validatorVotes: Map<string, 'for' | 'against'>;
  requiredApprovalPercentage: number; // e.g., 66.67%
  network?: string; // Which network/flow this applies to
  notifiedValidators: string[];
  createdAt: Date;
}

class ValidatorNotificationService {
  private static instance: ValidatorNotificationService;
  private nodeUpdates: Map<string, NodeStandardUpdate> = new Map();
  private hardforkProposals: Map<string, HardforkProposal> = new Map();
  private validatorService = CrossChainValidatorService;
  private notificationService = NotificationService.getInstance();

  private constructor() {}

  public static getInstance(): ValidatorNotificationService {
    if (!ValidatorNotificationService.instance) {
      ValidatorNotificationService.instance = new ValidatorNotificationService();
    }
    return ValidatorNotificationService.instance;
  }

  /**
   * Announce new node standard update
   * Works on any flow but activates for validators
   */
  async announceNodeUpdate(update: Omit<NodeStandardUpdate, 'id' | 'notifiedValidators' | 'createdAt'>): Promise<{
    success: boolean;
    updateId?: string;
    notifiedCount?: number;
    error?: string;
  }> {
    try {
      const updateId = `node_update_${Date.now()}`;
      const allValidators = this.validatorService.getAllValidators();
      
      // Filter validators by network if specified
      const targetValidators = update.network && update.network !== 'all'
        ? allValidators.filter(v => v.chainsValidated.includes(update.network!))
        : allValidators;
      
      const nodeUpdate: NodeStandardUpdate = {
        ...update,
        id: updateId,
        notifiedValidators: [],
        createdAt: new Date(),
      };

      // Notify all relevant validators (only those with notifications enabled)
      const notificationResults = await Promise.all(
        targetValidators
          .filter(validator => {
            // Get user ID from validator address (would need mapping in production)
            // For now, check if preferences exist and are enabled
            const prefs = ValidatorNotificationPreferencesService.getPreferences(validator.cardanoAddress);
            return prefs?.enabled && ValidatorNotificationPreferencesService.shouldReceiveNotification(
              validator.cardanoAddress,
              'node_update',
              update.urgency
            );
          })
          .map(validator => 
            this.notifyValidator(validator.cardanoAddress, {
              type: 'node_update',
              title: `Node Update Required: ${update.version}`,
              message: `New node standard ${update.version} is required for ${update.network || 'all networks'}. ${update.description}`,
              urgency: update.urgency,
              data: {
                updateId,
                version: update.version,
                requiredVersion: update.requiredVersion,
                deadline: update.deadline,
                downloadUrl: update.downloadUrl,
                network: update.network,
              },
            })
          )
      );

      const notifiedCount = notificationResults.filter(r => r.success).length;
      nodeUpdate.notifiedValidators = targetValidators
        .filter((_, i) => notificationResults[i].success)
        .map(v => v.cardanoAddress);

      this.nodeUpdates.set(updateId, nodeUpdate);

      return {
        success: true,
        updateId,
        notifiedCount,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to announce node update',
      };
    }
  }

  /**
   * Propose hardfork for validator voting
   * Can be on any flow but activates for validators
   */
  async proposeHardfork(proposal: Omit<HardforkProposal, 'id' | 'status' | 'votesFor' | 'votesAgainst' | 'validatorVotes' | 'notifiedValidators' | 'createdAt'>): Promise<{
    success: boolean;
    proposalId?: string;
    notifiedCount?: number;
    error?: string;
  }> {
    try {
      const proposalId = `hardfork_${Date.now()}`;
      const allValidators = this.validatorService.getAllValidators();
      
      // Filter validators by network if specified
      const targetValidators = proposal.network && proposal.network !== 'all'
        ? allValidators.filter(v => v.chainsValidated.includes(proposal.network!))
        : allValidators;
      
      const hardforkProposal: HardforkProposal = {
        ...proposal,
        id: proposalId,
        status: 'voting',
        votesFor: 0,
        votesAgainst: 0,
        validatorVotes: new Map(),
        notifiedValidators: [],
        createdAt: new Date(),
      };

      // Notify all relevant validators about hardfork proposal (only those with notifications enabled)
      const notificationResults = await Promise.all(
        targetValidators
          .filter(validator => {
            const prefs = ValidatorNotificationPreferencesService.getPreferences(validator.cardanoAddress);
            return prefs?.enabled && ValidatorNotificationPreferencesService.shouldReceiveNotification(
              validator.cardanoAddress,
              'hardfork_proposal',
              'high'
            );
          })
          .map(validator => 
            this.notifyValidator(validator.cardanoAddress, {
              type: 'hardfork_proposal',
              title: `Hardfork Proposal: ${proposal.name}`,
              message: `A new hardfork has been proposed for ${proposal.network || 'all networks'}. Voting deadline: ${proposal.votingDeadline.toISOString()}`,
              urgency: 'high',
              data: {
                proposalId,
                name: proposal.name,
                description: proposal.description,
                blockHeight: proposal.blockHeight,
                votingDeadline: proposal.votingDeadline,
                network: proposal.network,
              },
            })
          )
      );

      const notifiedCount = notificationResults.filter(r => r.success).length;
      hardforkProposal.notifiedValidators = targetValidators
        .filter((_, i) => notificationResults[i].success)
        .map(v => v.cardanoAddress);

      this.hardforkProposals.set(proposalId, hardforkProposal);

      return {
        success: true,
        proposalId,
        notifiedCount,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to propose hardfork',
      };
    }
  }

  /**
   * Validator votes on hardfork
   */
  async voteOnHardfork(
    proposalId: string,
    validatorAddress: string,
    vote: 'for' | 'against'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const proposal = this.hardforkProposals.get(proposalId);
      if (!proposal) {
        return { success: false, error: 'Hardfork proposal not found' };
      }

      if (proposal.status !== 'voting') {
        return { success: false, error: 'Hardfork is not in voting phase' };
      }

      if (new Date() > proposal.votingDeadline) {
        proposal.status = 'rejected';
        return { success: false, error: 'Voting deadline has passed' };
      }

      // Record vote
      proposal.validatorVotes.set(validatorAddress, vote);
      if (vote === 'for') {
        proposal.votesFor++;
      } else {
        proposal.votesAgainst++;
      }

      // Check if threshold reached
      const allValidators = this.validatorService.getAllValidators();
      const relevantValidators = proposal.network && proposal.network !== 'all'
        ? allValidators.filter(v => v.chainsValidated.includes(proposal.network!))
        : allValidators;
      
      const totalValidators = relevantValidators.length;
      const approvalPercentage = totalValidators > 0 
        ? (proposal.votesFor / totalValidators) * 100 
        : 0;

      if (approvalPercentage >= proposal.requiredApprovalPercentage) {
        proposal.status = 'approved';
        // Notify all validators of approval
        await this.notifyAllValidators({
          type: 'hardfork_approved',
          title: `Hardfork Approved: ${proposal.name}`,
          message: `Hardfork ${proposal.name} has been approved and will activate at block ${proposal.blockHeight}`,
          urgency: 'high',
          network: proposal.network,
        });
      }

      this.hardforkProposals.set(proposalId, proposal);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to vote on hardfork',
      };
    }
  }

  /**
   * Notify a specific validator
   */
  private async notifyValidator(
    validatorAddress: string,
    notification: {
      type: string;
      title: string;
      message: string;
      urgency: 'low' | 'medium' | 'high' | 'critical';
      data?: any;
    }
  ): Promise<{ success: boolean }> {
    try {
      // Get validator's user ID (would need mapping in production)
      // For now, use validator address as identifier
      // Use a valid notification type - defaulting to 'info' if type not recognized
      const notificationType = this.mapNotificationType(notification.type);
      await this.notificationService.sendNotification(
        validatorAddress, // userId
        notificationType,
        notification.title,
        notification.message,
        notification.data
      );

      // Also send push notification if configured
      // In production, this would integrate with push notification service

      return { success: true };
    } catch (error) {
      console.error(`Failed to notify validator ${validatorAddress}:`, error);
      return { success: false };
    }
  }

  /**
   * Notify all validators (or validators for specific network)
   * Only notifies validators who have notifications enabled
   */
  async notifyAllValidators(notification: {
    type: string;
    title: string;
    message: string;
    urgency: 'low' | 'medium' | 'high' | 'critical';
    network?: string;
  }): Promise<void> {
    const allValidators = this.validatorService.getAllValidators();
    const targetValidators = notification.network && notification.network !== 'all'
      ? allValidators.filter(v => v.chainsValidated.includes(notification.network!))
      : allValidators;
    
    // Filter to only validators with notifications enabled
    const enabledValidators = targetValidators.filter(validator => {
      const prefs = ValidatorNotificationPreferencesService.getPreferences(validator.cardanoAddress);
      return prefs?.enabled && ValidatorNotificationPreferencesService.shouldReceiveNotification(
        validator.cardanoAddress,
        notification.type as any,
        notification.urgency
      );
    });
    
    await Promise.all(
      enabledValidators.map(validator => 
        this.notifyValidator(validator.cardanoAddress, notification)
      )
    );
  }

  /**
   * Get pending node updates for a validator
   */
  getPendingUpdates(validatorAddress: string, network?: string): NodeStandardUpdate[] {
    return Array.from(this.nodeUpdates.values()).filter(update => {
      const isRelevant = !network || update.network === 'all' || update.network === network;
      const isPending = !update.notifiedValidators.includes(validatorAddress) ||
        new Date() < update.deadline;
      return isRelevant && isPending;
    });
  }

  /**
   * Get active hardfork proposals
   */
  getActiveHardforkProposals(network?: string): HardforkProposal[] {
    return Array.from(this.hardforkProposals.values()).filter(proposal => {
      const isRelevant = !network || proposal.network === 'all' || proposal.network === network;
      const isActive = proposal.status === 'voting' || proposal.status === 'approved';
      return isRelevant && isActive;
    });
  }

  /**
   * Get node update by ID
   */
  getNodeUpdate(updateId: string): NodeStandardUpdate | null {
    return this.nodeUpdates.get(updateId) || null;
  }

  /**
   * Get hardfork proposal by ID
   */
  getHardforkProposal(proposalId: string): HardforkProposal | null {
    return this.hardforkProposals.get(proposalId) || null;
  }

  /**
   * Map notification type to valid Notification type
   */
  private mapNotificationType(type: string): 'info' | 'success' | 'warning' | 'error' | 'quest_completion' | 'achievement_unlock' | 'course_completion' | 'ai_token_earned' | 'staking_reward' | 'bridge_completion' | 'class_invitation' | 'daily_reset' | 'education_rank_up' {
    // Map validator-specific types to valid notification types
    const typeMap: Record<string, 'info' | 'success' | 'warning' | 'error'> = {
      'node_update': 'info',
      'hardfork_proposal': 'info',
      'hardfork_approved': 'success',
      'attack_detected': 'error',
      'validator_registered': 'success',
      'validator_activated': 'success',
    };

    return typeMap[type] || 'info';
  }
}

export default ValidatorNotificationService.getInstance();

