import Constants from 'expo-constants';
import NotionMessagingService from './NotionMessagingService';
import AirtableMessagingService from './AirtableMessagingService';
import ZoomCalendarService from './ZoomCalendarService';
import YahooEmailService from './YahooEmailService';
import SkypeMessagingService from './SkypeMessagingService';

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
  airtableBaseId?: string;
  airtableTableId?: string;
  zoomMeetingId?: string;
  yahooGroupId?: string;
  skypeChatId?: string;
  
  // Platform-specific data
  notionContent?: any;
  airtableRecords?: any[];
  zoomMeetings?: any[];
  yahooEmails?: any[];
  skypeMessages?: any[];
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
  private airtableService: AirtableMessagingService;
  private zoomService: ZoomCalendarService;
  private yahooService: YahooEmailService;
  private skypeService: SkypeMessagingService;

  private constructor() {
    this.notionService = NotionMessagingService.getInstance();
    this.airtableService = AirtableMessagingService.getInstance();
    this.zoomService = ZoomCalendarService.getInstance();
    this.yahooService = YahooEmailService.getInstance();
    this.skypeService = SkypeMessagingService.getInstance();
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

      // Get progress from each platform
      if (this.notionService.getAccessToken()) {
        // Get Notion page views/reads
        progress.notionPagesRead = await this.getNotionProgress(courseId, userId);
      }

      if (this.airtableService.getAccessToken()) {
        // Get Airtable record updates
        progress.airtableRecordsUpdated = await this.getAirtableProgress(courseId, userId);
      }

      if (this.zoomService.getAccessToken()) {
        // Get Zoom meeting attendance
        progress.zoomMeetingsAttended = await this.getZoomProgress(courseId, userId);
      }

      if (this.yahooService.getAccessToken()) {
        // Get Yahoo email reads
        progress.yahooEmailsRead = await this.getYahooProgress(courseId, userId);
      }

      if (this.skypeService.getAccessToken()) {
        // Get Skype message participation
        progress.skypeMessagesSent = await this.getSkypeProgress(courseId, userId);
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
   * Get courses with OAuth platform data
   */
  async getCourses(platform?: 'notion' | 'airtable' | 'zoom' | 'yahoo' | 'skype'): Promise<OAuthCourse[]> {
    try {
      const courses: OAuthCourse[] = [];

      if (platform === 'notion' && this.notionService.getAccessToken()) {
        const notionPages = await this.notionService.getPages();
        // Convert Notion pages to courses
        courses.push(...this.convertNotionPagesToCourses(notionPages));
      }

      if (platform === 'airtable' && this.airtableService.getAccessToken()) {
        const airtableRecords = await this.airtableService.getRecords('course-base-id', 'courses-table-id');
        // Convert Airtable records to courses
        courses.push(...this.convertAirtableRecordsToCourses(airtableRecords));
      }

      if (platform === 'zoom' && this.zoomService.getAccessToken()) {
        const zoomMeetings = await this.zoomService.getScheduledMeetings();
        // Convert Zoom meetings to courses
        courses.push(...this.convertZoomMeetingsToCourses(zoomMeetings));
      }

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
