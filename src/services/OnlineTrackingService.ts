import { getCurrentUser } from 'aws-amplify/auth';
import type { Schema } from '../../amplify/data/resource';
import { AppState, AppStateStatus } from 'react-native';
import { client } from '../aws-config';

export interface OnlineSession {
  userId: string;
  startTime: string;
  endTime?: string;
  duration?: number; // in seconds
  sessionId: string;
}

export interface OnlineStats {
  totalSessions: number;
  totalTimeOnline: number; // in seconds
  longestSession: number; // in seconds
  averageSessionLength: number; // in seconds
  lastOnline?: string;
}

export default class OnlineTrackingService {
  private static instance: OnlineTrackingService;
  private currentSession: OnlineSession | null = null;
  private sessionStartTime: number = 0;
  private isTracking: boolean = false;

  private constructor() {
    this.setupAppStateListener();
  }

  public static getInstance(): OnlineTrackingService {
    if (!OnlineTrackingService.instance) {
      OnlineTrackingService.instance = new OnlineTrackingService();
    }
    return OnlineTrackingService.instance;
  }

  /**
   * Start tracking online status
   */
  async startTracking(): Promise<void> {
    if (this.isTracking) return;

    try {
      const user = await getCurrentUser();
      if (!user) return;

      this.isTracking = true;
      this.sessionStartTime = Date.now();
      
      this.currentSession = {
        userId: user.userId,
        startTime: new Date().toISOString(),
        sessionId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      console.log('Started tracking online status');
    } catch (error) {
      console.error('Error starting online tracking:', error);
    }
  }

  /**
   * Stop tracking online status
   */
  async stopTracking(): Promise<void> {
    if (!this.isTracking || !this.currentSession) return;

    try {
      const endTime = new Date().toISOString();
      const duration = Math.floor((Date.now() - this.sessionStartTime) / 1000);

      this.currentSession.endTime = endTime;
      this.currentSession.duration = duration;

      // Save session to database
      await this.saveOnlineSession(this.currentSession);

      // Update user's online stats
      await this.updateUserOnlineStats(duration);

      this.isTracking = false;
      this.currentSession = null;
      this.sessionStartTime = 0;

      console.log('Stopped tracking online status, session duration:', duration, 'seconds');
    } catch (error) {
      console.error('Error stopping online tracking:', error);
    }
  }

  /**
   * Setup app state listener to track when app goes to background/foreground
   */
  private setupAppStateListener(): void {
    // Check if we're on web or mobile
    if (typeof window !== 'undefined') {
      // Web platform - use page visibility API
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    } else {
      // Mobile platform - use AppState
      AppState.addEventListener('change', this.handleAppStateChange);
    }
  }

  /**
   * Handle app state changes (mobile)
   */
  private handleAppStateChange = async (nextAppState: AppStateStatus): Promise<void> => {
    if (nextAppState === 'active' && !this.isTracking) {
      // App came to foreground, start tracking
      await this.startTracking();
    } else if (nextAppState === 'background' && this.isTracking) {
      // App went to background, stop tracking
      await this.stopTracking();
    }
  };

  /**
   * Handle visibility changes (web)
   */
  private handleVisibilityChange = async (): Promise<void> => {
    if (document.visibilityState === 'visible' && !this.isTracking) {
      // Page became visible, start tracking
      await this.startTracking();
    } else if (document.visibilityState === 'hidden' && this.isTracking) {
      // Page became hidden, stop tracking
      await this.stopTracking();
    }
  };

  /**
   * Save online session to database
   */
  private async saveOnlineSession(session: OnlineSession): Promise<void> {
    try {
      // For now, we'll store this in a simple way
      // In the future, you could create an OnlineSession model in your schema
      console.log('Online session saved:', session);
    } catch (error) {
      console.error('Error saving online session:', error);
    }
  }

  /**
   * Update user's online stats
   */
  private async updateUserOnlineStats(sessionDuration: number): Promise<void> {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      // Get current user stats
      const { data: userData } = await client.models.User.get({ id: user.userId });
      
      if (userData) {
        const currentOnlineTime = userData.onlineTime || 0;
        const newTotalOnlineTime = currentOnlineTime + sessionDuration;

        // Update user's online time
        await client.models.User.update({
          id: user.userId,
          onlineTime: newTotalOnlineTime
        });

        console.log('Updated user online time:', newTotalOnlineTime, 'seconds');
      }
    } catch (error) {
      console.error('Error updating user online stats:', error);
    }
  }

  /**
   * Get user's online statistics
   */
  async getUserOnlineStats(): Promise<OnlineStats> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data: userData } = await client.models.User.get({ id: user.userId });
      
      if (userData) {
        const totalTimeOnline = userData.onlineTime || 0;
        
        // Calculate basic stats
        // In a real implementation, you'd query actual session data
        const estimatedSessions = Math.max(1, Math.floor(totalTimeOnline / 3600)); // Assume 1 hour sessions
        const averageSessionLength = totalTimeOnline / estimatedSessions;
        const longestSession = Math.min(totalTimeOnline, 86400); // Cap at 24 hours

        return {
          totalSessions: estimatedSessions,
          totalTimeOnline,
          longestSession,
          averageSessionLength,
          lastOnline: userData.updatedAt
        };
      }

      return {
        totalSessions: 0,
        totalTimeOnline: 0,
        longestSession: 0,
        averageSessionLength: 0
      };
    } catch (error) {
      console.error('Error getting user online stats:', error);
      return {
        totalSessions: 0,
        totalTimeOnline: 0,
        longestSession: 0,
        averageSessionLength: 0
      };
    }
  }

  /**
   * Get current online status
   */
  isUserOnline(): boolean {
    return this.isTracking;
  }

  /**
   * Get current session duration
   */
  getCurrentSessionDuration(): number {
    if (!this.isTracking || !this.sessionStartTime) return 0;
    return Math.floor((Date.now() - this.sessionStartTime) / 1000);
  }

  /**
   * Cleanup when service is destroyed
   */
  cleanup(): void {
    // Check if we're on web or mobile
    if (typeof window !== 'undefined') {
      // Web platform - remove page visibility listener
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    } else {
      // Mobile platform - remove AppState listener
      AppState.removeEventListener('change', this.handleAppStateChange);
    }
    
    if (this.isTracking) {
      this.stopTracking();
    }
  }
}
