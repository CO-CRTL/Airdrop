/**
 * Trophy Allocation Service
 * Allocates trophies from achievements and missions using sign message
 * Separate from ticker voting - this is for trophy rewards
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import TrophyService from './TrophyService';
import EducationalAchievementService from './EducationalAchievementService';
import EducationalMissionService from './EducationalMissionService';
import CardanoBlockchainService from './CardanoBlockchainService';

export interface TrophyAllocationRequest {
  userId: string;
  walletAddress: string;
  signature: string;
  message: string;
  source: 'achievement' | 'mission' | 'quest';
  sourceId: string;
}

export interface TrophyAllocationResult {
  success: boolean;
  trophiesAwarded: number;
  trophyIds: string[];
  error?: string;
}

class TrophyAllocationService {
  private static instance: TrophyAllocationService;
  private readonly STORAGE_KEY = 'trophy_allocations';
  private readonly SIGN_MESSAGE_PREFIX = 'Trophy Allocation';

  private constructor() {}

  public static getInstance(): TrophyAllocationService {
    if (!TrophyAllocationService.instance) {
      TrophyAllocationService.instance = new TrophyAllocationService();
    }
    return TrophyAllocationService.instance;
  }

  /**
   * Allocate trophies from achievement using sign message
   */
  public async allocateTrophiesFromAchievement(
    userId: string,
    walletAddress: string,
    achievementId: string,
    signature: string
  ): Promise<TrophyAllocationResult> {
    try {
      // Verify signature
      const message = this.createTrophyMessage(userId, 'achievement', achievementId);
      const isValid = await this.verifySignature(walletAddress, signature, message);

      if (!isValid) {
        return {
          success: false,
          trophiesAwarded: 0,
          trophyIds: [],
          error: 'Invalid signature'
        };
      }

      // Get achievement and its rewards
      const achievementService = EducationalAchievementService.getInstance();
      const achievements = await achievementService.getAchievements(userId);
      const achievement = achievements.find(a => a.id === achievementId);

      if (!achievement) {
        return {
          success: false,
          trophiesAwarded: 0,
          trophyIds: [],
          error: 'Achievement not found'
        };
      }

      // Check if already allocated
      const existingAllocation = await this.getExistingAllocation(userId, 'achievement', achievementId);
      if (existingAllocation) {
        return {
          success: false,
          trophiesAwarded: 0,
          trophyIds: [],
          error: 'Trophies already allocated for this achievement'
        };
      }

      // Award trophies from achievement rewards
      const trophyService = TrophyService.getInstance();
      const trophyReward = achievement.rewards?.find(reward => reward.type === 'trophy');
      
      if (!trophyReward) {
        return {
          success: false,
          trophiesAwarded: 0,
          trophyIds: [],
          error: 'No trophy reward for this achievement'
        };
      }

      // Check and award trophies (this will check all trophy requirements and award eligible ones)
      const awardedTrophies = await trophyService.checkAndAwardTrophies(userId);
      
      // The trophyReward.value represents trophy points, not specific trophies
      // We'll return all newly awarded trophies from this check
      const trophyIds = awardedTrophies.map(t => t.id);

      // Record allocation
      await this.recordAllocation({
        userId,
        walletAddress,
        signature,
        message,
        source: 'achievement',
        sourceId: achievementId
      }, trophyReward.value, awardedTrophies);

      return {
        success: true,
        trophiesAwarded: trophyReward.value,
        trophyIds
      };
    } catch (error) {
      console.error('Error allocating trophies from achievement:', error);
      return {
        success: false,
        trophiesAwarded: 0,
        trophyIds: [],
        error: error instanceof Error ? error.message : 'Failed to allocate trophies'
      };
    }
  }

  /**
   * Allocate trophies from mission using sign message
   */
  public async allocateTrophiesFromMission(
    userId: string,
    walletAddress: string,
    missionId: string,
    signature: string
  ): Promise<TrophyAllocationResult> {
    try {
      // Verify signature
      const message = this.createTrophyMessage(userId, 'mission', missionId);
      const isValid = await this.verifySignature(walletAddress, signature, message);

      if (!isValid) {
        return {
          success: false,
          trophiesAwarded: 0,
          trophyIds: [],
          error: 'Invalid signature'
        };
      }

      // Get mission and its rewards
      const missionService = EducationalMissionService.getInstance();
      const missions = await missionService.getDailyMissions(userId);
      const mission = missions.find(m => m.id === missionId);

      if (!mission) {
        return {
          success: false,
          trophiesAwarded: 0,
          trophyIds: [],
          error: 'Mission not found'
        };
      }

      // Check if already allocated
      const existingAllocation = await this.getExistingAllocation(userId, 'mission', missionId);
      if (existingAllocation) {
        return {
          success: false,
          trophiesAwarded: 0,
          trophyIds: [],
          error: 'Trophies already allocated for this mission'
        };
      }

      // Award trophies from mission rewards
      const trophyService = TrophyService.getInstance();
      const trophyReward = mission.rewards?.find(reward => reward.type === 'trophy');
      
      if (!trophyReward) {
        return {
          success: false,
          trophiesAwarded: 0,
          trophyIds: [],
          error: 'No trophy reward for this mission'
        };
      }

      // Check and award trophies (this will check all trophy requirements and award eligible ones)
      const awardedTrophies = await trophyService.checkAndAwardTrophies(userId);
      
      // The trophyReward.value represents trophy points, not specific trophies
      // We'll return all newly awarded trophies from this check
      const trophyIds = awardedTrophies.map(t => t.id);

      // Record allocation
      await this.recordAllocation({
        userId,
        walletAddress,
        signature,
        message,
        source: 'mission',
        sourceId: missionId
      }, trophyReward.value, awardedTrophies);

      return {
        success: true,
        trophiesAwarded: trophyReward.value,
        trophyIds
      };
    } catch (error) {
      console.error('Error allocating trophies from mission:', error);
      return {
        success: false,
        trophiesAwarded: 0,
        trophyIds: [],
        error: error instanceof Error ? error.message : 'Failed to allocate trophies'
      };
    }
  }

  /**
   * Create trophy allocation message
   */
  private createTrophyMessage(
    userId: string,
    source: 'achievement' | 'mission' | 'quest',
    sourceId: string
  ): string {
    return `${this.SIGN_MESSAGE_PREFIX}\n\nUser: ${userId}\nSource: ${source}\nSource ID: ${sourceId}\nTimestamp: ${new Date().toISOString()}`;
  }

  /**
   * Verify signature
   * Note: Full signature verification would require the original message and wallet service
   * This is a simplified check - production should use proper cryptographic verification
   */
  private async verifySignature(
    walletAddress: string,
    signature: string,
    message: string
  ): Promise<boolean> {
    try {
      // Basic validation - signature should be non-empty and match expected format
      if (!signature || signature.length < 32) {
        return false;
      }

      // In production, this would verify the signature cryptographically
      // For now, we'll do basic format validation
      // The actual signature would be verified when the user signs the message in their wallet
      
      return true; // Simplified - production needs proper verification
    } catch (error) {
      console.error('Error verifying signature:', error);
      return false;
    }
  }

  /**
   * Get existing allocation to prevent duplicates
   */
  private async getExistingAllocation(
    userId: string,
    source: 'achievement' | 'mission' | 'quest',
    sourceId: string
  ): Promise<any> {
    try {
      const stored = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (!stored) return null;

      const allocations = JSON.parse(stored);
      return allocations.find((a: any) => 
        a.source === source && a.sourceId === sourceId
      ) || null;
    } catch (error) {
      console.error('Error getting existing allocation:', error);
      return null;
    }
  }

  /**
   * Record trophy allocation
   */
  private async recordAllocation(
    request: TrophyAllocationRequest,
    trophiesAwarded: number,
    trophyIds: string[]
  ): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${request.userId}`);
      const allocations = stored ? JSON.parse(stored) : [];

      allocations.push({
        ...request,
        trophiesAwarded,
        trophyIds,
        allocatedAt: new Date().toISOString()
      });

      await AsyncStorage.setItem(
        `${this.STORAGE_KEY}_${request.userId}`,
        JSON.stringify(allocations)
      );
    } catch (error) {
      console.error('Error recording allocation:', error);
    }
  }

  /**
   * Get allocation history for user
   */
  public async getAllocationHistory(userId: string): Promise<any[]> {
    try {
      const stored = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (!stored) return [];

      return JSON.parse(stored);
    } catch (error) {
      console.error('Error getting allocation history:', error);
      return [];
    }
  }
}

export default TrophyAllocationService;

