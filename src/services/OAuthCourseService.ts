import Constants from 'expo-constants';
import NotionMessagingService from './NotionMessagingService';
import TrophyService from './TrophyService';
import { EducationalPlatform } from '../types/educationSystem';
import OlympusInsightsService from './OlympusInsightsService';
import LinuxFoundationService from './LinuxFoundationService';
const OLYMPUS_REFERRAL_URL = 'https://t.co/eM2i6iyaHP';

export interface OAuthCourse {
  id: string;
  title: string;
  description: string;
  creatorId: string;
  creatorName: string;
  tier: 1 | 2 | 3 | 4 | 5;
  category: string;
  difficulty: 'Primary' | 'Secondary' | 'College' | 'Uni' | 'Uni+';
  lessons: OAuthLesson[];
  finalTest: OAuthTest;
  edPoints: number;
  createdAt: Date;
  isApproved: boolean;
  completionRate?: number;
  
  // OAuth Platform Integrations
  notionPageId?: string;
  platform?: EducationalPlatform;
  
  // Platform-specific data
  notionContent?: any;
  platformData?: any;
}

export interface OAuthLesson {
  id: string;
  title: string;
  content: string;
  order: number;
  questions: OAuthQuestion[];
  
  // OAuth Platform Integrations
  notionPageId?: string;
  airtableRecordId?: string;
  zoomMeetingId?: string;
  yahooEmailId?: string;
  skypeMessageId?: string;
}

export interface OAuthQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  
  // OAuth Platform Integrations
  notionBlockId?: string;
  airtableFieldId?: string;
}

export interface OAuthTest {
  id: string;
  title: string;
  questions: OAuthQuestion[];
  timeLimit?: number;
  
  // OAuth Platform Integrations
  notionPageId?: string;
  airtableBaseId?: string;
  zoomMeetingId?: string;
}

export interface OAuthCourseProgress {
  courseId: string;
  userId: string;
  currentLesson: number;
  completedLessons: string[];
  testResults: {
    testId: string;
    score: number;
    completedAt: Date;
  }[];
  totalScore: number;
  completionPercentage: number;
  
  // OAuth Platform Progress
  notionPagesRead: string[];
  airtableRecordsUpdated: string[];
  zoomMeetingsAttended: string[];
  yahooEmailsRead: string[];
  skypeMessagesSent: string[];
}

export default class OAuthCourseService {
  private static instance: OAuthCourseService;
  private notionService: NotionMessagingService;
  private trophyService: TrophyService;

  private constructor() {
    this.notionService = NotionMessagingService.getInstance();
    this.trophyService = TrophyService.getInstance();
  }

  public static getInstance(): OAuthCourseService {
    if (!OAuthCourseService.instance) {
      OAuthCourseService.instance = new OAuthCourseService();
    }
    return OAuthCourseService.instance;
  }

  /**
   * Create a new course with OAuth platform integrations
   */
  async createCourse(courseData: {
    title: string;
    description: string;
    creatorId: string;
    creatorName: string;
    tier: 1 | 2 | 3 | 4 | 5;
    category: string;
    difficulty: 'Primary' | 'Secondary' | 'College' | 'Uni' | 'Uni+';
    lessons: OAuthLesson[];
    finalTest: OAuthTest;
  }): Promise<OAuthCourse> {
    try {
      const courseId = `course_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Create course object
      const course: OAuthCourse = {
        id: courseId,
        title: courseData.title,
        description: courseData.description,
        creatorId: courseData.creatorId,
        creatorName: courseData.creatorName,
        tier: courseData.tier,
        category: courseData.category,
        difficulty: courseData.difficulty,
        lessons: courseData.lessons,
        finalTest: courseData.finalTest,
        edPoints: this.calculateEdPoints(courseData.tier, courseData.lessons.length),
        createdAt: new Date(),
        isApproved: false
      };

      // Integrate with OAuth platforms
      await this.integrateCourseWithPlatforms(course);

      return course;
    } catch (error) {
      console.error('Error creating OAuth course:', error);
      throw error;
    }
  }

  /**
   * Integrate course with all OAuth platforms
   */
  private async integrateCourseWithPlatforms(course: OAuthCourse): Promise<void> {
    try {
      // Notion Integration - Create course page
      if (this.notionService.getAccessToken()) {
        const notionPage = await this.notionService.createPage(
          'course-database-id', // This would be configured
          course.title,
          course.description
        );
        course.notionPageId = notionPage.id;
        course.notionContent = notionPage;
      }

      // Airtable Integration - Create course record
      if (this.airtableService.getAccessToken()) {
        const airtableRecord = await this.airtableService.createRecord(
          'course-base-id', // This would be configured
          'courses-table-id',
          {
            'Course Title': course.title,
            'Description': course.description,
            'Creator': course.creatorName,
            'Tier': course.tier,
            'Category': course.category,
            'Difficulty': course.difficulty,
            'Created Date': course.createdAt.toISOString(),
            'Status': 'Draft'
          }
        );
        course.airtableBaseId = 'course-base-id';
        course.airtableTableId = 'courses-table-id';
        course.airtableRecords = [airtableRecord];
      }

      // Zoom Integration - Create course meeting
      if (this.zoomService.getAccessToken()) {
        const zoomMeeting = await this.zoomService.createMeeting({
          topic: `${course.title} - Course Introduction`,
          start_time: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week from now
          duration: 60,
          agenda: course.description
        });
        course.zoomMeetingId = zoomMeeting.id;
        course.zoomMeetings = [zoomMeeting];
      }

      // Yahoo Integration - Create course email group
      if (this.yahooService.getAccessToken()) {
        // Create course announcement email
        const yahooEmail = await this.yahooService.sendEmail({
          to: ['course-participants@example.com'],
          subject: `New Course: ${course.title}`,
          body: `A new course "${course.title}" has been created. Description: ${course.description}`,
          isHtml: true
        });
        course.yahooGroupId = 'course-group-id';
        course.yahooEmails = [yahooEmail];
      }

      // Skype Integration - Create course chat
      if (this.skypeService.getAccessToken()) {
        const skypeChat = await this.skypeService.createChat(
          'group',
          ['course-participants'],
          `Course: ${course.title}`
        );
        course.skypeChatId = skypeChat.id;
        course.skypeMessages = [];
      }

    } catch (error) {
      console.error('Error integrating course with platforms:', error);
      // Continue even if some integrations fail
    }
  }

  /**
   * Create a lesson with OAuth platform integrations
   */
  async createLesson(courseId: string, lessonData: {
    title: string;
    content: string;
    order: number;
    questions: OAuthQuestion[];
  }): Promise<OAuthLesson> {
    try {
      const lessonId = `lesson_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const lesson: OAuthLesson = {
        id: lessonId,
        title: lessonData.title,
        content: lessonData.content,
        order: lessonData.order,
        questions: lessonData.questions
      };

      // Integrate lesson with platforms
      await this.integrateLessonWithPlatforms(lesson, courseId);

      return lesson;
    } catch (error) {
      console.error('Error creating OAuth lesson:', error);
      throw error;
    }
  }

  /**
   * Integrate lesson with OAuth platforms
   */
  private async integrateLessonWithPlatforms(lesson: OAuthLesson, courseId: string): Promise<void> {
    try {
      // Notion Integration - Add lesson to course page
      if (this.notionService.getAccessToken()) {
        await this.notionService.addContentToPage(
          courseId, // This would be the actual Notion page ID
          `## ${lesson.title}\n\n${lesson.content}`
        );
      }

      // Airtable Integration - Create lesson record
      if (this.airtableService.getAccessToken()) {
        const airtableRecord = await this.airtableService.createRecord(
          'course-base-id',
          'lessons-table-id',
          {
            'Lesson Title': lesson.title,
            'Content': lesson.content,
            'Order': lesson.order,
            'Course ID': courseId
          }
        );
        lesson.airtableRecordId = airtableRecord.id;
      }

      // Zoom Integration - Create lesson meeting
      if (this.zoomService.getAccessToken()) {
        const zoomMeeting = await this.zoomService.createMeeting({
          topic: `${lesson.title} - Lesson ${lesson.order}`,
          start_time: new Date(Date.now() + (lesson.order * 7) * 24 * 60 * 60 * 1000).toISOString(),
          duration: 45,
          agenda: lesson.content
        });
        lesson.zoomMeetingId = zoomMeeting.id;
      }

      // Yahoo Integration - Send lesson email
      if (this.yahooService.getAccessToken()) {
        const yahooEmail = await this.yahooService.sendEmail({
          to: ['course-participants@example.com'],
          subject: `Lesson ${lesson.order}: ${lesson.title}`,
          body: lesson.content,
          isHtml: true
        });
        lesson.yahooEmailId = yahooEmail.id;
      }

      // Skype Integration - Send lesson message
      if (this.skypeService.getAccessToken()) {
        const skypeMessage = await this.skypeService.sendMessage(
          'course-chat-id',
          `📚 **Lesson ${lesson.order}: ${lesson.title}**\n\n${lesson.content}`,
          'html'
        );
        lesson.skypeMessageId = skypeMessage.id;
      }

    } catch (error) {
      console.error('Error integrating lesson with platforms:', error);
    }
  }

  /**
   * Get course progress across all platforms
   */
  async getCourseProgress(courseId: string, userId: string): Promise<OAuthCourseProgress> {
    try {
      const progress: OAuthCourseProgress = {
        courseId,
        userId,
        currentLesson: 0,
        completedLessons: [],
        testResults: [],
        totalScore: 0,
        completionPercentage: 0,
        notionPagesRead: [],
        airtableRecordsUpdated: [],
        zoomMeetingsAttended: [],
        yahooEmailsRead: [],
        skypeMessagesSent: []
      };

      // Get progress from Notion if connected
      if (this.notionService.getAccessToken()) {
        progress.notionPagesRead = await this.getNotionProgress(courseId, userId);
      }

      // Calculate overall progress
      progress.completionPercentage = this.calculateCompletionPercentage(progress);

      return progress;
    } catch (error) {
      console.error('Error getting course progress:', error);
      throw error;
    }
  }

  /**
   * Complete a course and award Trophies
   */
  async completeCourse(courseId: string, userId: string, score: number): Promise<{ success: boolean; trophiesAwarded?: number; error?: string }> {
    try {
      // Get course details
      const course = await this.getCourseById(courseId);
      if (!course) {
        return { success: false, error: 'Course not found' };
      }

      // Calculate Trophies based on course tier and score
      const baseTrophies = course.edPoints; // Using edPoints as base trophy value
      const scoreMultiplier = score / 100; // Convert percentage to multiplier
      const trophiesAwarded = Math.floor(baseTrophies * scoreMultiplier);

      // Award Trophies to user
      await this.trophyService.awardTrophies(userId, trophiesAwarded);

      // Update course progress
      const progress = await this.getCourseProgress(courseId, userId);
      progress.completionPercentage = 100;
      progress.totalScore = score;
      progress.completedLessons = course.lessons.map(lesson => lesson.id);

      return { 
        success: true, 
        trophiesAwarded 
      };
    } catch (error) {
      console.error('Error completing course:', error);
      return { success: false, error: 'Failed to complete course' };
    }
  }

  /**
   * Get courses with OAuth platform data
   */
  async getCourses(platform?: EducationalPlatform): Promise<OAuthCourse[]> {
    try {
      const courses: OAuthCourse[] = [];

      if (platform === 'notion' && this.notionService.getAccessToken()) {
        const notionPages = await this.notionService.getPages();
        // Convert Notion pages to courses
        courses.push(...this.convertNotionPagesToCourses(notionPages));
      }

      if (!platform || platform === 'olympus') {
        const olympus = OlympusInsightsService.getInstance();
        // NOTE: Update sources with real Olympus Insights RSS feeds
        const rssItems = await olympus.fetchAll({
          sources: [
            // Example placeholders; replace with actual Olympus Insights RSS URLs
            'https://example.com/olympus/insights/rss.xml'
          ],
          maxItems: 200
        });
        const olympusCourses = rssItems.map(item => this.convertOlympusItemToCourse(item));
        courses.push(...olympusCourses);
      }

      if (!platform || platform === 'linux-foundation') {
        const lf = LinuxFoundationService.getInstance();
        const items = await lf.fetchAll();
        const lfCourses = items.map(item => this.convertLinuxFoundationItemToCourse(item));
        courses.push(...lfCourses);
      }

      // For other educational platforms, you would integrate with their APIs here
      // This is where you'd add Udemy, Coursera, Khan Academy, etc. integrations

      return courses;
    } catch (error) {
      console.error('Error getting courses:', error);
      throw error;
    }
  }

  /**
   * Helper methods for platform-specific progress tracking
   */
  private async getNotionProgress(courseId: string, userId: string): Promise<string[]> {
    // Implementation would track which Notion pages user has read
    return [];
  }

  private async getAirtableProgress(courseId: string, userId: string): Promise<string[]> {
    // Implementation would track which Airtable records user has updated
    return [];
  }

  private async getZoomProgress(courseId: string, userId: string): Promise<string[]> {
    // Implementation would track which Zoom meetings user has attended
    return [];
  }

  private async getYahooProgress(courseId: string, userId: string): Promise<string[]> {
    // Implementation would track which Yahoo emails user has read
    return [];
  }

  private async getSkypeProgress(courseId: string, userId: string): Promise<string[]> {
    // Implementation would track which Skype messages user has sent
    return [];
  }

  /**
   * Convert platform data to courses
   */
  private convertNotionPagesToCourses(pages: any[]): OAuthCourse[] {
    return pages.map(page => ({
      id: page.id,
      title: page.title || 'Untitled Course',
      description: page.description || '',
      creatorId: page.created_by?.id || '',
      creatorName: page.created_by?.name || 'Unknown',
      tier: 1,
      category: 'General',
      difficulty: 'Primary' as const,
      lessons: [],
      finalTest: {
        id: '',
        title: '',
        questions: [],
        timeLimit: 0
      },
      edPoints: 0,
      createdAt: new Date(page.created_time),
      isApproved: false,
      notionPageId: page.id,
      notionContent: page
    }));
  }

  private convertOlympusItemToCourse(item: any): OAuthCourse {
    const id = `olympus_${item.id}`;
    return {
      id,
      title: item.title || 'Olympus Insight',
      description: item.description || '',
      creatorId: 'olympus',
      creatorName: item.author || 'Olympus Insights',
      tier: 1,
      category: (item.categories && item.categories[0]) || 'Crypto',
      difficulty: 'Primary',
      lessons: [
        {
          id: `${id}_lesson_1`,
          title: 'Read the article',
          content: OLYMPUS_REFERRAL_URL || item.link,
          order: 1,
          questions: []
        }
      ],
      finalTest: {
        id: `${id}_quiz`,
        title: 'Quick check',
        questions: [],
        timeLimit: 0
      },
      edPoints: 0,
      createdAt: item.publishedAt ? new Date(item.publishedAt) : new Date(),
      isApproved: true,
      platform: 'olympus',
      platformData: {
        link: OLYMPUS_REFERRAL_URL || item.link,
        originalLink: item.link,
        imageUrl: item.imageUrl,
        categories: item.categories
      }
    };
  }

  private convertLinuxFoundationItemToCourse(item: any): OAuthCourse {
    const id = `linux-foundation_${item.id}`;
    return {
      id,
      title: item.title || 'Linux Foundation Training',
      description: item.description || '',
      creatorId: 'linux-foundation',
      creatorName: item.author || 'Linux Foundation',
      tier: 2,
      category: 'Certification',
      difficulty: 'College',
      lessons: [
        {
          id: `${id}_lesson_1`,
          title: 'Open course page',
          content: item.link,
          order: 1,
          questions: []
        }
      ],
      finalTest: {
        id: `${id}_quiz`,
        title: 'Quick check',
        questions: [],
        timeLimit: 0
      },
      edPoints: 0,
      createdAt: item.publishedAt ? new Date(item.publishedAt) : new Date(),
      isApproved: true,
      platform: 'linux-foundation',
      platformData: {
        link: item.link,
        imageUrl: item.imageUrl,
        categories: item.categories
      }
    };
  }

  private convertAirtableRecordsToCourses(records: any[]): OAuthCourse[] {
    return records.map(record => ({
      id: record.id,
      title: record.fields['Course Title'] || 'Untitled Course',
      description: record.fields['Description'] || '',
      creatorId: record.fields['Creator ID'] || '',
      creatorName: record.fields['Creator'] || 'Unknown',
      tier: record.fields['Tier'] || 1,
      category: record.fields['Category'] || 'General',
      difficulty: record.fields['Difficulty'] || 'Primary' as const,
      lessons: [],
      finalTest: {
        id: '',
        title: '',
        questions: [],
        timeLimit: 0
      },
      edPoints: 0,
      createdAt: new Date(record.createdTime),
      isApproved: record.fields['Status'] === 'Approved',
      airtableBaseId: 'course-base-id',
      airtableTableId: 'courses-table-id',
      airtableRecords: [record]
    }));
  }

  private convertZoomMeetingsToCourses(meetings: any[]): OAuthCourse[] {
    return meetings.map(meeting => ({
      id: meeting.id,
      title: meeting.topic || 'Untitled Course',
      description: meeting.agenda || '',
      creatorId: meeting.host_id || '',
      creatorName: meeting.host_email || 'Unknown',
      tier: 1,
      category: 'General',
      difficulty: 'Primary' as const,
      lessons: [],
      finalTest: {
        id: '',
        title: '',
        questions: [],
        timeLimit: 0
      },
      edPoints: 0,
      createdAt: new Date(meeting.created_at),
      isApproved: true,
      zoomMeetingId: meeting.id,
      zoomMeetings: [meeting]
    }));
  }

  /**
   * Calculate completion percentage based on all platform activities
   */
  private calculateCompletionPercentage(progress: OAuthCourseProgress): number {
    const totalActivities = 
      progress.notionPagesRead.length +
      progress.airtableRecordsUpdated.length +
      progress.zoomMeetingsAttended.length +
      progress.yahooEmailsRead.length +
      progress.skypeMessagesSent.length;

    const completedActivities = 
      progress.completedLessons.length +
      progress.testResults.length;

    return totalActivities > 0 ? (completedActivities / totalActivities) * 100 : 0;
  }

  /**
   * Calculate ED points based on course tier and lesson count
   */
  private calculateEdPoints(tier: number, lessonCount: number): number {
    const basePoints = tier * 100;
    const lessonPoints = lessonCount * 10;
    return basePoints + lessonPoints;
  }
}
