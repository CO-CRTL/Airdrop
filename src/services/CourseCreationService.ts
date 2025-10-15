import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CourseCreationRequest {
  title: string;
  description: string;
  creatorId: string;
  creatorName: string;
  tier: 1 | 2 | 3 | 4 | 5;
  category: string;
  difficulty: 'Primary' | 'Secondary' | 'College' | 'Uni' | 'Uni+';
  contentFiles: ContentFile[];
  lessons: LessonCreationRequest[];
  finalTest: TestCreationRequest;
}

export interface ContentFile {
  id: string;
  name: string;
  type: 'pdf' | 'sheets' | 'powerpoint' | 'text';
  content: string; // Base64 encoded content
  size: number;
  uploadedAt: Date;
}

export interface LessonCreationRequest {
  title: string;
  content: string;
  questions: QuestionCreationRequest[];
  order: number;
}

export interface QuestionCreationRequest {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

export interface TestCreationRequest {
  title: string;
  questions: QuestionCreationRequest[];
  timeLimit?: number;
}

export interface ContentScanResult {
  isApproved: boolean;
  confidence: number;
  issues: string[];
  suggestions: string[];
  ageAppropriate: boolean;
  contentQuality: 'poor' | 'fair' | 'good' | 'excellent';
}

export interface CourseApproval {
  courseId: string;
  isApproved: boolean;
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  reviewerId?: string;
  scanResults: ContentScanResult;
}

class CourseCreationService {
  private static instance: CourseCreationService;
  private readonly STORAGE_KEY = 'course_creation';
  private readonly APPROVALS_KEY = 'course_approvals';
  private readonly CREATORS_KEY = 'course_creators';

  private constructor() {}

  public static getInstance(): CourseCreationService {
    if (!CourseCreationService.instance) {
      CourseCreationService.instance = new CourseCreationService();
    }
    return CourseCreationService.instance;
  }

  /**
   * Create a new course
   */
  public async createCourse(request: CourseCreationRequest): Promise<{ success: boolean; courseId?: string; error?: string }> {
    try {
      // Validate course structure
      const validation = await this.validateCourse(request);
      if (!validation.isValid) {
        return { success: false, error: validation.error };
      }

      // Scan content for appropriateness
      const scanResult = await this.scanContent(request);
      if (!scanResult.isApproved) {
        return { 
          success: false, 
          error: `Content not approved: ${scanResult.issues.join(', ')}` 
        };
      }

      // Generate course ID
      const courseId = `course_${Date.now()}_${request.creatorId}`;

      // Create course object
      const course = {
        id: courseId,
        title: request.title,
        description: request.description,
        creatorId: request.creatorId,
        creatorName: request.creatorName,
        tier: request.tier,
        category: request.category,
        difficulty: request.difficulty,
        lessons: request.lessons.map((lesson, index) => ({
          id: `lesson_${courseId}_${index}`,
          title: lesson.title,
          content: lesson.content,
          questions: lesson.questions.map((q, qIndex) => ({
            id: `question_${courseId}_${index}_${qIndex}`,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
          })),
          order: lesson.order,
        })),
        finalTest: {
          id: `test_${courseId}`,
          title: request.finalTest.title,
          questions: request.finalTest.questions.map((q, qIndex) => ({
            id: `test_question_${courseId}_${qIndex}`,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
          })),
          passingScore: 70,
          timeLimit: request.finalTest.timeLimit,
        },
        edPoints: this.getTierPoints(request.tier),
        createdAt: new Date(),
        isApproved: false,
        scanResults: scanResult,
      };

      // Store course
      await this.storeCourse(course);

      // Create approval record
      await this.createApprovalRecord(courseId, scanResult);

      // Update creator stats
      await this.updateCreatorStats(request.creatorId);

      return { success: true, courseId };
    } catch (error) {
      console.error('Error creating course:', error);
      return { success: false, error: 'Failed to create course' };
    }
  }

  /**
   * Validate course structure
   */
  private async validateCourse(request: CourseCreationRequest): Promise<{ isValid: boolean; error?: string }> {
    // Check required fields
    if (!request.title || request.title.length < 5) {
      return { isValid: false, error: 'Title must be at least 5 characters' };
    }

    if (!request.description || request.description.length < 20) {
      return { isValid: false, error: 'Description must be at least 20 characters' };
    }

    if (!request.lessons || request.lessons.length === 0) {
      return { isValid: false, error: 'Course must have at least one lesson' };
    }

    // Validate lessons
    for (let i = 0; i < request.lessons.length; i++) {
      const lesson = request.lessons[i];
      
      if (!lesson.title || lesson.title.length < 3) {
        return { isValid: false, error: `Lesson ${i + 1} title must be at least 3 characters` };
      }

      if (!lesson.content || lesson.content.length < 50) {
        return { isValid: false, error: `Lesson ${i + 1} content must be at least 50 characters` };
      }

      if (!lesson.questions || lesson.questions.length !== 10) {
        return { isValid: false, error: `Lesson ${i + 1} must have exactly 10 questions` };
      }

      // Validate questions
      for (let j = 0; j < lesson.questions.length; j++) {
        const question = lesson.questions[j];
        
        if (!question.question || question.question.length < 10) {
          return { isValid: false, error: `Lesson ${i + 1}, Question ${j + 1} must be at least 10 characters` };
        }

        if (!question.options || question.options.length < 2) {
          return { isValid: false, error: `Lesson ${i + 1}, Question ${j + 1} must have at least 2 options` };
        }

        if (question.correctAnswer < 0 || question.correctAnswer >= question.options.length) {
          return { isValid: false, error: `Lesson ${i + 1}, Question ${j + 1} has invalid correct answer` };
        }
      }
    }

    // Validate final test
    if (!request.finalTest.questions || request.finalTest.questions.length === 0) {
      return { isValid: false, error: 'Final test must have at least one question' };
    }

    return { isValid: true };
  }

  /**
   * Scan content for appropriateness using AI
   */
  private async scanContent(request: CourseCreationRequest): Promise<ContentScanResult> {
    const issues: string[] = [];
    const suggestions: string[] = [];
    let confidence = 1.0;
    let ageAppropriate = true;
    let contentQuality: 'poor' | 'fair' | 'good' | 'excellent' = 'good';

    // Scan title and description
    const titleIssues = this.scanText(request.title);
    const descriptionIssues = this.scanText(request.description);

    if (titleIssues.length > 0) {
      issues.push(...titleIssues);
      confidence -= 0.2;
    }

    if (descriptionIssues.length > 0) {
      issues.push(...descriptionIssues);
      confidence -= 0.1;
    }

    // Scan lesson content
    for (const lesson of request.lessons) {
      const lessonIssues = this.scanText(lesson.content);
      if (lessonIssues.length > 0) {
        issues.push(...lessonIssues);
        confidence -= 0.05;
      }

      // Scan questions
      for (const question of lesson.questions) {
        const questionIssues = this.scanText(question.question);
        if (questionIssues.length > 0) {
          issues.push(...questionIssues);
          confidence -= 0.02;
        }

        // Scan options
        for (const option of question.options) {
          const optionIssues = this.scanText(option);
          if (optionIssues.length > 0) {
            issues.push(...optionIssues);
            confidence -= 0.01;
          }
        }
      }
    }

    // Scan final test
    for (const question of request.finalTest.questions) {
      const questionIssues = this.scanText(question.question);
      if (questionIssues.length > 0) {
        issues.push(...questionIssues);
        confidence -= 0.02;
      }
    }

    // Determine content quality
    if (confidence >= 0.9) {
      contentQuality = 'excellent';
    } else if (confidence >= 0.7) {
      contentQuality = 'good';
    } else if (confidence >= 0.5) {
      contentQuality = 'fair';
    } else {
      contentQuality = 'poor';
    }

    // Check age appropriateness
    if (issues.some(issue => issue.includes('inappropriate') || issue.includes('explicit'))) {
      ageAppropriate = false;
    }

    // Generate suggestions
    if (contentQuality === 'poor') {
      suggestions.push('Consider improving content quality and clarity');
    }
    if (issues.length > 0) {
      suggestions.push('Review flagged content for appropriateness');
    }
    if (request.lessons.length < 3) {
      suggestions.push('Consider adding more lessons for better learning experience');
    }

    return {
      isApproved: confidence >= 0.6 && ageAppropriate,
      confidence,
      issues,
      suggestions,
      ageAppropriate,
      contentQuality,
    };
  }

  /**
   * Scan text for inappropriate content
   */
  private scanText(text: string): string[] {
    const issues: string[] = [];
    const lowerText = text.toLowerCase();

    // Check for inappropriate words/phrases
    const inappropriateWords = [
      'hate', 'violence', 'explicit', 'inappropriate', 'offensive',
      'discriminatory', 'harassment', 'bullying', 'threat'
    ];

    for (const word of inappropriateWords) {
      if (lowerText.includes(word)) {
        issues.push(`Contains potentially inappropriate content: ${word}`);
      }
    }

    // Check for excessive capitalization (spam-like)
    const capsRatio = (text.match(/[A-Z]/g) || []).length / text.length;
    if (capsRatio > 0.7 && text.length > 10) {
      issues.push('Excessive capitalization detected');
    }

    // Check for repetitive content
    const words = text.split(' ');
    const uniqueWords = new Set(words);
    if (words.length > 10 && uniqueWords.size / words.length < 0.3) {
      issues.push('Repetitive content detected');
    }

    return issues;
  }

  /**
   * Get tier points based on tier
   */
  private getTierPoints(tier: 1 | 2 | 3 | 4 | 5): number {
    const tierPoints = {
      1: 100,
      2: 200,
      3: 300,
      4: 400,
      5: 500,
    };
    return tierPoints[tier];
  }

  /**
   * Store course in database
   */
  private async storeCourse(course: any): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      const courses = data ? JSON.parse(data) : [];
      courses.push(course);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(courses));
    } catch (error) {
      console.error('Error storing course:', error);
      throw error;
    }
  }

  /**
   * Create approval record
   */
  private async createApprovalRecord(courseId: string, scanResult: ContentScanResult): Promise<void> {
    try {
      const approval: CourseApproval = {
        courseId,
        isApproved: scanResult.isApproved,
        approvedAt: scanResult.isApproved ? new Date() : undefined,
        scanResults: scanResult,
      };

      const data = await AsyncStorage.getItem(this.APPROVALS_KEY);
      const approvals = data ? JSON.parse(data) : [];
      approvals.push(approval);
      await AsyncStorage.setItem(this.APPROVALS_KEY, JSON.stringify(approvals));
    } catch (error) {
      console.error('Error creating approval record:', error);
    }
  }

  /**
   * Update creator stats
   */
  private async updateCreatorStats(creatorId: string): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.CREATORS_KEY);
      const creators = data ? JSON.parse(data) : [];
      
      let creator = creators.find((c: any) => c.creatorId === creatorId);
      if (!creator) {
        creator = {
          creatorId,
          coursesCreated: 0,
          totalEarnings: 0,
          averageRating: 0,
          totalStudents: 0,
        };
        creators.push(creator);
      }

      creator.coursesCreated += 1;
      await AsyncStorage.setItem(this.CREATORS_KEY, JSON.stringify(creators));
    } catch (error) {
      console.error('Error updating creator stats:', error);
    }
  }

  /**
   * Get courses by creator
   */
  public async getCoursesByCreator(creatorId: string): Promise<any[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return [];

      const courses = JSON.parse(data);
      return courses.filter((course: any) => course.creatorId === creatorId);
    } catch (error) {
      console.error('Error getting courses by creator:', error);
      return [];
    }
  }

  /**
   * Get all approved courses
   */
  public async getApprovedCourses(): Promise<any[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return [];

      const courses = JSON.parse(data);
      return courses.filter((course: any) => course.isApproved);
    } catch (error) {
      console.error('Error getting approved courses:', error);
      return [];
    }
  }

  /**
   * Get course by ID
   */
  public async getCourseById(courseId: string): Promise<any | null> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return null;

      const courses = JSON.parse(data);
      return courses.find((course: any) => course.id === courseId) || null;
    } catch (error) {
      console.error('Error getting course by ID:', error);
      return null;
    }
  }

  /**
   * Update course approval status
   */
  public async updateCourseApproval(courseId: string, isApproved: boolean, reviewerId: string, rejectionReason?: string): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.APPROVALS_KEY);
      const approvals = data ? JSON.parse(data) : [];
      
      const approvalIndex = approvals.findIndex((a: any) => a.courseId === courseId);
      if (approvalIndex !== -1) {
        approvals[approvalIndex].isApproved = isApproved;
        approvals[approvalIndex].reviewerId = reviewerId;
        
        if (isApproved) {
          approvals[approvalIndex].approvedAt = new Date();
        } else {
          approvals[approvalIndex].rejectedAt = new Date();
          approvals[approvalIndex].rejectionReason = rejectionReason;
        }
      }

      await AsyncStorage.setItem(this.APPROVALS_KEY, JSON.stringify(approvals));

      // Update course status
      const courseData = await AsyncStorage.getItem(this.STORAGE_KEY);
      const courses = courseData ? JSON.parse(courseData) : [];
      const courseIndex = courses.findIndex((c: any) => c.id === courseId);
      if (courseIndex !== -1) {
        courses[courseIndex].isApproved = isApproved;
        await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(courses));
      }
    } catch (error) {
      console.error('Error updating course approval:', error);
    }
  }
}

export default CourseCreationService;
