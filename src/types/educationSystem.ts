export type MissionDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Hero';
export type AchievementRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythical';

export type EducationalPlatform = 
  | 'udemy' | 'coursera' | 'khan' | 'edx' | 'skillshare' | 'masterclass' 
  | 'codecademy' | 'pluralsight' | 'duolingo' | 'mit-ocw' | 'stanford-online' | 'harvard-online'
  | 'spotify' | 'amazon-music' | 'pandora' | 'tidal' | 'deezer' | 'bandcamp' | 'soundcloud' 
  | 'mixcloud' | 'audiomack' | 'reverbnation' | 'vimeo' | 'anchor' | 'podbean' | 'buzzsprout'
  | 'lastfm' | 'discogs' | 'rateyourmusic'
  | 'notion' | 'olympus' | 'linux-foundation';

export interface EducationalMission {
  id: string;
  title: string;
  description: string;
  difficulty: MissionDifficulty;
  category: string;
  platform: EducationalPlatform;
  requirements: MissionRequirement[];
  rewards: MissionReward[];
  timeLimit?: number; // in hours
  isActive: boolean;
  expiresAt?: Date;
  completedAt?: Date;
  progress: number; // 0-100
}

export interface MissionRequirement {
  type: 'course_completion' | 'skill_mastery' | 'streak_days' | 'certificate_earned' | 'cross_platform_progress';
  platform?: EducationalPlatform;
  value: number;
  current: number;
  description: string;
}

export interface MissionReward {
  type: 'trophy' | 'achievement' | 'badge' | 'unlock';
  value: number;
  itemId?: string;
  description: string;
}

export interface EducationalAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  category: string;
  platform?: EducationalPlatform;
  requirements: AchievementRequirement[];
  rewards: AchievementReward[];
  isUnlocked: boolean;
  unlockedAt?: Date;
  progress: number; // 0-100
}

export interface AchievementRequirement {
  type: 'missions_completed' | 'courses_completed' | 'platforms_connected' | 'streak_days' | 'certificates_earned' | 'cross_platform_mastery';
  platform?: EducationalPlatform;
  value: number;
  current: number;
  description: string;
}

export interface AchievementReward {
  type: 'trophy' | 'title' | 'badge' | 'unlock' | 'special_access';
  value: number;
  itemId?: string;
  description: string;
}

// Enhanced course progress tracking across platforms
export interface CrossPlatformProgress {
  userId: string;
  totalCoursesCompleted: number;
  totalTrophiesEarned: number;
  platformProgress: {
    [key in EducationalPlatform]?: {
      coursesCompleted: number;
      trophiesEarned: number;
      certificatesEarned: number;
      lastActivity: Date;
    };
  };
  crossPlatformAchievements: string[];
  learningStreak: number;
  lastActivity: Date;
}

// Enhanced trophy system
export interface TrophySystem {
  userId: string;
  totalTrophies: number;
  trophyTiers: {
    [key in EducationalPlatform]?: {
      masteryLevel: number; // 1-5
      coursesCompleted: number;
      certificatesEarned: number;
      trophiesEarned: number;
    };
  };
  specialTitles: string[];
  unlockedPrivileges: string[];
}

// Mission completion tracking
export interface MissionCompletion {
  missionId: string;
  userId: string;
  completedAt: Date;
  trophiesAwarded: number;
  platform: EducationalPlatform;
  difficulty: MissionDifficulty;
}

// Achievement unlock tracking
export interface AchievementUnlock {
  achievementId: string;
  userId: string;
  unlockedAt: Date;
  trophiesAwarded: number;
  rarity: AchievementRarity;
  rewards: AchievementReward[];
}