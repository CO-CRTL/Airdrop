import AsyncStorage from '@react-native-async-storage/async-storage';
import { Course, Lesson, CourseProgress } from '../types/educationSystem';

export interface TimeLimit {
  id: string;
  type: 'course' | 'lesson' | 'test';
  duration: number; // in minutes
  startTime?: Date;
  endTime?: Date;
  isActive: boolean;
  warnings: TimeWarning[];
}

export interface TimeWarning {
  id: string;
  type: 'time_remaining' | 'time_expired' | 'time_extended';
  message: string;
  threshold: number; // in minutes
  shown: boolean;
}

export interface CourseTimeSettings {
  courseId: string;
  totalTimeLimit: number; // in minutes
  lessonTimeLimits: { [lessonId: string]: number }; // in minutes
  testTimeLimits: { [lessonId: string]: number }; // in minutes
  gracePeriod: number; // in minutes
  autoSubmit: boolean;
  warnings: {
    enabled: boolean;
    intervals: number[]; // in minutes before expiry
  };
}

export interface TimeTracking {
  courseId: string;
  studentId: string;
  lessonId?: string;
  startTime: Date;
  lastActivity: Date;
  timeSpent: number; // in minutes
  isActive: boolean;
  warningsShown: string[];
}

class CourseTimeLimitsService {
  private static instance: CourseTimeLimitsService;
  private readonly TIME_SETTINGS_KEY = 'course_time_settings';
  private readonly TIME_TRACKING_KEY = 'time_tracking';

  public static getInstance(): CourseTimeLimitsService {
    if (!CourseTimeLimitsService.instance) {
      CourseTimeLimitsService.instance = new CourseTimeLimitsService();
    }
    return CourseTimeLimitsService.instance;
  }

  /**
   * Set time limits for a course
   */
  public async setCourseTimeLimits(
    courseId: string,
    settings: CourseTimeSettings
  ): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.TIME_SETTINGS_KEY}_${courseId}`,
        JSON.stringify(settings)
      );
    } catch (error) {
      console.error('Error setting course time limits:', error);
    }
  }

  /**
   * Get time limits for a course
   */
  public async getCourseTimeLimits(courseId: string): Promise<CourseTimeSettings | null> {
    try {
      const data = await AsyncStorage.getItem(`${this.TIME_SETTINGS_KEY}_${courseId}`);
      if (!data) return null;

      const settings = JSON.parse(data);
      return {
        ...settings,
        // Convert date strings back to Date objects if needed
      };
    } catch (error) {
      console.error('Error getting course time limits:', error);
      return null;
    }
  }

  /**
   * Start time tracking for a student
   */
  public async startTimeTracking(
    courseId: string,
    studentId: string,
    lessonId?: string
  ): Promise<TimeTracking> {
    const tracking: TimeTracking = {
      courseId,
      studentId,
      lessonId,
      startTime: new Date(),
      lastActivity: new Date(),
      timeSpent: 0,
      isActive: true,
      warningsShown: [],
    };

    await this.saveTimeTracking(tracking);
    return tracking;
  }

  /**
   * Update time tracking
   */
  public async updateTimeTracking(
    courseId: string,
    studentId: string,
    lessonId?: string
  ): Promise<TimeTracking | null> {
    const tracking = await this.getTimeTracking(courseId, studentId, lessonId);
    if (!tracking) return null;

    const now = new Date();
    const timeDiff = now.getTime() - tracking.lastActivity.getTime();
    const minutesDiff = Math.floor(timeDiff / (1000 * 60));

    tracking.lastActivity = now;
    tracking.timeSpent += minutesDiff;

    await this.saveTimeTracking(tracking);
    return tracking;
  }

  /**
   * Stop time tracking
   */
  public async stopTimeTracking(
    courseId: string,
    studentId: string,
    lessonId?: string
  ): Promise<void> {
    const tracking = await this.getTimeTracking(courseId, studentId, lessonId);
    if (!tracking) return;

    tracking.isActive = false;
    await this.saveTimeTracking(tracking);
  }

  /**
   * Get time tracking for a student
   */
  public async getTimeTracking(
    courseId: string,
    studentId: string,
    lessonId?: string
  ): Promise<TimeTracking | null> {
    try {
      const key = `${this.TIME_TRACKING_KEY}_${courseId}_${studentId}${lessonId ? `_${lessonId}` : ''}`;
      const data = await AsyncStorage.getItem(key);
      if (!data) return null;

      const tracking = JSON.parse(data);
      return {
        ...tracking,
        startTime: new Date(tracking.startTime),
        lastActivity: new Date(tracking.lastActivity),
      };
    } catch (error) {
      console.error('Error getting time tracking:', error);
      return null;
    }
  }

  /**
   * Check if time limit is exceeded
   */
  public async checkTimeLimit(
    courseId: string,
    studentId: string,
    lessonId?: string
  ): Promise<{
    exceeded: boolean;
    timeRemaining: number; // in minutes
    warnings: TimeWarning[];
  }> {
    const settings = await this.getCourseTimeLimits(courseId);
    const tracking = await this.getTimeTracking(courseId, studentId, lessonId);
    
    if (!settings || !tracking) {
      return {
        exceeded: false,
        timeRemaining: 0,
        warnings: [],
      };
    }

    const timeLimit = lessonId 
      ? settings.lessonTimeLimits[lessonId] || settings.totalTimeLimit
      : settings.totalTimeLimit;

    const timeRemaining = Math.max(0, timeLimit - tracking.timeSpent);
    const exceeded = timeRemaining <= 0;

    // Generate warnings
    const warnings = this.generateTimeWarnings(
      timeRemaining,
      settings.warnings.intervals,
      tracking.warningsShown
    );

    return {
      exceeded,
      timeRemaining,
      warnings,
    };
  }

  /**
   * Generate time warnings
   */
  private generateTimeWarnings(
    timeRemaining: number,
    warningIntervals: number[],
    warningsShown: string[]
  ): TimeWarning[] {
    const warnings: TimeWarning[] = [];

    warningIntervals.forEach(interval => {
      if (timeRemaining <= interval && !warningsShown.includes(interval.toString())) {
        warnings.push({
          id: `warning_${interval}`,
          type: 'time_remaining',
          message: this.getWarningMessage(interval),
          threshold: interval,
          shown: false,
        });
      }
    });

    if (timeRemaining <= 0) {
      warnings.push({
        id: 'warning_expired',
        type: 'time_expired',
        message: 'Time limit exceeded! Your work will be auto-submitted.',
        threshold: 0,
        shown: false,
      });
    }

    return warnings;
  }

  /**
   * Get warning message based on time remaining
   */
  private getWarningMessage(timeRemaining: number): string {
    if (timeRemaining <= 5) {
      return '⚠️ Only 5 minutes remaining!';
    } else if (timeRemaining <= 10) {
      return '⏰ 10 minutes remaining';
    } else if (timeRemaining <= 30) {
      return '⏳ 30 minutes remaining';
    } else if (timeRemaining <= 60) {
      return '🕐 1 hour remaining';
    } else {
      return `⏰ ${Math.floor(timeRemaining / 60)} hours remaining`;
    }
  }

  /**
   * Mark warning as shown
   */
  public async markWarningShown(
    courseId: string,
    studentId: string,
    warningId: string,
    lessonId?: string
  ): Promise<void> {
    const tracking = await this.getTimeTracking(courseId, studentId, lessonId);
    if (!tracking) return;

    if (!tracking.warningsShown.includes(warningId)) {
      tracking.warningsShown.push(warningId);
      await this.saveTimeTracking(tracking);
    }
  }

  /**
   * Extend time limit for a student
   */
  public async extendTimeLimit(
    courseId: string,
    studentId: string,
    additionalMinutes: number,
    lessonId?: string
  ): Promise<void> {
    const settings = await this.getCourseTimeLimits(courseId);
    if (!settings) return;

    if (lessonId) {
      settings.lessonTimeLimits[lessonId] = 
        (settings.lessonTimeLimits[lessonId] || 0) + additionalMinutes;
    } else {
      settings.totalTimeLimit += additionalMinutes;
    }

    await this.setCourseTimeLimits(courseId, settings);
  }

  /**
   * Get time statistics for a course
   */
  public async getCourseTimeStatistics(courseId: string): Promise<{
    averageTimeSpent: number;
    completionRate: number;
    timeExceededCount: number;
    totalStudents: number;
  }> {
    try {
      // This would typically query all students for the course
      // For now, return mock data
      return {
        averageTimeSpent: 0,
        completionRate: 0,
        timeExceededCount: 0,
        totalStudents: 0,
      };
    } catch (error) {
      console.error('Error getting course time statistics:', error);
      return {
        averageTimeSpent: 0,
        completionRate: 0,
        timeExceededCount: 0,
        totalStudents: 0,
      };
    }
  }

  /**
   * Auto-submit when time limit is exceeded
   */
  public async autoSubmitOnTimeExceeded(
    courseId: string,
    studentId: string,
    lessonId?: string
  ): Promise<void> {
    const timeCheck = await this.checkTimeLimit(courseId, studentId, lessonId);
    
    if (timeCheck.exceeded) {
      // Auto-submit logic would go here
      console.log(`Auto-submitting for student ${studentId} in course ${courseId}`);
      
      // Stop time tracking
      await this.stopTimeTracking(courseId, studentId, lessonId);
    }
  }

  /**
   * Save time tracking
   */
  private async saveTimeTracking(tracking: TimeTracking): Promise<void> {
    try {
      const key = `${this.TIME_TRACKING_KEY}_${tracking.courseId}_${tracking.studentId}${tracking.lessonId ? `_${tracking.lessonId}` : ''}`;
      await AsyncStorage.setItem(key, JSON.stringify(tracking));
    } catch (error) {
      console.error('Error saving time tracking:', error);
    }
  }

  /**
   * Get recommended time limits based on course content
   */
  public getRecommendedTimeLimits(course: Course): {
    totalTime: number;
    lessonTimes: { [lessonId: string]: number };
  } {
    const lessons = course.lessons || [];
    const totalQuestions = lessons.reduce((total, lesson) => 
      total + (lesson.questions || []).length, 0
    );

    // Base time calculation: 2 minutes per question + 10 minutes per lesson
    const baseTimePerQuestion = 2;
    const baseTimePerLesson = 10;
    const totalTime = (totalQuestions * baseTimePerQuestion) + (lessons.length * baseTimePerLesson);

    const lessonTimes: { [lessonId: string]: number } = {};
    lessons.forEach(lesson => {
      const questionCount = (lesson.questions || []).length;
      lessonTimes[lesson.id] = (questionCount * baseTimePerQuestion) + baseTimePerLesson;
    });

    return {
      totalTime,
      lessonTimes,
    };
  }
}

export default CourseTimeLimitsService;
