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
        description: 'Quick and simple tasks',
        baseReward: 1,
        multiplier: 1,
      },
      {
        id: 'medium',
        name: 'Medium',
        description: 'Moderate effort required',
        baseReward: 5,
        multiplier: 2,
      },
      {
        id: 'hard',
        name: 'Hard',
        description: 'Significant effort required',
        baseReward: 10,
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
        description: 'Set up your gaming profile',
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
      {
        title: 'Steam Debut',
        description: 'Connect your Steam account',
        category: 'steam',
        baseReward: 1,
        requirements: [{ type: 'steam_connection', value: 1 }],
      },
      {
        title: 'Game Collector',
        description: 'Own 10+ games on Steam',
        category: 'steam',
        baseReward: 1,
        requirements: [{ type: 'steam_games_owned', value: 10 }],
      },
      {
        title: 'Achievement Hunter',
        description: 'Earn your first Steam achievement',
        category: 'steam',
        baseReward: 1,
        requirements: [{ type: 'steam_achievements_earned', value: 1 }],
      },
      {
        title: 'Unity Newbie',
        description: 'Create your first Unity project',
        category: 'unity',
        baseReward: 2,
        requirements: [{ type: 'unity_projects_created', value: 1 }],
      },
      {
        title: 'Tutorial Learner',
        description: 'Complete your first Unity tutorial',
        category: 'unity',
        baseReward: 1,
        requirements: [{ type: 'unity_tutorials_completed', value: 1 }],
      },
      {
        title: 'Community Participant',
        description: 'Make your first Unity community post',
        category: 'unity',
        baseReward: 1,
        requirements: [{ type: 'unity_community_posts', value: 1 }],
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
        title: 'Library Builder',
        description: 'Own 50+ games on Steam',
        category: 'steam',
        baseReward: 5,
        requirements: [{ type: 'steam_games_owned', value: 50 }],
      },
      {
        title: 'Achievement Master',
        description: 'Earn 50 Steam achievements',
        category: 'steam',
        baseReward: 5,
        requirements: [{ type: 'steam_achievements_earned', value: 50 }],
      },
      {
        title: 'Gaming Enthusiast',
        description: 'Play 100+ hours on Steam',
        category: 'steam',
        baseReward: 5,
        requirements: [{ type: 'steam_playtime_hours', value: 100 }],
      },
      {
        title: 'Steam Socialite',
        description: 'Add 25 Steam friends',
        category: 'steam',
        baseReward: 5,
        requirements: [{ type: 'steam_friends_count', value: 25 }],
      },
      {
        title: 'Unity Developer',
        description: 'Create 5 Unity projects',
        category: 'unity',
        baseReward: 8,
        requirements: [{ type: 'unity_projects_created', value: 5 }],
      },
      {
        title: 'Tutorial Enthusiast',
        description: 'Complete 10 Unity tutorials',
        category: 'unity',
        baseReward: 5,
        requirements: [{ type: 'unity_tutorials_completed', value: 10 }],
      },
      {
        title: 'Community Contributor',
        description: 'Make 10 Unity community posts',
        category: 'unity',
        baseReward: 5,
        requirements: [{ type: 'unity_community_posts', value: 10 }],
      },
      
      // MEDIUM QUESTS
      {
        title: 'First Medium Post',
        description: 'Publish your first Medium article',
        category: 'medium',
        baseReward: 2,
        requirements: [{ type: 'medium_posts_published', value: 1 }],
      },
      {
        title: 'Medium Author',
        description: 'Publish 5 Medium articles',
        category: 'medium',
        baseReward: 5,
        requirements: [{ type: 'medium_posts_published', value: 5 }],
      },
      {
        title: 'Deep Writer',
        description: 'Write 5,000 words on Medium',
        category: 'medium',
        baseReward: 5,
        requirements: [{ type: 'medium_words_written', value: 5000 }],
      },

      // PINTEREST QUESTS
      {
        title: 'First Pin',
        description: 'Create your first Pinterest pin',
        category: 'pinterest',
        baseReward: 2,
        requirements: [{ type: 'pinterest_pins_created', value: 1 }],
      },
      {
        title: 'Pin Crafter',
        description: 'Create 25 Pinterest pins',
        category: 'pinterest',
        baseReward: 5,
        requirements: [{ type: 'pinterest_pins_created', value: 25 }],
      },
      {
        title: 'Board Builder',
        description: 'Create 3 Pinterest boards',
        category: 'pinterest',
        baseReward: 3,
        requirements: [{ type: 'pinterest_boards_created', value: 3 }],
      },
      {
        title: 'Asset Publisher',
        description: 'Publish your first Unity asset',
        category: 'unity',
        baseReward: 8,
        requirements: [{ type: 'unity_assets_published', value: 1 }],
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
        title: 'Gaming Content Creator',
        description: 'Share 50 gaming screenshots/videos in Discord',
        category: 'discord',
        baseReward: 10,
        requirements: [{ type: 'discord_file_shares', value: 50 }],
      },
      {
        title: 'Twitch Legend',
        description: 'Watch 100 hours of gaming streams on Twitch',
        category: 'twitch',
        baseReward: 10,
        requirements: [{ type: 'twitch_watch_time', value: 6000 }],
      },
      {
        title: 'Streaming Pioneer',
        description: 'Start your first gaming stream on Twitch',
        category: 'twitch',
        baseReward: 10,
        requirements: [{ type: 'twitch_streams_started', value: 1 }],
      },
      {
        title: 'Community Builder',
        description: 'Gain 100 followers on your Twitch channel',
        category: 'twitch',
        baseReward: 10,
        requirements: [{ type: 'twitch_followers_gained', value: 100 }],
      },
      {
        title: 'Twitch Affiliate',
        description: 'Reach Twitch Affiliate status',
        category: 'twitch',
        baseReward: 10,
        requirements: [{ type: 'twitch_affiliate_status', value: 1 }],
      },
      {
        title: 'Bits Master',
        description: 'Donate 10,000 bits to gaming streamers',
        category: 'twitch',
        baseReward: 10,
        requirements: [{ type: 'twitch_bits_donated', value: 10000 }],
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
      {
        title: 'Steam Library Master',
        description: 'Own 100+ games on Steam',
        category: 'steam',
        baseReward: 10,
        requirements: [{ type: 'steam_games_owned', value: 100 }],
      },
      {
        title: 'Achievement Legend',
        description: 'Earn 200 Steam achievements',
        category: 'steam',
        baseReward: 10,
        requirements: [{ type: 'steam_achievements_earned', value: 200 }],
      },
      {
        title: 'Gaming Legend',
        description: 'Play 500+ hours on Steam',
        category: 'steam',
        baseReward: 10,
        requirements: [{ type: 'steam_playtime_hours', value: 500 }],
      },
      {
        title: 'Steam Networker',
        description: 'Add 100 Steam friends',
        category: 'steam',
        baseReward: 10,
        requirements: [{ type: 'steam_friends_count', value: 100 }],
      },
      {
        title: 'Genre Explorer',
        description: 'Play games from 5 different genres on Steam',
        category: 'steam',
        baseReward: 10,
        requirements: [{ type: 'steam_genres_played', value: 5 }],
      },
      {
        title: 'Completionist',
        description: '100% complete 10 different Steam games',
        category: 'steam',
        baseReward: 10,
        requirements: [{ type: 'steam_games_completed', value: 10 }],
      },
      {
        title: 'Unity Master',
        description: 'Create 25 Unity projects',
        category: 'unity',
        baseReward: 15,
        requirements: [{ type: 'unity_projects_created', value: 25 }],
      },
      {
        title: 'Tutorial Master',
        description: 'Complete 25 Unity tutorials',
        category: 'unity',
        baseReward: 10,
        requirements: [{ type: 'unity_tutorials_completed', value: 25 }],
      },
      {
        title: 'Community Leader',
        description: 'Make 50 Unity community posts',
        category: 'unity',
        baseReward: 10,
        requirements: [{ type: 'unity_community_posts', value: 50 }],
      },
      {
        title: 'Asset Entrepreneur',
        description: 'Publish 5 Unity assets',
        category: 'unity',
        baseReward: 15,
        requirements: [{ type: 'unity_assets_published', value: 5 }],
      },
      {
        title: 'Revenue Earner',
        description: 'Earn $100 from Unity assets',
        category: 'unity',
        baseReward: 15,
        requirements: [{ type: 'unity_revenue_earned', value: 100 }],
      },
    ];
  }

  /**
   * Generate daily quests for a user
   */
  public async generateDailyQuests(userId: string): Promise<Quest[]> {
    try {
      const templates = this.getQuestTemplates();
      const dailyQuests: Quest[] = [];
      
      // Generate 3 random daily quests
      for (let i = 0; i < 3; i++) {
        const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
        const quest: Quest = {
          id: `daily_${Date.now()}_${i}`,
          title: randomTemplate.title,
          description: randomTemplate.description,
          category: randomTemplate.category,
          difficulty: 'easy',
          baseReward: randomTemplate.baseReward,
          requirements: randomTemplate.requirements,
          isCompleted: false,
          progress: 0,
          createdAt: new Date(),
          cooldownHours: 24
        };
        dailyQuests.push(quest);
      }
      
      return dailyQuests;
    } catch (error) {
      console.error('Error generating daily quests:', error);
      return [];
    }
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
   * Save daily quests for a user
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
   * Get last midnight UTC
   */
  private getLastMidnightUTC(): Date {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return midnight;
  }

  /**
   * Get user quests
   */
  public async getUserQuests(userId: string): Promise<Quest[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.QUESTS_KEY}_${userId}`);
      if (!data) {
        return [];
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting user quests:', error);
      return [];
    }
  }

  /**
   * Save user quests
   */
  public async saveUserQuests(userId: string, quests: Quest[]): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.QUESTS_KEY}_${userId}`,
        JSON.stringify(quests)
      );
    } catch (error) {
      console.error('Error saving user quests:', error);
    }
  }

  /**
   * Get user achievements
   */
  public async getUserAchievements(userId: string): Promise<Achievement[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.ACHIEVEMENTS_KEY}_${userId}`);
      if (!data) {
        // Initialize default achievements
        const defaultAchievements = await this.initializeDefaultAchievements(userId);
        await this.saveUserAchievements(userId, defaultAchievements);
        return defaultAchievements;
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting user achievements:', error);
      return [];
    }
  }

  /**
   * Save user achievements
   */
  public async saveUserAchievements(userId: string, achievements: Achievement[]): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.ACHIEVEMENTS_KEY}_${userId}`,
        JSON.stringify(achievements)
      );
    } catch (error) {
      console.error('Error saving user achievements:', error);
    }
  }

  /**
   * Initialize default achievements for a user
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
        id: 'first_steps',
        title: 'First Steps',
        description: 'Complete your first quest',
        icon: '🎯',
        category: 'quest',
        rarity: 'common',
        requirements: [{ type: 'quests_completed', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'gaming_newbie',
        title: 'Gaming Newbie',
        description: 'Join your first gaming server',
        icon: '🎮',
        category: 'gaming',
        rarity: 'common',
        requirements: [{ type: 'gaming_servers_joined', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'social_butterfly',
        title: 'Social Butterfly',
        description: 'Add 5 friends',
        icon: '🦋',
        category: 'social',
        rarity: 'common',
        requirements: [{ type: 'friends_added', value: 5, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'message_master',
        title: 'Message Master',
        description: 'Send 100 messages',
        icon: '💬',
        category: 'social',
        rarity: 'common',
        requirements: [{ type: 'messages_sent', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'quest_explorer',
        title: 'Quest Explorer',
        description: 'Complete 5 quests',
        icon: '🗺️',
        category: 'quest',
        rarity: 'common',
        requirements: [{ type: 'quests_completed', value: 5, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'voice_chatter',
        title: 'Voice Chatter',
        description: 'Join voice channel for 10 minutes',
        icon: '🎧',
        category: 'voice',
        rarity: 'common',
        requirements: [{ type: 'voice_channel_time', value: 10, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'file_sharer',
        title: 'File Sharer',
        description: 'Share your first file',
        icon: '📁',
        category: 'content',
        rarity: 'common',
        requirements: [{ type: 'files_shared', value: 1, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'reaction_rookie',
        title: 'Reaction Rookie',
        description: 'React to 10 messages',
        icon: '👍',
        category: 'social',
        rarity: 'common',
        requirements: [{ type: 'reactions_given', value: 10, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // RARE (25 Trophies Each)
      {
        id: 'friend_collector',
        title: 'Friend Collector',
        description: 'Add 25 friends',
        icon: '👥',
        category: 'social',
        rarity: 'rare',
        requirements: [{ type: 'friends_added', value: 25, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'message_veteran',
        title: 'Message Veteran',
        description: 'Send 500 messages',
        icon: '💬',
        category: 'social',
        rarity: 'rare',
        requirements: [{ type: 'messages_sent', value: 500, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'quest_hunter',
        title: 'Quest Hunter',
        description: 'Complete 25 quests',
        icon: '🎯',
        category: 'quest',
        rarity: 'rare',
        requirements: [{ type: 'quests_completed', value: 25, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'voice_veteran',
        title: 'Voice Veteran',
        description: 'Stay in voice for 1 hour',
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
        description: 'Create 10 content posts',
        icon: '📝',
        category: 'content',
        rarity: 'rare',
        requirements: [{ type: 'content_posts', value: 10, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'ai_explorer',
        title: 'AI Explorer',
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
        id: 'social_star',
        title: 'Social Star',
        description: 'Add 50 friends',
        icon: '⭐',
        category: 'social',
        rarity: 'rare',
        requirements: [{ type: 'friends_added', value: 50, current: 0 }],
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
        rarity: 'rare',
        requirements: [{ type: 'messages_sent', value: 1000, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'quest_master',
        title: 'Quest Master',
        description: 'Complete 50 quests',
        icon: '🏆',
        category: 'quest',
        rarity: 'rare',
        requirements: [{ type: 'quests_completed', value: 50, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'voice_master',
        title: 'Voice Master',
        description: 'Stay in voice for 3 hours',
        icon: '🎧',
        category: 'voice',
        rarity: 'rare',
        requirements: [{ type: 'voice_channel_time', value: 180, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // EPIC (50 Trophies Each)
      {
        id: 'friend_master',
        title: 'Friend Master',
        description: 'Add 75 friends',
        icon: '👑',
        category: 'social',
        rarity: 'epic',
        requirements: [{ type: 'friends_added', value: 75, current: 0 }],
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
      {
        id: 'quest_legend',
        title: 'Quest Legend',
        description: 'Complete 100 quests',
        icon: '🏆',
        category: 'quest',
        rarity: 'epic',
        requirements: [{ type: 'quests_completed', value: 100, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      {
        id: 'voice_legend',
        title: 'Voice Legend',
        description: 'Stay in voice for 5+ hours',
        icon: '🎧',
        category: 'voice',
        rarity: 'epic',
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
        rarity: 'epic',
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
        rarity: 'epic',
        requirements: [{ type: 'ai_content_generated', value: 100, current: 0 }],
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
        description: 'Send 2000 messages',
        icon: '💬',
        category: 'social',
        rarity: 'legendary',
        requirements: [{ type: 'messages_sent', value: 2000, current: 0 }],
        isUnlocked: false,
        isHidden: false,
        isAccountWide: true,
        createdAt: new Date(),
      },
      
      // MYTHICAL (250 Trophies Each) - Hidden until earned
      {
        id: 'friend_master',
        title: 'Friend Master',
        description: 'Max out friend list (100 friends) + 100 friends for each OAuth platform',
        icon: '👥',
        category: 'social',
        rarity: 'mythic',
        requirements: [{ type: 'friends_added', value: 100, current: 0 }, { type: 'oauth_friends_per_platform', value: 100, current: 0 }],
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
    
    return achievements;
  }

  /**
   * Get achievement rarities
   */
  public getAchievementRarities(): AchievementRarity[] {
    return [
      {
        id: 'common',
        name: 'Common',
        color: '#6B7280',
        trophyValue: 10,
        description: 'Easy to earn achievements',
      },
      {
        id: 'rare',
        name: 'Rare',
        color: '#3B82F6',
        trophyValue: 25,
        description: 'Moderate effort required',
      },
      {
        id: 'epic',
        name: 'Epic',
        color: '#8B5CF6',
        trophyValue: 50,
        description: 'Significant effort required',
      },
      {
        id: 'legendary',
        name: 'Legendary',
        color: '#F59E0B',
        trophyValue: 100,
        description: 'Exceptional effort required',
      },
      {
        id: 'mythic',
        name: 'Mythic',
        color: '#EF4444',
        trophyValue: 250,
        description: 'Legendary effort required',
      },
    ];
  }
}

export default QuestSystemService;
