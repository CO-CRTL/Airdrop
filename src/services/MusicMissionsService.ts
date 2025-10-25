import MusicStreamingService from './MusicStreamingService';

export interface MusicMissionProgress {
  userId: string;
  missionId: string;
  platform: string;
  category: string;
  currentValue: number;
  targetValue: number;
  isCompleted: boolean;
  completedAt?: Date;
  lastUpdated: Date;
}

export interface MusicAchievementProgress {
  userId: string;
  achievementId: string;
  platform: string;
  category: string;
  currentValue: number;
  targetValue: number;
  isEarned: boolean;
  earnedAt?: Date;
  lastUpdated: Date;
}

export interface MusicPlatformStats {
  platform: string;
  tracksPlayed: number;
  playlistsCreated: number;
  tracksLiked: number;
  tracksUploaded: number;
  followersGained: number;
  listeningTime: number; // in minutes
  genresExplored: number;
  artistsDiscovered: number;
}

class MusicMissionsService {
  private static instance: MusicMissionsService;
  private musicService: MusicStreamingService;
  private missionProgress: Map<string, MusicMissionProgress[]> = new Map();
  private achievementProgress: Map<string, MusicAchievementProgress[]> = new Map();
  private platformStats: Map<string, MusicPlatformStats[]> = new Map();

  private constructor() {
    this.musicService = MusicStreamingService.getInstance();
  }

  public static getInstance(): MusicMissionsService {
    if (!MusicMissionsService.instance) {
      MusicMissionsService.instance = new MusicMissionsService();
    }
    return MusicMissionsService.instance;
  }

  // 🎯 MISSION MANAGEMENT
  async initializeUserMissions(userId: string): Promise<void> {
    try {
      const missions = await this.musicService.getMusicMissions(userId);
      const userProgress: MusicMissionProgress[] = [];

      for (const mission of missions) {
        const progress: MusicMissionProgress = {
          userId,
          missionId: mission.id,
          platform: mission.platform,
          category: mission.category,
          currentValue: 0,
          targetValue: mission.requirements[0]?.value || 1,
          isCompleted: false,
          lastUpdated: new Date()
        };
        userProgress.push(progress);
      }

      this.missionProgress.set(userId, userProgress);
    } catch (error) {
      console.error('Error initializing user missions:', error);
    }
  }

  async getUserMissions(userId: string): Promise<MusicMissionProgress[]> {
    return this.missionProgress.get(userId) || [];
  }

  async updateMissionProgress(
    userId: string,
    platform: string,
    activityType: string,
    value: number = 1
  ): Promise<{ unlockedMissions: string[]; newAchievements: string[] }> {
    try {
      const userMissions = await this.getUserMissions(userId);
      const userAchievements = await this.getUserAchievements(userId);
      const unlockedMissions: string[] = [];
      const newAchievements: string[] = [];

      // Update mission progress
      for (const mission of userMissions) {
        if (mission.isCompleted || mission.platform !== platform) continue;

        // Check if this activity matches the mission requirement
        const missionData = await this.getMissionData(mission.missionId);
        if (missionData && this.matchesActivityType(missionData.requirements[0]?.type, activityType)) {
          mission.currentValue = Math.min(mission.currentValue + value, mission.targetValue);
          mission.lastUpdated = new Date();

          if (mission.currentValue >= mission.targetValue && !mission.isCompleted) {
            mission.isCompleted = true;
            mission.completedAt = new Date();
            unlockedMissions.push(mission.missionId);

            // Award mission rewards
            await this.awardMissionRewards(userId, mission.missionId);
          }
        }
      }

      // Update achievement progress
      for (const achievement of userAchievements) {
        if (achievement.isEarned || achievement.platform !== platform) continue;

        // Check if this activity matches the achievement requirement
        const achievementData = await this.getAchievementData(achievement.achievementId);
        if (achievementData && this.matchesActivityType(achievementData.requirements.type, activityType)) {
          achievement.currentValue = Math.min(achievement.currentValue + value, achievement.targetValue);
          achievement.lastUpdated = new Date();

          if (achievement.currentValue >= achievement.targetValue && !achievement.isEarned) {
            achievement.isEarned = true;
            achievement.earnedAt = new Date();
            newAchievements.push(achievement.achievementId);

            // Award achievement rewards
            await this.awardAchievementRewards(userId, achievement.achievementId);
          }
        }
      }

      // Update platform stats
      await this.updatePlatformStats(userId, platform, activityType, value);

      // Save progress
      this.missionProgress.set(userId, userMissions);
      this.achievementProgress.set(userId, userAchievements);

      return { unlockedMissions, newAchievements };
    } catch (error) {
      console.error('Error updating mission progress:', error);
      return { unlockedMissions: [], newAchievements: [] };
    }
  }

  // 🏆 ACHIEVEMENT MANAGEMENT
  async initializeUserAchievements(userId: string): Promise<void> {
    try {
      const achievements = await this.musicService.getMusicAchievements(userId);
      const userProgress: MusicAchievementProgress[] = [];

      for (const achievement of achievements) {
        const progress: MusicAchievementProgress = {
          userId,
          achievementId: achievement.id,
          platform: achievement.platform,
          category: achievement.category,
          currentValue: 0,
          targetValue: achievement.requirements.value,
          isEarned: false,
          lastUpdated: new Date()
        };
        userProgress.push(progress);
      }

      this.achievementProgress.set(userId, userProgress);
    } catch (error) {
      console.error('Error initializing user achievements:', error);
    }
  }

  async getUserAchievements(userId: string): Promise<MusicAchievementProgress[]> {
    return this.achievementProgress.get(userId) || [];
  }

  // 📊 PLATFORM STATS
  async updatePlatformStats(
    userId: string,
    platform: string,
    activityType: string,
    value: number
  ): Promise<void> {
    try {
      const userStats = this.platformStats.get(userId) || [];
      let platformStats = userStats.find(stats => stats.platform === platform);

      if (!platformStats) {
        platformStats = {
          platform,
          tracksPlayed: 0,
          playlistsCreated: 0,
          tracksLiked: 0,
          tracksUploaded: 0,
          followersGained: 0,
          listeningTime: 0,
          genresExplored: 0,
          artistsDiscovered: 0
        };
        userStats.push(platformStats);
      }

      // Update stats based on activity type
      switch (activityType) {
        case 'tracks_played':
        case 'spotify_songs_played':
        case 'soundcloud_tracks_played':
        case 'lastfm_tracks_scrobbled':
          platformStats.tracksPlayed += value;
          break;
        case 'playlists_created':
        case 'spotify_playlists_created':
          platformStats.playlistsCreated += value;
          break;
        case 'tracks_liked':
        case 'soundcloud_tracks_liked':
          platformStats.tracksLiked += value;
          break;
        case 'tracks_uploaded':
        case 'soundcloud_tracks_uploaded':
          platformStats.tracksUploaded += value;
          break;
        case 'followers_gained':
          platformStats.followersGained += value;
          break;
        case 'listening_time':
          platformStats.listeningTime += value;
          break;
        case 'genres_explored':
        case 'spotify_genres_explored':
          platformStats.genresExplored += value;
          break;
        case 'artists_discovered':
          platformStats.artistsDiscovered += value;
          break;
      }

      this.platformStats.set(userId, userStats);
    } catch (error) {
      console.error('Error updating platform stats:', error);
    }
  }

  async getPlatformStats(userId: string, platform?: string): Promise<MusicPlatformStats[]> {
    const userStats = this.platformStats.get(userId) || [];
    if (platform) {
      return userStats.filter(stats => stats.platform === platform);
    }
    return userStats;
  }

  // 🎁 REWARD SYSTEM
  private async awardMissionRewards(userId: string, missionId: string): Promise<void> {
    try {
      const missionData = await this.getMissionData(missionId);
      if (!missionData) return;

      // Award credits based on mission difficulty and base reward
      const creditsReward = missionData.baseReward;
      
      // In a real implementation, you would integrate with your credit system
      console.log(`Awarding ${creditsReward} credits for mission: ${missionData.title}`);
      
      // You could also award ED points, badges, etc.
      if (missionData.difficulty === 'hard') {
        console.log(`Bonus reward for hard mission: ${missionData.title}`);
      }
    } catch (error) {
      console.error('Error awarding mission rewards:', error);
    }
  }

  private async awardAchievementRewards(userId: string, achievementId: string): Promise<void> {
    try {
      const achievementData = await this.getAchievementData(achievementId);
      if (!achievementData) return;

      // Award credits based on achievement rewards
      for (const reward of achievementData.rewards) {
        if (reward.type === 'credits') {
          console.log(`Awarding ${reward.value} credits for achievement: ${achievementData.name}`);
        } else if (reward.type === 'ed_points') {
          console.log(`Awarding ${reward.value} ED points for achievement: ${achievementData.name}`);
        } else if (reward.type === 'badge') {
          console.log(`Awarding badge for achievement: ${achievementData.name}`);
        }
      }
    } catch (error) {
      console.error('Error awarding achievement rewards:', error);
    }
  }

  // 🔍 HELPER METHODS
  private async getMissionData(missionId: string): Promise<any> {
    const missions = await this.musicService.getMusicMissions('default');
    return missions.find(mission => mission.id === missionId);
  }

  private async getAchievementData(achievementId: string): Promise<any> {
    const achievements = await this.musicService.getMusicAchievements('default');
    return achievements.find(achievement => achievement.id === achievementId);
  }

  private matchesActivityType(requirementType: string, activityType: string): boolean {
    // Map activity types to requirement types
    const activityMapping: { [key: string]: string[] } = {
      'tracks_played': ['tracks_played', 'songs_played', 'tracks_scrobbled'],
      'playlists_created': ['playlists_created'],
      'tracks_liked': ['tracks_liked'],
      'tracks_uploaded': ['tracks_uploaded'],
      'platforms_connected': ['platforms_connected'],
      'genres_explored': ['genres_explored'],
      'new_tracks_discovered': ['new_tracks_discovered']
    };

    const mappedTypes = activityMapping[activityType] || [activityType];
    return mappedTypes.includes(requirementType);
  }

  // 📈 ANALYTICS
  async getUserMusicAnalytics(userId: string): Promise<{
    totalMissions: number;
    completedMissions: number;
    totalAchievements: number;
    earnedAchievements: number;
    platformsConnected: number;
    totalListeningTime: number;
    favoritePlatform: string;
    recentActivity: any[];
  }> {
    try {
      const missions = await this.getUserMissions(userId);
      const achievements = await this.getUserAchievements(userId);
      const platformStats = await this.getPlatformStats(userId);
      const connections = await this.musicService.getMusicConnections(userId);

      const completedMissions = missions.filter(mission => mission.isCompleted).length;
      const earnedAchievements = achievements.filter(achievement => achievement.isEarned).length;
      
      const totalListeningTime = platformStats.reduce((total, stats) => total + stats.listeningTime, 0);
      
      const favoritePlatform = platformStats.reduce((favorite, stats) => 
        stats.tracksPlayed > (platformStats.find(p => p.platform === favorite)?.tracksPlayed || 0) 
          ? stats.platform 
          : favorite, 
        platformStats[0]?.platform || 'none'
      );

      return {
        totalMissions: missions.length,
        completedMissions,
        totalAchievements: achievements.length,
        earnedAchievements,
        platformsConnected: connections.length,
        totalListeningTime,
        favoritePlatform,
        recentActivity: [] // Could be populated with recent activity data
      };
    } catch (error) {
      console.error('Error getting user music analytics:', error);
      return {
        totalMissions: 0,
        completedMissions: 0,
        totalAchievements: 0,
        earnedAchievements: 0,
        platformsConnected: 0,
        totalListeningTime: 0,
        favoritePlatform: 'none',
        recentActivity: []
      };
    }
  }

  // 🎵 MUSIC-SPECIFIC MISSIONS
  async checkSpotifyMissions(userId: string, activityData: any): Promise<void> {
    if (activityData.tracksPlayed) {
      await this.updateMissionProgress(userId, 'spotify', 'tracks_played', activityData.tracksPlayed);
    }
    if (activityData.playlistsCreated) {
      await this.updateMissionProgress(userId, 'spotify', 'playlists_created', activityData.playlistsCreated);
    }
    if (activityData.genresExplored) {
      await this.updateMissionProgress(userId, 'spotify', 'genres_explored', activityData.genresExplored);
    }
  }

  async checkSoundCloudMissions(userId: string, activityData: any): Promise<void> {
    if (activityData.tracksLiked) {
      await this.updateMissionProgress(userId, 'soundcloud', 'tracks_liked', activityData.tracksLiked);
    }
    if (activityData.tracksUploaded) {
      await this.updateMissionProgress(userId, 'soundcloud', 'tracks_uploaded', activityData.tracksUploaded);
    }
  }

  async checkLastfmMissions(userId: string, activityData: any): Promise<void> {
    if (activityData.tracksScrobbled) {
      await this.updateMissionProgress(userId, 'lastfm', 'tracks_scrobbled', activityData.tracksScrobbled);
    }
  }

  async checkCrossPlatformMissions(userId: string, activityData: any): Promise<void> {
    if (activityData.platformsConnected) {
      await this.updateMissionProgress(userId, 'cross-platform', 'platforms_connected', activityData.platformsConnected);
    }
    if (activityData.newTracksDiscovered) {
      await this.updateMissionProgress(userId, 'cross-platform', 'new_tracks_discovered', activityData.newTracksDiscovered);
    }
  }
}

export default MusicMissionsService;
