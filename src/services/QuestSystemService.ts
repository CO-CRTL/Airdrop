import AsyncStorage from '@react-native-async-storage/async-storage';
import { Quest, QuestDifficulty, Achievement, AchievementRarity } from '../types/pySystem';
import PySystemService from './PySystemService';

class QuestSystemService {
  private static instance: QuestSystemService;
  private readonly QUESTS_KEY = 'quests';
  private readonly ACHIEVEMENTS_KEY = 'achievements';
  private readonly DAILY_QUESTS_KEY = 'daily_quests';
  private readonly QUEST_PROGRESS_KEY = 'quest_progress';

  public static getInstance(): QuestSystemService {
    if (!QuestSystemService.instance) {
      QuestSystemService.instance = new QuestSystemService();
    }
    return QuestSystemService.instance;
  }

  /**
   * Get quest difficulty configurations
   */
  public getQuestDifficulties(): QuestDifficulty[] {
    return [
      {
        id: 'easy',
        name: 'Easy',
        color: '#10B981', // Green
        baseReward: 1,
        multiplier: 1,
      },
      {
        id: 'medium',
        name: 'Medium',
        color: '#F59E0B', // Orange
        baseReward: 2,
        multiplier: 1.5,
      },
      {
        id: 'hard',
        name: 'Hard',
        color: '#EF4444', // Red
        baseReward: 3,
        multiplier: 2,
      },
      {
        id: 'mythic',
        name: 'Mythic',
        color: '#EC4899', // Magenta/Pink
        baseReward: 5,
        multiplier: 3,
      },
    ];
  }

  /**
   * Get achievement rarity configurations
   */
  public getAchievementRarities(): AchievementRarity[] {
    return [
      {
        id: 'common',
        name: 'Common',
        color: '#6B7280', // Gray
        pyReward: 1,
        multiplier: 1,
      },
      {
        id: 'rare',
        name: 'Rare',
        color: '#3B82F6', // Blue
        pyReward: 2,
        multiplier: 1.5,
      },
      {
        id: 'epic',
        name: 'Epic',
        color: '#8B5CF6', // Purple
        pyReward: 3,
        multiplier: 2,
      },
      {
        id: 'legendary',
        name: 'Legendary',
        color: '#F59E0B', // Orange
        pyReward: 5,
        multiplier: 2.5,
      },
      {
        id: 'mythic',
        name: 'Mythic',
        color: '#EC4899', // Magenta/Pink
        pyReward: 10,
        multiplier: 3,
      },
    ];
  }

  /**
   * Generate daily quests for a user
   */
  public async generateDailyQuests(userId: string): Promise<Quest[]> {
    try {
      const difficulties = this.getQuestDifficulties();
      const questTemplates = this.getQuestTemplates();
      
      // Get 3 random quests with weighted difficulty (40:39:20:1)
      const quests: Quest[] = [];
      const difficultyWeights = [40, 39, 20, 1]; // Easy, Medium, Hard, Mythic
      
      for (let i = 0; i < 3; i++) {
        const randomWeight = Math.random() * 100;
        let selectedDifficulty = 'easy';
        let weightSum = 0;
        
        for (let j = 0; j < difficultyWeights.length; j++) {
          weightSum += difficultyWeights[j];
          if (randomWeight <= weightSum) {
            selectedDifficulty = difficulties[j].id;
            break;
          }
        }
        
        const template = questTemplates[Math.floor(Math.random() * questTemplates.length)];
        const difficulty = difficulties.find(d => d.id === selectedDifficulty)!;
        
        const quest: Quest = {
          id: `daily_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 9)}`,
          title: template.title,
          description: template.description,
          difficulty: selectedDifficulty as QuestDifficulty['id'],
          category: template.category,
          reward: Math.floor(template.baseReward * difficulty.multiplier),
          requirements: template.requirements.map(req => ({
            ...req,
            current: 0,
          })),
          isCompleted: false,
          expiresAt: this.getNextMidnightUTC(),
          isDaily: true,
          isAccountWide: true,
          createdAt: new Date(),
        };
        
        quests.push(quest);
      }
      
      return quests;
    } catch (error) {
      console.error('Error generating daily quests:', error);
      return [];
    }
  }

  /**
   * Get quest templates
   */
  private getQuestTemplates(): Array<{
    title: string;
    description: string;
    category: string;
    baseReward: number;
    requirements: Array<{ type: string; value: number }>;
  }> {
    return [
      {
        title: 'Social Butterfly',
        description: 'Connect with 3 new friends',
        category: 'social',
        baseReward: 2,
        requirements: [{ type: 'friends_added', value: 3 }],
      },
      {
        title: 'Content Creator',
        description: 'Post 5 pieces of content',
        category: 'content',
        baseReward: 3,
        requirements: [{ type: 'content_posts', value: 5 }],
      },
      {
        title: 'Video Watcher',
        description: 'Watch 30 minutes of video content',
        category: 'watch',
        baseReward: 2,
        requirements: [{ type: 'video_watch_time', value: 30 }],
      },
      {
        title: 'Music Listener',
        description: 'Listen to 45 minutes of music',
        category: 'listen',
        baseReward: 2,
        requirements: [{ type: 'music_listen_time', value: 45 }],
      },
      {
        title: 'OAuth Master',
        description: 'Connect 2 OAuth providers',
        category: 'oauth',
        baseReward: 4,
        requirements: [{ type: 'oauth_connections', value: 2 }],
      },
      {
        title: 'Active User',
        description: 'Be active for 2 hours',
        category: 'activity',
        baseReward: 3,
        requirements: [{ type: 'active_time', value: 120 }],
      },
      {
        title: 'Coin Trader',
        description: 'Trade 5 different coins',
        category: 'trading',
        baseReward: 5,
        requirements: [{ type: 'coins_traded', value: 5 }],
      },
      {
        title: 'Feed Consumer',
        description: 'Consume 60 minutes of feed content',
        category: 'feed',
        baseReward: 2,
        requirements: [{ type: 'feed_consume_time', value: 60 }],
      },
    ];
  }

  /**
   * Get daily quests for a user
   */
  public async getDailyQuests(userId: string): Promise<Quest[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.DAILY_QUESTS_KEY}_${userId}`);
      if (!data) {
        // Generate new daily quests if none exist
        const newQuests = await this.generateDailyQuests(userId);
        await this.saveDailyQuests(userId, newQuests);
        return newQuests;
      }
      
      const quests: Quest[] = JSON.parse(data);
      const now = new Date();
      
      // Check if quests have expired (past midnight UTC)
      const lastMidnight = this.getLastMidnightUTC();
      const questsCreatedAfterMidnight = quests.filter(quest => 
        new Date(quest.createdAt) > lastMidnight
      );
      
      if (questsCreatedAfterMidnight.length === 0) {
        // Generate new daily quests
        const newQuests = await this.generateDailyQuests(userId);
        await this.saveDailyQuests(userId, newQuests);
        return newQuests;
      }
      
      return questsCreatedAfterMidnight;
    } catch (error) {
      console.error('Error getting daily quests:', error);
      return [];
    }
  }

  /**
   * Save daily quests
   */
  private async saveDailyQuests(userId: string, quests: Quest[]): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.DAILY_QUESTS_KEY}_${userId}`,
        JSON.stringify(quests)
      );
    } catch (error) {
      console.error('Error saving daily quests:', error);
    }
  }

  /**
   * Update quest progress
   */
  public async updateQuestProgress(
    userId: string,
    questId: string,
    requirementType: string,
    increment: number = 1
  ): Promise<{ questCompleted: boolean; reward?: number }> {
    try {
      const quests = await this.getDailyQuests(userId);
      const quest = quests.find(q => q.id === questId);
      
      if (!quest || quest.isCompleted) {
        return { questCompleted: false };
      }
      
      // Update requirement progress
      const requirement = quest.requirements.find(req => req.type === requirementType);
      if (requirement) {
        requirement.current = Math.min(requirement.current + increment, requirement.value);
      }
      
      // Check if quest is completed
      const isCompleted = quest.requirements.every(req => req.current >= req.value);
      
      if (isCompleted && !quest.isCompleted) {
        quest.isCompleted = true;
        
        // Award Py reward
        const pyService = PySystemService.getInstance();
        await pyService.addUnclaimedPy(userId, quest.reward, 'quest', questId);
        
        // Save updated quests
        await this.saveDailyQuests(userId, quests);
        
        return { questCompleted: true, reward: quest.reward };
      }
      
      // Save updated quests
      await this.saveDailyQuests(userId, quests);
      
      return { questCompleted: false };
    } catch (error) {
      console.error('Error updating quest progress:', error);
      return { questCompleted: false };
    }
  }

  /**
   * Get achievements for a user
   */
  public async getAchievements(userId: string): Promise<Achievement[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.ACHIEVEMENTS_KEY}_${userId}`);
      if (!data) {
        // Initialize default achievements
        const defaultAchievements = await this.initializeDefaultAchievements(userId);
        return defaultAchievements;
      }
      
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting achievements:', error);
      return [];
    }
  }

  /**
   * Initialize default achievements
   */
  private async initializeDefaultAchievements(userId: string): Promise<Achievement[]> {
    const rarities = this.getAchievementRarities();
    
    const achievements: Achievement[] = [
      // Common achievements
      {
        id: 'first_quest',
        title: 'First Steps',
        description: 'Complete your first quest',
        icon: '🏆',
        category: 'quests',
        rarity: 'common',
        pyReward: rarities.find(r => r.id === 'common')!.pyReward,
        requirements: [{ type: 'quests_completed', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'social_starter',
        title: 'Social Starter',
        description: 'Add your first friend',
        icon: '👥',
        category: 'social',
        rarity: 'common',
        pyReward: rarities.find(r => r.id === 'common')!.pyReward,
        requirements: [{ type: 'friends_added', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'content_creator',
        title: 'Content Creator',
        description: 'Post your first piece of content',
        icon: '📝',
        category: 'content',
        rarity: 'common',
        pyReward: rarities.find(r => r.id === 'common')!.pyReward,
        requirements: [{ type: 'content_posts', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // Rare achievements
      {
        id: 'quest_master',
        title: 'Quest Master',
        description: 'Complete 10 quests',
        icon: '👑',
        category: 'quests',
        rarity: 'rare',
        pyReward: rarities.find(r => r.id === 'rare')!.pyReward,
        requirements: [{ type: 'quests_completed', value: 10, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'oauth_expert',
        title: 'OAuth Expert',
        description: 'Connect 5 OAuth providers',
        icon: '🔗',
        category: 'oauth',
        rarity: 'rare',
        pyReward: rarities.find(r => r.id === 'rare')!.pyReward,
        requirements: [{ type: 'oauth_connections', value: 5, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // Epic achievements
      {
        id: 'content_king',
        title: 'Content King',
        description: 'Post 100 pieces of content',
        icon: '📚',
        category: 'content',
        rarity: 'epic',
        pyReward: rarities.find(r => r.id === 'epic')!.pyReward,
        requirements: [{ type: 'content_posts', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'social_butterfly',
        title: 'Social Butterfly',
        description: 'Add 50 friends',
        icon: '🦋',
        category: 'social',
        rarity: 'epic',
        pyReward: rarities.find(r => r.id === 'epic')!.pyReward,
        requirements: [{ type: 'friends_added', value: 50, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // Legendary achievements
      {
        id: 'quest_legend',
        title: 'Quest Legend',
        description: 'Complete 100 quests',
        icon: '⚡',
        category: 'quests',
        rarity: 'legendary',
        pyReward: rarities.find(r => r.id === 'legendary')!.pyReward,
        requirements: [{ type: 'quests_completed', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'oauth_master',
        title: 'OAuth Master',
        description: 'Connect 20 OAuth providers',
        icon: '🔐',
        category: 'oauth',
        rarity: 'legendary',
        pyReward: rarities.find(r => r.id === 'legendary')!.pyReward,
        requirements: [{ type: 'oauth_connections', value: 20, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // Mythic achievements (hidden)
      {
        id: 'hidden_claim_master',
        title: 'Claim Master',
        description: 'Claim 1000 Py tokens',
        icon: '💎',
        category: 'claiming',
        rarity: 'mythic',
        pyReward: rarities.find(r => r.id === 'mythic')!.pyReward,
        requirements: [{ type: 'py_claimed', value: 1000, current: 0 }],
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'hidden_perfectionist',
        title: 'Perfectionist',
        description: 'Complete 1000 quests with 100% success rate',
        icon: '🎯',
        category: 'quests',
        rarity: 'mythic',
        pyReward: rarities.find(r => r.id === 'mythic')!.pyReward,
        requirements: [
          { type: 'quests_completed', value: 1000, current: 0 },
          { type: 'quest_success_rate', value: 100, current: 0 }
        ],
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
    ];
    
    await AsyncStorage.setItem(
      `${this.ACHIEVEMENTS_KEY}_${userId}`,
      JSON.stringify(achievements)
    );
    
    return achievements;
  }

  /**
   * Check and unlock achievements
   */
  public async checkAchievements(
    userId: string,
    type: string,
    value: number
  ): Promise<{ unlockedAchievements: Achievement[]; totalReward: number }> {
    try {
      const achievements = await this.getAchievements(userId);
      const unlockedAchievements: Achievement[] = [];
      let totalReward = 0;
      
      for (const achievement of achievements) {
        if (achievement.isUnlocked) continue;
        
        // Update requirement progress
        const requirement = achievement.requirements.find(req => req.type === type);
        if (requirement) {
          requirement.current = Math.min(requirement.current + value, requirement.value);
        }
        
        // Check if achievement is unlocked
        const isUnlocked = achievement.requirements.every(req => req.current >= req.value);
        
        if (isUnlocked) {
          achievement.isUnlocked = true;
          achievement.unlockedAt = new Date();
          unlockedAchievements.push(achievement);
          totalReward += achievement.pyReward;
          
          // Award Py reward
          const pyService = PySystemService.getInstance();
          await pyService.addUnclaimedPy(userId, achievement.pyReward, 'achievement', achievement.id);
        }
      }
      
      // Save updated achievements
      await AsyncStorage.setItem(
        `${this.ACHIEVEMENTS_KEY}_${userId}`,
        JSON.stringify(achievements)
      );
      
      return { unlockedAchievements, totalReward };
    } catch (error) {
      console.error('Error checking achievements:', error);
      return { unlockedAchievements: [], totalReward: 0 };
    }
  }

  /**
   * Get next midnight UTC
   */
  private getNextMidnightUTC(): Date {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setUTCHours(24, 0, 0, 0);
    return midnight;
  }

  /**
   * Get last midnight UTC
   */
  private getLastMidnightUTC(): Date {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setUTCHours(0, 0, 0, 0);
    return midnight;
  }

  /**
   * Get quest progress for a user
   */
  public async getQuestProgress(userId: string): Promise<{
    dailyQuests: Quest[];
    completedToday: number;
    totalQuests: number;
    successRate: number;
  }> {
    try {
      const dailyQuests = await this.getDailyQuests(userId);
      const completedToday = dailyQuests.filter(q => q.isCompleted).length;
      const totalQuests = dailyQuests.length;
      const successRate = totalQuests > 0 ? (completedToday / totalQuests) * 100 : 0;
      
      return {
        dailyQuests,
        completedToday,
        totalQuests,
        successRate,
      };
    } catch (error) {
      console.error('Error getting quest progress:', error);
      return {
        dailyQuests: [],
        completedToday: 0,
        totalQuests: 0,
        successRate: 0,
      };
    }
  }
}

export default QuestSystemService;
