export interface CourseVideo {
  id: string;
  courseId: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number; // in seconds
  order: number;
  isPreview: boolean; // Can be watched without enrollment
  isCompleted: boolean;
  watchedAt?: string;
  watchProgress: number; // 0-100 percentage
  fileSize: number; // in bytes
  quality: '360p' | '480p' | '720p' | '1080p' | '4K';
  format: 'mp4' | 'webm' | 'mov';
  subtitles?: CourseSubtitle[];
  chapters?: CourseChapter[];
}

export interface CourseSubtitle {
  id: string;
  language: string;
  languageCode: string;
  subtitleUrl: string;
  isDefault: boolean;
}

export interface CourseChapter {
  id: string;
  title: string;
  startTime: number; // in seconds
  endTime: number; // in seconds
  description?: string;
}

export interface CourseLesson {
  id: string;
  courseId: string;
  title: string;
  description: string;
  type: 'video' | 'pdf' | 'audio' | 'text' | 'quiz' | 'assignment';
  content: CourseVideo | CoursePDF | CourseAudio | CourseText | CourseQuiz | CourseAssignment;
  order: number;
  isRequired: boolean;
  estimatedDuration: number; // in minutes
  isCompleted: boolean;
  completedAt?: string;
}

export interface CoursePDF {
  id: string;
  title: string;
  pdfUrl: string;
  pageCount: number;
  fileSize: number;
  isDownloadable: boolean;
  isCompleted: boolean;
  readProgress: number; // 0-100 percentage
  lastReadPage: number;
}

export interface CourseAudio {
  id: string;
  title: string;
  audioUrl: string;
  duration: number; // in seconds
  fileSize: number;
  format: 'mp3' | 'wav' | 'm4a';
  isDownloadable: boolean;
  isCompleted: boolean;
  listenProgress: number; // 0-100 percentage
  lastListenTime: number; // in seconds
}

export interface CourseText {
  id: string;
  title: string;
  content: string;
  wordCount: number;
  readingTime: number; // in minutes
  isCompleted: boolean;
  readProgress: number; // 0-100 percentage
}

export interface CourseQuiz {
  id: string;
  title: string;
  questions: QuizQuestion[];
  timeLimit?: number; // in minutes
  passingScore: number; // percentage
  attempts: number;
  maxAttempts: number;
  isCompleted: boolean;
  bestScore?: number;
  completedAt?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  type: 'multiple_choice' | 'true_false' | 'fill_blank' | 'essay';
  options?: string[];
  correctAnswer?: string | string[];
  points: number;
  explanation?: string;
}

export interface CourseAssignment {
  id: string;
  title: string;
  description: string;
  instructions: string;
  dueDate?: string;
  maxPoints: number;
  submissionType: 'file' | 'text' | 'url';
  allowedFormats?: string[];
  isSubmitted: boolean;
  submittedAt?: string;
  grade?: number;
  feedback?: string;
}

class CourseVideoService {
  private static instance: CourseVideoService;
  
  private constructor() {}

  public static getInstance(): CourseVideoService {
    if (!CourseVideoService.instance) {
      CourseVideoService.instance = new CourseVideoService();
    }
    return CourseVideoService.instance;
  }

  /**
   * Get course lessons with mixed content types
   */
  public async getCourseLessons(courseId: string): Promise<CourseLesson[]> {
    try {
      // This would query the database for course lessons
      // For now, return sample data
      return [
        {
          id: 'lesson_1',
          courseId,
          title: 'Introduction Video',
          description: 'Welcome to the course',
          type: 'video',
          content: {
            id: 'video_1',
            courseId,
            title: 'Course Introduction',
            description: 'Learn the basics of this amazing course',
            videoUrl: 'https://example.com/videos/intro.mp4',
            thumbnailUrl: 'https://example.com/thumbnails/intro.jpg',
            duration: 300, // 5 minutes
            order: 1,
            isPreview: true,
            isCompleted: false,
            watchProgress: 0,
            fileSize: 50000000, // 50MB
            quality: '720p',
            format: 'mp4',
            subtitles: [
              {
                id: 'sub_1',
                language: 'English',
                languageCode: 'en',
                subtitleUrl: 'https://example.com/subtitles/intro_en.vtt',
                isDefault: true
              }
            ],
            chapters: [
              {
                id: 'ch_1',
                title: 'Welcome',
                startTime: 0,
                endTime: 60,
                description: 'Course introduction'
              },
              {
                id: 'ch_2',
                title: 'What You\'ll Learn',
                startTime: 60,
                endTime: 180,
                description: 'Course objectives'
              }
            ]
          },
          order: 1,
          isRequired: true,
          estimatedDuration: 5,
          isCompleted: false
        },
        {
          id: 'lesson_2',
          courseId,
          title: 'Reading Material',
          description: 'Essential reading for the course',
          type: 'pdf',
          content: {
            id: 'pdf_1',
            title: 'Course Handbook',
            pdfUrl: 'https://example.com/pdfs/handbook.pdf',
            pageCount: 25,
            fileSize: 2000000, // 2MB
            isDownloadable: true,
            isCompleted: false,
            readProgress: 0,
            lastReadPage: 0
          },
          order: 2,
          isRequired: true,
          estimatedDuration: 15,
          isCompleted: false
        },
        {
          id: 'lesson_3',
          courseId,
          title: 'Audio Lecture',
          description: 'Listen to the audio version',
          type: 'audio',
          content: {
            id: 'audio_1',
            title: 'Audio Lecture 1',
            audioUrl: 'https://example.com/audio/lecture1.mp3',
            duration: 1200, // 20 minutes
            fileSize: 10000000, // 10MB
            format: 'mp3',
            isDownloadable: true,
            isCompleted: false,
            listenProgress: 0,
            lastListenTime: 0
          },
          order: 3,
          isRequired: false,
          estimatedDuration: 20,
          isCompleted: false
        }
      ];
    } catch (error) {
      console.error('Error getting course lessons:', error);
      return [];
    }
  }

  /**
   * Update video watch progress
   */
  public async updateVideoProgress(
    videoId: string,
    userId: string,
    progress: number,
    currentTime: number
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Update watch progress
      await this.storeVideoProgress(videoId, userId, progress, currentTime);

      // Check if video is completed
      if (progress >= 95) { // 95% considered complete
        await this.markVideoCompleted(videoId, userId);
      }

      return {
        success: true
      };
    } catch (error) {
      console.error('Error updating video progress:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update progress'
      };
    }
  }

  /**
   * Get video streaming URL with quality options
   */
  public async getVideoStreamingUrl(
    videoId: string,
    quality: '360p' | '480p' | '720p' | '1080p' | '4K' = '720p'
  ): Promise<{
    success: boolean;
    streamingUrl?: string;
    error?: string;
  }> {
    try {
      const video = await this.getVideo(videoId);
      if (!video) {
        return {
          success: false,
          error: 'Video not found'
        };
      }

      // Generate streaming URL with quality parameter
      const streamingUrl = `${video.videoUrl}?quality=${quality}&format=mp4`;

      return {
        success: true,
        streamingUrl
      };
    } catch (error) {
      console.error('Error getting video streaming URL:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get streaming URL'
      };
    }
  }

  /**
   * Get video subtitles
   */
  public async getVideoSubtitles(videoId: string): Promise<CourseSubtitle[]> {
    try {
      const video = await this.getVideo(videoId);
      return video?.subtitles || [];
    } catch (error) {
      console.error('Error getting video subtitles:', error);
      return [];
    }
  }

  /**
   * Get video chapters
   */
  public async getVideoChapters(videoId: string): Promise<CourseChapter[]> {
    try {
      const video = await this.getVideo(videoId);
      return video?.chapters || [];
    } catch (error) {
      console.error('Error getting video chapters:', error);
      return [];
    }
  }

  /**
   * Download course content
   */
  public async downloadCourseContent(
    contentId: string,
    contentType: 'video' | 'pdf' | 'audio',
    userId: string
  ): Promise<{
    success: boolean;
    downloadUrl?: string;
    error?: string;
  }> {
    try {
      // Check if user is enrolled in course
      const isEnrolled = await this.checkUserEnrollment(contentId, userId);
      if (!isEnrolled) {
        return {
          success: false,
          error: 'You must be enrolled in the course to download content'
        };
      }

      // Generate secure download URL
      const downloadUrl = await this.generateDownloadUrl(contentId, contentType, userId);

      return {
        success: true,
        downloadUrl
      };
    } catch (error) {
      console.error('Error downloading course content:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to download content'
      };
    }
  }

  /**
   * Get course progress
   */
  public async getCourseProgress(courseId: string, userId: string): Promise<{
    totalLessons: number;
    completedLessons: number;
    progressPercentage: number;
    estimatedTimeRemaining: number; // in minutes
  }> {
    try {
      const lessons = await this.getCourseLessons(courseId);
      const completedLessons = lessons.filter(lesson => lesson.isCompleted);
      
      const totalDuration = lessons.reduce((sum, lesson) => sum + lesson.estimatedDuration, 0);
      const completedDuration = completedLessons.reduce((sum, lesson) => sum + lesson.estimatedDuration, 0);
      
      return {
        totalLessons: lessons.length,
        completedLessons: completedLessons.length,
        progressPercentage: Math.round((completedLessons.length / lessons.length) * 100),
        estimatedTimeRemaining: totalDuration - completedDuration
      };
    } catch (error) {
      console.error('Error getting course progress:', error);
      return {
        totalLessons: 0,
        completedLessons: 0,
        progressPercentage: 0,
        estimatedTimeRemaining: 0
      };
    }
  }

  // Helper methods (placeholders)
  private async getVideo(videoId: string): Promise<CourseVideo | null> {
    // This would query the database
    return null;
  }

  private async storeVideoProgress(
    videoId: string,
    userId: string,
    progress: number,
    currentTime: number
  ): Promise<void> {
    console.log('Storing video progress:', videoId, userId, progress, currentTime);
  }

  private async markVideoCompleted(videoId: string, userId: string): Promise<void> {
    console.log('Marking video as completed:', videoId, userId);
  }

  private async checkUserEnrollment(contentId: string, userId: string): Promise<boolean> {
    // This would check if user is enrolled in the course
    return true; // Placeholder
  }

  private async generateDownloadUrl(
    contentId: string,
    contentType: string,
    userId: string
  ): Promise<string> {
    // This would generate a secure, time-limited download URL
    return `https://example.com/download/${contentId}?user=${userId}&type=${contentType}&token=secure_token`;
  }
}

export default CourseVideoService;

