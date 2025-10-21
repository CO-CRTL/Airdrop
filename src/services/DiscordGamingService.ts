/**
 * Discord Gaming Integration Service
 * Handles Xbox/PlayStation integration through Discord gaming communities
 */

export interface GamingProfile {
  userId: string;
  discordId: string;
  xboxLiveId?: string;
  psnId?: string;
  steamId?: string;
  epicGamesId?: string;
  gamingStats: {
    totalPlayTime: number; // minutes
    gamesPlayed: number;
    achievementsEarned: number;
    screenshotsShared: number;
    voiceChatTime: number; // minutes
    messagesSent: number;
  };
  connectedPlatforms: string[];
  lastActivity: Date;
}

export interface GamingServer {
  id: string;
  name: string;
  description: string;
  platform: 'xbox' | 'playstation' | 'pc' | 'cross-platform';
  memberCount: number;
  isActive: boolean;
  features: string[];
  inviteUrl: string;
}

export interface GamingActivity {
  id: string;
  userId: string;
  type: 'game_played' | 'achievement_earned' | 'screenshot_shared' | 'voice_chat' | 'message_sent';
  platform: 'xbox' | 'playstation' | 'discord' | 'steam';
  gameTitle?: string;
  achievementName?: string;
  duration?: number; // minutes
  timestamp: Date;
  metadata?: any;
}

class DiscordGamingService {
  private static instance: DiscordGamingService;
  private gamingProfiles: Map<string, GamingProfile> = new Map();
  private gamingServers: Map<string, GamingServer> = new Map();
  private gamingActivities: Map<string, GamingActivity[]> = new Map();

  private constructor() {
    this.initializeGamingServers();
  }

  public static getInstance(): DiscordGamingService {
    if (!DiscordGamingService.instance) {
      DiscordGamingService.instance = new DiscordGamingService();
    }
    return DiscordGamingService.instance;
  }

  /**
   * Initialize popular gaming servers
   */
  private initializeGamingServers(): void {
    const servers: GamingServer[] = [
      {
        id: 'xbox_community',
        name: 'Xbox Gaming Community',
        description: 'Connect with Xbox players, share achievements, and find gaming partners',
        platform: 'xbox',
        memberCount: 1250,
        isActive: true,
        features: ['Achievement Sharing', 'Game Recommendations', 'Party Finder', 'Screenshot Gallery'],
        inviteUrl: 'https://discord.gg/xbox-community'
      },
      {
        id: 'playstation_community',
        name: 'PlayStation Gaming Hub',
        description: 'PSN integration, trophy sharing, and exclusive PlayStation content',
        platform: 'playstation',
        memberCount: 980,
        isActive: true,
        features: ['Trophy Sharing', 'PS Plus Games', 'Exclusive Content', 'Tournament Organizer'],
        inviteUrl: 'https://discord.gg/playstation-hub'
      },
      {
        id: 'cross_platform_gaming',
        name: 'Cross-Platform Gamers',
        description: 'Connect Xbox, PlayStation, and PC players for cross-platform games',
        platform: 'cross-platform',
        memberCount: 2100,
        isActive: true,
        features: ['Cross-Platform Parties', 'Game Recommendations', 'Tournament Organizer', 'Achievement Tracker'],
        inviteUrl: 'https://discord.gg/cross-platform'
      },
      {
        id: 'indie_gaming',
        name: 'Indie Gaming Collective',
        description: 'Discover and discuss indie games across all platforms',
        platform: 'cross-platform',
        memberCount: 750,
        isActive: true,
        features: ['Indie Game Reviews', 'Developer Q&As', 'Early Access', 'Game Jams'],
        inviteUrl: 'https://discord.gg/indie-gaming'
      }
    ];

    servers.forEach(server => {
      this.gamingServers.set(server.id, server);
    });
  }

  /**
   * Create or update gaming profile
   */
  public async createGamingProfile(
    userId: string,
    discordId: string,
    platformConnections: {
      xboxLiveId?: string;
      psnId?: string;
      steamId?: string;
      epicGamesId?: string;
    }
  ): Promise<{ success: boolean; profile?: GamingProfile; error?: string }> {
    try {
      const profile: GamingProfile = {
        userId,
        discordId,
        xboxLiveId: platformConnections.xboxLiveId,
        psnId: platformConnections.psnId,
        steamId: platformConnections.steamId,
        epicGamesId: platformConnections.epicGamesId,
        gamingStats: {
          totalPlayTime: 0,
          gamesPlayed: 0,
          achievementsEarned: 0,
          screenshotsShared: 0,
          voiceChatTime: 0,
          messagesSent: 0
        },
        connectedPlatforms: Object.keys(platformConnections).filter(key => 
          platformConnections[key as keyof typeof platformConnections]
        ),
        lastActivity: new Date()
      };

      this.gamingProfiles.set(userId, profile);
      this.gamingActivities.set(userId, []);

      return { success: true, profile };
    } catch (error) {
      console.error('Error creating gaming profile:', error);
      return { success: false, error: 'Failed to create gaming profile' };
    }
  }

  /**
   * Get gaming profile
   */
  public getGamingProfile(userId: string): GamingProfile | null {
    return this.gamingProfiles.get(userId) || null;
  }

  /**
   * Update gaming activity
   */
  public async recordGamingActivity(
    userId: string,
    activity: Omit<GamingActivity, 'id' | 'userId' | 'timestamp'>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const profile = this.gamingProfiles.get(userId);
      if (!profile) {
        return { success: false, error: 'Gaming profile not found' };
      }

      const newActivity: GamingActivity = {
        id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        timestamp: new Date(),
        ...activity
      };

      // Add to activities
      const activities = this.gamingActivities.get(userId) || [];
      activities.push(newActivity);
      this.gamingActivities.set(userId, activities);

      // Update profile stats
      this.updateGamingStats(profile, activity);

      return { success: true };
    } catch (error) {
      console.error('Error recording gaming activity:', error);
      return { success: false, error: 'Failed to record activity' };
    }
  }

  /**
   * Update gaming statistics
   */
  private updateGamingStats(profile: GamingProfile, activity: Omit<GamingActivity, 'id' | 'userId' | 'timestamp'>): void {
    switch (activity.type) {
      case 'game_played':
        profile.gamingStats.gamesPlayed += 1;
        if (activity.duration) {
          profile.gamingStats.totalPlayTime += activity.duration;
        }
        break;
      case 'achievement_earned':
        profile.gamingStats.achievementsEarned += 1;
        break;
      case 'screenshot_shared':
        profile.gamingStats.screenshotsShared += 1;
        break;
      case 'voice_chat':
        if (activity.duration) {
          profile.gamingStats.voiceChatTime += activity.duration;
        }
        break;
      case 'message_sent':
        profile.gamingStats.messagesSent += 1;
        break;
    }
    profile.lastActivity = new Date();
    this.gamingProfiles.set(profile.userId, profile);
  }

  /**
   * Get gaming servers
   */
  public getGamingServers(): GamingServer[] {
    return Array.from(this.gamingServers.values()).filter(server => server.isActive);
  }

  /**
   * Get gaming activities for user
   */
  public getGamingActivities(userId: string, limit: number = 50): GamingActivity[] {
    const activities = this.gamingActivities.get(userId) || [];
    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Get gaming leaderboard
   */
  public getGamingLeaderboard(metric: keyof GamingProfile['gamingStats'], limit: number = 10): GamingProfile[] {
    const profiles = Array.from(this.gamingProfiles.values());
    return profiles
      .sort((a, b) => b.gamingStats[metric] - a.gamingStats[metric])
      .slice(0, limit);
  }

  /**
   * Find gaming partners
   */
  public findGamingPartners(
    userId: string,
    platform: 'xbox' | 'playstation' | 'pc',
    gameTitle?: string
  ): GamingProfile[] {
    const userProfile = this.gamingProfiles.get(userId);
    if (!userProfile) return [];

    const allProfiles = Array.from(this.gamingProfiles.values());
    return allProfiles
      .filter(profile => 
        profile.userId !== userId &&
        profile.connectedPlatforms.includes(platform) &&
        profile.isActive
      )
      .sort((a, b) => b.gamingStats.totalPlayTime - a.gamingStats.totalPlayTime)
      .slice(0, 20);
  }

  /**
   * Get platform-specific achievements
   */
  public getPlatformAchievements(platform: 'xbox' | 'playstation' | 'steam'): Array<{
    id: string;
    name: string;
    description: string;
    icon: string;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
    requirements: {
      type: string;
      value: number;
      description: string;
    };
  }> {
    const achievements = {
      xbox: [
        {
          id: 'xbox_achievement_hunter',
          name: 'Achievement Hunter',
          description: 'Earn 50 Xbox achievements',
          icon: '🏆',
          rarity: 'rare' as const,
          requirements: {
            type: 'xbox_achievements',
            value: 50,
            description: 'Earn 50 Xbox achievements'
          }
        },
        {
          id: 'xbox_gamer_score_master',
          name: 'GamerScore Master',
          description: 'Reach 10,000 Gamerscore',
          icon: '⭐',
          rarity: 'epic' as const,
          requirements: {
            type: 'xbox_gamerscore',
            value: 10000,
            description: 'Reach 10,000 Gamerscore'
          }
        }
      ],
      playstation: [
        {
          id: 'psn_trophy_collector',
          name: 'Trophy Collector',
          description: 'Earn 100 PlayStation trophies',
          icon: '🏆',
          rarity: 'rare' as const,
          requirements: {
            type: 'psn_trophies',
            value: 100,
            description: 'Earn 100 PlayStation trophies'
          }
        },
        {
          id: 'psn_platinum_hunter',
          name: 'Platinum Hunter',
          description: 'Earn 10 Platinum trophies',
          icon: '💎',
          rarity: 'legendary' as const,
          requirements: {
            type: 'psn_platinum_trophies',
            value: 10,
            description: 'Earn 10 Platinum trophies'
          }
        }
      ],
      steam: [
        {
          id: 'steam_achievement_master',
          name: 'Steam Achievement Master',
          description: 'Earn 200 Steam achievements',
          icon: '🎮',
          rarity: 'epic' as const,
          requirements: {
            type: 'steam_achievements',
            value: 200,
            description: 'Earn 200 Steam achievements'
          }
        }
      ]
    };

    return achievements[platform] || [];
  }
}

export default DiscordGamingService;
