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
        multiplier: 1,
      },
      {
        id: 'rare',
        name: 'Rare',
        color: '#3B82F6', // Blue
        multiplier: 1.5,
      },
      {
        id: 'epic',
        name: 'Epic',
        color: '#8B5CF6', // Purple
        multiplier: 2,
      },
      {
        id: 'legendary',
        name: 'Legendary',
        color: '#F59E0B', // Orange
        multiplier: 2.5,
      },
      {
        id: 'mythic',
        name: 'Mythic',
        color: '#EC4899', // Magenta/Pink
        multiplier: 3,
      },
    ];
  }

  /**
   * Get trophy values for each achievement rarity
   */
  public getAchievementTrophyValues(): Record<string, number> {
    return {
      'common': 10,
      'rare': 25,
      'epic': 50,
      'legendary': 100,
      'mythic': 250,
    };
  }

  /**
   * Get mission reset system - hard quest completion allows instant reset
   */
  public async getMissionResetTokens(userId: string): Promise<number> {
    try {
      const hardQuestsCompleted = await this.getHardQuestsCompleted(userId);
      return hardQuestsCompleted; // 1 reset token per hard quest completed
    } catch (error) {
      console.error('Error getting reset tokens:', error);
      return 0;
    }
  }

  /**
   * Reset any mission instantly (costs 1 reset token)
   */
  public async resetMission(userId: string, missionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const resetTokens = await this.getMissionResetTokens(userId);
      if (resetTokens < 1) {
        return { success: false, error: 'No reset tokens available. Complete hard quests to earn reset tokens.' };
      }

      // Reset the mission
      await this.resetMissionProgress(userId, missionId);
      
      // Generate new mission immediately
      await this.generateNewMission(userId, missionId);
      
      return { success: true };
    } catch (error) {
      console.error('Error resetting mission:', error);
      return { success: false, error: 'Failed to reset mission' };
    }
  }

  /**
   * Auto-generate new mission when completed (168-hour cooldown)
   */
  public async generateNewMission(userId: string, completedMissionId: string): Promise<{ success: boolean; newMission?: any }> {
    try {
      const lastGeneration = await this.getLastMissionGeneration(userId);
      const now = new Date();
      const hoursSinceLastGeneration = (now.getTime() - lastGeneration.getTime()) / (1000 * 60 * 60);
      
      if (hoursSinceLastGeneration < 168) {
        return { success: false, error: 'Mission generation cooldown active. Wait 168 hours.' };
      }

      // Generate new mission
      const newMission = await this.createRandomMission(userId);
      await this.setLastMissionGeneration(userId, now);
      
      return { success: true, newMission };
    } catch (error) {
      console.error('Error generating new mission:', error);
      return { success: false, error: 'Failed to generate new mission' };
    }
  }

  /**
   * Get hard quests completed count
   */
  private async getHardQuestsCompleted(userId: string): Promise<number> {
    try {
      const quests = await this.getUserQuests(userId);
      return quests.filter(q => q.difficulty === 'hard' && q.isCompleted).length;
    } catch (error) {
      console.error('Error getting hard quests completed:', error);
      return 0;
    }
  }

  /**
   * Reset mission progress
   */
  private async resetMissionProgress(userId: string, missionId: string): Promise<void> {
    try {
      const quests = await this.getUserQuests(userId);
      const updatedQuests = quests.map(q => 
        q.id === missionId ? { ...q, isCompleted: false, progress: 0, completedAt: undefined } : q
      );
      await AsyncStorage.setItem(
        `${this.QUESTS_KEY}_${userId}`,
        JSON.stringify(updatedQuests)
      );
    } catch (error) {
      console.error('Error resetting mission progress:', error);
    }
  }

  /**
   * Get last mission generation time
   */
  private async getLastMissionGeneration(userId: string): Promise<Date> {
    try {
      const lastGeneration = await AsyncStorage.getItem(`last_mission_generation_${userId}`);
      return lastGeneration ? new Date(lastGeneration) : new Date(0);
    } catch (error) {
      console.error('Error getting last mission generation:', error);
      return new Date(0);
    }
  }

  /**
   * Set last mission generation time
   */
  private async setLastMissionGeneration(userId: string, date: Date): Promise<void> {
    try {
      await AsyncStorage.setItem(`last_mission_generation_${userId}`, date.toISOString());
    } catch (error) {
      console.error('Error setting last mission generation:', error);
    }
  }

  /**
   * Create random mission
   */
  private async createRandomMission(userId: string): Promise<any> {
    try {
      const templates = this.getQuestTemplates();
      const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
      
      const newMission = {
        id: `mission_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...randomTemplate,
        isCompleted: false,
        progress: 0,
        createdAt: new Date(),
        cooldownHours: 168
      };

      const quests = await this.getUserQuests(userId);
      quests.push(newMission);
      await AsyncStorage.setItem(
        `${this.QUESTS_KEY}_${userId}`,
        JSON.stringify(quests)
      );

      return newMission;
    } catch (error) {
      console.error('Error creating random mission:', error);
      return null;
    }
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
      // EASY MISSIONS (1 Trophy Each) - Gaming Platform Focus
      {
        title: 'Discord Debut',
        description: 'Join a Discord gaming server',
        category: 'discord',
        baseReward: 1,
        requirements: [{ type: 'discord_server_joins', value: 1 }],
      },
      {
        title: 'Gaming Greeting',
        description: 'Send your first message in a Discord gaming channel',
        category: 'discord',
        baseReward: 1,
        requirements: [{ type: 'discord_messages_sent', value: 1 }],
      },
      {
        title: 'Voice Chat Virgin',
        description: 'Join a Discord voice channel',
        category: 'discord',
        baseReward: 1,
        requirements: [{ type: 'discord_voice_joins', value: 1 }],
      },
      {
        title: 'Wallet Warrior',
        description: 'Connect your wallet to Discord',
        category: 'wallet',
        baseReward: 1,
        requirements: [{ type: 'wallet_connections', value: 1 }],
      },
      {
        title: 'Gaming Profile',
        description: 'Set up your gaming profile with Xbox/PS info',
        category: 'gaming',
        baseReward: 1,
        requirements: [{ type: 'gaming_profile_setup', value: 1 }],
      },
      {
        title: 'Reaction Rookie',
        description: 'React to 3 messages in Discord',
        category: 'discord',
        baseReward: 1,
        requirements: [{ type: 'discord_reactions', value: 3 }],
      },
      {
        title: 'File Sharer',
        description: 'Share a gaming screenshot in Discord',
        category: 'discord',
        baseReward: 1,
        requirements: [{ type: 'discord_file_shares', value: 1 }],
      },
      {
        title: 'Twitch Viewer',
        description: 'Watch a gaming stream on Twitch',
        category: 'twitch',
        baseReward: 1,
        requirements: [{ type: 'twitch_watch_time', value: 30 }],
      },
      {
        title: 'Stream Chat Newbie',
        description: 'Send your first message in a Twitch chat',
        category: 'twitch',
        baseReward: 1,
        requirements: [{ type: 'twitch_chat_messages', value: 1 }],
      },
      {
        title: 'Follow the Stream',
        description: 'Follow a gaming streamer on Twitch',
        category: 'twitch',
        baseReward: 1,
        requirements: [{ type: 'twitch_follows', value: 1 }],
      },
      {
        title: 'Gaming Discovery',
        description: 'Watch 30 minutes of gaming videos on YouTube',
        category: 'youtube',
        baseReward: 1,
        requirements: [{ type: 'youtube_watch_time', value: 30 }],
      },
      {
        title: 'Comment Crusader',
        description: 'Post your first comment on a gaming video',
        category: 'youtube',
        baseReward: 1,
        requirements: [{ type: 'youtube_comments_posted', value: 1 }],
      },
      {
        title: 'Channel Subscriber',
        description: 'Subscribe to a gaming YouTube channel',
        category: 'youtube',
        baseReward: 1,
        requirements: [{ type: 'youtube_subscriptions', value: 1 }],
      },
      
      // MEDIUM QUESTS (5 Trophies Each) - Discord Gaming Focus
      {
        title: 'Discord Regular',
        description: 'Send 50 messages in Discord gaming channels',
        category: 'discord',
        baseReward: 5,
        requirements: [{ type: 'discord_messages_sent', value: 50 }],
      },
      {
        title: 'Voice Chat Veteran',
        description: 'Spend 30 minutes in Discord voice channels',
        category: 'discord',
        baseReward: 5,
        requirements: [{ type: 'discord_voice_time', value: 30 }],
      },
      {
        title: 'Gaming Community',
        description: 'Join 5 different Discord gaming servers',
        category: 'discord',
        baseReward: 5,
        requirements: [{ type: 'discord_server_joins', value: 5 }],
      },
      {
        title: 'Screenshot Master',
        description: 'Share 10 gaming screenshots in Discord',
        category: 'discord',
        baseReward: 5,
        requirements: [{ type: 'discord_file_shares', value: 10 }],
      },
      {
        title: 'Xbox Live Link',
        description: 'Connect your Xbox Live account',
        category: 'gaming',
        baseReward: 5,
        requirements: [{ type: 'xbox_connection', value: 1 }],
      },
      {
        title: 'PlayStation Plus',
        description: 'Connect your PlayStation Network account',
        category: 'gaming',
        baseReward: 5,
        requirements: [{ type: 'psn_connection', value: 1 }],
      },
      {
        title: 'Gaming Squad',
        description: 'Create or join a Discord gaming group',
        category: 'discord',
        baseReward: 5,
        requirements: [{ type: 'discord_group_activity', value: 1 }],
      },
      {
        title: 'Twitch Regular',
        description: 'Watch 10 hours of gaming streams on Twitch',
        category: 'twitch',
        baseReward: 5,
        requirements: [{ type: 'twitch_watch_time', value: 600 }],
      },
      {
        title: 'Chat Champion',
        description: 'Send 100 messages in Twitch gaming chats',
        category: 'twitch',
        baseReward: 5,
        requirements: [{ type: 'twitch_chat_messages', value: 100 }],
      },
      {
        title: 'Stream Supporter',
        description: 'Follow 10 gaming streamers on Twitch',
        category: 'twitch',
        baseReward: 5,
        requirements: [{ type: 'twitch_follows', value: 10 }],
      },
      {
        title: 'Bits Donator',
        description: 'Donate bits to a gaming streamer',
        category: 'twitch',
        baseReward: 5,
        requirements: [{ type: 'twitch_bits_donated', value: 100 }],
      },
      {
        title: 'Gaming Marathon',
        description: 'Watch 5 hours of gaming content on YouTube',
        category: 'youtube',
        baseReward: 5,
        requirements: [{ type: 'youtube_watch_time', value: 300 }],
      },
      {
        title: 'Comment Champion',
        description: 'Post 50 comments on gaming videos',
        category: 'youtube',
        baseReward: 5,
        requirements: [{ type: 'youtube_comments_posted', value: 50 }],
      },
      {
        title: 'Playlist Master',
        description: 'Create 3 gaming playlists on YouTube',
        category: 'youtube',
        baseReward: 5,
        requirements: [{ type: 'youtube_playlists_created', value: 3 }],
      },
      {
        title: 'Content Creator',
        description: 'Upload your first gaming video to YouTube',
        category: 'youtube',
        baseReward: 5,
        requirements: [{ type: 'youtube_videos_created', value: 1 }],
      },
      {
        title: 'Reaction King',
        description: 'React 50 times across platforms',
        category: 'social',
        baseReward: 5,
        requirements: [{ type: 'reactions_given', value: 50 }],
      },
      
      // HARD QUESTS (10 Trophies Each) - Discord Gaming Focus
      {
        title: 'Discord Legend',
        description: 'Send 500 messages in Discord gaming channels',
        category: 'discord',
        baseReward: 10,
        requirements: [{ type: 'discord_messages_sent', value: 500 }],
      },
      {
        title: 'Voice Chat Legend',
        description: 'Spend 5+ hours in Discord voice channels',
        category: 'discord',
        baseReward: 10,
        requirements: [{ type: 'discord_voice_time', value: 300 }],
      },
      {
        title: 'Gaming Community Leader',
        description: 'Join 15 different Discord gaming servers',
        category: 'discord',
        baseReward: 10,
        requirements: [{ type: 'discord_server_joins', value: 15 }],
      },
      {
        title: 'Xbox Live Master',
        description: 'Connect Xbox Live and play 5 different games',
        category: 'gaming',
        baseReward: 10,
        requirements: [{ type: 'xbox_games_played', value: 5 }],
      },
      {
        title: 'PlayStation Pro',
        description: 'Connect PSN and earn 10 trophies',
        category: 'gaming',
        baseReward: 10,
        requirements: [{ type: 'psn_trophies_earned', value: 10 }],
      },
      {
        title: 'Gaming Content Creator',
        description: 'Share 50 gaming screenshots/videos in Discord',
        category: 'discord',
        baseReward: 10,
        requirements: [{ type: 'discord_file_shares', value: 50 }],
      },
      {
        title: 'Cross-Platform Gamer',
        description: 'Connect both Xbox Live and PSN accounts',
        category: 'gaming',
        baseReward: 10,
        requirements: [{ type: 'cross_platform_connection', value: 1 }],
      },
      {
        title: 'YouTube Gaming Legend',
        description: 'Watch 100 hours of gaming content on YouTube',
        category: 'youtube',
        baseReward: 10,
        requirements: [{ type: 'youtube_watch_time', value: 6000 }],
      },
      {
        title: 'Content Creator Pro',
        description: 'Upload 25 gaming videos to YouTube',
        category: 'youtube',
        baseReward: 10,
        requirements: [{ type: 'youtube_videos_created', value: 25 }],
      },
      {
        title: 'Community Builder',
        description: 'Gain 1000 subscribers on your YouTube channel',
        category: 'youtube',
        baseReward: 10,
        requirements: [{ type: 'youtube_subscribers_gained', value: 1000 }],
      },
      {
        title: 'Live Stream Pioneer',
        description: 'Start your first gaming live stream on YouTube',
        category: 'youtube',
        baseReward: 10,
        requirements: [{ type: 'youtube_live_streams_started', value: 1 }],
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
        
        // Save updated quests
        await this.saveDailyQuests(userId, quests);
        
        return { questCompleted: true };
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
      // COMMON (10 Trophies Each)
      {
        id: 'welcome',
        title: 'Welcome!',
        description: 'Add your first friend',
        icon: '👥',
        category: 'social',
        rarity: 'common',
        requirements: [{ type: 'friends_added', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'hello_world',
        title: 'Hello World',
        description: 'Send your first message',
        icon: '💬',
        category: 'social',
        rarity: 'common',
        requirements: [{ type: 'messages_sent', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'wallet_initiate',
        title: 'Wallet Initiate',
        description: 'Check the wallet screen for the first time',
        icon: '👛',
        category: 'wallet',
        rarity: 'common',
        requirements: [{ type: 'wallet_screen_visits', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'coin_curious',
        title: 'Coin Curious',
        description: 'Make your first ticker vote',
        icon: '🪙',
        category: 'trading',
        rarity: 'common',
        requirements: [{ type: 'coin_ticker_votes', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'ai_first_contact',
        title: 'AI First Contact',
        description: 'Use Claude for the first time',
        icon: '🤖',
        category: 'ai',
        rarity: 'common',
        requirements: [{ type: 'claude_interactions', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'platform_newbie',
        title: 'Platform Newbie',
        description: 'Connect your first OAuth provider',
        icon: '🔗',
        category: 'oauth',
        rarity: 'common',
        requirements: [{ type: 'oauth_connections', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'social_starter',
        title: 'Social Starter',
        description: 'React to your first post',
        icon: '👍',
        category: 'social',
        rarity: 'common',
        requirements: [{ type: 'reactions_given', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'tuning_in',
        title: 'Tuning In',
        description: 'Join your first voice channel',
        icon: '🎧',
        category: 'voice',
        rarity: 'common',
        requirements: [{ type: 'voice_channel_joins', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // RARE (25 Trophies Each)
      {
        id: 'message_master',
        title: 'Message Master',
        description: 'Send 100 messages',
        icon: '💬',
        category: 'social',
        rarity: 'rare',
        requirements: [{ type: 'messages_sent', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'multi_platform',
        title: 'Multi-Platform',
        description: 'Connect to 3 OAuth providers',
        icon: '🔗',
        category: 'oauth',
        rarity: 'rare',
        requirements: [{ type: 'oauth_connections', value: 3, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'star_collector',
        title: 'Star Collector',
        description: 'Receive 100 stars',
        icon: '⭐',
        category: 'social',
        rarity: 'rare',
        requirements: [{ type: 'stars_received', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'voice_veteran',
        title: 'Voice Veteran',
        description: 'Stay in voice channel for 1 hour',
        icon: '🎧',
        category: 'voice',
        rarity: 'rare',
        requirements: [{ type: 'voice_channel_time', value: 60, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'content_creator',
        title: 'Content Creator',
        description: 'Create 5 content posts',
        icon: '📝',
        category: 'content',
        rarity: 'rare',
        requirements: [{ type: 'content_posts', value: 5, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'ai_enthusiast',
        title: 'AI Enthusiast',
        description: 'Generate 10 AI content pieces',
        icon: '🤖',
        category: 'ai',
        rarity: 'rare',
        requirements: [{ type: 'ai_content_generated', value: 10, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'reaction_pro',
        title: 'Reaction Pro',
        description: 'React 200 times',
        icon: '👍',
        category: 'social',
        rarity: 'rare',
        requirements: [{ type: 'reactions_given', value: 200, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'platform_explorer',
        title: 'Platform Explorer',
        description: 'Connect to 5 different platforms',
        icon: '🔗',
        category: 'oauth',
        rarity: 'rare',
        requirements: [{ type: 'oauth_connections', value: 5, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // EPIC (50 Trophies Each)
      {
        id: 'king_of_the_list',
        title: 'King of the List',
        description: 'Get a tickered coin to top 3 on KOTL',
        icon: '👑',
        category: 'trading',
        rarity: 'epic',
        requirements: [{ type: 'kotl_top_3', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'reaction_legend',
        title: 'Reaction Legend',
        description: 'React 1000 times',
        icon: '👍',
        category: 'social',
        rarity: 'epic',
        requirements: [{ type: 'reactions_given', value: 1000, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'wallet_guardian',
        title: 'Wallet Guardian',
        description: 'Backup your wallet with email',
        icon: '🔐',
        category: 'wallet',
        rarity: 'epic',
        requirements: [{ type: 'wallet_backup_email', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'platform_master',
        title: 'Platform Master',
        description: 'Connect to 7 OAuth providers',
        icon: '🔗',
        category: 'oauth',
        rarity: 'epic',
        requirements: [{ type: 'oauth_connections', value: 7, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'voice_champion',
        title: 'Voice Champion',
        description: 'Stay in voice channel for 3+ hours',
        icon: '🎧',
        category: 'voice',
        rarity: 'epic',
        requirements: [{ type: 'voice_channel_time', value: 180, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'content_king',
        title: 'Content King',
        description: 'Create 25 content posts',
        icon: '📝',
        category: 'content',
        rarity: 'epic',
        requirements: [{ type: 'content_posts', value: 25, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'ai_wizard',
        title: 'AI Wizard',
        description: 'Generate 50 AI content pieces',
        icon: '🤖',
        category: 'ai',
        rarity: 'epic',
        requirements: [{ type: 'ai_content_generated', value: 50, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'message_legend',
        title: 'Message Legend',
        description: 'Send 1000 messages',
        icon: '💬',
        category: 'social',
        rarity: 'epic',
        requirements: [{ type: 'messages_sent', value: 1000, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // LEGENDARY (100 Trophies Each)
      {
        id: 'platform_legend',
        title: 'Platform Legend',
        description: 'Connect to 10 OAuth providers',
        icon: '🔗',
        category: 'oauth',
        rarity: 'legendary',
        requirements: [{ type: 'oauth_connections', value: 10, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'voice_legend',
        title: 'Voice Legend',
        description: 'Stay in voice channel for 5+ hours',
        icon: '🎧',
        category: 'voice',
        rarity: 'legendary',
        requirements: [{ type: 'voice_channel_time', value: 300, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'content_legend',
        title: 'Content Legend',
        description: 'Create 50 content posts',
        icon: '📝',
        category: 'content',
        rarity: 'legendary',
        requirements: [{ type: 'content_posts', value: 50, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'ai_legend',
        title: 'AI Legend',
        description: 'Generate 100 AI content pieces',
        icon: '🤖',
        category: 'ai',
        rarity: 'legendary',
        requirements: [{ type: 'ai_content_generated', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'message_legend',
        title: 'Message Legend',
        description: 'Send 5000 messages',
        icon: '💬',
        category: 'social',
        rarity: 'legendary',
        requirements: [{ type: 'messages_sent', value: 5000, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'reaction_legend',
        title: 'Reaction Legend',
        description: 'React 5000 times',
        icon: '👍',
        category: 'social',
        rarity: 'legendary',
        requirements: [{ type: 'reactions_given', value: 5000, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'platform_pioneer',
        title: 'Platform Pioneer',
        description: 'Connect to all available OAuth providers',
        icon: '🔗',
        category: 'oauth',
        rarity: 'legendary',
        requirements: [{ type: 'oauth_connections', value: 3, current: 0 }], // Google, Discord, Unity
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'ultimate_socialite',
        title: 'Ultimate Socialite',
        description: 'Post on all connected platforms in one day',
        icon: '🌟',
        category: 'social',
        rarity: 'legendary',
        requirements: [{ type: 'platforms_posted_today', value: 3, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // MYTHICAL (250 Trophies Each) - Hidden until earned
      {
        id: 'friend_master',
        title: 'Friend Master',
        description: 'Max out friend list (100 friends)',
        icon: '👥',
        category: 'social',
        rarity: 'mythic',
        requirements: [{ type: 'friends_added', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'dispenser_legend',
        title: 'Dispenser Legend',
        description: 'Get your first 100x from the dispenser',
        icon: '🎰',
        category: 'dispenser',
        rarity: 'mythic',
        requirements: [{ type: 'dispenser_100x', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'platform_god',
        title: 'Platform God',
        description: 'Connect to all available OAuth providers',
        icon: '🔗',
        category: 'oauth',
        rarity: 'mythic',
        requirements: [{ type: 'oauth_connections', value: 3, current: 0 }], // Discord, Google, Microsoft
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'voice_god',
        title: 'Voice God',
        description: 'Stay in voice channel for 10+ hours',
        icon: '🎧',
        category: 'voice',
        rarity: 'mythic',
        requirements: [{ type: 'voice_channel_time', value: 600, current: 0 }],
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'content_god',
        title: 'Content God',
        description: 'Create 100 content posts',
        icon: '📝',
        category: 'content',
        rarity: 'mythic',
        requirements: [{ type: 'content_posts', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'ai_god',
        title: 'AI God',
        description: 'Generate 500 AI content pieces',
        icon: '🤖',
        category: 'ai',
        rarity: 'mythic',
        requirements: [{ type: 'ai_content_generated', value: 500, current: 0 }],
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'message_god',
        title: 'Message God',
        description: 'Send 10000 messages',
        icon: '💬',
        category: 'social',
        rarity: 'mythic',
        requirements: [{ type: 'messages_sent', value: 10000, current: 0 }],
        isUnlocked: false,
        isHidden: true,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'ultimate_socialite_god',
        title: 'Ultimate Socialite God',
        description: 'Complete all social achievements',
        icon: '🌟',
        category: 'social',
        rarity: 'mythic',
        requirements: [{ type: 'all_social_achievements', value: 1, current: 0 }],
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
  ): Promise<{ unlockedAchievements: Achievement[] }> {
    try {
      const achievements = await this.getAchievements(userId);
      const unlockedAchievements: Achievement[] = [];
      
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
        }
      }
      
      // Save updated achievements
      await AsyncStorage.setItem(
        `${this.ACHIEVEMENTS_KEY}_${userId}`,
        JSON.stringify(achievements)
      );
      
      return { unlockedAchievements };
    } catch (error) {
      console.error('Error checking achievements:', error);
      return { unlockedAchievements: [] };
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
