/**
 * Unity Gaming Integration Service
 * Handles Unity game development, asset store, and community features
 */

export interface UnityGamingProfile {
  userId: string;
  unityId: string;
  username: string;
  displayName: string;
  profileImageUrl: string;
  isDeveloper: boolean;
  isProUser: boolean;
  isAssetStorePublisher: boolean;
  developmentStats: {
    totalProjects: number;
    totalAssetsCreated: number;
    totalDownloads: number;
    totalRevenue: number;
    hoursSpent: number;
    tutorialsCompleted: number;
    communityPosts: number;
    assetsPurchased: number;
  };
  connectedPlatforms: string[];
  lastActivity: Date;
}

export interface UnityProject {
  id: string;
  name: string;
  description: string;
  thumbnailUrl: string;
  unityVersion: string;
  platform: 'PC' | 'Mobile' | 'Web' | 'Console';
  category: 'Game' | 'Tool' | 'Template' | 'Demo';
  isPublic: boolean;
  createdAt: Date;
  lastModified: Date;
  downloadCount: number;
  rating: number;
  tags: string[];
}

export interface UnityAsset {
  id: string;
  name: string;
  description: string;
  thumbnailUrl: string;
  category: '3D Models' | 'Textures' | 'Audio' | 'Scripts' | 'Templates' | 'Tools';
  price: number;
  isFree: boolean;
  rating: number;
  downloadCount: number;
  publisher: string;
  unityVersion: string;
  createdAt: Date;
  tags: string[];
}

export interface UnityGamingAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  category: 'development' | 'community' | 'learning' | 'publishing';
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

export interface UnityGamingMission {
  id: string;
  title: string;
  description: string;
  category: 'development' | 'learning' | 'community' | 'publishing';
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

class UnityGamingService {
  private static instance: UnityGamingService;
  private unityProfiles: Map<string, UnityGamingProfile> = new Map();
  private unityProjects: Map<string, UnityProject[]> = new Map();
  private unityAssets: Map<string, UnityAsset[]> = new Map();
  private unityAchievements: Map<string, UnityGamingAchievement[]> = new Map();
  private unityMissions: Map<string, UnityGamingMission[]> = new Map();
  private unityActivities: Map<string, any[]> = new Map();

  private constructor() {
    this.initializeUnityAchievements();
    this.initializeUnityMissions();
  }

  public static getInstance(): UnityGamingService {
    if (!UnityGamingService.instance) {
      UnityGamingService.instance = new UnityGamingService();
    }
    return UnityGamingService.instance;
  }

  /**
   * Initialize Unity Gaming achievements
   */
  private initializeUnityAchievements(): void {
    const achievements: UnityGamingAchievement[] = [
      // DEVELOPMENT ACHIEVEMENTS
      {
        id: 'unity_newbie',
        name: 'Unity Newbie',
        description: 'Create your first Unity project',
        icon: '🎮',
        rarity: 'common',
        category: 'development',
        requirements: {
          type: 'unity_projects_created',
          value: 1,
          description: 'Create 1 Unity project'
        },
        isEarned: false,
        reward: { trophies: 1 }
      },
      {
        id: 'unity_developer',
        name: 'Unity Developer',
        description: 'Create 10 Unity projects',
        icon: '👨‍💻',
        rarity: 'rare',
        category: 'development',
        requirements: {
          type: 'unity_projects_created',
          value: 10,
          description: 'Create 10 Unity projects'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Unity Developer' }
      },
      {
        id: 'unity_master',
        name: 'Unity Master',
        description: 'Create 50 Unity projects',
        icon: '🏆',
        rarity: 'epic',
        category: 'development',
        requirements: {
          type: 'unity_projects_created',
          value: 50,
          description: 'Create 50 Unity projects'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Unity Master', exclusiveAccess: ['premium_tools'] }
      },

      // LEARNING ACHIEVEMENTS
      {
        id: 'tutorial_learner',
        name: 'Tutorial Learner',
        description: 'Complete 5 Unity tutorials',
        icon: '📚',
        rarity: 'common',
        category: 'learning',
        requirements: {
          type: 'unity_tutorials_completed',
          value: 5,
          description: 'Complete 5 tutorials'
        },
        isEarned: false,
        reward: { trophies: 2 }
      },
      {
        id: 'tutorial_master',
        name: 'Tutorial Master',
        description: 'Complete 25 Unity tutorials',
        icon: '🎓',
        rarity: 'rare',
        category: 'learning',
        requirements: {
          type: 'unity_tutorials_completed',
          value: 25,
          description: 'Complete 25 tutorials'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Tutorial Master' }
      },

      // COMMUNITY ACHIEVEMENTS
      {
        id: 'community_contributor',
        name: 'Community Contributor',
        description: 'Make 10 community posts',
        icon: '💬',
        rarity: 'rare',
        category: 'community',
        requirements: {
          type: 'unity_community_posts',
          value: 10,
          description: 'Make 10 community posts'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Community Contributor' }
      },
      {
        id: 'community_leader',
        name: 'Community Leader',
        description: 'Make 100 community posts',
        icon: '👑',
        rarity: 'epic',
        category: 'community',
        requirements: {
          type: 'unity_community_posts',
          value: 100,
          description: 'Make 100 community posts'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Community Leader', exclusiveAccess: ['community_tools'] }
      },

      // PUBLISHING ACHIEVEMENTS
      {
        id: 'asset_creator',
        name: 'Asset Creator',
        description: 'Publish your first Unity asset',
        icon: '📦',
        rarity: 'rare',
        category: 'publishing',
        requirements: {
          type: 'unity_assets_published',
          value: 1,
          description: 'Publish 1 asset'
        },
        isEarned: false,
        reward: { trophies: 5, specialTitle: 'Asset Creator' }
      },
      {
        id: 'asset_publisher',
        name: 'Asset Publisher',
        description: 'Publish 10 Unity assets',
        icon: '🏪',
        rarity: 'epic',
        category: 'publishing',
        requirements: {
          type: 'unity_assets_published',
          value: 10,
          description: 'Publish 10 assets'
        },
        isEarned: false,
        reward: { trophies: 10, specialTitle: 'Asset Publisher', exclusiveAccess: ['publishing_tools'] }
      },
      {
        id: 'revenue_generator',
        name: 'Revenue Generator',
        description: 'Earn $1000 from Unity assets',
        icon: '💰',
        rarity: 'legendary',
        category: 'publishing',
        requirements: {
          type: 'unity_revenue_earned',
          value: 1000,
          description: 'Earn $1000 from assets'
        },
        isEarned: false,
        reward: { trophies: 15, specialTitle: 'Revenue Generator', exclusiveAccess: ['revenue_tools'] }
      }
    ];

    this.unityAchievements.set('default', achievements);
  }

  /**
   * Initialize Unity Gaming missions
   */
  private initializeUnityMissions(): void {
    const missions: UnityGamingMission[] = [
      // DEVELOPMENT MISSIONS
      {
        id: 'unity_first_project',
        title: 'First Project',
        description: 'Create your first Unity project',
        category: 'development',
        difficulty: 'easy',
        baseReward: 2,
        requirements: [{ type: 'unity_projects_created', value: 1, description: 'Create 1 project' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 0
      },
      {
        id: 'unity_project_series',
        title: 'Project Series',
        description: 'Create 5 Unity projects',
        category: 'development',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'unity_projects_created', value: 5, description: 'Create 5 projects' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },
      {
        id: 'unity_project_master',
        title: 'Project Master',
        description: 'Create 25 Unity projects',
        category: 'development',
        difficulty: 'hard',
        baseReward: 15,
        requirements: [{ type: 'unity_projects_created', value: 25, description: 'Create 25 projects' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      },

      // LEARNING MISSIONS
      {
        id: 'tutorial_beginner',
        title: 'Tutorial Beginner',
        description: 'Complete 3 Unity tutorials',
        category: 'learning',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'unity_tutorials_completed', value: 3, description: 'Complete 3 tutorials' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'tutorial_enthusiast',
        title: 'Tutorial Enthusiast',
        description: 'Complete 15 Unity tutorials',
        category: 'learning',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'unity_tutorials_completed', value: 15, description: 'Complete 15 tutorials' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },

      // COMMUNITY MISSIONS
      {
        id: 'community_participant',
        title: 'Community Participant',
        description: 'Make 5 community posts',
        category: 'community',
        difficulty: 'easy',
        baseReward: 3,
        requirements: [{ type: 'unity_community_posts', value: 5, description: 'Make 5 posts' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'community_contributor',
        title: 'Community Contributor',
        description: 'Make 25 community posts',
        category: 'community',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'unity_community_posts', value: 25, description: 'Make 25 posts' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },

      // PUBLISHING MISSIONS
      {
        id: 'asset_publisher',
        title: 'Asset Publisher',
        description: 'Publish your first Unity asset',
        category: 'publishing',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'unity_assets_published', value: 1, description: 'Publish 1 asset' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 0
      },
      {
        id: 'asset_entrepreneur',
        title: 'Asset Entrepreneur',
        description: 'Publish 5 Unity assets',
        category: 'publishing',
        difficulty: 'hard',
        baseReward: 15,
        requirements: [{ type: 'unity_assets_published', value: 5, description: 'Publish 5 assets' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      },
      {
        id: 'revenue_earner',
        title: 'Revenue Earner',
        description: 'Earn $100 from Unity assets',
        category: 'publishing',
        difficulty: 'hard',
        baseReward: 15,
        requirements: [{ type: 'unity_revenue_earned', value: 100, description: 'Earn $100 from assets' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      }
    ];

    this.unityMissions.set('default', missions);
  }

  /**
   * Create or update Unity Gaming profile
   */
  public async createUnityGamingProfile(
    userId: string,
    unityData: {
      unityId: string;
      username: string;
      displayName: string;
      profileImageUrl: string;
      isDeveloper: boolean;
      isProUser: boolean;
      isAssetStorePublisher: boolean;
    }
  ): Promise<{ success: boolean; profile?: UnityGamingProfile; error?: string }> {
    try {
      const profile: UnityGamingProfile = {
        userId,
        unityId: unityData.unityId,
        username: unityData.username,
        displayName: unityData.displayName,
        profileImageUrl: unityData.profileImageUrl,
        isDeveloper: unityData.isDeveloper,
        isProUser: unityData.isProUser,
        isAssetStorePublisher: unityData.isAssetStorePublisher,
        developmentStats: {
          totalProjects: 0,
          totalAssetsCreated: 0,
          totalDownloads: 0,
          totalRevenue: 0,
          hoursSpent: 0,
          tutorialsCompleted: 0,
          communityPosts: 0,
          assetsPurchased: 0
        },
        connectedPlatforms: ['unity'],
        lastActivity: new Date()
      };

      this.unityProfiles.set(userId, profile);
      this.unityActivities.set(userId, []);

      return { success: true, profile };
    } catch (error) {
      console.error('Error creating Unity Gaming profile:', error);
      return { success: false, error: 'Failed to create Unity Gaming profile' };
    }
  }

  /**
   * Get Unity Gaming profile
   */
  public getUnityGamingProfile(userId: string): UnityGamingProfile | null {
    return this.unityProfiles.get(userId) || null;
  }

  /**
   * Record Unity Gaming activity
   */
  public async recordUnityGamingActivity(
    userId: string,
    activity: {
      type: 'project_created' | 'tutorial_completed' | 'community_post' | 'asset_published' | 'asset_purchased' | 'revenue_earned';
      value: number;
      metadata?: any;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const profile = this.unityProfiles.get(userId);
      if (!profile) {
        return { success: false, error: 'Unity Gaming profile not found' };
      }

      // Update stats based on activity type
      switch (activity.type) {
        case 'project_created':
          profile.developmentStats.totalProjects += activity.value;
          break;
        case 'tutorial_completed':
          profile.developmentStats.tutorialsCompleted += activity.value;
          break;
        case 'community_post':
          profile.developmentStats.communityPosts += activity.value;
          break;
        case 'asset_published':
          profile.developmentStats.totalAssetsCreated += activity.value;
          break;
        case 'asset_purchased':
          profile.developmentStats.assetsPurchased += activity.value;
          break;
        case 'revenue_earned':
          profile.developmentStats.totalRevenue += activity.value;
          break;
      }

      profile.lastActivity = new Date();
      this.unityProfiles.set(userId, profile);

      // Check for achievements
      await this.checkUnityGamingAchievements(userId);

      return { success: true };
    } catch (error) {
      console.error('Error recording Unity Gaming activity:', error);
      return { success: false, error: 'Failed to record activity' };
    }
  }

  /**
   * Check and award Unity Gaming achievements
   */
  private async checkUnityGamingAchievements(userId: string): Promise<void> {
    const profile = this.unityProfiles.get(userId);
    if (!profile) return;

    const achievements = this.unityAchievements.get('default') || [];
    
    for (const achievement of achievements) {
      if (achievement.isEarned) continue;

      const requirement = achievement.requirements;
      let progress = 0;

      switch (requirement.type) {
        case 'unity_projects_created':
          progress = profile.developmentStats.totalProjects;
          break;
        case 'unity_tutorials_completed':
          progress = profile.developmentStats.tutorialsCompleted;
          break;
        case 'unity_community_posts':
          progress = profile.developmentStats.communityPosts;
          break;
        case 'unity_assets_published':
          progress = profile.developmentStats.totalAssetsCreated;
          break;
        case 'unity_revenue_earned':
          progress = profile.developmentStats.totalRevenue;
          break;
      }

      if (progress >= requirement.value) {
        achievement.isEarned = true;
        achievement.earnedAt = new Date();
        console.log(`Unity Achievement unlocked: ${achievement.name}`);
      }
    }
  }

  /**
   * Get Unity Gaming achievements
   */
  public getUnityGamingAchievements(): UnityGamingAchievement[] {
    return this.unityAchievements.get('default') || [];
  }

  /**
   * Get Unity Gaming missions
   */
  public getUnityGamingMissions(): UnityGamingMission[] {
    return this.unityMissions.get('default') || [];
  }

  /**
   * Get Unity Gaming leaderboard
   */
  public getUnityGamingLeaderboard(metric: keyof UnityGamingProfile['developmentStats']): UnityGamingProfile[] {
    const profiles = Array.from(this.unityProfiles.values());
    return profiles
      .sort((a, b) => b.developmentStats[metric] - a.developmentStats[metric])
      .slice(0, 10);
  }

  /**
   * Get popular Unity assets
   */
  public getPopularUnityAssets(): UnityAsset[] {
    return Array.from(this.unityAssets.values())
      .flat()
      .sort((a, b) => b.downloadCount - a.downloadCount)
      .slice(0, 20);
  }

  /**
   * Get Unity Gaming categories
   */
  public getUnityGamingCategories(): Array<{
    id: string;
    name: string;
    icon: string;
    assetCount: number;
    totalDownloads: number;
  }> {
    return [
      {
        id: '3d_models',
        name: '3D Models',
        icon: '🎨',
        assetCount: 50000,
        totalDownloads: 10000000
      },
      {
        id: 'textures',
        name: 'Textures',
        icon: '🖼️',
        assetCount: 75000,
        totalDownloads: 15000000
      },
      {
        id: 'audio',
        name: 'Audio',
        icon: '🎵',
        assetCount: 25000,
        totalDownloads: 5000000
      },
      {
        id: 'scripts',
        name: 'Scripts',
        icon: '📝',
        assetCount: 40000,
        totalDownloads: 8000000
      },
      {
        id: 'templates',
        name: 'Templates',
        icon: '📋',
        assetCount: 15000,
        totalDownloads: 3000000
      },
      {
        id: 'tools',
        name: 'Tools',
        icon: '🔧',
        assetCount: 10000,
        totalDownloads: 2000000
      }
    ];
  }
}

export default UnityGamingService;
