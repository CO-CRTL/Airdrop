/**
 * Steam Gaming Integration Service
 * Handles Steam game library, achievements, play time, and social features
 * 
 * IMPORTANT: Steam does NOT use OAuth. It uses API keys and requires user Steam ID.
 * This service provides READ-ONLY access to Steam data.
 * Cannot modify Steam achievements, install games, or manage friends.
 */

export interface SteamGamingProfile {
  userId: string;
  steamId: string;
  steamName: string;
  profileUrl: string;
  avatarUrl: string;
  realName?: string;
  country?: string;
  state?: string;
  city?: string;
  gamingStats: {
    totalGames: number;
    totalPlayTime: number; // minutes
    totalAchievements: number;
    friendsCount: number;
    gamesPlayed: number;
    hoursPlayed: number;
    achievementsEarned: number;
    recentGames: string[];
  };
  connectedPlatforms: string[];
  lastActivity: Date;
}

export interface SteamGame {
  appId: number;
  name: string;
  playTimeForever: number; // minutes
  playTime2Weeks?: number; // minutes
  playTimeWindows?: number; // minutes
  playTimeMac?: number; // minutes
  playTimeLinux?: number; // minutes
  lastPlayed?: Date;
  iconUrl: string;
  logoUrl: string;
  hasCommunityVisibleStats: boolean;
  hasWorkshop: boolean;
  hasModSupport: boolean;
  isFree: boolean;
  genres: string[];
  categories: string[];
  developers: string[];
  publishers: string[];
  releaseDate: Date;
  metacriticScore?: number;
  steamScore?: number;
}

export interface SteamAchievement {
  apiname: string;
  achieved: boolean;
  unlocktime?: number;
  name: string;
  description: string;
  icon: string;
  icongray: string;
  percent: number;
}

export interface SteamFriend {
  steamId: string;
  relationship: string;
  friendSince: Date;
  steamName: string;
  avatarUrl: string;
  profileUrl: string;
  realName?: string;
  state: 'offline' | 'online' | 'busy' | 'away' | 'snooze' | 'looking_to_trade' | 'looking_to_play';
  gameExtraInfo?: string;
  gameId?: number;
}

export interface SteamGamingAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  category: 'library' | 'achievements' | 'playtime' | 'social' | 'collection';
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

export interface SteamGamingMission {
  id: string;
  title: string;
  description: string;
  category: 'library' | 'achievements' | 'playtime' | 'social' | 'collection';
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

class SteamGamingService {
  private static instance: SteamGamingService;
  private steamProfiles: Map<string, SteamGamingProfile> = new Map();
  private steamGames: Map<string, SteamGame[]> = new Map();
  private steamAchievements: Map<string, SteamGamingAchievement[]> = new Map();
  private steamMissions: Map<string, SteamGamingMission[]> = new Map();
  private steamFriends: Map<string, SteamFriend[]> = new Map();
  private steamActivities: Map<string, any[]> = new Map();

  private constructor() {
    this.initializeSteamAchievements();
    this.initializeSteamMissions();
  }

  public static getInstance(): SteamGamingService {
    if (!SteamGamingService.instance) {
      SteamGamingService.instance = new SteamGamingService();
    }
    return SteamGamingService.instance;
  }

  /**
   * Initialize Steam Gaming achievements
   */
  private initializeSteamAchievements(): void {
    const achievements: SteamGamingAchievement[] = [
      // LIBRARY ACHIEVEMENTS
      {
        id: 'steam_newbie',
        name: 'Steam Newbie',
        description: 'Connect your Steam account',
        icon: '🎮',
        rarity: 'common',
        category: 'library',
        requirements: {
          type: 'steam_connection',
          value: 1,
          description: 'Connect Steam account'
        },
        isEarned: false,
        reward: { trophies: 1 }
      },
      {
        id: 'game_collector',
        name: 'Game Collector',
        description: 'Own 25+ games on Steam',
        icon: '📚',
        rarity: 'rare',
        category: 'library',
        requirements: {
          type: 'steam_games_owned',
          value: 25,
          description: 'Own 25+ games'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Game Collector' }
      },
      {
        id: 'steam_library_master',
        name: 'Steam Library Master',
        description: 'Own 100+ games on Steam',
        icon: '🏆',
        rarity: 'epic',
        category: 'library',
        requirements: {
          type: 'steam_games_owned',
          value: 100,
          description: 'Own 100+ games'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Library Master', exclusiveAccess: ['premium_games'] }
      },

      // ACHIEVEMENT ACHIEVEMENTS
      {
        id: 'achievement_hunter',
        name: 'Achievement Hunter',
        description: 'Earn 50 Steam achievements',
        icon: '🏅',
        rarity: 'rare',
        category: 'achievements',
        requirements: {
          type: 'steam_achievements_earned',
          value: 50,
          description: 'Earn 50 achievements'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Achievement Hunter' }
      },
      {
        id: 'achievement_master',
        name: 'Achievement Master',
        description: 'Earn 200 Steam achievements',
        icon: '👑',
        rarity: 'epic',
        category: 'achievements',
        requirements: {
          type: 'steam_achievements_earned',
          value: 200,
          description: 'Earn 200 achievements'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Achievement Master', exclusiveAccess: ['achievement_tools'] }
      },

      // PLAYTIME ACHIEVEMENTS
      {
        id: 'playtime_enthusiast',
        name: 'Playtime Enthusiast',
        description: 'Play 100+ hours on Steam',
        icon: '⏰',
        rarity: 'rare',
        category: 'playtime',
        requirements: {
          type: 'steam_playtime_hours',
          value: 100,
          description: 'Play 100+ hours'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Playtime Enthusiast' }
      },
      {
        id: 'playtime_legend',
        name: 'Playtime Legend',
        description: 'Play 1000+ hours on Steam',
        icon: '⏳',
        rarity: 'epic',
        category: 'playtime',
        requirements: {
          type: 'steam_playtime_hours',
          value: 1000,
          description: 'Play 1000+ hours'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Playtime Legend', exclusiveAccess: ['time_tracking'] }
      },

      // SOCIAL ACHIEVEMENTS
      {
        id: 'steam_socialite',
        name: 'Steam Socialite',
        description: 'Add 25 Steam friends',
        icon: '👥',
        rarity: 'rare',
        category: 'social',
        requirements: {
          type: 'steam_friends_count',
          value: 25,
          description: 'Add 25 friends'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Steam Socialite' }
      },
      {
        id: 'steam_networker',
        name: 'Steam Networker',
        description: 'Add 100 Steam friends',
        icon: '🌐',
        rarity: 'epic',
        category: 'social',
        requirements: {
          type: 'steam_friends_count',
          value: 100,
          description: 'Add 100 friends'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Steam Networker', exclusiveAccess: ['social_tools'] }
      },

      // COLLECTION ACHIEVEMENTS
      {
        id: 'genre_explorer',
        name: 'Genre Explorer',
        description: 'Play games from 5 different genres',
        icon: '🎭',
        rarity: 'rare',
        category: 'collection',
        requirements: {
          type: 'steam_genres_played',
          value: 5,
          description: 'Play 5 different genres'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Genre Explorer' }
      },
      {
        id: 'completionist',
        name: 'Completionist',
        description: '100% complete 10 different games',
        icon: '💯',
        rarity: 'epic',
        category: 'collection',
        requirements: {
          type: 'steam_games_completed',
          value: 10,
          description: '100% complete 10 games'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Completionist', exclusiveAccess: ['completion_tools'] }
      }
    ];

    this.steamAchievements.set('default', achievements);
  }

  /**
   * Initialize Steam Gaming missions
   */
  private initializeSteamMissions(): void {
    const missions: SteamGamingMission[] = [
      // LIBRARY MISSIONS
      {
        id: 'steam_connection',
        title: 'Steam Debut',
        description: 'Connect your Steam account',
        category: 'library',
        difficulty: 'easy',
        baseReward: 2,
        requirements: [{ type: 'steam_connection', value: 1, description: 'Connect Steam account' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 0
      },
      {
        id: 'game_collector_easy',
        title: 'Game Collector',
        description: 'Own 10+ games on Steam',
        category: 'library',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'steam_games_owned', value: 10, description: 'Own 10+ games' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'game_collector_medium',
        title: 'Library Builder',
        description: 'Own 50+ games on Steam',
        category: 'library',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'steam_games_owned', value: 50, description: 'Own 50+ games' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },

      // ACHIEVEMENT MISSIONS
      {
        id: 'achievement_hunter_easy',
        title: 'Achievement Hunter',
        description: 'Earn 25 Steam achievements',
        category: 'achievements',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'steam_achievements_earned', value: 25, description: 'Earn 25 achievements' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'achievement_hunter_medium',
        title: 'Achievement Master',
        description: 'Earn 100 Steam achievements',
        category: 'achievements',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'steam_achievements_earned', value: 100, description: 'Earn 100 achievements' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },

      // PLAYTIME MISSIONS
      {
        id: 'playtime_easy',
        title: 'Gaming Enthusiast',
        description: 'Play 50+ hours on Steam',
        category: 'playtime',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'steam_playtime_hours', value: 50, description: 'Play 50+ hours' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'playtime_medium',
        title: 'Gaming Veteran',
        description: 'Play 200+ hours on Steam',
        category: 'playtime',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'steam_playtime_hours', value: 200, description: 'Play 200+ hours' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },
      {
        id: 'playtime_hard',
        title: 'Gaming Legend',
        description: 'Play 500+ hours on Steam',
        category: 'playtime',
        difficulty: 'hard',
        baseReward: 15,
        requirements: [{ type: 'steam_playtime_hours', value: 500, description: 'Play 500+ hours' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      },

      // SOCIAL MISSIONS
      {
        id: 'steam_friends_easy',
        title: 'Steam Socialite',
        description: 'Add 10 Steam friends',
        category: 'social',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'steam_friends_count', value: 10, description: 'Add 10 friends' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'steam_friends_medium',
        title: 'Steam Networker',
        description: 'Add 50 Steam friends',
        category: 'social',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'steam_friends_count', value: 50, description: 'Add 50 friends' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },

      // COLLECTION MISSIONS
      {
        id: 'genre_explorer',
        title: 'Genre Explorer',
        description: 'Play games from 3 different genres',
        category: 'collection',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'steam_genres_played', value: 3, description: 'Play 3 different genres' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'completionist',
        title: 'Completionist',
        description: '100% complete 5 different games',
        category: 'collection',
        difficulty: 'hard',
        baseReward: 15,
        requirements: [{ type: 'steam_games_completed', value: 5, description: '100% complete 5 games' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      }
    ];

    this.steamMissions.set('default', missions);
  }

  /**
   * Create or update Steam Gaming profile
   * Note: Steam uses API keys, not OAuth. User provides Steam ID directly.
   */
  public async createSteamGamingProfile(
    userId: string,
    steamData: {
      steamId: string;
      steamName: string;
      profileUrl: string;
      avatarUrl: string;
      realName?: string;
      country?: string;
      state?: string;
      city?: string;
    }
  ): Promise<{ success: boolean; profile?: SteamGamingProfile; error?: string }> {
    try {
      const profile: SteamGamingProfile = {
        userId,
        steamId: steamData.steamId,
        steamName: steamData.steamName,
        profileUrl: steamData.profileUrl,
        avatarUrl: steamData.avatarUrl,
        realName: steamData.realName,
        country: steamData.country,
        state: steamData.state,
        city: steamData.city,
        gamingStats: {
          totalGames: 0,
          totalPlayTime: 0,
          totalAchievements: 0,
          friendsCount: 0,
          gamesPlayed: 0,
          hoursPlayed: 0,
          achievementsEarned: 0,
          recentGames: []
        },
        connectedPlatforms: ['steam'],
        lastActivity: new Date()
      };

      this.steamProfiles.set(userId, profile);
      this.steamActivities.set(userId, []);

      return { success: true, profile };
    } catch (error) {
      console.error('Error creating Steam Gaming profile:', error);
      return { success: false, error: 'Failed to create Steam Gaming profile' };
    }
  }

  /**
   * Get Steam Gaming profile
   */
  public getSteamGamingProfile(userId: string): SteamGamingProfile | null {
    return this.steamProfiles.get(userId) || null;
  }

  /**
   * Update Steam game library
   */
  public async updateSteamGameLibrary(
    userId: string,
    games: SteamGame[]
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const profile = this.steamProfiles.get(userId);
      if (!profile) {
        return { success: false, error: 'Steam Gaming profile not found' };
      }

      // Update game library
      this.steamGames.set(userId, games);
      
      // Update profile stats
      profile.gamingStats.totalGames = games.length;
      profile.gamingStats.totalPlayTime = games.reduce((total, game) => total + game.playTimeForever, 0);
      profile.gamingStats.gamesPlayed = games.filter(game => game.playTimeForever > 0).length;
      profile.gamingStats.hoursPlayed = Math.floor(profile.gamingStats.totalPlayTime / 60);
      
      // Update recent games
      profile.gamingStats.recentGames = games
        .filter(game => game.lastPlayed)
        .sort((a, b) => b.lastPlayed!.getTime() - a.lastPlayed!.getTime())
        .slice(0, 5)
        .map(game => game.name);

      profile.lastActivity = new Date();
      this.steamProfiles.set(userId, profile);

      // Check for achievements
      await this.checkSteamGamingAchievements(userId);

      return { success: true };
    } catch (error) {
      console.error('Error updating Steam game library:', error);
      return { success: false, error: 'Failed to update game library' };
    }
  }

  /**
   * Update Steam friends list
   */
  public async updateSteamFriends(
    userId: string,
    friends: SteamFriend[]
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const profile = this.steamProfiles.get(userId);
      if (!profile) {
        return { success: false, error: 'Steam Gaming profile not found' };
      }

      // Update friends list
      this.steamFriends.set(userId, friends);
      
      // Update profile stats
      profile.gamingStats.friendsCount = friends.length;
      profile.lastActivity = new Date();
      this.steamProfiles.set(userId, profile);

      // Check for achievements
      await this.checkSteamGamingAchievements(userId);

      return { success: true };
    } catch (error) {
      console.error('Error updating Steam friends:', error);
      return { success: false, error: 'Failed to update friends list' };
    }
  }

  /**
   * Check and award Steam Gaming achievements
   */
  private async checkSteamGamingAchievements(userId: string): Promise<void> {
    const profile = this.steamProfiles.get(userId);
    if (!profile) return;

    const achievements = this.steamAchievements.get('default') || [];
    
    for (const achievement of achievements) {
      if (achievement.isEarned) continue;

      const requirement = achievement.requirements;
      let progress = 0;

      switch (requirement.type) {
        case 'steam_connection':
          progress = profile.connectedPlatforms.includes('steam') ? 1 : 0;
          break;
        case 'steam_games_owned':
          progress = profile.gamingStats.totalGames;
          break;
        case 'steam_achievements_earned':
          progress = profile.gamingStats.totalAchievements;
          break;
        case 'steam_playtime_hours':
          progress = profile.gamingStats.hoursPlayed;
          break;
        case 'steam_friends_count':
          progress = profile.gamingStats.friendsCount;
          break;
        case 'steam_genres_played':
          // This would need genre tracking implementation
          progress = 0;
          break;
        case 'steam_games_completed':
          // This would need completion tracking implementation
          progress = 0;
          break;
      }

      if (progress >= requirement.value) {
        achievement.isEarned = true;
        achievement.earnedAt = new Date();
        console.log(`Steam Achievement unlocked: ${achievement.name}`);
      }
    }
  }

  /**
   * Get Steam Gaming achievements
   */
  public getSteamGamingAchievements(): SteamGamingAchievement[] {
    return this.steamAchievements.get('default') || [];
  }

  /**
   * Get Steam Gaming missions
   */
  public getSteamGamingMissions(): SteamGamingMission[] {
    return this.steamMissions.get('default') || [];
  }

  /**
   * Get Steam Gaming leaderboard
   */
  public getSteamGamingLeaderboard(metric: keyof SteamGamingProfile['gamingStats']): SteamGamingProfile[] {
    const profiles = Array.from(this.steamProfiles.values());
    return profiles
      .sort((a, b) => b.gamingStats[metric] - a.gamingStats[metric])
      .slice(0, 10);
  }

  /**
   * Get popular Steam games
   */
  public getPopularSteamGames(): SteamGame[] {
    const allGames = Array.from(this.steamGames.values()).flat();
    return allGames
      .sort((a, b) => b.playTimeForever - a.playTimeForever)
      .slice(0, 20);
  }

  /**
   * Get Steam Gaming categories
   */
  public getSteamGamingCategories(): Array<{
    id: string;
    name: string;
    icon: string;
    gameCount: number;
    totalPlayTime: number;
  }> {
    return [
      {
        id: 'action',
        name: 'Action',
        icon: '⚔️',
        gameCount: 15000,
        totalPlayTime: 50000000
      },
      {
        id: 'adventure',
        name: 'Adventure',
        icon: '🗺️',
        gameCount: 8000,
        totalPlayTime: 30000000
      },
      {
        id: 'rpg',
        name: 'RPG',
        icon: '⚔️',
        gameCount: 12000,
        totalPlayTime: 40000000
      },
      {
        id: 'strategy',
        name: 'Strategy',
        icon: '♟️',
        gameCount: 6000,
        totalPlayTime: 20000000
      },
      {
        id: 'simulation',
        name: 'Simulation',
        icon: '🏗️',
        gameCount: 4000,
        totalPlayTime: 15000000
      },
      {
        id: 'sports',
        name: 'Sports',
        icon: '⚽',
        gameCount: 3000,
        totalPlayTime: 10000000
      },
      {
        id: 'racing',
        name: 'Racing',
        icon: '🏎️',
        gameCount: 2000,
        totalPlayTime: 8000000
      },
      {
        id: 'indie',
        name: 'Indie',
        icon: '🎨',
        gameCount: 25000,
        totalPlayTime: 60000000
      }
    ];
  }

  /**
   * Get Steam Gaming statistics
   */
  public getSteamGamingStats(userId: string): {
    totalGames: number;
    totalPlayTime: number;
    totalAchievements: number;
    friendsCount: number;
    gamesPlayed: number;
    hoursPlayed: number;
    recentGames: string[];
    topGenres: Array<{ genre: string; count: number }>;
    completionRate: number;
  } | null {
    const profile = this.steamProfiles.get(userId);
    if (!profile) return null;

    const games = this.steamGames.get(userId) || [];
    
    // Calculate top genres
    const genreCount: { [key: string]: number } = {};
    games.forEach(game => {
      game.genres.forEach(genre => {
        genreCount[genre] = (genreCount[genre] || 0) + 1;
      });
    });

    const topGenres = Object.entries(genreCount)
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Calculate completion rate (games with achievements earned)
    const gamesWithAchievements = games.filter(game => game.hasCommunityVisibleStats);
    const completionRate = gamesWithAchievements.length > 0 
      ? (profile.gamingStats.totalAchievements / (gamesWithAchievements.length * 10)) * 100 
      : 0;

    return {
      totalGames: profile.gamingStats.totalGames,
      totalPlayTime: profile.gamingStats.totalPlayTime,
      totalAchievements: profile.gamingStats.totalAchievements,
      friendsCount: profile.gamingStats.friendsCount,
      gamesPlayed: profile.gamingStats.gamesPlayed,
      hoursPlayed: profile.gamingStats.hoursPlayed,
      recentGames: profile.gamingStats.recentGames,
      topGenres,
      completionRate: Math.min(completionRate, 100)
    };
  }
}

export default SteamGamingService;
