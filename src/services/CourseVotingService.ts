import AsyncStorage from '@react-native-async-storage/async-storage';
import { CourseVote, CourseQuality } from '../types/educationSystem';

class CourseVotingService {
  private static instance: CourseVotingService;
  private readonly COURSE_VOTES_KEY = 'course_votes';
  private readonly COURSE_QUALITY_KEY = 'course_quality';

  public static getInstance(): CourseVotingService {
    if (!CourseVotingService.instance) {
      CourseVotingService.instance = new CourseVotingService();
    }
    return CourseVotingService.instance;
  }

  /**
   * Vote on a course (upvote or downvote)
   */
  public async voteOnCourse(
    userId: string,
    courseId: string,
    voteType: 'upvote' | 'downvote'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if user already voted
      const existingVote = await this.getUserVote(userId, courseId);
      if (existingVote) {
        return { success: false, error: 'You have already voted on this course' };
      }

      const vote: CourseVote = {
        id: `vote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        courseId,
        voteType,
        createdAt: new Date(),
      };

      // Save vote
      const existingVotes = await this.getCourseVotes(courseId);
      const updatedVotes = [...existingVotes, vote];
      await AsyncStorage.setItem(
        `${this.COURSE_VOTES_KEY}_${courseId}`,
        JSON.stringify(updatedVotes)
      );

      // Update course quality
      await this.updateCourseQuality(courseId);

      return { success: true };
    } catch (error) {
      console.error('Error voting on course:', error);
      return { success: false, error: 'Failed to vote on course' };
    }
  }

  /**
   * Get user's vote on a course
   */
  public async getUserVote(userId: string, courseId: string): Promise<CourseVote | null> {
    try {
      const votes = await this.getCourseVotes(courseId);
      return votes.find(vote => vote.userId === userId) || null;
    } catch (error) {
      console.error('Error getting user vote:', error);
      return null;
    }
  }

  /**
   * Get all votes for a course
   */
  public async getCourseVotes(courseId: string): Promise<CourseVote[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.COURSE_VOTES_KEY}_${courseId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting course votes:', error);
      return [];
    }
  }

  /**
   * Update course quality based on votes
   */
  private async updateCourseQuality(courseId: string): Promise<void> {
    try {
      const votes = await this.getCourseVotes(courseId);
      const upvotes = votes.filter(vote => vote.voteType === 'upvote').length;
      const downvotes = votes.filter(vote => vote.voteType === 'downvote').length;
      const totalVotes = votes.length;

      // Calculate quality score (0-5 stars)
      let score = 0;
      if (totalVotes > 0) {
        const upvoteRatio = upvotes / totalVotes;
        score = upvoteRatio * 5; // Convert to 5-star scale
      }

      const quality: CourseQuality = {
        courseId,
        score,
        upvotes,
        downvotes,
        totalVotes,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(
        `${this.COURSE_QUALITY_KEY}_${courseId}`,
        JSON.stringify(quality)
      );
    } catch (error) {
      console.error('Error updating course quality:', error);
    }
  }

  /**
   * Get course quality
   */
  public async getCourseQuality(courseId: string): Promise<CourseQuality | null> {
    try {
      const data = await AsyncStorage.getItem(`${this.COURSE_QUALITY_KEY}_${courseId}`);
      if (!data) {
        // Initialize with default quality
        const defaultQuality: CourseQuality = {
          courseId,
          score: 0,
          upvotes: 0,
          downvotes: 0,
          totalVotes: 0,
          lastUpdated: new Date(),
        };
        await AsyncStorage.setItem(
          `${this.COURSE_QUALITY_KEY}_${courseId}`,
          JSON.stringify(defaultQuality)
        );
        return defaultQuality;
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting course quality:', error);
      return null;
    }
  }

  /**
   * Get courses sorted by quality (for algorithm)
   */
  public async getCoursesSortedByQuality(courseIds: string[]): Promise<string[]> {
    try {
      const qualityData = await Promise.all(
        courseIds.map(courseId => this.getCourseQuality(courseId))
      );

      // Sort by quality score (descending)
      const sortedCourses = courseIds
        .map((courseId, index) => ({
          courseId,
          quality: qualityData[index],
        }))
        .sort((a, b) => {
          const scoreA = a.quality?.score || 0;
          const scoreB = b.quality?.score || 0;
          return scoreB - scoreA;
        })
        .map(item => item.courseId);

      return sortedCourses;
    } catch (error) {
      console.error('Error sorting courses by quality:', error);
      return courseIds; // Return original order if error
    }
  }

  /**
   * Get voting statistics for a user
   */
  public async getUserVotingStats(userId: string): Promise<{
    totalVotes: number;
    upvotes: number;
    downvotes: number;
    coursesVoted: string[];
  }> {
    try {
      // This would need to be implemented by scanning all course votes
      // For now, returning basic stats
      return {
        totalVotes: 0,
        upvotes: 0,
        downvotes: 0,
        coursesVoted: [],
      };
    } catch (error) {
      console.error('Error getting user voting stats:', error);
      return {
        totalVotes: 0,
        upvotes: 0,
        downvotes: 0,
        coursesVoted: [],
      };
    }
  }
}

export default CourseVotingService;

