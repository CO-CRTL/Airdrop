import AsyncStorage from '@react-native-async-storage/async-storage';
import { EducationalMission, MissionDifficulty, EducationalPlatform } from '../types/educationSystem';
import TrophyService from './TrophyService';

class EducationalMissionService {
  private static instance: EducationalMissionService;
  private readonly MISSIONS_KEY = 'educational_missions';
  private readonly PROGRESS_KEY = 'mission_progress';
  private trophyService: TrophyService;

  public static getInstance(): EducationalMissionService {
    if (!EducationalMissionService.instance) {
      EducationalMissionService.instance = new EducationalMissionService();
    }
    return EducationalMissionService.instance;
  }

  private constructor() {
    this.trophyService = TrophyService.getInstance();
  }

  /**
   * Generate daily missions based on connected OAuth platforms
   * Base 3 missions + 1 per connected OAuth platform
   */
  async generateDailyMissions(userId: string, connectedPlatforms: EducationalPlatform[]): Promise<EducationalMission[]> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Check if missions already generated for today
      const existingMissions = await this.getDailyMissions(userId);
      const todayMissions = existingMissions.filter(mission => 
        mission.expiresAt && mission.expiresAt.toDateString() === today.toDateString()
      );

      if (todayMissions.length > 0) {
        return todayMissions;
      }

      const missions: EducationalMission[] = [];
      
      // Base 3 missions
      missions.push(...this.generateBaseMissions(userId));
      
      // +1 mission per connected OAuth platform
      for (const platform of connectedPlatforms) {
        missions.push(...this.generatePlatformMissions(userId, platform));
      }

      // Store missions
      const allMissions = [...existingMissions.filter(mission => 
        !mission.expiresAt || mission.expiresAt.toDateString() !== today.toDateString()
      ), ...missions];
      
      await AsyncStorage.setItem(`${this.MISSIONS_KEY}_${userId}`, JSON.stringify(allMissions));
      return missions;
    } catch (error) {
      console.error('Error generating daily missions:', error);
      return [];
    }
  }

  /**
   * Generate base 3 missions (always available)
   */
  private generateBaseMissions(userId: string): EducationalMission[] {
    return [
      {
        id: `base_${userId}_${Date.now()}_1`,
        title: 'Daily Learning',
        description: 'Complete any educational content',
        difficulty: 'Easy',
        category: 'general',
        platform: 'udemy', // Default platform
        requirements: [
          {
            type: 'course_completion',
            value: 1,
            current: 0,
            description: 'Complete any educational content'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 25,
            description: '25 Trophies'
          }
        ],
        isActive: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        progress: 0
      },
      {
        id: `base_${userId}_${Date.now()}_2`,
        title: 'Skill Builder',
        description: 'Complete a medium difficulty lesson',
        difficulty: 'Medium',
        category: 'general',
        platform: 'udemy',
        requirements: [
          {
            type: 'course_completion',
            value: 1,
            current: 0,
            description: 'Complete a medium difficulty lesson'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 50,
            description: '50 Trophies'
          }
        ],
        isActive: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        progress: 0
      },
      {
        id: `base_${userId}_${Date.now()}_3`,
        title: 'Master Challenge',
        description: 'Complete a hard difficulty test',
        difficulty: 'Hard',
        category: 'general',
        platform: 'udemy',
        requirements: [
          {
            type: 'course_completion',
            value: 1,
            current: 0,
            description: 'Complete a hard difficulty test'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 100,
            description: '100 Trophies'
          }
        ],
        isActive: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        progress: 0
      }
    ];
  }

  /**
   * Generate platform-specific missions
   */
  private generatePlatformMissions(userId: string, platform: EducationalPlatform): EducationalMission[] {
    const missions: EducationalMission[] = [];

    switch (platform) {
      case 'udemy':
        missions.push({
          id: `udemy_${userId}_${Date.now()}`,
          title: 'Udemy Explorer',
          description: 'Complete a Udemy course lesson',
          difficulty: 'Easy',
          category: 'platform_specific',
          platform: 'udemy',
          requirements: [
            {
              type: 'course_completion',
              platform: 'udemy',
              value: 1,
              current: 0,
              description: 'Complete 1 Udemy lesson'
            }
          ],
          rewards: [
            {
              type: 'trophy',
              value: 30,
              description: '30 Trophies'
            }
          ],
          isActive: true,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          progress: 0
        });
        break;

      case 'coursera':
        missions.push({
          id: `coursera_${userId}_${Date.now()}`,
          title: 'Academic Explorer',
          description: 'Complete a Coursera course lesson',
          difficulty: 'Medium',
          category: 'platform_specific',
          platform: 'coursera',
          requirements: [
            {
              type: 'course_completion',
              platform: 'coursera',
              value: 1,
              current: 0,
              description: 'Complete 1 Coursera lesson'
            }
          ],
          rewards: [
            {
              type: 'trophy',
              value: 40,
              description: '40 Trophies'
            }
          ],
          isActive: true,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          progress: 0
        });
        break;

      case 'khan':
        missions.push({
          id: `khan_${userId}_${Date.now()}`,
          title: 'Khan Master',
          description: 'Master a Khan Academy skill',
          difficulty: 'Easy',
          category: 'platform_specific',
          platform: 'khan',
          requirements: [
            {
              type: 'skill_mastery',
              platform: 'khan',
              value: 1,
              current: 0,
              description: 'Master 1 Khan Academy skill'
            }
          ],
          rewards: [
            {
              type: 'trophy',
              value: 35,
              description: '35 Trophies'
            }
          ],
          isActive: true,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          progress: 0
        });
        break;

      case 'codecademy':
        missions.push({
          id: `codecademy_${userId}_${Date.now()}`,
          title: 'Code Explorer',
          description: 'Complete a Codecademy lesson',
          difficulty: 'Easy',
          category: 'platform_specific',
          platform: 'codecademy',
          requirements: [
            {
              type: 'course_completion',
              platform: 'codecademy',
              value: 1,
              current: 0,
              description: 'Complete 1 Codecademy lesson'
            }
          ],
          rewards: [
            {
              type: 'trophy',
              value: 30,
              description: '30 Trophies'
            }
          ],
          isActive: true,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          progress: 0
        });
        break;

      case 'duolingo':
        missions.push({
          id: `duolingo_${userId}_${Date.now()}`,
          title: 'Language Explorer',
          description: 'Complete 3 Duolingo lessons',
          difficulty: 'Easy',
          category: 'platform_specific',
          platform: 'duolingo',
          requirements: [
            {
              type: 'course_completion',
              platform: 'duolingo',
              value: 3,
              current: 0,
              description: 'Complete 3 Duolingo lessons'
            }
          ],
          rewards: [
            {
              type: 'trophy',
              value: 25,
              description: '25 Trophies'
            }
          ],
          isActive: true,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          progress: 0
        });
        break;

      // Add more platforms as needed
      default:
        missions.push({
          id: `${platform}_${userId}_${Date.now()}`,
          title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Explorer`,
          description: `Complete content on ${platform}`,
          difficulty: 'Easy',
          category: 'platform_specific',
          platform: platform,
          requirements: [
            {
              type: 'course_completion',
              platform: platform,
              value: 1,
              current: 0,
              description: `Complete 1 ${platform} lesson`
            }
          ],
          rewards: [
            {
              type: 'trophy',
              value: 30,
              description: '30 Trophies'
            }
          ],
          isActive: true,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          progress: 0
        });
        break;
    }

    return missions;
  }

  /**
   * Get daily missions for a user
   */
  async getDailyMissions(userId: string): Promise<EducationalMission[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.MISSIONS_KEY}_${userId}`);
      if (!data) return [];

      const missions: EducationalMission[] = JSON.parse(data);
      return missions.map(mission => ({
        ...mission,
        expiresAt: mission.expiresAt ? new Date(mission.expiresAt) : undefined,
        completedAt: mission.completedAt ? new Date(mission.completedAt) : undefined,
      }));
    } catch (error) {
      console.error('Error getting daily missions:', error);
      return [];
    }
  }

  /**
   * Complete a mission and award ED points
   */
  async completeMission(userId: string, missionId: string): Promise<{ success: boolean; edPointsAwarded?: number; error?: string }> {
    try {
      const missions = await this.getDailyMissions(userId);
      const missionIndex = missions.findIndex(mission => mission.id === missionId);
      
      if (missionIndex === -1 || missions[missionIndex].completedAt) {
        return { success: false, error: 'Mission not found or already completed' };
      }

      const mission = missions[missionIndex];
      mission.completedAt = new Date();
      mission.progress = 100;

      // Award Trophies
      const trophyReward = mission.rewards.find(reward => reward.type === 'trophy');
      if (trophyReward) {
        await this.trophyService.awardTrophies(userId, trophyReward.value);
      }

      // Update mission
      await AsyncStorage.setItem(`${this.MISSIONS_KEY}_${userId}`, JSON.stringify(missions));

      return { 
        success: true, 
        trophiesAwarded: trophyReward?.value || 0 
      };
    } catch (error) {
      console.error('Error completing mission:', error);
      return { success: false, error: 'Failed to complete mission' };
    }
  }

  /**
   * Update mission progress
   */
  async updateMissionProgress(userId: string, missionId: string, progress: number): Promise<boolean> {
    try {
      const missions = await this.getDailyMissions(userId);
      const missionIndex = missions.findIndex(mission => mission.id === missionId);
      
      if (missionIndex === -1) return false;

      missions[missionIndex].progress = Math.min(progress, 100);
      await AsyncStorage.setItem(`${this.MISSIONS_KEY}_${userId}`, JSON.stringify(missions));
      return true;
    } catch (error) {
      console.error('Error updating mission progress:', error);
      return false;
    }
  }

  /**
   * Get mission statistics
   */
  async getMissionStatistics(userId: string): Promise<{
    totalMissions: number;
    completedMissions: number;
    activeMissions: number;
    totalTrophiesEarned: number;
    averageCompletionTime: number;
  }> {
    try {
      const missions = await this.getDailyMissions(userId);
      const completedMissions = missions.filter(mission => mission.completedAt);
      const activeMissions = missions.filter(mission => !mission.completedAt && mission.isActive);
      
      const totalTrophiesEarned = completedMissions.reduce((total, mission) => {
        const trophyReward = mission.rewards.find(reward => reward.type === 'trophy');
        return total + (trophyReward?.value || 0);
      }, 0);

      const averageCompletionTime = completedMissions.length > 0 
        ? completedMissions.reduce((total, mission) => {
            if (mission.completedAt && mission.expiresAt) {
              return total + (mission.completedAt.getTime() - mission.expiresAt.getTime() + 24 * 60 * 60 * 1000);
            }
            return total;
          }, 0) / completedMissions.length
        : 0;

      return {
        totalMissions: missions.length,
        completedMissions: completedMissions.length,
        activeMissions: activeMissions.length,
        totalEdPointsEarned,
        averageCompletionTime
      };
    } catch (error) {
      console.error('Error getting mission statistics:', error);
      return {
        totalMissions: 0,
        completedMissions: 0,
        activeMissions: 0,
        totalTrophiesEarned: 0,
        averageCompletionTime: 0
      };
    }
  }
}

export default EducationalMissionService;
