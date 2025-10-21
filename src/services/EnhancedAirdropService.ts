import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import Cardano from './CardanoBlockchainService';

const client = generateClient<Schema>();

export interface AirdropWindow {
  id: string;
  userId: string;
  donatorId: string;
  donatorAddress: string;
  ratePerWindow: number; // Must be >= $0.01/sign
  windowDuration: number; // 24 hours in milliseconds
  createdAt: Date;
  expiresAt: Date;
  isActive: boolean;
  totalClaimed: number;
  maxClaimable: number;
  platform: string; // Connect or Active
  requirements: {
    minSigns: number;
    minConnectTime: number; // minutes
    minActiveTime: number; // minutes
  };
}

export interface AirdropClaim {
  id: string;
  userId: string;
  windowId: string;
  amount: number;
  claimedAt: Date;
  status: 'pending' | 'completed' | 'failed';
  transactionHash?: string;
  platform: 'connect' | 'active';
  signsCompleted: number;
  timeSpent: number; // minutes
}

export interface AirdropStack {
  userId: string;
  totalClaimable: number;
  windows: AirdropWindow[];
  lastClaimTime?: Date;
  nextClaimTime?: Date;
  platform: 'connect' | 'active';
}

export interface DonatorSettings {
  donatorId: string;
  donatorAddress: string;
  ratePerWindow: number; // Must be >= $0.01/sign
  maxWindows: number;
  totalBudget: number;
  isActive: boolean;
  platforms: ('connect' | 'active')[];
  createdAt: Date;
}

export default class EnhancedAirdropService {
  private static instance: EnhancedAirdropService;
  private readonly MIN_RATE_PER_WINDOW = 0.01; // $0.01/sign minimum
  private readonly WINDOW_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

  private constructor() {}

  public static getInstance(): EnhancedAirdropService {
    if (!EnhancedAirdropService.instance) {
      EnhancedAirdropService.instance = new EnhancedAirdropService();
    }
    return EnhancedAirdropService.instance;
  }

  /**
   * Create a new airdrop window for a donator
   * Rate must be >= $0.01/sign
   */
  async createAirdropWindow(
    donatorId: string,
    donatorAddress: string,
    ratePerWindow: number,
    platform: 'connect' | 'active',
    maxWindows: number = 100,
    totalBudget: number
  ): Promise<AirdropWindow | null> {
    try {
      if (ratePerWindow < this.MIN_RATE_PER_WINDOW) {
        throw new Error(`Rate per window must be at least $${this.MIN_RATE_PER_WINDOW}`);
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + this.WINDOW_DURATION);

      const window: AirdropWindow = {
        id: `window_${donatorId}_${Date.now()}`,
        userId: '', // Will be set when claimed
        donatorId,
        donatorAddress,
        ratePerWindow,
        windowDuration: this.WINDOW_DURATION,
        createdAt: now,
        expiresAt,
        isActive: true,
        totalClaimed: 0,
        maxClaimable: totalBudget,
        platform,
        requirements: {
          minSigns: 1,
          minConnectTime: platform === 'connect' ? 5 : 0, // 5 minutes for connect
          minActiveTime: platform === 'active' ? 10 : 0, // 10 minutes for active
        },
      };

      // Store in database
      await client.models.AirdropWindow.create({
        id: window.id,
        donatorId: window.donatorId,
        donatorAddress: window.donatorAddress,
        ratePerWindow: window.ratePerWindow,
        windowDuration: window.windowDuration,
        createdAt: window.createdAt.toISOString(),
        expiresAt: window.expiresAt.toISOString(),
        isActive: window.isActive,
        totalClaimed: window.totalClaimed,
        maxClaimable: window.maxClaimable,
        platform: window.platform,
        minSigns: window.requirements.minSigns,
        minConnectTime: window.requirements.minConnectTime,
        minActiveTime: window.requirements.minActiveTime,
      });

      return window;
    } catch (error) {
      console.error('Error creating airdrop window:', error);
      return null;
    }
  }

  /**
   * Get user's airdrop stack (all claimable windows).
   * Redeemable anytime if there is claimable balance.
   */
  async getUserAirdropStack(userId: string, platform: 'connect' | 'active'): Promise<AirdropStack> {
    try {
      const user = await getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      // Get all active windows for the platform
      const { data: windows } = await client.models.AirdropWindow.list({
        filter: {
          platform: { eq: platform },
          isActive: { eq: true },
          expiresAt: { ge: new Date().toISOString() },
        },
      });

      // No cooldown: redeemable anytime. We still return lastClaimTime for UX, but no nextClaimTime gate.
      const { data: lastClaim } = await client.models.AirdropClaim.list({
        filter: { userId: { eq: userId }, platform: { eq: platform } },
        sortDirection: 'DESC',
        limit: 1,
      });
      const lastClaimTime = lastClaim?.[0]?.claimedAt ? new Date(lastClaim[0].claimedAt) : null;
      const nextClaimTime = undefined;

      // Calculate total claimable amount
      const totalClaimable = windows?.reduce((total, window) => {
        const windowData = this.convertToAirdropWindow(window);
        return total + this.calculateClaimableAmount(windowData, userId);
      }, 0) || 0;

      return {
        userId,
        totalClaimable,
        windows: windows?.map(w => this.convertToAirdropWindow(w)) || [],
        lastClaimTime,
        nextClaimTime,
        platform,
      };
    } catch (error) {
      console.error('Error getting user airdrop stack:', error);
      return {
        userId,
        totalClaimable: 0,
        windows: [],
        platform,
      };
    }
  }

  /**
   * Check if user can claim airdrop (anytime if there is balance)
   */
  async canClaimAirdrop(userId: string, platform: 'connect' | 'active'): Promise<{
    canClaim: boolean;
    nextClaimTime?: Date;
    reason?: string;
  }> {
    try {
      const stack = await this.getUserAirdropStack(userId, platform);
      
      if (stack.totalClaimable === 0) {
        return {
          canClaim: false,
          reason: 'No airdrop windows available',
        };
      }

      // No cooldown enforcement
      return { canClaim: true };
    } catch (error) {
      console.error('Error checking airdrop claim eligibility:', error);
      return {
        canClaim: false,
        reason: 'Error checking eligibility',
      };
    }
  }

  /**
   * Claim airdrop from available windows
   * Stacks all available amounts for immediate claim
   */
  async claimAirdrop(
    userId: string,
    platform: 'connect' | 'active',
    userAddress: string,
    signsCompleted: number,
    timeSpent: number
  ): Promise<AirdropClaim | null> {
    try {
      const canClaim = await this.canClaimAirdrop(userId, platform);
      if (!canClaim.canClaim) {
        throw new Error(canClaim.reason || 'Cannot claim airdrop');
      }

      const stack = await this.getUserAirdropStack(userId, platform);
      if (stack.windows.length === 0) {
        throw new Error('No airdrop windows available');
      }

      // Calculate total claimable amount from all windows
      let totalAmount = 0;
      const claimedWindows: string[] = [];

      for (const window of stack.windows) {
        if (this.isWindowEligible(window, signsCompleted, timeSpent)) {
          const claimableAmount = this.calculateClaimableAmount(window, userId);
          totalAmount += claimableAmount;
          claimedWindows.push(window.id);
        }
      }

      if (totalAmount === 0) {
        throw new Error('No eligible airdrop windows found');
      }

      // Execute on-chain claim
      const txHash = await this.executeOnChainClaim(
        userAddress,
        totalAmount,
        platform,
        claimedWindows
      );

      // Create claim record
      const claim: AirdropClaim = {
        id: `claim_${userId}_${Date.now()}`,
        userId,
        windowId: claimedWindows.join(','),
        amount: totalAmount,
        claimedAt: new Date(),
        status: 'completed',
        transactionHash: txHash,
        platform,
        signsCompleted,
        timeSpent,
      };

      // Store claim in database
      await client.models.AirdropClaim.create({
        id: claim.id,
        userId: claim.userId,
        windowId: claim.windowId,
        amount: claim.amount,
        claimedAt: claim.claimedAt.toISOString(),
        status: claim.status,
        transactionHash: claim.transactionHash,
        platform: claim.platform,
        signsCompleted: claim.signsCompleted,
        timeSpent: claim.timeSpent,
      });

      // Update window claimed amounts
      for (const windowId of claimedWindows) {
        await this.updateWindowClaimedAmount(windowId, totalAmount);
      }

      return claim;
    } catch (error) {
      console.error('Error claiming airdrop:', error);
      return null;
    }
  }

  /**
   * Get donator settings and statistics
   */
  async getDonatorSettings(donatorId: string): Promise<DonatorSettings | null> {
    try {
      const { data: settings } = await client.models.DonatorSettings.list({
        filter: { donatorId: { eq: donatorId } },
        limit: 1,
      });

      if (!settings || settings.length === 0) {
        return null;
      }

      const setting = settings[0];
      return {
        donatorId: setting.donatorId,
        donatorAddress: setting.donatorAddress,
        ratePerWindow: setting.ratePerWindow,
        maxWindows: setting.maxWindows,
        totalBudget: setting.totalBudget,
        isActive: setting.isActive,
        platforms: setting.platforms as ('connect' | 'active')[],
        createdAt: new Date(setting.createdAt),
      };
    } catch (error) {
      console.error('Error getting donator settings:', error);
      return null;
    }
  }

  /**
   * Update donator settings
   */
  async updateDonatorSettings(settings: DonatorSettings): Promise<boolean> {
    try {
      if (settings.ratePerWindow < this.MIN_RATE_PER_WINDOW) {
        throw new Error(`Rate per window must be at least $${this.MIN_RATE_PER_WINDOW}`);
      }

      await client.models.DonatorSettings.create({
        donatorId: settings.donatorId,
        donatorAddress: settings.donatorAddress,
        ratePerWindow: settings.ratePerWindow,
        maxWindows: settings.maxWindows,
        totalBudget: settings.totalBudget,
        isActive: settings.isActive,
        platforms: settings.platforms,
        createdAt: settings.createdAt.toISOString(),
      });

      return true;
    } catch (error) {
      console.error('Error updating donator settings:', error);
      return false;
    }
  }

  /**
   * Check if window is eligible for user
   */
  private isWindowEligible(
    window: AirdropWindow,
    signsCompleted: number,
    timeSpent: number
  ): boolean {
    return (
      signsCompleted >= window.requirements.minSigns &&
      timeSpent >= window.requirements.minConnectTime &&
      timeSpent >= window.requirements.minActiveTime &&
      window.isActive &&
      new Date() < window.expiresAt
    );
  }

  /**
   * Calculate claimable amount from window
   */
  private calculateClaimableAmount(window: AirdropWindow, userId: string): number {
    const remainingBudget = window.maxClaimable - window.totalClaimed;
    return Math.min(window.ratePerWindow, remainingBudget);
  }

  /**
   * Execute on-chain claim transaction
   */
  private async executeOnChainClaim(
    userAddress: string,
    amount: number,
    platform: 'connect' | 'active',
    windowIds: string[]
  ): Promise<string> {
    try {
      // This would integrate with the actual Cardano blockchain service
      // For now, return a mock transaction hash
      const txHash = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // In real implementation, this would call:
      // return await Cardano.transferTokens(userAddress, amount, platform, windowIds);
      
      return txHash;
    } catch (error) {
      console.error('Error executing on-chain claim:', error);
      throw error;
    }
  }

  /**
   * Update window claimed amount
   */
  private async updateWindowClaimedAmount(windowId: string, amount: number): Promise<void> {
    try {
      const { data: window } = await client.models.AirdropWindow.get({ id: windowId });
      if (window) {
        await client.models.AirdropWindow.update({
          id: windowId,
          totalClaimed: (window.totalClaimed || 0) + amount,
        });
      }
    } catch (error) {
      console.error('Error updating window claimed amount:', error);
    }
  }

  /**
   * Convert database window to AirdropWindow interface
   */
  private convertToAirdropWindow(dbWindow: any): AirdropWindow {
    return {
      id: dbWindow.id,
      userId: dbWindow.userId || '',
      donatorId: dbWindow.donatorId,
      donatorAddress: dbWindow.donatorAddress,
      ratePerWindow: dbWindow.ratePerWindow,
      windowDuration: dbWindow.windowDuration,
      createdAt: new Date(dbWindow.createdAt),
      expiresAt: new Date(dbWindow.expiresAt),
      isActive: dbWindow.isActive,
      totalClaimed: dbWindow.totalClaimed || 0,
      maxClaimable: dbWindow.maxClaimable,
      platform: dbWindow.platform as 'connect' | 'active',
      requirements: {
        minSigns: dbWindow.minSigns || 1,
        minConnectTime: dbWindow.minConnectTime || 0,
        minActiveTime: dbWindow.minActiveTime || 0,
      },
    };
  }

  /**
   * Format time remaining until next claim
   */
  private formatTimeRemaining(nextClaimTime: Date): string {
    const now = new Date();
    const diff = nextClaimTime.getTime() - now.getTime();
    
    if (diff <= 0) return 'Now';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  /**
   * Get all active airdrop windows for a platform
   */
  async getActiveWindows(platform: 'connect' | 'active'): Promise<AirdropWindow[]> {
    try {
      const { data: windows } = await client.models.AirdropWindow.list({
        filter: {
          platform: { eq: platform },
          isActive: { eq: true },
          expiresAt: { ge: new Date().toISOString() },
        },
      });

      return windows?.map(w => this.convertToAirdropWindow(w)) || [];
    } catch (error) {
      console.error('Error getting active windows:', error);
      return [];
    }
  }

  /**
   * Clean up expired windows
   */
  async cleanupExpiredWindows(): Promise<number> {
    try {
      const now = new Date();
      const { data: expiredWindows } = await client.models.AirdropWindow.list({
        filter: {
          expiresAt: { lt: now.toISOString() },
          isActive: { eq: true },
        },
      });

      let cleanedCount = 0;
      for (const window of expiredWindows || []) {
        await client.models.AirdropWindow.update({
          id: window.id,
          isActive: false,
        });
        cleanedCount++;
      }

      return cleanedCount;
    } catch (error) {
      console.error('Error cleaning up expired windows:', error);
      return 0;
    }
  }
}