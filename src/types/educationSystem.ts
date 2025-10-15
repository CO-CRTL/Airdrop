export interface EducationTier {
  id: 'I' | 'II' | 'III' | 'IV' | 'V';
  name: string;
  description: string;
  ageRestriction: 'any' | 'primary' | 'secondary' | 'college' | 'university' | 'university+';
  edPoints: number;
  difficulty: 'Primary' | 'Secondary' | 'College' | 'Uni' | 'Uni+';
}

export interface EducationCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  isActive: boolean;
  parentalControl: boolean;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  description: string;
  content: string; // PDF content, video URL, or text content
  splashArt?: string; // URL or base64 image
  questions: Question[];
  order: number;
  duration: number; // in minutes
  isCompleted: boolean;
  completedAt?: Date;
}

export interface Question {
  id: string;
  lessonId: string;
  question: string;
  type: 'multiple_choice' | 'written_answer' | 'complete_sheet';
  options?: string[]; // for multiple choice
  correctAnswer?: number; // index of correct option for multiple choice
  writtenAnswer?: string; // for written answers
  sheetContent?: string; // for complete sheet questions
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
}

export interface Course {
  id: string;
  teacherId: string;
  title: string;
  description: string;
  category: string;
  tier: EducationTier['id'];
  format: 'pdf' | 'sheets' | 'powerpoint' | 'video' | 'interactive';
  content: string; // Main content file
  splashArt?: string; // URL or base64 image
  lessons: Lesson[];
  testQuestions: Question[];
  duration: number; // total duration in minutes
  edPoints: number;
  passRate: number; // required pass rate (70%+)
  isActive: boolean;
  isApproved: boolean;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  aiScanResults: {
    isRelevant: boolean;
    hasInappropriateContent: boolean;
    scanScore: number;
    flaggedContent: string[];
  };
  quality: {
    score: number; // 0-5 stars
    upvotes: number;
    downvotes: number;
    totalVotes: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface CourseProgress {
  id: string;
  userId: string;
  courseId: string;
  currentLesson: number;
  completedLessons: string[];
  testScore?: number;
  grade?: 'C' | 'B' | 'A' | 'A*';
  edPointsEarned: number;
  isCompleted: boolean;
  completedAt?: Date;
  startedAt: Date;
  lastAccessedAt: Date;
}

export interface TeacherProfile {
  id: string;
  userId: string;
  name: string;
  bio: string;
  specialties: string[];
  experience: number;
  rating: number;
  totalStudents: number;
  coursesCreated: number;
  maxCourses: number;
  isVerified: boolean;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  claudeReviewScore: number;
  flags: string[];
  profitShare: number; // percentage of AI tutor profit
  totalEarnings: number;
  createdAt: Date;
  lastReviewed: Date;
}

export interface ClassInvitation {
  id: string;
  teacherId: string;
  studentId: string;
  courseId: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  message: string;
  expiresAt: Date;
  createdAt: Date;
}

export interface EducationRank {
  userId: string;
  level: number;
  edPoints: number;
  edPointsToNext: number;
  totalEdPoints: number;
  rankName: string;
  benefits: string[];
  tierProgress: {
    tier: EducationTier['id'];
    coursesCompleted: number;
    totalCourses: number;
    averageGrade: number;
  }[];
  lastUpdated: Date;
}

export interface ContentPreferences {
  userId: string;
  education: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  feed: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  watch: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  listen: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  sport: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  entertainment: {
    enabled: boolean;
    categories: string[];
    parentalControl: boolean;
  };
  lastUpdated: Date;
}

export interface AITutorSession {
  id: string;
  userId: string;
  courseId?: string;
  lessonId?: string;
  type: 'general' | 'course_specific' | 'homework_help';
  messages: AITutorMessage[];
  isActive: boolean;
  startedAt: Date;
  lastMessageAt: Date;
}

export interface AITutorMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: {
    courseId?: string;
    lessonId?: string;
    questionId?: string;
  };
}

export interface CourseCreationRequest {
  title: string;
  description: string;
  category: string;
  tier: EducationTier['id'];
  format: Course['format'];
  content: string; // File content or URL
  lessons: Omit<Lesson, 'id' | 'courseId'>[];
  testQuestions: Omit<Question, 'id' | 'lessonId'>[];
}

export interface CourseAnalytics {
  courseId: string;
  totalEnrollments: number;
  completions: number;
  averageGrade: number;
  passRate: number;
  averageTimeToComplete: number;
  studentFeedback: {
    rating: number;
    comments: string[];
  };
  teacherEarnings: number;
  lastUpdated: Date;
}

export interface CourseVote {
  id: string;
  userId: string;
  courseId: string;
  voteType: 'upvote' | 'downvote';
  createdAt: Date;
}

export interface CourseQuality {
  courseId: string;
  score: number; // 0-5 stars
  upvotes: number;
  downvotes: number;
  totalVotes: number;
  lastUpdated: Date;
}
