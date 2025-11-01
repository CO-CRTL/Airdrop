/**
 * Unified Gaming Service
 * Merges Twitch and Discord gaming functionality into a single service
 * Provides unified gaming experience across all platforms
 */

export interface UnifiedGamingProfile {
  userId: string;
  username: string;
  displayName: string;
  profileImageUrl: string;
  
  // Platform connections
  twitch?: {
    twitchId: string;
    isStreamer: boolean;
    isAffiliate: boolean;
    isPartner: boolean;
  };
  discord?: {
    discordId: string;
    xboxLiveId?: string;
    psnId?: string;
    steamId?: string;
    epicGamesId?: string;
  };
  
  // Unified gaming stats
  gamingStats: {
    totalPlayTime: number; // minutes
    totalWatchTime: number; // minutes
    totalStreamTime: number; // minutes
    gamesPlayed: number;
    streamsWatched: number;
    streamsStarted: number;
    achievementsEarned: number;
    screenshotsShared: number;
    voiceChatTime: number; // minutes
    messagesSent: number;
    chatMessagesSent: number;
    bitsDonated: number;
    followsGiven: number;
    followersGained: number;
  };
  
  connectedPlatforms: string[];
  lastActivity: Date;
}

export interface UnifiedGamingServer {
  id: string;
  name: string;
  description: string;
  platform: 'twitch' | 'discord' | 'cross-platform';
  type: 'streaming' | 'gaming' | 'community';
  memberCount: number;
  isActive: boolean;
  features: string[];
  inviteUrl: string;
  category?: string; // For Twitch categories
  viewerCount?: number; // For Twitch streams
}

export interface UnifiedGamingActivity {
  id: string;
  userId: string;
  type: 'game_played' | 'stream_watched' | 'stream_started' | 'chat_message' | 'achievement_earned' | 'screenshot_shared' | 'voice_chat' | 'donation_made' | 'follow_given' | 'follower_gained';
  platform: 'twitch' | 'discord' | 'xbox' | 'playstation' | 'steam' | 'cross-platform';
  gameTitle?: string;
  streamTitle?: string;
  achievementName?: string;
  duration?: number; // minutes
  amount?: number; // for donations
  timestamp: Date;
  metadata?: any;
}

export interface UnifiedGamingAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  category: 'viewer' | 'streamer' | 'gamer' | 'community' | 'donation';
  platform: 'twitch' | 'discord' | 'cross-platform';
  requirements: {
    type: string;
    value: number;
    description: string;
  };
  isEarned: boolean;
  earnedAt?: Date;
  reward: {
    trophies: number;
    specialTitle?: string;
    exclusiveAccess?: string[];
  };
}

export interface UnifiedGamingMission {
  id: string;
  title: string;
  description: string;
  category: 'viewing' | 'streaming' | 'gaming' | 'community' | 'donation';
  platform: 'twitch' | 'discord' | 'cross-platform';
  difficulty: 'easy' | 'medium' | 'hard' | 'mythic';
  baseReward: number;
  requirements: Array<{
    type: string;
    value: number;
    description: string;
  }>;
  isCompleted: boolean;
  progress: number;
  completedAt?: Date;
  cooldownHours: number;
}

export interface PartyEvent {
  id: string;
  triggerAmount: number; // $1+ threshold
  triggerType: 'single_coin_donation' | 'bulk_donation' | 'airdrop';
  participants: string[]; // user IDs
  totalValue: number;
  startedAt: Date;
  endedAt?: Date;
  rewards: {
    baseReward: number;
    partyMultiplier: number;
    totalReward: number;
  };
  status: 'active' | 'completed' | 'expired';
}

class UnifiedGamingService {
  private static instance: UnifiedGamingService;
  private gamingProfiles: Map<string, UnifiedGamingProfile> = new Map();
  private gamingServers: Map<string, UnifiedGamingServer> = new Map();
  private gamingActivities: Map<string, UnifiedGamingActivity[]> = new Map();
  private gamingAchievements: Map<string, UnifiedGamingAchievement[]> = new Map();
  private gamingMissions: Map<string, UnifiedGamingMission[]> = new Map();
  private partyEvents: Map<string, PartyEvent> = new Map();

  private constructor() {
    this.initializeGamingServers();
    this.initializeGamingAchievements();
    this.initializeGamingMissions();
  }

  public static getInstance(): UnifiedGamingService {
    if (!UnifiedGamingService.instance) {
      UnifiedGamingService.instance = new UnifiedGamingService();
    }
    return UnifiedGamingService.instance;
  }

  /**
   * Initialize unified gaming servers (Twitch + Discord)
   */
  private initializeGamingServers(): void {
    const servers: UnifiedGamingServer[] = [
      // Twitch Gaming Servers
      {
        id: 'twitch_gaming_hub',
        name: 'Twitch Gaming Hub',
        description: 'Connect with Twitch streamers and viewers for gaming content',
        platform: 'twitch',
        type: 'streaming',
        memberCount: 5000,
        isActive: true,
        features: ['Live Streaming', 'Chat Integration', 'Bits Donations', 'Follow System'],
        inviteUrl: 'https://twitch.tv/gaming-hub',
        category: 'Just Chatting',
        viewerCount: 150000
      },
      {
        id: 'twitch_esports',
        name: 'Twitch Esports',
        description: 'Professional esports tournaments and competitive gaming',
        platform: 'twitch',
        type: 'streaming',
        memberCount: 2500,
        isActive: true,
        features: ['Tournament Coverage', 'Pro Player Streams', 'Esports News', 'Competitive Gaming'],
        inviteUrl: 'https://twitch.tv/esports',
        category: 'League of Legends',
        viewerCount: 120000
      },
      
      // Discord Gaming Servers
      {
        id: 'discord_xbox_community',
        name: 'Xbox Gaming Community',
        description: 'Connect with Xbox players, share achievements, and find gaming partners',
        platform: 'discord',
        type: 'gaming',
        memberCount: 1250,
        isActive: true,
        features: ['Achievement Sharing', 'Game Recommendations', 'Party Finder', 'Screenshot Gallery'],
        inviteUrl: 'https://discord.gg/xbox-community'
      },
      {
        id: 'discord_playstation_hub',
        name: 'PlayStation Gaming Hub',
        description: 'PSN integration, trophy sharing, and exclusive PlayStation content',
        platform: 'discord',
        type: 'gaming',
        memberCount: 980,
        isActive: true,
        features: ['Trophy Sharing', 'PS Plus Games', 'Exclusive Content', 'Tournament Organizer'],
        inviteUrl: 'https://discord.gg/playstation-hub'
      },
      
      // Cross-Platform Servers
      {
        id: 'cross_platform_gamers',
        name: 'Cross-Platform Gamers',
        description: 'Connect Xbox, PlayStation, PC, and Twitch for cross-platform gaming',
        platform: 'cross-platform',
        type: 'community',
        memberCount: 2100,
        isActive: true,
        features: ['Cross-Platform Parties', 'Game Recommendations', 'Tournament Organizer', 'Achievement Tracker', 'Stream Integration'],
        inviteUrl: 'https://discord.gg/cross-platform'
      },
      {
        id: 'gaming_content_creators',
        name: 'Gaming Content Creators',
        description: 'For streamers, YouTubers, and content creators across all platforms',
        platform: 'cross-platform',
        type: 'community',
        memberCount: 1500,
        isActive: true,
        features: ['Content Collaboration', 'Cross-Platform Promotion', 'Creator Resources', 'Networking Events'],
        inviteUrl: 'https://discord.gg/gaming-creators'
      }
    ];

    servers.forEach(server => {
      this.gamingServers.set(server.id, server);
    });
  }

  /**
   * Initialize unified gaming achievements
   */
  private initializeGamingAchievements(): void {
    const achievements: UnifiedGamingAchievement[] = [
      // Cross-Platform Achievements
      {
        id: 'gaming_newbie',
        name: 'Gaming Newbie',
        description: 'Start your gaming journey',
        icon: '🎮',
        rarity: 'common',
        category: 'gamer',
        platform: 'cross-platform',
        requirements: {
          type: 'games_played',
          value: 1,
          description: 'Play your first game'
        },
        isEarned: false,
        reward: { trophies: 1 }
      },
      {
        id: 'platform_connector',
        name: 'Platform Connector',
        description: 'Connect to 3 different gaming platforms',
        icon: '🔗',
        rarity: 'rare',
        category: 'gamer',
        platform: 'cross-platform',
        requirements: {
          type: 'platforms_connected',
          value: 3,
          description: 'Connect to 3 platforms'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Platform Connector' }
      },
      
      // Twitch Achievements
      {
        id: 'twitch_viewer_legend',
        name: 'Viewing Legend',
        description: 'Watch 100 hours of gaming content',
        icon: '👑',
        rarity: 'epic',
        category: 'viewer',
        platform: 'twitch',
        requirements: {
          type: 'twitch_watch_time',
          value: 6000,
          description: 'Watch 100 hours of streams'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Viewing Legend', exclusiveAccess: ['premium_chat'] }
      },
      {
        id: 'twitch_streamer_partner',
        name: 'Twitch Partner',
        description: 'Reach Twitch Partner status',
        icon: '💎',
        rarity: 'legendary',
        category: 'streamer',
        platform: 'twitch',
        requirements: {
          type: 'twitch_partner_status',
          value: 1,
          description: 'Become a Twitch Partner'
        },
        isEarned: false,
        reward: { trophies: 25, specialTitle: 'Twitch Partner', exclusiveAccess: ['partner_perks', 'exclusive_events'] }
      },
      
      // Discord Achievements
      {
        id: 'discord_achievement_hunter',
        name: 'Achievement Hunter',
        description: 'Earn 50 gaming achievements',
        icon: '🏆',
        rarity: 'rare',
        category: 'gamer',
        platform: 'discord',
        requirements: {
          type: 'achievements_earned',
          value: 50,
          description: 'Earn 50 achievements'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Achievement Hunter' }
      },
      
      // Community Achievements
      {
        id: 'gaming_philanthropist',
        name: 'Gaming Philanthropist',
        description: 'Donate $100+ to gaming content creators',
        icon: '🎁',
        rarity: 'epic',
        category: 'donation',
        platform: 'cross-platform',
        requirements: {
          type: 'total_donations',
          value: 100,
          description: 'Donate $100+ total'
        },
        isEarned: false,
        reward: { trophies: 15, specialTitle: 'Gaming Philanthropist', exclusiveAccess: ['donor_perks'] }
      }
    ];

    this.gamingAchievements.set('default', achievements);
  }

  /**
   * Initialize unified gaming missions
   */
  private initializeGamingMissions(): void {
    const missions: UnifiedGamingMission[] = [
      // Cross-Platform Missions
      {
        id: 'gaming_introduction',
        title: 'Gaming Introduction',
        description: 'Complete your first gaming activity',
        category: 'gaming',
        platform: 'cross-platform',
        difficulty: 'easy',
        baseReward: 2,
        requirements: [{ type: 'games_played', value: 1, description: 'Play 1 game' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 0
      },
      {
        id: 'platform_master',
        title: 'Platform Master',
        description: 'Connect to all available gaming platforms',
        category: 'gaming',
        platform: 'cross-platform',
        difficulty: 'medium',
        baseReward: 10,
        requirements: [{ type: 'platforms_connected', value: 5, description: 'Connect to 5 platforms' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      },
      
      // Twitch Missions
      {
        id: 'twitch_watch_marathon',
        title: 'Stream Marathon',
        description: 'Watch 5 hours of gaming streams in one day',
        category: 'viewing',
        platform: 'twitch',
        difficulty: 'medium',
        baseReward: 5,
        requirements: [{ type: 'twitch_daily_watch_time', value: 300, description: 'Watch 5 hours today' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },
      {
        id: 'twitch_stream_consistency',
        title: 'Consistent Streamer',
        description: 'Stream for 3 consecutive days',
        category: 'streaming',
        platform: 'twitch',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'twitch_consecutive_days', value: 3, description: 'Stream 3 days in a row' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      },
      
      // Discord Missions
      {
        id: 'discord_gaming_network',
        title: 'Gaming Network',
        description: 'Join 5 gaming Discord servers',
        category: 'community',
        platform: 'discord',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'discord_servers_joined', value: 5, description: 'Join 5 gaming servers' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      
      // Donation Missions
      {
        id: 'support_creators',
        title: 'Support Creators',
        description: 'Donate to gaming content creators',
        category: 'donation',
        platform: 'cross-platform',
        difficulty: 'easy',
        baseReward: 5,
        requirements: [{ type: 'donations_made', value: 3, description: 'Make 3 donations' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      }
    ];

    this.gamingMissions.set('default', missions);
  }

  /**
   * Create or update unified gaming profile
   */
  public async createGamingProfile(
    userId: string,
    profileData: {
      username: string;
      displayName: string;
      profileImageUrl: string;
      twitch?: {
        twitchId: string;
        isStreamer: boolean;
        isAffiliate: boolean;
        isPartner: boolean;
      };
      discord?: {
        discordId: string;
        xboxLiveId?: string;
        psnId?: string;
        steamId?: string;
        epicGamesId?: string;
      };
    }
  ): Promise<{ success: boolean; profile?: UnifiedGamingProfile; error?: string }> {
    try {
      const connectedPlatforms: string[] = [];
      if (profileData.twitch) connectedPlatforms.push('twitch');
      if (profileData.discord) connectedPlatforms.push('discord');
      if (profileData.discord?.xboxLiveId) connectedPlatforms.push('xbox');
      if (profileData.discord?.psnId) connectedPlatforms.push('playstation');
      if (profileData.discord?.steamId) connectedPlatforms.push('steam');

      const profile: UnifiedGamingProfile = {
        userId,
        username: profileData.username,
        displayName: profileData.displayName,
        profileImageUrl: profileData.profileImageUrl,
        twitch: profileData.twitch,
        discord: profileData.discord,
        gamingStats: {
          totalPlayTime: 0,
          totalWatchTime: 0,
          totalStreamTime: 0,
          gamesPlayed: 0,
          streamsWatched: 0,
          streamsStarted: 0,
          achievementsEarned: 0,
          screenshotsShared: 0,
          voiceChatTime: 0,
          messagesSent: 0,
          chatMessagesSent: 0,
          bitsDonated: 0,
          followsGiven: 0,
          followersGained: 0
        },
        connectedPlatforms,
        lastActivity: new Date()
      };

      this.gamingProfiles.set(userId, profile);
      this.gamingActivities.set(userId, []);

      return { success: true, profile };
    } catch (error) {
      console.error('Error creating unified gaming profile:', error);
      return { success: false, error: 'Failed to create gaming profile' };
    }
  }

  /**
   * Record unified gaming activity
   */
  public async recordGamingActivity(
    userId: string,
    activity: Omit<UnifiedGamingActivity, 'id' | 'userId' | 'timestamp'>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const profile = this.gamingProfiles.get(userId);
      if (!profile) {
        return { success: false, error: 'Gaming profile not found' };
      }

      const newActivity: UnifiedGamingActivity = {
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

      // Auto-start cross-screen livestream for gaming sessions when allowed
      if (activity.type === 'game_played') {
        try {
          const CrossScreenLivestreamService = (require('./CrossScreenLivestreamService').default);
          const cross = CrossScreenLivestreamService.getInstance();
          const toggle = await cross["getUserLiveContentToggle"]?.(userId);
          if (!toggle || (toggle.allowLiveContent && toggle.allowUserStreams)) {
            await cross.startCrossScreenStream(userId, {
              title: activity.gameTitle ? `${activity.gameTitle} • Live` : 'Gaming • Live',
              description: activity.gameTitle ? `Playing ${activity.gameTitle}` : 'Live gaming session',
              category: 'gaming',
              tags: ['gaming'],
              screens: ['feed', 'watch']
            });
          }
        } catch (e) {
          console.warn('Auto-stream start failed', e);
        }
      }

      // Check for party events (when $1+ is donated)
      if (activity.type === 'donation_made' && activity.amount && activity.amount >= 1) {
        await this.triggerPartyEvent(userId, activity.amount);
      }

      // Check for achievements
      await this.checkGamingAchievements(userId);

      return { success: true };
    } catch (error) {
      console.error('Error recording gaming activity:', error);
      return { success: false, error: 'Failed to record activity' };
    }
  }

  /**
   * Update gaming statistics
   */
  private updateGamingStats(profile: UnifiedGamingProfile, activity: Omit<UnifiedGamingActivity, 'id' | 'userId' | 'timestamp'>): void {
    switch (activity.type) {
      case 'game_played':
        profile.gamingStats.gamesPlayed += 1;
        if (activity.duration) {
          profile.gamingStats.totalPlayTime += activity.duration;
        }
        break;
      case 'stream_watched':
        profile.gamingStats.streamsWatched += 1;
        if (activity.duration) {
          profile.gamingStats.totalWatchTime += activity.duration;
        }
        break;
      case 'stream_started':
        profile.gamingStats.streamsStarted += 1;
        if (activity.duration) {
          profile.gamingStats.totalStreamTime += activity.duration;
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
      case 'chat_message':
        profile.gamingStats.chatMessagesSent += 1;
        break;
      case 'donation_made':
        if (activity.amount) {
          profile.gamingStats.bitsDonated += activity.amount;
        }
        break;
      case 'follow_given':
        profile.gamingStats.followsGiven += 1;
        break;
      case 'follower_gained':
        profile.gamingStats.followersGained += 1;
        break;
    }
    profile.lastActivity = new Date();
    this.gamingProfiles.set(profile.userId, profile);
  }

  /**
   * Trigger party event when $1+ is donated
   */
  private async triggerPartyEvent(userId: string, amount: number): Promise<void> {
    try {
      const partyId = `party_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const partyMultiplier = Math.min(2.0, 1.0 + (amount / 10)); // Up to 2x multiplier
      
      const partyEvent: PartyEvent = {
        id: partyId,
        triggerAmount: amount,
        triggerType: 'single_coin_donation',
        participants: [userId],
        totalValue: amount,
        startedAt: new Date(),
        rewards: {
          baseReward: amount,
          partyMultiplier,
          totalReward: amount * partyMultiplier
        },
        status: 'active'
      };

      this.partyEvents.set(partyId, partyEvent);
      
      // Notify all connected users about the party event
      console.log(`🎉 PARTY EVENT TRIGGERED! User ${userId} donated $${amount}, triggering party with ${partyMultiplier}x multiplier!`);
      
      // In a real implementation, you would:
      // 1. Send push notifications to all users
      // 2. Update the UI to show party status
      // 3. Apply party multiplier to all users' rewards for the next hour
      
    } catch (error) {
      console.error('Error triggering party event:', error);
    }
  }

  /**
   * Check and award gaming achievements
   */
  private async checkGamingAchievements(userId: string): Promise<void> {
    const profile = this.gamingProfiles.get(userId);
    if (!profile) return;

    const achievements = this.gamingAchievements.get('default') || [];
    
    for (const achievement of achievements) {
      if (achievement.isEarned) continue;

      const requirement = achievement.requirements;
      let progress = 0;

      switch (requirement.type) {
        case 'games_played':
          progress = profile.gamingStats.gamesPlayed;
          break;
        case 'platforms_connected':
          progress = profile.connectedPlatforms.length;
          break;
        case 'twitch_watch_time':
          progress = profile.gamingStats.totalWatchTime;
          break;
        case 'twitch_partner_status':
          progress = profile.twitch?.isPartner ? 1 : 0;
          break;
        case 'achievements_earned':
          progress = profile.gamingStats.achievementsEarned;
          break;
        case 'total_donations':
          progress = profile.gamingStats.bitsDonated;
          break;
      }

      if (progress >= requirement.value) {
        achievement.isEarned = true;
        achievement.earnedAt = new Date();
        console.log(`Achievement unlocked: ${achievement.name}`);
      }
    }
  }

  /**
   * Get unified gaming profile
   */
  public getGamingProfile(userId: string): UnifiedGamingProfile | null {
    return this.gamingProfiles.get(userId) || null;
  }

  /**
   * Get unified gaming servers
   */
  public getGamingServers(): UnifiedGamingServer[] {
    return Array.from(this.gamingServers.values()).filter(server => server.isActive);
  }

  /**
   * Get gaming activities for user
   */
  public getGamingActivities(userId: string, limit: number = 50): UnifiedGamingActivity[] {
    const activities = this.gamingActivities.get(userId) || [];
    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Get unified gaming achievements
   */
  public getGamingAchievements(): UnifiedGamingAchievement[] {
    return this.gamingAchievements.get('default') || [];
  }

  /**
   * Get unified gaming missions
   */
  public getGamingMissions(): UnifiedGamingMission[] {
    return this.gamingMissions.get('default') || [];
  }

  /**
   * Get active party events
   */
  public getActivePartyEvents(): PartyEvent[] {
    return Array.from(this.partyEvents.values())
      .filter(event => event.status === 'active')
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  }

  /**
   * Get gaming leaderboard
   */
  public getGamingLeaderboard(metric: keyof UnifiedGamingProfile['gamingStats'], limit: number = 10): UnifiedGamingProfile[] {
    const profiles = Array.from(this.gamingProfiles.values());
    return profiles
      .sort((a, b) => b.gamingStats[metric] - a.gamingStats[metric])
      .slice(0, limit);
  }

  /**
   * Find gaming partners across platforms
   */
  public findGamingPartners(
    userId: string,
    platform: 'twitch' | 'discord' | 'xbox' | 'playstation' | 'steam' | 'cross-platform',
    gameTitle?: string
  ): UnifiedGamingProfile[] {
    const userProfile = this.gamingProfiles.get(userId);
    if (!userProfile) return [];

    const allProfiles = Array.from(this.gamingProfiles.values());
    return allProfiles
      .filter(profile => 
        profile.userId !== userId &&
        (platform === 'cross-platform' || profile.connectedPlatforms.includes(platform))
      )
      .sort((a, b) => b.gamingStats.totalPlayTime - a.gamingStats.totalPlayTime)
      .slice(0, 20);
  }
}

export default UnifiedGamingService;



