import AsyncStorage from '@react-native-async-storage/async-storage';
import { Course, Question, CourseProgress } from '../types/educationSystem';

export interface MarkingOption {
  id: string;
  type: 'manual' | 'ai' | 'hybrid';
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
  requirements: string[];
}

export interface MarkingResult {
  questionId: string;
  studentId: string;
  score: number; // 0-100
  feedback: string;
  markedBy: 'teacher' | 'ai' | 'hybrid';
  markedAt: Date;
  timeSpent?: number; // in minutes
}

export interface MarkingSession {
  id: string;
  courseId: string;
  teacherId: string;
  markingOption: MarkingOption;
  questions: Question[];
  studentSubmissions: StudentSubmission[];
  startedAt: Date;
  completedAt?: Date;
  status: 'active' | 'completed' | 'paused';
}

export interface StudentSubmission {
  studentId: string;
  questionId: string;
  answer: string;
  submittedAt: Date;
  timeSpent: number; // in minutes
  attachments?: string[]; // file paths
}

class TeacherMarkingService {
  private static instance: TeacherMarkingService;
  private readonly MARKING_SESSIONS_KEY = 'marking_sessions';
  private readonly MARKING_RESULTS_KEY = 'marking_results';

  public static getInstance(): TeacherMarkingService {
    if (!TeacherMarkingService.instance) {
      TeacherMarkingService.instance = new TeacherMarkingService();
    }
    return TeacherMarkingService.instance;
  }

  /**
   * Get available marking options for a course
   */
  public getMarkingOptions(course: Course): MarkingOption[] {
    const quality = course.quality?.tier || 1;
    const isTeacher = course.creatorId === course.creatorId; // Assuming teacher is creator

    const baseOptions: MarkingOption[] = [
      {
        id: 'manual_only',
        type: 'manual',
        name: 'Manual Marking Only',
        description: 'All questions marked manually by teacher',
        icon: 'person',
        enabled: true,
        requirements: ['Teacher verification required'],
      },
      {
        id: 'ai_only',
        type: 'ai',
        name: 'AI Marking Only',
        description: 'All questions marked automatically by AI',
        icon: 'robot',
        enabled: quality >= 3, // Available from Quality III+
        requirements: ['Quality III+ course', 'AI tutor access'],
      },
      {
        id: 'hybrid',
        type: 'hybrid',
        name: 'Hybrid Marking',
        description: 'AI marks simple questions, teacher reviews complex ones',
        icon: 'people',
        enabled: quality >= 2, // Available from Quality II+
        requirements: ['Quality II+ course', 'AI tutor access'],
      },
    ];

    // Filter based on course quality and teacher status
    return baseOptions.filter(option => {
      if (!option.enabled) return false;
      if (option.type === 'ai' && quality < 3) return false;
      if (option.type === 'hybrid' && quality < 2) return false;
      return true;
    });
  }

  /**
   * Create a new marking session
   */
  public async createMarkingSession(
    courseId: string,
    teacherId: string,
    markingOption: MarkingOption,
    questions: Question[]
  ): Promise<MarkingSession> {
    const session: MarkingSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      courseId,
      teacherId,
      markingOption,
      questions,
      studentSubmissions: [],
      startedAt: new Date(),
      status: 'active',
    };

    // Save session
    await this.saveMarkingSession(session);
    return session;
  }

  /**
   * Submit student answer for marking
   */
  public async submitStudentAnswer(
    sessionId: string,
    studentId: string,
    questionId: string,
    answer: string,
    timeSpent: number,
    attachments?: string[]
  ): Promise<void> {
    const session = await this.getMarkingSession(sessionId);
    if (!session) {
      throw new Error('Marking session not found');
    }

    const submission: StudentSubmission = {
      studentId,
      questionId,
      answer,
      submittedAt: new Date(),
      timeSpent,
      attachments,
    };

    // Remove existing submission for same student and question
    session.studentSubmissions = session.studentSubmissions.filter(
      s => !(s.studentId === studentId && s.questionId === questionId)
    );

    // Add new submission
    session.studentSubmissions.push(submission);

    // Auto-mark if using AI or hybrid
    if (session.markingOption.type === 'ai' || session.markingOption.type === 'hybrid') {
      await this.autoMarkSubmission(session, submission);
    }

    // Save updated session
    await this.saveMarkingSession(session);
  }

  /**
   * Auto-mark submission using AI
   */
  private async autoMarkSubmission(
    session: MarkingSession,
    submission: StudentSubmission
  ): Promise<void> {
    const question = session.questions.find(q => q.id === submission.questionId);
    if (!question) return;

    let score = 0;
    let feedback = '';

    // Simple AI marking logic (replace with actual AI service)
    if (question.type === 'multiple_choice') {
      const correctAnswer = question.correctAnswer;
      const studentAnswer = submission.answer;
      
      if (studentAnswer === correctAnswer) {
        score = 100;
        feedback = 'Correct! Well done.';
      } else {
        score = 0;
        feedback = `Incorrect. The correct answer is ${correctAnswer}.`;
      }
    } else if (question.type === 'written_answer') {
      // Simple keyword matching for written answers
      const keywords = question.keywords || [];
      const answerText = submission.answer.toLowerCase();
      const matchedKeywords = keywords.filter(keyword => 
        answerText.includes(keyword.toLowerCase())
      );
      
      score = Math.round((matchedKeywords.length / keywords.length) * 100);
      
      if (score >= 80) {
        feedback = 'Excellent answer! You covered all the key points.';
      } else if (score >= 60) {
        feedback = 'Good answer, but you could include more key points.';
      } else {
        feedback = 'Please review the question and provide a more detailed answer.';
      }
    } else if (question.type === 'complete_sheet') {
      // For complete sheets, check if file was uploaded
      if (submission.attachments && submission.attachments.length > 0) {
        score = 100;
        feedback = 'Sheet submitted successfully.';
      } else {
        score = 0;
        feedback = 'Please upload your completed sheet.';
      }
    }

    // Create marking result
    const result: MarkingResult = {
      questionId: submission.questionId,
      studentId: submission.studentId,
      score,
      feedback,
      markedBy: 'ai',
      markedAt: new Date(),
      timeSpent: submission.timeSpent,
    };

    // Save marking result
    await this.saveMarkingResult(result);
  }

  /**
   * Manual marking by teacher
   */
  public async manualMarkSubmission(
    sessionId: string,
    studentId: string,
    questionId: string,
    score: number,
    feedback: string,
    timeSpent?: number
  ): Promise<void> {
    const result: MarkingResult = {
      questionId,
      studentId,
      score,
      feedback,
      markedBy: 'teacher',
      markedAt: new Date(),
      timeSpent,
    };

    await this.saveMarkingResult(result);
  }

  /**
   * Get marking results for a student
   */
  public async getStudentMarkingResults(
    studentId: string,
    courseId?: string
  ): Promise<MarkingResult[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.MARKING_RESULTS_KEY}_${studentId}`);
      if (!data) return [];

      const results: MarkingResult[] = JSON.parse(data);
      return courseId 
        ? results.filter(r => r.questionId.includes(courseId))
        : results;
    } catch (error) {
      console.error('Error getting student marking results:', error);
      return [];
    }
  }

  /**
   * Get marking session
   */
  private async getMarkingSession(sessionId: string): Promise<MarkingSession | null> {
    try {
      const data = await AsyncStorage.getItem(`${this.MARKING_SESSIONS_KEY}_${sessionId}`);
      if (!data) return null;

      const session = JSON.parse(data);
      return {
        ...session,
        startedAt: new Date(session.startedAt),
        completedAt: session.completedAt ? new Date(session.completedAt) : undefined,
        studentSubmissions: session.studentSubmissions.map((s: any) => ({
          ...s,
          submittedAt: new Date(s.submittedAt),
        })),
      };
    } catch (error) {
      console.error('Error getting marking session:', error);
      return null;
    }
  }

  /**
   * Save marking session
   */
  private async saveMarkingSession(session: MarkingSession): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${this.MARKING_SESSIONS_KEY}_${session.id}`,
        JSON.stringify(session)
      );
    } catch (error) {
      console.error('Error saving marking session:', error);
    }
  }

  /**
   * Save marking result
   */
  private async saveMarkingResult(result: MarkingResult): Promise<void> {
    try {
      const key = `${this.MARKING_RESULTS_KEY}_${result.studentId}`;
      const existingData = await AsyncStorage.getItem(key);
      const results: MarkingResult[] = existingData ? JSON.parse(existingData) : [];
      
      // Remove existing result for same question
      const filteredResults = results.filter(r => 
        !(r.questionId === result.questionId && r.studentId === result.studentId)
      );
      
      filteredResults.push(result);
      
      await AsyncStorage.setItem(key, JSON.stringify(filteredResults));
    } catch (error) {
      console.error('Error saving marking result:', error);
    }
  }

  /**
   * Get marking statistics for a course
   */
  public async getMarkingStatistics(courseId: string): Promise<{
    totalSubmissions: number;
    markedSubmissions: number;
    averageScore: number;
    markingTime: number; // in minutes
    aiMarked: number;
    teacherMarked: number;
  }> {
    try {
      // This would typically query all students for the course
      // For now, return mock data
      return {
        totalSubmissions: 0,
        markedSubmissions: 0,
        averageScore: 0,
        markingTime: 0,
        aiMarked: 0,
        teacherMarked: 0,
      };
    } catch (error) {
      console.error('Error getting marking statistics:', error);
      return {
        totalSubmissions: 0,
        markedSubmissions: 0,
        averageScore: 0,
        markingTime: 0,
        aiMarked: 0,
        teacherMarked: 0,
      };
    }
  }

  /**
   * Complete marking session
   */
  public async completeMarkingSession(sessionId: string): Promise<void> {
    const session = await this.getMarkingSession(sessionId);
    if (!session) return;

    session.status = 'completed';
    session.completedAt = new Date();
    await this.saveMarkingSession(session);
  }
}

export default TeacherMarkingService;
