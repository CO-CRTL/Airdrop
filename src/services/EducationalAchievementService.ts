import AsyncStorage from '@react-native-async-storage/async-storage';
import { EducationalAchievement, AchievementRarity, EducationalPlatform } from '../types/educationSystem';
import TrophyService from './TrophyService';

class EducationalAchievementService {
  private static instance: EducationalAchievementService;
  private readonly ACHIEVEMENTS_KEY = 'educational_achievements';
  private trophyService: TrophyService;

  public static getInstance(): EducationalAchievementService {
    if (!EducationalAchievementService.instance) {
      EducationalAchievementService.instance = new EducationalAchievementService();
    }
    return EducationalAchievementService.instance;
  }

  private constructor() {
    this.trophyService = TrophyService.getInstance();
  }

  /**
   * Initialize all educational achievements
   */
  async initializeAchievements(userId: string): Promise<EducationalAchievement[]> {
    const achievements: EducationalAchievement[] = [
      // COMMON ACHIEVEMENTS
      {
        id: 'first_course',
        title: 'First Steps',
        description: 'Complete your first course',
        icon: '🎓',
        rarity: 'Common',
        category: 'learning',
        requirements: [
          {
            type: 'courses_completed',
            value: 1,
            current: 0,
            description: 'Complete 1 course'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 50,
            description: '50 Trophies'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'platform_explorer',
        title: 'Platform Explorer',
        description: 'Connect to your first educational platform',
        icon: '🔗',
        rarity: 'Common',
        category: 'platforms',
        requirements: [
          {
            type: 'platforms_connected',
            value: 1,
            current: 0,
            description: 'Connect to 1 platform'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 25,
            description: '25 Trophies'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'daily_learner',
        title: 'Daily Learner',
        description: 'Complete your first daily mission',
        icon: '📅',
        rarity: 'Common',
        category: 'consistency',
        requirements: [
          {
            type: 'missions_completed',
            value: 1,
            current: 0,
            description: 'Complete 1 daily mission'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 30,
            description: '30 Trophies'
          }
        ],
        isUnlocked: false,
        progress: 0
      },

      // RARE ACHIEVEMENTS
      {
        id: 'course_master',
        title: 'Course Master',
        description: 'Complete 10 courses',
        icon: '📚',
        rarity: 'Rare',
        category: 'learning',
        requirements: [
          {
            type: 'courses_completed',
            value: 10,
            current: 0,
            description: 'Complete 10 courses'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 500,
            description: '500 Trophies'
          },
          {
            type: 'badge',
            itemId: 'course_master',
            description: 'Course Master Badge'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'streak_warrior',
        title: 'Streak Warrior',
        description: 'Maintain a 7-day learning streak',
        icon: '🔥',
        rarity: 'Rare',
        category: 'consistency',
        requirements: [
          {
            type: 'streak_days',
            value: 7,
            current: 0,
            description: 'Maintain 7-day streak'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 200,
            description: '200 Trophies'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'platform_diver',
        title: 'Platform Diver',
        description: 'Connect to 3 different educational platforms',
        icon: '🌐',
        rarity: 'Rare',
        category: 'platforms',
        requirements: [
          {
            type: 'platforms_connected',
            value: 3,
            current: 0,
            description: 'Connect to 3 platforms'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 300,
            description: '300 Trophies'
          }
        ],
        isUnlocked: false,
        progress: 0
      },

      // EPIC ACHIEVEMENTS
      {
        id: 'platform_master',
        title: 'Platform Master',
        description: 'Connect to 5 different educational platforms',
        icon: '🌐',
        rarity: 'Epic',
        category: 'platforms',
        requirements: [
          {
            type: 'platforms_connected',
            value: 5,
            current: 0,
            description: 'Connect to 5 platforms'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 1000,
            description: '1000 Trophies'
          },
          {
            type: 'title',
            itemId: 'platform_master',
            description: 'Platform Master Title'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'certificate_collector',
        title: 'Certificate Collector',
        description: 'Earn 5 certificates from different platforms',
        icon: '🏆',
        rarity: 'Epic',
        category: 'achievements',
        requirements: [
          {
            type: 'certificates_earned',
            value: 5,
            current: 0,
            description: 'Earn 5 certificates'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 750,
            description: '750 Trophies'
          },
          {
            type: 'badge',
            itemId: 'certificate_collector',
            description: 'Certificate Collector Badge'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'mission_completer',
        title: 'Mission Completer',
        description: 'Complete 50 daily missions',
        icon: '✅',
        rarity: 'Epic',
        category: 'missions',
        requirements: [
          {
            type: 'missions_completed',
            value: 50,
            current: 0,
            description: 'Complete 50 daily missions'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 800,
            description: '800 Trophies'
          },
          {
            type: 'badge',
            itemId: 'mission_completer',
            description: 'Mission Completer Badge'
          }
        ],
        isUnlocked: false,
        progress: 0
      },

      // LEGENDARY ACHIEVEMENTS
      {
        id: 'learning_legend',
        title: 'Learning Legend',
        description: 'Complete 50 courses across multiple platforms',
        icon: '👑',
        rarity: 'Legendary',
        category: 'learning',
        requirements: [
          {
            type: 'courses_completed',
            value: 50,
            current: 0,
            description: 'Complete 50 courses'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 2500,
            description: '2500 Trophies'
          },
          {
            type: 'title',
            itemId: 'learning_legend',
            description: 'Learning Legend Title'
          },
          {
            type: 'special_access',
            itemId: 'legendary_courses',
            description: 'Access to Legendary Courses'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'streak_legend',
        title: 'Streak Legend',
        description: 'Maintain a 100-day learning streak',
        icon: '⚡',
        rarity: 'Legendary',
        category: 'consistency',
        requirements: [
          {
            type: 'streak_days',
            value: 100,
            current: 0,
            description: 'Maintain 100-day streak'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 2000,
            description: '2000 Trophies'
          },
          {
            type: 'title',
            itemId: 'streak_legend',
            description: 'Streak Legend Title'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'cross_platform_master',
        title: 'Cross-Platform Master',
        description: 'Complete courses on 8 different platforms',
        icon: '🔄',
        rarity: 'Legendary',
        category: 'platforms',
        requirements: [
          {
            type: 'cross_platform_mastery',
            value: 8,
            current: 0,
            description: 'Complete courses on 8 different platforms'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 3000,
            description: '3000 Trophies'
          },
          {
            type: 'title',
            itemId: 'cross_platform_master',
            description: 'Cross-Platform Master Title'
          }
        ],
        isUnlocked: false,
        progress: 0
      },

      // MYTHICAL ACHIEVEMENTS
      {
        id: 'educational_god',
        title: 'Educational God',
        description: 'Complete 100 courses with 90%+ average score across all platforms',
        icon: '🌟',
        rarity: 'Mythical',
        category: 'mastery',
        requirements: [
          {
            type: 'courses_completed',
            value: 100,
            current: 0,
            description: 'Complete 100 courses with 90%+ average'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 10000,
            description: '10000 Trophies'
          },
          {
            type: 'title',
            itemId: 'educational_god',
            description: 'Educational God Title'
          },
          {
            type: 'special_access',
            itemId: 'mythical_courses',
            description: 'Access to Mythical Courses'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'platform_emperor',
        title: 'Platform Emperor',
        description: 'Master all 12 educational platforms',
        icon: '🏛️',
        rarity: 'Mythical',
        category: 'platforms',
        requirements: [
          {
            type: 'platforms_connected',
            value: 12,
            current: 0,
            description: 'Master all 12 platforms'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 5000,
            description: '5000 Trophies'
          },
          {
            type: 'title',
            itemId: 'platform_emperor',
            description: 'Platform Emperor Title'
          },
          {
            type: 'special_access',
            itemId: 'emperor_privileges',
            description: 'Emperor Privileges'
          }
        ],
        isUnlocked: false,
        progress: 0
      },
      {
        id: 'mission_legend',
        title: 'Mission Legend',
        description: 'Complete 200 daily missions',
        icon: '🎯',
        rarity: 'Mythical',
        category: 'missions',
        requirements: [
          {
            type: 'missions_completed',
            value: 200,
            current: 0,
            description: 'Complete 200 daily missions'
          }
        ],
        rewards: [
          {
            type: 'trophy',
            value: 4000,
            description: '4000 Trophies'
          },
          {
            type: 'title',
            itemId: 'mission_legend',
            description: 'Mission Legend Title'
          },
          {
            type: 'special_access',
            itemId: 'legend_privileges',
            description: 'Legend Privileges'
          }
        ],
        isUnlocked: false,
        progress: 0
      }
    ];

    await this.storeAchievements(userId, achievements);
    return achievements;
  }

  /**
   * Get achievements for a user
   */
  async getAchievements(userId: string): Promise<EducationalAchievement[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.ACHIEVEMENTS_KEY}_${userId}`);
      if (!data) {
        return await this.initializeAchievements(userId);
      }

      const achievements: EducationalAchievement[] = JSON.parse(data);
      return achievements.map(achievement => ({
        ...achievement,
        unlockedAt: achievement.unlockedAt ? new Date(achievement.unlockedAt) : undefined,
      }));
    } catch (error) {
      console.error('Error getting achievements:', error);
      return [];
    }
  }

  /**
   * Check and unlock achievements based on progress
   */
  async checkAchievements(userId: string, type: string, value: number, platform?: EducationalPlatform): Promise<EducationalAchievement[]> {
    try {
      const achievements = await this.getAchievements(userId);
      const unlockedAchievements: EducationalAchievement[] = [];

      for (const achievement of achievements) {
        if (achievement.isUnlocked) continue;

        let shouldUnlock = true;
        for (const requirement of achievement.requirements) {
          if (requirement.type === type) {
            requirement.current = Math.min(requirement.current + value, requirement.value);
          }
          if (requirement.current < requirement.value) {
            shouldUnlock = false;
          }
        }

        if (shouldUnlock) {
          achievement.isUnlocked = true;
          achievement.unlockedAt = new Date();
          unlockedAchievements.push(achievement);

          // Award Trophies
          const trophyReward = achievement.rewards.find(reward => reward.type === 'trophy');
          if (trophyReward) {
            await this.trophyService.awardTrophies(userId, trophyReward.value);
          }
        }
      }

      if (unlockedAchievements.length > 0) {
        await this.storeAchievements(userId, achievements);
      }

      return unlockedAchievements;
    } catch (error) {
      console.error('Error checking achievements:', error);
      return [];
    }
  }

  /**
   * Store achievements
   */
  private async storeAchievements(userId: string, achievements: EducationalAchievement[]): Promise<void> {
    try {
      await AsyncStorage.setItem(`${this.ACHIEVEMENTS_KEY}_${userId}`, JSON.stringify(achievements));
    } catch (error) {
      console.error('Error storing achievements:', error);
    }
  }

  /**
   * Get achievement statistics
   */
  async getAchievementStatistics(userId: string): Promise<{
    totalAchievements: number;
    unlockedAchievements: number;
    totalTrophiesEarned: number;
    achievementsByRarity: { [key in AchievementRarity]: number };
  }> {
    try {
      const achievements = await this.getAchievements(userId);
      const unlockedAchievements = achievements.filter(achievement => achievement.isUnlocked);
      
      const totalTrophiesEarned = unlockedAchievements.reduce((total, achievement) => {
        const trophyReward = achievement.rewards.find(reward => reward.type === 'trophy');
        return total + (trophyReward?.value || 0);
      }, 0);

      const achievementsByRarity = achievements.reduce((acc, achievement) => {
        acc[achievement.rarity] = (acc[achievement.rarity] || 0) + 1;
        return acc;
      }, {} as { [key in AchievementRarity]: number });

      return {
        totalAchievements: achievements.length,
        unlockedAchievements: unlockedAchievements.length,
        totalTrophiesEarned,
        achievementsByRarity
      };
    } catch (error) {
      console.error('Error getting achievement statistics:', error);
      return {
        totalAchievements: 0,
        unlockedAchievements: 0,
        totalTrophiesEarned: 0,
        achievementsByRarity: {
          Common: 0,
          Rare: 0,
          Epic: 0,
          Legendary: 0,
          Mythical: 0
        }
      };
    }
  }
}

export default EducationalAchievementService;
