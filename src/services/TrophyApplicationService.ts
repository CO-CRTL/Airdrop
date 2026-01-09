/**
 * Trophy Application Service
 * 
 * If a trophy activates without content, anyone can apply a trophy
 * to the apply time for the remaining time
 */

import TrophyNFTService from './TrophyNFTService';
import QualityPointsService from './QualityPointsService';

export interface TrophyActivation {
  trophyId: string;
  activatedAt: Date;
  activatedBy: string;
  hasContent: boolean;
  contentId?: string;
  applyTime: Date; // Time when trophy can be applied
  remainingTime: number; // Remaining time in seconds
  appliedBy?: string; // Who applied the trophy
  appliedAt?: Date;
}

export interface TrophyApplicationResult {
  success: boolean;
  trophyId?: string;
  appliedAt?: Date;
  remainingTime?: number;
  error?: string;
}

class TrophyApplicationService {
  private static instance: TrophyApplicationService;
  private activations: Map<string, TrophyActivation> = new Map();
  
  private constructor() {}
  
  public static getInstance(): TrophyApplicationService {
    if (!TrophyApplicationService.instance) {
      TrophyApplicationService.instance = new TrophyApplicationService();
    }
    return TrophyApplicationService.instance;
  }
  
  /**
   * Check if trophy activated without content
   */
  async checkTrophyActivation(trophyId: string): Promise<{
    activated: boolean;
    hasContent: boolean;
    activation?: TrophyActivation;
  }> {
    const activation = this.activations.get(trophyId);
    
    if (!activation) {
      return { activated: false, hasContent: false };
    }
    
    return {
      activated: true,
      hasContent: activation.hasContent,
      activation,
    };
  }
  
  /**
   * Activate trophy (called when trophy is minted/allocated)
   */
  async activateTrophy(params: {
    trophyId: string;
    activatedBy: string;
    hasContent: boolean;
    contentId?: string;
    applyTime: Date;
    duration: number; // Duration in seconds
  }): Promise<void> {
    const activation: TrophyActivation = {
      trophyId: params.trophyId,
      activatedAt: new Date(),
      activatedBy: params.activatedBy,
      hasContent: params.hasContent,
      contentId: params.contentId,
      applyTime: params.applyTime,
      remainingTime: params.duration,
    };
    
    this.activations.set(params.trophyId, activation);
  }
  
  /**
   * Apply trophy to apply time (anyone can do this if trophy activated without content)
   */
  async applyTrophyToApplyTime(params: {
    trophyId: string;
    appliedBy: string;
    appliedByWallet: string;
  }): Promise<TrophyApplicationResult> {
    try {
      // 1. Check if trophy is activated
      const activation = this.activations.get(params.trophyId);
      
      if (!activation) {
        return {
          success: false,
          error: 'Trophy not activated',
        };
      }
      
      // 2. Check if trophy has content
      if (activation.hasContent) {
        return {
          success: false,
          error: 'Trophy already has content',
        };
      }
      
      // 3. Check if already applied
      if (activation.appliedBy) {
        return {
          success: false,
          error: 'Trophy already applied',
        };
      }
      
      // 4. Check if apply time has passed
      const now = new Date();
      if (now < activation.applyTime) {
        return {
          success: false,
          error: `Apply time not reached. Available at: ${activation.applyTime.toISOString()}`,
        };
      }
      
      // 5. Calculate remaining time
      const elapsed = Math.floor((now.getTime() - activation.applyTime.getTime()) / 1000);
      const remaining = Math.max(0, activation.remainingTime - elapsed);
      
      if (remaining <= 0) {
        return {
          success: false,
          error: 'No remaining time to apply',
        };
      }
      
      // 6. Apply trophy
      activation.appliedBy = params.appliedBy;
      activation.appliedAt = now;
      
      // 7. Allocate trophy to the person who applied it
      const trophyService = TrophyNFTService.getInstance();
      const allocationResult = await trophyService.allocateTrophy({
        trophyId: params.trophyId,
        fromUserId: activation.activatedBy,
        toUserId: params.appliedBy,
        fromWallet: 'system',
        toWallet: params.appliedByWallet,
      });
      
      if (!allocationResult.success) {
        return {
          success: false,
          error: allocationResult.error || 'Failed to allocate trophy',
        };
      }
      
      // 8. Record QP for applying trophy
      await QualityPointsService.getInstance().recordAutoInteraction({
        userId: params.appliedBy,
        prompt: 'trophy_application',
        subActions: [{
          type: 'create_doc',
          words: 0,
          metadata: {
            action: 'trophy_applied',
            trophyId: params.trophyId,
            remainingTime: remaining,
          },
        }],
      });
      
      // 9. Update activation
      this.activations.set(params.trophyId, activation);
      
      return {
        success: true,
        trophyId: params.trophyId,
        appliedAt: now,
        remainingTime: remaining,
      };
    } catch (error) {
      console.error('Error applying trophy:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to apply trophy',
      };
    }
  }
  
  /**
   * Get available trophies for application (activated without content)
   */
  async getAvailableTrophiesForApplication(): Promise<TrophyActivation[]> {
    const now = new Date();
    const available: TrophyActivation[] = [];
    
    for (const activation of this.activations.values()) {
      // Trophy must be:
      // 1. Activated without content
      // 2. Not already applied
      // 3. Apply time has passed
      // 4. Has remaining time
      if (
        !activation.hasContent &&
        !activation.appliedBy &&
        now >= activation.applyTime
      ) {
        const elapsed = Math.floor((now.getTime() - activation.applyTime.getTime()) / 1000);
        const remaining = Math.max(0, activation.remainingTime - elapsed);
        
        if (remaining > 0) {
          available.push(activation);
        }
      }
    }
    
    return available;
  }
  
  /**
   * Get trophy activation info
   */
  async getTrophyActivation(trophyId: string): Promise<TrophyActivation | null> {
    return this.activations.get(trophyId) || null;
  }
}

export default TrophyApplicationService;

























