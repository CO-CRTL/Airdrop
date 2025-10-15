import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Quest {
  id: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  reward: number; // PY reward
  category: string;
  completedAt?: Date;
  isCompleted: boolean;
  expiresAt: Date;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlockedAt?: Date;
  isUnlocked: boolean;
  requirements: {
    type: string;
    value: number;
    current: number;
  }[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  creatorId: string;
  creatorName: string;
  tier: 1 | 2 | 3 | 4 | 5;
  category: string;
  lessons: Lesson[];
  finalTest: Test;
  edPoints: number;
  difficulty: 'Primary' | 'Secondary' | 'College' | 'Uni' | 'Uni+';
  createdAt: Date;
  isApproved: boolean;
  completionRate?: number;
}

export interface Lesson {
  id: string;
  title: string;
  content: string;
  questions: Question[];
  order: number;
}

export interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

export interface Test {
  id: string;
  title: string;
  questions: Question[];
  passingScore: number; // 70%
  timeLimit?: number; // in minutes
}

export interface CourseProgress {
  courseId: string;
  userId: string;
  currentLesson: number;
  completedLessons: number[];
  testScore?: number;
  testAttempts: number;
  completedAt?: Date;
  edPointsEarned: number;
  grade?: 'C' | 'B' | 'A' | 'A*';
}

export interface EducationRank {
  userId: string;
  currentRank: number;
  totalEdPoints: number;
  rankProgress: number; // Points needed for next rank
  nextRankPoints: number;
}

export interface EducationSettings {
  userId: string;
  enabledCategories: string[];
  parentalControls: {
    allowedCategories: string[];
    restrictedCategories: string[];
    timeLimits: {
      [category: string]: number; // minutes per day
    };
  };
}

export interface ClassInvitation {
  id: string;
  teacherId: string;
  teacherName: string;
  className: string;
  classDescription: string;
  maxStudents: number;
  currentStudents: number;
  category: string;
  createdAt: Date;
  expiresAt: Date;
  isAccepted: boolean;
}

class EducationService {
  private static instance: EducationService;
  private readonly STORAGE_KEY = 'education_data';
  private readonly QUESTS_KEY = 'daily_quests';
  private readonly ACHIEVEMENTS_KEY = 'achievements';
  private readonly COURSES_KEY = 'courses';
  private readonly PROGRESS_KEY = 'course_progress';
  private readonly RANK_KEY = 'education_rank';
  private readonly SETTINGS_KEY = 'education_settings';
  private readonly INVITATIONS_KEY = 'class_invitations';

  private constructor() {}

  public static getInstance(): EducationService {
    if (!EducationService.instance) {
      EducationService.instance = new EducationService();
    }
    return EducationService.instance;
  }

  /**
   * Generate daily quests for a user
   */
  public async generateDailyQuests(userId: string): Promise<Quest[]> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Check if quests already generated for today
      const existingQuests = await this.getDailyQuests(userId);
      const todayQuests = existingQuests.filter(quest => 
        quest.expiresAt.toDateString() === today.toDateString()
      );

      if (todayQuests.length > 0) {
        return todayQuests;
      }

      // Generate base 3 quests
      const quests: Quest[] = [
        {
          id: `quest_${userId}_${Date.now()}_1`,
          title: 'Daily Learning',
          description: 'Complete any educational content',
          difficulty: 'easy',
          reward: 0.1,
          category: 'general',
          isCompleted: false,
          expiresAt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
        },
        {
          id: `quest_${userId}_${Date.now()}_2`,
          title: 'Skill Builder',
          description: 'Complete a medium difficulty lesson',
          difficulty: 'medium',
          reward: 0.5,
          category: 'general',
          isCompleted: false,
          expiresAt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
        },
        {
          id: `quest_${userId}_${Date.now()}_3`,
          title: 'Master Challenge',
          description: 'Complete a hard difficulty test',
          difficulty: 'hard',
          reward: 1.0,
          category: 'general',
          isCompleted: false,
          expiresAt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
        },
      ];

      // Generate bonus quests based on Education Rank
      const rank = await this.getEducationRank(userId);
      const bonusQuests = Math.floor(rank.currentRank / 10);
      
      for (let i = 0; i < bonusQuests; i++) {
        const randomDifficulty = this.getRandomDifficulty();
        quests.push({
          id: `quest_${userId}_${Date.now()}_bonus_${i}`,
          title: `Bonus Quest ${i + 1}`,
          description: 'Complete additional educational content',
          difficulty: randomDifficulty,
          reward: randomDifficulty === 'easy' ? 0.1 : randomDifficulty === 'medium' ? 0.5 : 1.0,
          category: 'general',
          isCompleted: false,
          expiresAt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
        });
      }

      // Store quests
      const allQuests = [...existingQuests.filter(quest => 
        quest.expiresAt.toDateString() !== today.toDateString()
      ), ...quests];
      
      await AsyncStorage.setItem(`${this.QUESTS_KEY}_${userId}`, JSON.stringify(allQuests));
      return quests;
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
      const data = await AsyncStorage.getItem(`${this.QUESTS_KEY}_${userId}`);
      if (!data) return [];

      const quests: Quest[] = JSON.parse(data);
      return quests.map(quest => ({
        ...quest,
        expiresAt: new Date(quest.expiresAt),
        completedAt: quest.completedAt ? new Date(quest.completedAt) : undefined,
      }));
    } catch (error) {
      console.error('Error getting daily quests:', error);
      return [];
    }
  }

  /**
   * Complete a quest
   */
  public async completeQuest(userId: string, questId: string): Promise<boolean> {
    try {
      const quests = await this.getDailyQuests(userId);
      const questIndex = quests.findIndex(quest => quest.id === questId);
      
      if (questIndex === -1 || quests[questIndex].isCompleted) {
        return false;
      }

      quests[questIndex].isCompleted = true;
      quests[questIndex].completedAt = new Date();

      await AsyncStorage.setItem(`${this.QUESTS_KEY}_${userId}`, JSON.stringify(quests));
      return true;
    } catch (error) {
      console.error('Error completing quest:', error);
      return false;
    }
  }

  /**
   * Get random difficulty for bonus quests (40:40:20 Easy:Medium:Hard)
   */
  private getRandomDifficulty(): 'easy' | 'medium' | 'hard' {
    const random = Math.random();
    if (random < 0.4) return 'easy';
    if (random < 0.8) return 'medium';
    return 'hard';
  }

  /**
   * Get all achievements
   */
  public async getAchievements(userId: string): Promise<Achievement[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.ACHIEVEMENTS_KEY}_${userId}`);
      if (!data) {
        // Initialize default achievements
        return await this.initializeAchievements(userId);
      }

      const achievements: Achievement[] = JSON.parse(data);
      return achievements.map(achievement => ({
        ...achievement,
        unlockedAt: achievement.unlockedAt ? new Date(achievement.unlockedAt) : undefined,
      }));
    } catch (error) {
      console.error('Error getting achievements:', error);
      return [];
    }
  }

  /**
   * Initialize default achievements
   */
  private async initializeAchievements(userId: string): Promise<Achievement[]> {
    const achievements: Achievement[] = [
      {
        id: 'first_quest',
        title: 'First Steps',
        description: 'Complete your first quest',
        icon: '🏆',
        category: 'quests',
        rarity: 'common',
        isUnlocked: false,
        requirements: [{ type: 'quests_completed', value: 1, current: 0 }],
      },
      {
        id: 'quest_master',
        title: 'Quest Master',
        description: 'Complete 100 quests',
        icon: '👑',
        category: 'quests',
        rarity: 'legendary',
        isUnlocked: false,
        requirements: [{ type: 'quests_completed', value: 100, current: 0 }],
      },
      {
        id: 'course_completer',
        title: 'Course Completer',
        description: 'Complete your first course',
        icon: '📚',
        category: 'courses',
        rarity: 'common',
        isUnlocked: false,
        requirements: [{ type: 'courses_completed', value: 1, current: 0 }],
      },
      {
        id: 'ed_points_collector',
        title: 'ED Points Collector',
        description: 'Earn 1000 ED Points',
        icon: '💎',
        category: 'education',
        rarity: 'epic',
        isUnlocked: false,
        requirements: [{ type: 'ed_points', value: 1000, current: 0 }],
      },
    ];

    await AsyncStorage.setItem(`${this.ACHIEVEMENTS_KEY}_${userId}`, JSON.stringify(achievements));
    return achievements;
  }

  /**
   * Check and unlock achievements
   */
  public async checkAchievements(userId: string, type: string, value: number): Promise<Achievement[]> {
    try {
      const achievements = await this.getAchievements(userId);
      const unlockedAchievements: Achievement[] = [];

      for (const achievement of achievements) {
        if (achievement.isUnlocked) continue;

        let shouldUnlock = true;
        for (const requirement of achievement.requirements) {
          if (requirement.type === type) {
            requirement.current = Math.min(requirement.current + value, requirement.value);
          }
          if (requirement.current < requirement.value) {
            shouldUnlock = false;
          }
        }

        if (shouldUnlock) {
          achievement.isUnlocked = true;
          achievement.unlockedAt = new Date();
          unlockedAchievements.push(achievement);
        }
      }

      if (unlockedAchievements.length > 0) {
        await AsyncStorage.setItem(`${this.ACHIEVEMENTS_KEY}_${userId}`, JSON.stringify(achievements));
      }

      return unlockedAchievements;
    } catch (error) {
      console.error('Error checking achievements:', error);
      return [];
    }
  }

  /**
   * Get education rank for a user
   */
  public async getEducationRank(userId: string): Promise<EducationRank> {
    try {
      const data = await AsyncStorage.getItem(`${this.RANK_KEY}_${userId}`);
      if (!data) {
        return {
          userId,
          currentRank: 1,
          totalEdPoints: 0,
          rankProgress: 0,
          nextRankPoints: 100,
        };
      }

      const rank: EducationRank = JSON.parse(data);
      return rank;
    } catch (error) {
      console.error('Error getting education rank:', error);
      return {
        userId,
        currentRank: 1,
        totalEdPoints: 0,
        rankProgress: 0,
        nextRankPoints: 100,
      };
    }
  }

  /**
   * Add ED points and update rank
   */
  public async addEdPoints(userId: string, points: number): Promise<EducationRank> {
    try {
      const rank = await this.getEducationRank(userId);
      rank.totalEdPoints += points;

      // Calculate new rank
      const newRank = Math.floor(rank.totalEdPoints / 100) + 1;
      const rankProgress = rank.totalEdPoints % 100;
      const nextRankPoints = 100 - rankProgress;

      rank.currentRank = newRank;
      rank.rankProgress = rankProgress;
      rank.nextRankPoints = nextRankPoints;

      await AsyncStorage.setItem(`${this.RANK_KEY}_${userId}`, JSON.stringify(rank));
      return rank;
    } catch (error) {
      console.error('Error adding ED points:', error);
      return await this.getEducationRank(userId);
    }
  }

  /**
   * Get course progress for a user
   */
  public async getCourseProgress(userId: string, courseId: string): Promise<CourseProgress | null> {
    try {
      const data = await AsyncStorage.getItem(`${this.PROGRESS_KEY}_${userId}`);
      if (!data) return null;

      const progress: CourseProgress[] = JSON.parse(data);
      return progress.find(p => p.courseId === courseId) || null;
    } catch (error) {
      console.error('Error getting course progress:', error);
      return null;
    }
  }

  /**
   * Update course progress
   */
  public async updateCourseProgress(userId: string, progress: CourseProgress): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(`${this.PROGRESS_KEY}_${userId}`);
      const allProgress: CourseProgress[] = data ? JSON.parse(data) : [];

      const existingIndex = allProgress.findIndex(p => p.courseId === progress.courseId);
      if (existingIndex !== -1) {
        allProgress[existingIndex] = progress;
      } else {
        allProgress.push(progress);
      }

      await AsyncStorage.setItem(`${this.PROGRESS_KEY}_${userId}`, JSON.stringify(allProgress));
    } catch (error) {
      console.error('Error updating course progress:', error);
    }
  }

  /**
   * Calculate course grade based on test score
   */
  public calculateGrade(score: number): 'C' | 'B' | 'A' | 'A*' | null {
    if (score < 70) return null; // Fail
    if (score < 80) return 'C';
    if (score < 90) return 'B';
    if (score < 100) return 'A';
    return 'A*';
  }

  /**
   * Calculate ED points earned based on grade
   */
  public calculateEdPointsEarned(grade: 'C' | 'B' | 'A' | 'A*', tierPoints: number): number {
    switch (grade) {
      case 'C': return Math.floor(tierPoints * 0.7);
      case 'B': return Math.floor(tierPoints * 0.8);
      case 'A': return Math.floor(tierPoints * 0.9);
      case 'A*': return tierPoints;
      default: return 0;
    }
  }

  /**
   * Get education settings for a user
   */
  public async getEducationSettings(userId: string): Promise<EducationSettings> {
    try {
      const data = await AsyncStorage.getItem(`${this.SETTINGS_KEY}_${userId}`);
      if (!data) {
        return {
          userId,
          enabledCategories: [
            'Fitness', 'Coding', 'Speech', 'News', 'Creative', 'Religion & Philosophy',
            'Graphics design', 'Law', 'Maths', 'English', 'Chemistry', 'Physics',
            'Biology', 'Business', 'Art', 'Wood work', 'History', 'Music', 'Gaming',
            'Coins', 'Languages', 'AI'
          ],
          parentalControls: {
            allowedCategories: [],
            restrictedCategories: [],
            timeLimits: {},
          },
        };
      }

      const settings: EducationSettings = JSON.parse(data);
      return settings;
    } catch (error) {
      console.error('Error getting education settings:', error);
      return {
        userId,
        enabledCategories: [],
        parentalControls: {
          allowedCategories: [],
          restrictedCategories: [],
          timeLimits: {},
        },
      };
    }
  }

  /**
   * Update education settings
   */
  public async updateEducationSettings(userId: string, settings: EducationSettings): Promise<void> {
    try {
      await AsyncStorage.setItem(`${this.SETTINGS_KEY}_${userId}`, JSON.stringify(settings));
    } catch (error) {
      console.error('Error updating education settings:', error);
    }
  }

  /**
   * Get class invitations for a user
   */
  public async getClassInvitations(userId: string): Promise<ClassInvitation[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.INVITATIONS_KEY}_${userId}`);
      if (!data) return [];

      const invitations: ClassInvitation[] = JSON.parse(data);
      return invitations.map(invitation => ({
        ...invitation,
        createdAt: new Date(invitation.createdAt),
        expiresAt: new Date(invitation.expiresAt),
      }));
    } catch (error) {
      console.error('Error getting class invitations:', error);
      return [];
    }
  }

  /**
   * Accept a class invitation
   */
  public async acceptClassInvitation(userId: string, invitationId: string): Promise<boolean> {
    try {
      const invitations = await this.getClassInvitations(userId);
      const invitationIndex = invitations.findIndex(inv => inv.id === invitationId);
      
      if (invitationIndex === -1) return false;

      invitations[invitationIndex].isAccepted = true;
      await AsyncStorage.setItem(`${this.INVITATIONS_KEY}_${userId}`, JSON.stringify(invitations));
      return true;
    } catch (error) {
      console.error('Error accepting class invitation:', error);
      return false;
    }
  }
}

export default EducationService;
