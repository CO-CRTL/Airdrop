/**
 * Platform-Specific Trophy Service
 * Manages trophies that are specific to OAuth platforms (Google, Discord, Microsoft)
 */

export interface PlatformTrophy {
  id: string;
  name: string;
  description: string;
  icon: string;
  platform: 'google' | 'discord' | 'microsoft';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  trophyValue: number; // Trophies awarded (1, 5, 10, 100)
  requirements: {
    type: string;
    value: number;
    description: string;
  };
  isEarned: boolean;
  earnedAt?: Date;
}

export interface PlatformTrophyProgress {
  platform: string;
  totalTrophies: number;
  earnedTrophies: number;
  xpMultiplier: number;
  trophies: PlatformTrophy[];
}

export default class PlatformTrophyService {
  private static instance: PlatformTrophyService;
  private platformTrophies: Map<string, PlatformTrophy[]> = new Map();

  private constructor() {
    this.initializePlatformTrophies();
  }

  public static getInstance(): PlatformTrophyService {
    if (!PlatformTrophyService.instance) {
      PlatformTrophyService.instance = new PlatformTrophyService();
    }
    return PlatformTrophyService.instance;
  }

  /**
   * Initialize platform-specific trophies
   */
  private initializePlatformTrophies(): void {
    // Google Platform Trophies
    this.platformTrophies.set('google', [
      {
        id: 'google_first_signin',
        name: 'Google Explorer',
        description: 'Sign in with Google for the first time',
        icon: '🔍',
        platform: 'google',
        rarity: 'common',
        trophyValue: 1,
        requirements: {
          type: 'google_signins',
          value: 1,
          description: 'Sign in with Google 1 time'
        },
        isEarned: false,
      },
      {
        id: 'google_drive_master',
        name: 'Drive Master',
        description: 'Upload 10 files to Google Drive',
        icon: '📁',
        platform: 'google',
        rarity: 'rare',
        trophyValue: 5,
        requirements: {
          type: 'google_drive_uploads',
          value: 10,
          description: 'Upload 10 files to Google Drive'
        },
        isEarned: false,
      },
      {
        id: 'google_calendar_pro',
        name: 'Calendar Pro',
        description: 'Create 50 calendar events',
        icon: '📅',
        platform: 'google',
        rarity: 'epic',
        trophyValue: 10,
        requirements: {
          type: 'google_calendar_events',
          value: 50,
          description: 'Create 50 calendar events'
        },
        isEarned: false,
      },
      {
        id: 'google_workspace_legend',
        name: 'Workspace Legend',
        description: 'Use all Google Workspace apps',
        icon: '⚡',
        platform: 'google',
        rarity: 'legendary',
        trophyValue: 100,
        requirements: {
          type: 'google_workspace_apps',
          value: 5,
          description: 'Use Gmail, Drive, Calendar, Docs, Sheets'
        },
        isEarned: false,
      },
    ]);

    // Discord Platform Trophies
    this.platformTrophies.set('discord', [
      {
        id: 'discord_first_join',
        name: 'Discord Newcomer',
        description: 'Join your first Discord server',
        icon: '🎮',
        platform: 'discord',
        rarity: 'common',
        trophyValue: 1,
        requirements: {
          type: 'discord_server_joins',
          value: 1,
          description: 'Join 1 Discord server'
        },
        isEarned: false,
      },
      {
        id: 'discord_voice_warrior',
        name: 'Voice Warrior',
        description: 'Spend 10 hours in voice channels',
        icon: '🎧',
        platform: 'discord',
        rarity: 'rare',
        trophyValue: 5,
        requirements: {
          type: 'discord_voice_hours',
          value: 10,
          description: 'Spend 10 hours in voice channels'
        },
        isEarned: false,
      },
      {
        id: 'discord_message_king',
        name: 'Message King',
        description: 'Send 1000 messages in Discord',
        icon: '💬',
        platform: 'discord',
        rarity: 'epic',
        trophyValue: 10,
        requirements: {
          type: 'discord_messages',
          value: 1000,
          description: 'Send 1000 Discord messages'
        },
        isEarned: false,
      },
      {
        id: 'discord_server_owner',
        name: 'Server Owner',
        description: 'Create and manage your own Discord server',
        icon: '👑',
        platform: 'discord',
        rarity: 'legendary',
        trophyValue: 100,
        requirements: {
          type: 'discord_server_created',
          value: 1,
          description: 'Create 1 Discord server'
        },
        isEarned: false,
      },
    ]);

    // Microsoft Platform Trophies
    this.platformTrophies.set('microsoft', [
      {
        id: 'microsoft_first_signin',
        name: 'Microsoft Explorer',
        description: 'Sign in with Microsoft for the first time',
        icon: '🏢',
        platform: 'microsoft',
        rarity: 'common',
        trophyValue: 1,
        requirements: {
          type: 'microsoft_signins',
          value: 1,
          description: 'Sign in with Microsoft 1 time'
        },
        isEarned: false,
      },
      {
        id: 'microsoft_onedrive_master',
        name: 'OneDrive Master',
        description: 'Upload 50 files to OneDrive',
        icon: '☁️',
        platform: 'microsoft',
        rarity: 'rare',
        trophyValue: 5,
        requirements: {
          type: 'microsoft_onedrive_uploads',
          value: 50,
          description: 'Upload 50 files to OneDrive'
        },
        isEarned: false,
      },
      {
        id: 'microsoft_xbox_warrior',
        name: 'Xbox Warrior',
        description: 'Play 100 hours of Xbox games',
        icon: '🎮',
        platform: 'microsoft',
        rarity: 'epic',
        trophyValue: 10,
        requirements: {
          type: 'microsoft_xbox_hours',
          value: 100,
          description: 'Play 100 hours of Xbox games'
        },
        isEarned: false,
      },
      {
        id: 'microsoft_office_legend',
        name: 'Office Legend',
        description: 'Use all Microsoft Office apps',
        icon: '📊',
        platform: 'microsoft',
        rarity: 'legendary',
        trophyValue: 100,
        requirements: {
          type: 'microsoft_office_apps',
          value: 5,
          description: 'Use Word, Excel, PowerPoint, Outlook, Teams'
        },
        isEarned: false,
      },
    ]);
  }

  /**
   * Get trophies for a specific platform
   */
  public getPlatformTrophies(platform: string): PlatformTrophy[] {
    return this.platformTrophies.get(platform) || [];
  }

  /**
   * Get all platform trophies
   */
  public getAllPlatformTrophies(): Map<string, PlatformTrophy[]> {
    return this.platformTrophies;
  }

  /**
   * Check and award platform-specific trophies
   */
  public async checkPlatformTrophies(
    userId: string,
    platform: string,
    actionType: string,
    value: number
  ): Promise<{ earnedTrophies: PlatformTrophy[]; totalTrophies: number }> {
    const platformTrophies = this.getPlatformTrophies(platform);
    const earnedTrophies: PlatformTrophy[] = [];
    let totalTrophies = 0;

    for (const trophy of platformTrophies) {
      if (trophy.isEarned) continue;

      // Check if this action matches the trophy requirement
      if (trophy.requirements.type === actionType) {
        // For now, we'll simulate progress tracking
        // In a real implementation, you'd track progress in a database
        if (value >= trophy.requirements.value) {
          trophy.isEarned = true;
          trophy.earnedAt = new Date();
          earnedTrophies.push(trophy);
          totalTrophies += trophy.trophyValue;
        }
      }
    }

    return { earnedTrophies, totalTrophies };
  }

  /**
   * Get platform trophy progress for a user
   */
  public async getPlatformTrophyProgress(userId: string): Promise<PlatformTrophyProgress[]> {
    const progress: PlatformTrophyProgress[] = [];

    for (const [platform, trophies] of this.platformTrophies) {
      const earnedTrophies = trophies.filter(t => t.isEarned);
      const totalTrophies = trophies.reduce((sum, t) => sum + t.trophyValue, 0);
      const earnedTrophyValue = earnedTrophies.reduce((sum, t) => sum + t.trophyValue, 0);
      
      // Calculate XP multiplier (100 trophies = 0.1x boost)
      const xpMultiplier = 1 + (earnedTrophyValue * 0.001);

      progress.push({
        platform,
        totalTrophies,
        earnedTrophies: earnedTrophyValue,
        xpMultiplier,
        trophies: earnedTrophies,
      });
    }

    return progress;
  }

  /**
   * Get total trophy count across all platforms
   */
  public async getTotalTrophyCount(userId: string): Promise<number> {
    let totalTrophies = 0;

    for (const [platform, trophies] of this.platformTrophies) {
      const earnedTrophies = trophies.filter(t => t.isEarned);
      totalTrophies += earnedTrophies.reduce((sum, t) => sum + t.trophyValue, 0);
    }

    return totalTrophies;
  }

  /**
   * Get combined XP multiplier from all platform trophies
   */
  public async getCombinedXpMultiplier(userId: string): Promise<number> {
    const totalTrophies = await this.getTotalTrophyCount(userId);
    // 100 trophies = 0.1x boost, max 100% (1000 trophies)
    const multiplier = Math.min(totalTrophies * 0.001, 1.0);
    return 1 + multiplier;
  }
}
