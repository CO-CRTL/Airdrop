/**
 * Collaboration Service
 * Person-driven job board where interactions with content result in payouts
 * Funded by content creators or community members
 * First-come-first-served basis like the queue
 */

import { client } from '../aws-config';
import MultiChainWalletService from './MultiChainWalletService';
import PlutsTxBuilder from './PlutsTxBuilder';

export type InteractionType = 'like' | 'comment' | 'share' | 'view' | 'save' | 'follow';

export interface CollaborationTask {
  id: string;
  contentCreatorId: string;
  contentCreatorName: string;
  postId: string;
  postUrl: string;
  platform: string;
  title: string;
  description: string;
  budgetAda: number;
  budgetErg: number;
  interactionTypes: {
    type: InteractionType;
    rewardAda: number; // Minimum 0.2 ADA
    rewardErg: number; // Minimum 0.001 ERG
    maxInteractions: number; // How many people can get this interaction type
    currentInteractions: number;
  }[];
  totalBudgetAda: number;
  totalBudgetErg: number;
  remainingBudgetAda: number;
  remainingBudgetErg: number;
  payoutMode: 'task_complete' | 'instant' | 'claim';
  status: 'active' | 'completed' | 'cancelled';
  createdAt: Date;
  expiresAt?: Date;
}

export interface CollaborationInteraction {
  id: string;
  taskId: string;
  userId: string;
  userName: string;
  interactionType: InteractionType;
  walletAddressAda?: string;
  walletAddressErg?: string;
  payoutAmountAda: number;
  payoutAmountErg: number;
  payoutMode: 'task_complete' | 'instant' | 'claim';
  status: 'pending' | 'paid' | 'claimed';
  transactionHashAda?: string;
  transactionHashErg?: string;
  interactedAt: Date;
  paidAt?: Date;
}

export interface UserClaimableBalance {
  userId: string;
  totalClaimableAda: number;
  totalClaimableErg: number;
  pendingInteractions: CollaborationInteraction[];
}

class CollaborationService {
  private static instance: CollaborationService;
  
  private readonly MIN_ADA_PER_INTERACTION = 0.2;
  private readonly MIN_ERG_PER_INTERACTION = 0.001;
  private readonly MIN_CLAIM_ADA = 0.2; // Minimum to cover fees
  private readonly MIN_CLAIM_ERG = 0.001; // Minimum to cover fees

  private constructor() {}

  public static getInstance(): CollaborationService {
    if (!CollaborationService.instance) {
      CollaborationService.instance = new CollaborationService();
    }
    return CollaborationService.instance;
  }

  /**
   * Create a new collaboration task
   */
  public async createTask(
    creatorId: string,
    creatorName: string,
    postId: string,
    postUrl: string,
    platform: string,
    title: string,
    description: string,
    interactionTypes: {
      type: InteractionType;
      rewardAda: number;
      rewardErg: number;
      maxInteractions: number;
    }[],
    payoutMode: 'task_complete' | 'instant' | 'claim',
    expiresAt?: Date
  ): Promise<{ success: boolean; taskId?: string; error?: string }> {
    try {
      // Validate minimums
      for (const interaction of interactionTypes) {
        if (interaction.rewardAda < this.MIN_ADA_PER_INTERACTION) {
          return {
            success: false,
            error: `Minimum reward for ${interaction.type} is ${this.MIN_ADA_PER_INTERACTION} ADA`
          };
        }
        if (interaction.rewardErg < this.MIN_ERG_PER_INTERACTION) {
          return {
            success: false,
            error: `Minimum reward for ${interaction.type} is ${this.MIN_ERG_PER_INTERACTION} ERG`
          };
        }
      }

      // Calculate total budget
      const totalBudgetAda = interactionTypes.reduce(
        (sum, it) => sum + (it.rewardAda * it.maxInteractions), 0
      );
      const totalBudgetErg = interactionTypes.reduce(
        (sum, it) => sum + (it.rewardErg * it.maxInteractions), 0
      );

      const taskId = `collab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const task: CollaborationTask = {
        id: taskId,
        contentCreatorId: creatorId,
        contentCreatorName: creatorName,
        postId,
        postUrl,
        platform,
        title,
        description,
        budgetAda: totalBudgetAda,
        budgetErg: totalBudgetErg,
        interactionTypes: interactionTypes.map(it => ({
          ...it,
          currentInteractions: 0
        })),
        totalBudgetAda,
        totalBudgetErg,
        remainingBudgetAda: totalBudgetAda,
        remainingBudgetErg: totalBudgetErg,
        payoutMode,
        status: 'active',
        createdAt: new Date(),
        expiresAt
      };

      // Save to database
      await client.models.CollaborationTask.create(task as any);

      return { success: true, taskId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create task'
      };
    }
  }

  /**
   * Record interaction with content (first-come-first-served)
   */
  public async recordInteraction(
    taskId: string,
    userId: string,
    userName: string,
    interactionType: InteractionType,
    walletAddressAda?: string,
    walletAddressErg?: string
  ): Promise<{ success: boolean; interactionId?: string; payoutAda?: number; payoutErg?: number; transactionHash?: string; error?: string }> {
    try {
      // Get task
      const taskResult = await client.models.CollaborationTask.get({ id: taskId });
      if (!taskResult || taskResult.status !== 'active') {
        return { success: false, error: 'Task not found or not active' };
      }

      const task = taskResult as unknown as CollaborationTask;

      // Find interaction type config
      const interactionConfig = task.interactionTypes.find(it => it.type === interactionType);
      if (!interactionConfig) {
        return { success: false, error: 'Interaction type not available for this task' };
      }

      // Check if max interactions reached
      if (interactionConfig.currentInteractions >= interactionConfig.maxInteractions) {
        return { success: false, error: 'Maximum interactions reached for this type' };
      }

      // Check if user already interacted
      const existing = await client.models.CollaborationInteraction.list({
        filter: {
          taskId: { eq: taskId },
          userId: { eq: userId },
          interactionType: { eq: interactionType }
        }
      });

      if (existing && existing.length > 0) {
        return { success: false, error: 'Already interacted with this task' };
      }

      const interactionId = `interaction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const interaction: CollaborationInteraction = {
        id: interactionId,
        taskId,
        userId,
        userName,
        interactionType,
        walletAddressAda,
        walletAddressErg,
        payoutAmountAda: interactionConfig.rewardAda,
        payoutAmountErg: interactionConfig.rewardErg,
        payoutMode: task.payoutMode,
        status: task.payoutMode === 'instant' ? 'pending' : 'pending',
        interactedAt: new Date()
      };

      // Save interaction
      await client.models.CollaborationInteraction.create(interaction as any);

      // Update task
      interactionConfig.currentInteractions += 1;
      task.remainingBudgetAda -= interactionConfig.rewardAda;
      task.remainingBudgetErg -= interactionConfig.rewardErg;

      await client.models.CollaborationTask.update({
        id: taskId,
        interactionTypes: task.interactionTypes,
        remainingBudgetAda: task.remainingBudgetAda,
        remainingBudgetErg: task.remainingBudgetErg
      });

      // Handle payout based on mode
      if (task.payoutMode === 'instant') {
        const payoutResult = await this.processInstantPayout(interaction);
        return {
          success: payoutResult.success,
          interactionId,
          payoutAda: interactionConfig.rewardAda,
          payoutErg: interactionConfig.rewardErg,
          transactionHash: payoutResult.transactionHash,
          error: payoutResult.error
        };
      }

      return {
        success: true,
        interactionId,
        payoutAda: interactionConfig.rewardAda,
        payoutErg: interactionConfig.rewardErg
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record interaction'
      };
    }
  }

  /**
   * Process instant payout
   */
  private async processInstantPayout(
    interaction: CollaborationInteraction
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      const txBuilder = PlutsTxBuilder.getInstance();
      const walletService = MultiChainWalletService.getInstance();

      let txHashAda: string | undefined;
      let txHashErg: string | undefined;

      // Get platform wallet addresses (placeholder - implement based on your wallet setup)
      const platformAdaAddress = process.env.PLATFORM_WALLET_ADA || '';
      const platformErgAddress = process.env.PLATFORM_WALLET_ERG || '';

      // Payout ADA if wallet address provided
      if (interaction.walletAddressAda && interaction.payoutAmountAda > 0 && platformAdaAddress) {
        const adaTx = await txBuilder.buildSelfSendTxCbor({
          fromAddress: platformAdaAddress,
          toAddress: interaction.walletAddressAda,
          amountAda: interaction.payoutAmountAda
        });
        txHashAda = adaTx;
      }

      // Payout ERG if wallet address provided
      if (interaction.walletAddressErg && interaction.payoutAmountErg > 0 && platformErgAddress) {
        const ergTx = await txBuilder.buildErgoTx({
          fromAddress: platformErgAddress,
          recipients: [{
            address: interaction.walletAddressErg,
            amount: interaction.payoutAmountErg
          }],
          fee: 0.001
        });
        txHashErg = ergTx;
      }

      // Update interaction status
      await client.models.CollaborationInteraction.update({
        id: interaction.id,
        status: 'paid',
        transactionHashAda: txHashAda,
        transactionHashErg: txHashErg,
        paidAt: new Date().toISOString()
      });

      return {
        success: true,
        transactionHash: txHashAda || txHashErg
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payout failed'
      };
    }
  }

  /**
   * Complete task and payout all pending interactions
   */
  public async completeTask(
    taskId: string,
    creatorId: string
  ): Promise<{ success: boolean; payoutsCount?: number; error?: string }> {
    try {
      const taskResult = await client.models.CollaborationTask.get({ id: taskId });
      if (!taskResult || taskResult.contentCreatorId !== creatorId) {
        return { success: false, error: 'Task not found or unauthorized' };
      }

      const task = taskResult as unknown as CollaborationTask;

      // Get all pending interactions
      const interactions = await client.models.CollaborationInteraction.list({
        filter: {
          taskId: { eq: taskId },
          status: { eq: 'pending' }
        }
      });

      let payoutsCount = 0;

      // Process payouts
      for (const interaction of interactions || []) {
        if (task.payoutMode === 'task_complete') {
          const payoutResult = await this.processInstantPayout(interaction as unknown as CollaborationInteraction);
          if (payoutResult.success) {
            payoutsCount++;
          }
        }
      }

      // Update task status
      await client.models.CollaborationTask.update({
        id: taskId,
        status: 'completed'
      });

      return { success: true, payoutsCount };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to complete task'
      };
    }
  }

  /**
   * Claim pending balances (when high enough to cover fees)
   */
  public async claimBalance(
    userId: string,
    walletAddressAda?: string,
    walletAddressErg?: string
  ): Promise<{ success: boolean; claimedAda?: number; claimedErg?: number; transactionHashes?: string[]; error?: string }> {
    try {
      const userBalance = await this.getUserClaimableBalance(userId);

      if (userBalance.totalClaimableAda < this.MIN_CLAIM_ADA && userBalance.totalClaimableErg < this.MIN_CLAIM_ERG) {
        return {
          success: false,
          error: `Insufficient balance. Minimum claim: ${this.MIN_CLAIM_ADA} ADA or ${this.MIN_CLAIM_ERG} ERG`
        };
      }

      const txBuilder = PlutsTxBuilder.getInstance();
      const transactionHashes: string[] = [];

      // Get platform wallet addresses
      const platformAdaAddress = process.env.PLATFORM_WALLET_ADA || '';
      const platformErgAddress = process.env.PLATFORM_WALLET_ERG || '';

      // Claim ADA
      if (userBalance.totalClaimableAda >= this.MIN_CLAIM_ADA && walletAddressAda && platformAdaAddress) {
        const adaInteractions = userBalance.pendingInteractions.filter(i => i.payoutAmountAda > 0);
        const totalAda = adaInteractions.reduce((sum, i) => sum + i.payoutAmountAda, 0);

        if (totalAda >= this.MIN_CLAIM_ADA) {
          const adaTx = await txBuilder.buildSelfSendTxCbor({
            fromAddress: platformAdaAddress,
            toAddress: walletAddressAda,
            amountAda: totalAda
          });
          transactionHashes.push(adaTx);

          // Update interaction statuses
          for (const interaction of adaInteractions) {
            await client.models.CollaborationInteraction.update({
              id: interaction.id,
              status: 'claimed',
              transactionHashAda: adaTx,
              paidAt: new Date().toISOString()
            });
          }
        }
      }

      // Claim ERG
      if (userBalance.totalClaimableErg >= this.MIN_CLAIM_ERG && walletAddressErg && platformErgAddress) {
        const ergInteractions = userBalance.pendingInteractions.filter(i => i.payoutAmountErg > 0);
        const totalErg = ergInteractions.reduce((sum, i) => sum + i.payoutAmountErg, 0);

        if (totalErg >= this.MIN_CLAIM_ERG) {
          const ergTx = await txBuilder.buildErgoTx({
            fromAddress: platformErgAddress,
            recipients: [{
              address: walletAddressErg,
              amount: totalErg
            }],
            fee: 0.001
          });
          transactionHashes.push(ergTx);

          // Update interaction statuses
          for (const interaction of ergInteractions) {
            await client.models.CollaborationInteraction.update({
              id: interaction.id,
              status: 'claimed',
              transactionHashErg: ergTx,
              paidAt: new Date().toISOString()
            });
          }
        }
      }

      return {
        success: true,
        claimedAda: userBalance.totalClaimableAda,
        claimedErg: userBalance.totalClaimableErg,
        transactionHashes
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Claim failed'
      };
    }
  }

  /**
   * Get user's claimable balance
   */
  public async getUserClaimableBalance(userId: string): Promise<UserClaimableBalance> {
    try {
      const interactions = await client.models.CollaborationInteraction.list({
        filter: {
          userId: { eq: userId },
          status: { eq: 'pending' },
          payoutMode: { eq: 'claim' }
        }
      });

      const pendingInteractions = (interactions || []) as unknown as CollaborationInteraction[];
      const totalClaimableAda = pendingInteractions.reduce((sum, i) => sum + i.payoutAmountAda, 0);
      const totalClaimableErg = pendingInteractions.reduce((sum, i) => sum + i.payoutAmountErg, 0);

      return {
        userId,
        totalClaimableAda,
        totalClaimableErg,
        pendingInteractions
      };
    } catch (error) {
      return {
        userId,
        totalClaimableAda: 0,
        totalClaimableErg: 0,
        pendingInteractions: []
      };
    }
  }

  /**
   * Get active collaboration tasks (with fast polling support)
   */
  public async getActiveTasks(limit: number = 100): Promise<CollaborationTask[]> {
    try {
      const tasks = await client.models.CollaborationTask.list({
        filter: {
          status: { eq: 'active' }
        },
        limit,
      });

      // Transform and enrich with real-time interaction counts
      const enrichedTasks = await Promise.all(
        (tasks || []).map(async (task: any) => {
          // Get current interaction counts for each type
          const interactions = await client.models.CollaborationInteraction.list({
            filter: {
              taskId: { eq: task.id },
              status: { in: ['pending', 'paid'] }
            }
          });

          // Update interaction counts
          const updatedInteractionTypes = task.interactionTypes.map((it: any) => {
            const count = (interactions || []).filter(
              (i: any) => i.interactionType === it.type
            ).length;
            return {
              ...it,
              currentInteractions: count
            };
          });

          return {
            ...task,
            interactionTypes: updatedInteractionTypes,
            createdAt: task.createdAt ? new Date(task.createdAt) : new Date()
          };
        })
      );

      // Sort by timestamp (newest first) for top-down orderbook
      enrichedTasks.sort((a, b) => 
        (b.createdAt ? b.createdAt.getTime() : 0) - (a.createdAt ? a.createdAt.getTime() : 0)
      );

      return enrichedTasks as unknown as CollaborationTask[];
    } catch (error) {
      console.error('Error getting active tasks:', error);
      return [];
    }
  }
}

export default CollaborationService.getInstance();

