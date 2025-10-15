import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  EducationTier, 
  EducationCategory, 
  Course, 
  CourseProgress, 
  TeacherProfile, 
  ClassInvitation,
  EducationRank,
  ContentPreferences,
  AITutorSession,
  CourseCreationRequest,
  CourseAnalytics
} from '../types/educationSystem';
import PySystemService from './PySystemService';

class EducationSystemService {
  private static instance: EducationSystemService;
  private readonly EDUCATION_TIERS_KEY = 'education_tiers';
  private readonly EDUCATION_CATEGORIES_KEY = 'education_categories';
  private readonly COURSES_KEY = 'courses';
  private readonly COURSE_PROGRESS_KEY = 'course_progress';
  private readonly TEACHER_PROFILES_KEY = 'teacher_profiles';
  private readonly CLASS_INVITATIONS_KEY = 'class_invitations';
  private readonly EDUCATION_RANKS_KEY = 'education_ranks';
  private readonly CONTENT_PREFERENCES_KEY = 'content_preferences';
  private readonly AI_TUTOR_SESSIONS_KEY = 'ai_tutor_sessions';

  public static getInstance(): EducationSystemService {
    if (!EducationSystemService.instance) {
      EducationSystemService.instance = new EducationSystemService();
    }
    return EducationSystemService.instance;
  }

  /**
   * Get education tiers
   */
  public getEducationTiers(): EducationTier[] {
    return [
      {
        id: 'I',
        name: 'Tier I',
        description: 'Primary level education',
        ageRestriction: 'any',
        edPoints: 100,
        difficulty: 'Primary',
      },
      {
        id: 'II',
        name: 'Tier II',
        description: 'Secondary level education',
        ageRestriction: 'any',
        edPoints: 200,
        difficulty: 'Secondary',
      },
      {
        id: 'III',
        name: 'Tier III',
        description: 'College level education',
        ageRestriction: 'any',
        edPoints: 300,
        difficulty: 'College',
      },
      {
        id: 'IV',
        name: 'Tier IV',
        description: 'University level education',
        ageRestriction: 'any',
        edPoints: 400,
        difficulty: 'Uni',
      },
      {
        id: 'V',
        name: 'Tier V',
        description: 'Advanced university level',
        ageRestriction: 'any',
        edPoints: 500,
        difficulty: 'Uni+',
      },
    ];
  }

  /**
   * Get education categories
   */
  public getEducationCategories(): EducationCategory[] {
    return [
      { id: 'fitness', name: 'Fitness', description: 'Physical fitness and health', icon: '💪', isActive: true, parentalControl: false },
      { id: 'coding', name: 'Coding', description: 'Programming and software development', icon: '💻', isActive: true, parentalControl: false },
      { id: 'speech', name: 'Speech', description: 'Public speaking and communication', icon: '🎤', isActive: true, parentalControl: false },
      { id: 'news', name: 'News', description: 'Current events and journalism', icon: '📰', isActive: true, parentalControl: true },
      { id: 'creative', name: 'Creative', description: 'Creative arts and design', icon: '🎨', isActive: true, parentalControl: false },
      { id: 'religion_philosophy', name: 'Religion & Philosophy', description: 'Religious studies and philosophy', icon: '🕊️', isActive: true, parentalControl: true },
      { id: 'graphics_design', name: 'Graphics Design', description: 'Visual design and graphics', icon: '🎨', isActive: true, parentalControl: false },
      { id: 'law', name: 'Law', description: 'Legal studies and jurisprudence', icon: '⚖️', isActive: true, parentalControl: true },
      { id: 'maths', name: 'Maths', description: 'Mathematics and statistics', icon: '📐', isActive: true, parentalControl: false },
      { id: 'english', name: 'English', description: 'English language and literature', icon: '📚', isActive: true, parentalControl: false },
      { id: 'chemistry', name: 'Chemistry', description: 'Chemical sciences', icon: '🧪', isActive: true, parentalControl: false },
      { id: 'physics', name: 'Physics', description: 'Physical sciences', icon: '⚛️', isActive: true, parentalControl: false },
      { id: 'biology', name: 'Biology', description: 'Life sciences', icon: '🧬', isActive: true, parentalControl: false },
      { id: 'business', name: 'Business', description: 'Business studies and management', icon: '💼', isActive: true, parentalControl: false },
      { id: 'art', name: 'Art', description: 'Visual arts and fine arts', icon: '🖼️', isActive: true, parentalControl: false },
      { id: 'wood_work', name: 'Wood Work', description: 'Carpentry and woodworking', icon: '🔨', isActive: true, parentalControl: true },
      { id: 'history', name: 'History', description: 'Historical studies', icon: '📜', isActive: true, parentalControl: false },
      { id: 'music', name: 'Music', description: 'Music theory and performance', icon: '🎵', isActive: true, parentalControl: false },
      { id: 'gaming', name: 'Gaming', description: 'Game development and design', icon: '🎮', isActive: true, parentalControl: true },
      { id: 'coins', name: 'Coins', description: 'Cryptocurrency and blockchain', icon: '🪙', isActive: true, parentalControl: false },
      { id: 'languages', name: 'Languages', description: 'Foreign language learning', icon: '🗣️', isActive: true, parentalControl: false },
      { id: 'ai', name: 'AI', description: 'Artificial intelligence and machine learning', icon: '🤖', isActive: true, parentalControl: false },
    ];
  }

  /**
   * Get sport categories
   */
  public getSportCategories(): EducationCategory[] {
    return [
      { id: 'football', name: 'Football', description: 'Association football', icon: '⚽', isActive: true, parentalControl: false },
      { id: 'netball', name: 'Netball', description: 'Netball sport', icon: '🏐', isActive: true, parentalControl: false },
      { id: 'basketball', name: 'Basketball', description: 'Basketball sport', icon: '🏀', isActive: true, parentalControl: false },
      { id: 'tennis', name: 'Tennis', description: 'Tennis sport', icon: '🎾', isActive: true, parentalControl: false },
      { id: 'swimming', name: 'Swimming', description: 'Swimming and water sports', icon: '🏊', isActive: true, parentalControl: false },
      { id: 'athletics', name: 'Athletics', description: 'Track and field athletics', icon: '🏃', isActive: true, parentalControl: false },
    ];
  }

  /**
   * Get entertainment categories
   */
  public getEntertainmentCategories(): EducationCategory[] {
    return [
      { id: 'horror', name: 'Horror', description: 'Horror entertainment', icon: '👻', isActive: true, parentalControl: true },
      { id: 'comedy', name: 'Comedy', description: 'Comedy entertainment', icon: '😂', isActive: true, parentalControl: false },
      { id: 'action', name: 'Action', description: 'Action entertainment', icon: '💥', isActive: true, parentalControl: true },
      { id: 'drama', name: 'Drama', description: 'Drama entertainment', icon: '🎭', isActive: true, parentalControl: false },
      { id: 'romance', name: 'Romance', description: 'Romance entertainment', icon: '💕', isActive: true, parentalControl: true },
      { id: 'sci_fi', name: 'Sci-Fi', description: 'Science fiction entertainment', icon: '🚀', isActive: true, parentalControl: false },
    ];
  }

  /**
   * Create a course
   */
  public async createCourse(request: CourseCreationRequest, teacherId: string): Promise<{ success: boolean; courseId?: string; error?: string }> {
    try {
      // AI content scanning (simulated)
      const aiScanResults = await this.scanCourseContent(request);
      
      if (aiScanResults.hasInappropriateContent) {
        return { success: false, error: 'Course contains inappropriate content and cannot be uploaded' };
      }

      if (!aiScanResults.isRelevant) {
        return { success: false, error: 'Course content is not relevant to the selected category' };
      }

      const courseId = `course_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const tiers = this.getEducationTiers();
      const tier = tiers.find(t => t.id === request.tier);

      const course: Course = {
        id: courseId,
        teacherId,
        title: request.title,
        description: request.description,
        category: request.category,
        tier: request.tier,
        format: request.format,
        content: request.content,
        lessons: request.lessons.map((lesson, index) => ({
          ...lesson,
          id: `lesson_${courseId}_${index}`,
          courseId,
        })),
        testQuestions: request.testQuestions.map((question, index) => ({
          ...question,
          id: `question_${courseId}_${index}`,
          lessonId: '', // Will be assigned to specific lessons
        })),
        duration: request.lessons.reduce((sum, lesson) => sum + lesson.duration, 0),
        edPoints: tier?.edPoints || 100,
        passRate: 70, // 70% pass rate required
        isActive: true,
        isApproved: false,
        approvalStatus: 'pending',
        aiScanResults,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Save course
      const existingCourses = await this.getCourses();
      const updatedCourses = [...existingCourses, course];
      await AsyncStorage.setItem(this.COURSES_KEY, JSON.stringify(updatedCourses));

      return { success: true, courseId };
    } catch (error) {
      console.error('Error creating course:', error);
      return { success: false, error: 'Failed to create course' };
    }
  }

  /**
   * AI content scanning (simulated)
   */
  private async scanCourseContent(request: CourseCreationRequest): Promise<Course['aiScanResults']> {
    // In production, this would use actual AI content scanning
    // For now, simulating the scanning process
    
    const inappropriateKeywords = ['inappropriate', 'explicit', 'violence', 'hate'];
    const hasInappropriateContent = inappropriateKeywords.some(keyword => 
      request.title.toLowerCase().includes(keyword) ||
      request.description.toLowerCase().includes(keyword) ||
      request.content.toLowerCase().includes(keyword)
    );

    const relevantKeywords = this.getEducationCategories()
      .find(cat => cat.id === request.category)?.name.toLowerCase() || '';
    
    const isRelevant = request.title.toLowerCase().includes(relevantKeywords) ||
                     request.description.toLowerCase().includes(relevantKeywords);

    return {
      isRelevant,
      hasInappropriateContent,
      scanScore: isRelevant && !hasInappropriateContent ? 0.95 : 0.3,
      flaggedContent: hasInappropriateContent ? ['Content flagged for review'] : [],
    };
  }

  /**
   * Get all courses
   */
  public async getCourses(): Promise<Course[]> {
    try {
      const data = await AsyncStorage.getItem(this.COURSES_KEY);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting courses:', error);
      return [];
    }
  }

  /**
   * Get courses by teacher
   */
  public async getCoursesByTeacher(teacherId: string): Promise<Course[]> {
    try {
      const courses = await this.getCourses();
      return courses.filter(course => course.teacherId === teacherId);
    } catch (error) {
      console.error('Error getting courses by teacher:', error);
      return [];
    }
  }

  /**
   * Get course by ID
   */
  public async getCourse(courseId: string): Promise<Course | null> {
    try {
      const courses = await this.getCourses();
      return courses.find(course => course.id === courseId) || null;
    } catch (error) {
      console.error('Error getting course:', error);
      return null;
    }
  }

  /**
   * Enroll in a course
   */
  public async enrollInCourse(userId: string, courseId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const course = await this.getCourse(courseId);
      if (!course) {
        return { success: false, error: 'Course not found' };
      }

      if (!course.isActive || !course.isApproved) {
        return { success: false, error: 'Course is not available' };
      }

      const progressId = `progress_${userId}_${courseId}`;
      const existingProgress = await this.getCourseProgress(userId, courseId);
      
      if (existingProgress) {
        return { success: false, error: 'Already enrolled in this course' };
      }

      const progress: CourseProgress = {
        id: progressId,
        userId,
        courseId,
        currentLesson: 0,
        completedLessons: [],
        edPointsEarned: 0,
        isCompleted: false,
        startedAt: new Date(),
        lastAccessedAt: new Date(),
      };

      // Save progress
      const existingProgresses = await this.getCourseProgresses(userId);
      const updatedProgresses = [...existingProgresses, progress];
      await AsyncStorage.setItem(
        `${this.COURSE_PROGRESS_KEY}_${userId}`,
        JSON.stringify(updatedProgresses)
      );

      return { success: true };
    } catch (error) {
      console.error('Error enrolling in course:', error);
      return { success: false, error: 'Failed to enroll in course' };
    }
  }

  /**
   * Get course progress
   */
  public async getCourseProgress(userId: string, courseId: string): Promise<CourseProgress | null> {
    try {
      const progresses = await this.getCourseProgresses(userId);
      return progresses.find(progress => progress.courseId === courseId) || null;
    } catch (error) {
      console.error('Error getting course progress:', error);
      return null;
    }
  }

  /**
   * Get all course progresses for a user
   */
  public async getCourseProgresses(userId: string): Promise<CourseProgress[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.COURSE_PROGRESS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting course progresses:', error);
      return [];
    }
  }

  /**
   * Complete a lesson
   */
  public async completeLesson(userId: string, courseId: string, lessonId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const progress = await this.getCourseProgress(userId, courseId);
      if (!progress) {
        return { success: false, error: 'Course progress not found' };
      }

      if (progress.completedLessons.includes(lessonId)) {
        return { success: false, error: 'Lesson already completed' };
      }

      // Update progress
      progress.completedLessons.push(lessonId);
      progress.currentLesson = Math.max(progress.currentLesson, progress.completedLessons.length);
      progress.lastAccessedAt = new Date();

      // Save updated progress
      const progresses = await this.getCourseProgresses(userId);
      const updatedProgresses = progresses.map(p => 
        p.id === progress.id ? progress : p
      );
      await AsyncStorage.setItem(
        `${this.COURSE_PROGRESS_KEY}_${userId}`,
        JSON.stringify(updatedProgresses)
      );

      return { success: true };
    } catch (error) {
      console.error('Error completing lesson:', error);
      return { success: false, error: 'Failed to complete lesson' };
    }
  }

  /**
   * Complete course test
   */
  public async completeCourseTest(
    userId: string, 
    courseId: string, 
    answers: { questionId: string; answer: number }[]
  ): Promise<{ success: boolean; score?: number; grade?: string; edPoints?: number; error?: string }> {
    try {
      const course = await this.getCourse(courseId);
      const progress = await this.getCourseProgress(userId, courseId);
      
      if (!course || !progress) {
        return { success: false, error: 'Course or progress not found' };
      }

      // Calculate score
      let correctAnswers = 0;
      const totalQuestions = course.testQuestions.length;
      
      for (const answer of answers) {
        const question = course.testQuestions.find(q => q.id === answer.questionId);
        if (question && question.correctAnswer === answer.answer) {
          correctAnswers++;
        }
      }

      const score = (correctAnswers / totalQuestions) * 100;
      
      // Determine grade
      let grade: 'C' | 'B' | 'A' | 'A*' | undefined;
      if (score >= 100) grade = 'A*';
      else if (score >= 90) grade = 'A';
      else if (score >= 80) grade = 'B';
      else if (score >= 70) grade = 'C';

      if (!grade) {
        return { success: false, error: 'Test score below passing grade (70%)' };
      }

      // Calculate ED points based on grade
      const gradeMultipliers = { 'C': 0.7, 'B': 0.8, 'A': 0.9, 'A*': 1.0 };
      const edPointsEarned = Math.floor(course.edPoints * gradeMultipliers[grade]);

      // Update progress
      progress.testScore = score;
      progress.grade = grade;
      progress.edPointsEarned = edPointsEarned;
      progress.isCompleted = true;
      progress.completedAt = new Date();
      progress.lastAccessedAt = new Date();

      // Save updated progress
      const progresses = await this.getCourseProgresses(userId);
      const updatedProgresses = progresses.map(p => 
        p.id === progress.id ? progress : p
      );
      await AsyncStorage.setItem(
        `${this.COURSE_PROGRESS_KEY}_${userId}`,
        JSON.stringify(updatedProgresses)
      );

      // Update education rank
      await this.updateEducationRank(userId, edPointsEarned);

      return { success: true, score, grade, edPoints: edPointsEarned };
    } catch (error) {
      console.error('Error completing course test:', error);
      return { success: false, error: 'Failed to complete course test' };
    }
  }

  /**
   * Get education rank for a user
   */
  public async getEducationRank(userId: string): Promise<EducationRank> {
    try {
      const data = await AsyncStorage.getItem(`${this.EDUCATION_RANKS_KEY}_${userId}`);
      if (!data) {
        return this.initializeEducationRank(userId);
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting education rank:', error);
      return this.initializeEducationRank(userId);
    }
  }

  /**
   * Initialize education rank
   */
  private initializeEducationRank(userId: string): EducationRank {
    return {
      userId,
      level: 1,
      edPoints: 0,
      edPointsToNext: 100,
      totalEdPoints: 0,
      rankName: 'Novice Learner',
      benefits: ['Access to Tier I courses'],
      tierProgress: this.getEducationTiers().map(tier => ({
        tier: tier.id,
        coursesCompleted: 0,
        totalCourses: 0,
        averageGrade: 0,
      })),
      lastUpdated: new Date(),
    };
  }

  /**
   * Update education rank
   */
  private async updateEducationRank(userId: string, edPointsEarned: number): Promise<void> {
    try {
      const rank = await this.getEducationRank(userId);
      rank.totalEdPoints += edPointsEarned;
      rank.edPoints += edPointsEarned;

      // Calculate new level (following coin level curve with 22.15% increase)
      let newLevel = rank.level;
      let pointsToNext = rank.edPointsToNext;
      
      while (rank.edPoints >= pointsToNext) {
        rank.edPoints -= pointsToNext;
        newLevel++;
        pointsToNext = Math.floor(pointsToNext * 1.2215); // 22.15% increase
      }

      rank.level = newLevel;
      rank.edPointsToNext = pointsToNext;
      rank.lastUpdated = new Date();

      // Update rank name based on level
      if (newLevel >= 100) rank.rankName = 'Master Scholar';
      else if (newLevel >= 50) rank.rankName = 'Expert Learner';
      else if (newLevel >= 25) rank.rankName = 'Advanced Student';
      else if (newLevel >= 10) rank.rankName = 'Dedicated Learner';
      else rank.rankName = 'Novice Learner';

      // Save updated rank
      await AsyncStorage.setItem(
        `${this.EDUCATION_RANKS_KEY}_${userId}`,
        JSON.stringify(rank)
      );
    } catch (error) {
      console.error('Error updating education rank:', error);
    }
  }

  /**
   * Get content preferences for a user
   */
  public async getContentPreferences(userId: string): Promise<ContentPreferences> {
    try {
      const data = await AsyncStorage.getItem(`${this.CONTENT_PREFERENCES_KEY}_${userId}`);
      if (!data) {
        return this.initializeContentPreferences(userId);
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting content preferences:', error);
      return this.initializeContentPreferences(userId);
    }
  }

  /**
   * Initialize content preferences
   */
  private initializeContentPreferences(userId: string): ContentPreferences {
    const educationCategories = this.getEducationCategories();
    const sportCategories = this.getSportCategories();
    const entertainmentCategories = this.getEntertainmentCategories();

    return {
      userId,
      education: {
        enabled: true,
        categories: educationCategories.map(cat => cat.id),
        parentalControl: false,
      },
      feed: {
        enabled: true,
        categories: ['general'],
        parentalControl: false,
      },
      watch: {
        enabled: true,
        categories: ['educational'],
        parentalControl: false,
      },
      listen: {
        enabled: true,
        categories: ['music', 'podcasts'],
        parentalControl: false,
      },
      sport: {
        enabled: true,
        categories: sportCategories.map(cat => cat.id),
        parentalControl: false,
      },
      entertainment: {
        enabled: true,
        categories: entertainmentCategories.filter(cat => !cat.parentalControl).map(cat => cat.id),
        parentalControl: true,
      },
      lastUpdated: new Date(),
    };
  }

  /**
   * Update content preferences
   */
  public async updateContentPreferences(userId: string, preferences: ContentPreferences): Promise<void> {
    try {
      preferences.lastUpdated = new Date();
      await AsyncStorage.setItem(
        `${this.CONTENT_PREFERENCES_KEY}_${userId}`,
        JSON.stringify(preferences)
      );
    } catch (error) {
      console.error('Error updating content preferences:', error);
    }
  }
}

export default EducationSystemService;
