export interface PlaybackSession {
  id: string;
  userId: string;
  contentId: string;
  contentType: 'video' | 'audio' | 'livestream' | 'course';
  screenType: 'feed' | 'watch' | 'listen';
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  startTime: string;
  lastActivityTime: string;
  isScreenActive: boolean;
  shouldContinueOnScreenClose: boolean; // For listening content
}

export interface PlaybackRule {
  contentType: string;
  screenType: string;
  shouldStopOnScreenClose: boolean;
  shouldPauseOnScreenClose: boolean;
  shouldContinueOnScreenClose: boolean;
  maxBackgroundTime?: number; // in minutes
}

class SmartPlaybackControlService {
  private static instance: SmartPlaybackControlService;
  
  private readonly PLAYBACK_RULES: PlaybackRule[] = [
    // Video content - stop when screen closes (except on listen screen)
    {
      contentType: 'video',
      screenType: 'feed',
      shouldStopOnScreenClose: true,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: false
    },
    {
      contentType: 'video',
      screenType: 'watch',
      shouldStopOnScreenClose: true,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: false
    },
    {
      contentType: 'video',
      screenType: 'listen',
      shouldStopOnScreenClose: false,
      shouldPauseOnScreenClose: true,
      shouldContinueOnScreenClose: false
    },
    
    // Audio content - continue when screen closes
    {
      contentType: 'audio',
      screenType: 'feed',
      shouldStopOnScreenClose: false,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: true
    },
    {
      contentType: 'audio',
      screenType: 'watch',
      shouldStopOnScreenClose: false,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: true
    },
    {
      contentType: 'audio',
      screenType: 'listen',
      shouldStopOnScreenClose: false,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: true
    },
    
    // Livestream content - stop when screen closes (except on listen screen)
    {
      contentType: 'livestream',
      screenType: 'feed',
      shouldStopOnScreenClose: true,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: false
    },
    {
      contentType: 'livestream',
      screenType: 'watch',
      shouldStopOnScreenClose: true,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: false
    },
    {
      contentType: 'livestream',
      screenType: 'listen',
      shouldStopOnScreenClose: false,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: true
    },
    
    // Course content - smart handling based on type
    {
      contentType: 'course',
      screenType: 'feed',
      shouldStopOnScreenClose: true,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: false
    },
    {
      contentType: 'course',
      screenType: 'watch',
      shouldStopOnScreenClose: true,
      shouldPauseOnScreenClose: false,
      shouldContinueOnScreenClose: false
    },
    {
      contentType: 'course',
      screenType: 'listen',
      shouldStopOnScreenClose: false,
      shouldPauseOnScreenClose: true,
      shouldContinueOnScreenClose: false,
      maxBackgroundTime: 30 // 30 minutes max background time
    }
  ];
  
  private constructor() {}

  public static getInstance(): SmartPlaybackControlService {
    if (!SmartPlaybackControlService.instance) {
      SmartPlaybackControlService.instance = new SmartPlaybackControlService();
    }
    return SmartPlaybackControlService.instance;
  }

  /**
   * Start playback session
   */
  public async startPlaybackSession(
    userId: string,
    contentId: string,
    contentType: 'video' | 'audio' | 'livestream' | 'course',
    screenType: 'feed' | 'watch' | 'listen'
  ): Promise<{
    success: boolean;
    session?: PlaybackSession;
    error?: string;
  }> {
    try {
      const sessionId = `playback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const session: PlaybackSession = {
        id: sessionId,
        userId,
        contentId,
        contentType,
        screenType,
        isPlaying: true,
        currentTime: 0,
        duration: 0, // Will be updated when content loads
        startTime: new Date().toISOString(),
        lastActivityTime: new Date().toISOString(),
        isScreenActive: true,
        shouldContinueOnScreenClose: this.shouldContinueOnScreenClose(contentType, screenType)
      };

      // Store session
      await this.storePlaybackSession(session);

      // Start monitoring
      this.startPlaybackMonitoring(sessionId);

      return {
        success: true,
        session
      };
    } catch (error) {
      console.error('Error starting playback session:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start playback session'
      };
    }
  }

  /**
   * Handle screen close event
   */
  public async handleScreenClose(
    userId: string,
    screenType: 'feed' | 'watch' | 'listen'
  ): Promise<{
    success: boolean;
    actions: Array<{
      sessionId: string;
      action: 'stop' | 'pause' | 'continue';
      reason: string;
    }>;
    error?: string;
  }> {
    try {
      const activeSessions = await this.getActiveSessionsForUser(userId);
      const actions: Array<{
        sessionId: string;
        action: 'stop' | 'pause' | 'continue';
        reason: string;
      }> = [];

      for (const session of activeSessions) {
        if (session.screenType !== screenType) continue;

        const rule = this.getPlaybackRule(session.contentType, session.screenType);
        if (!rule) continue;

        let action: 'stop' | 'pause' | 'continue' = 'continue';
        let reason = '';

        if (rule.shouldStopOnScreenClose) {
          action = 'stop';
          reason = 'Content stops when screen closes';
          await this.stopPlaybackSession(session.id);
        } else if (rule.shouldPauseOnScreenClose) {
          action = 'pause';
          reason = 'Content pauses when screen closes';
          await this.pausePlaybackSession(session.id);
        } else if (rule.shouldContinueOnScreenClose) {
          action = 'continue';
          reason = 'Content continues playing in background';
          await this.updateSessionScreenStatus(session.id, false);
        }

        actions.push({
          sessionId: session.id,
          action,
          reason
        });
      }

      return {
        success: true,
        actions
      };
    } catch (error) {
      console.error('Error handling screen close:', error);
      return {
        success: false,
        actions: [],
        error: error instanceof Error ? error.message : 'Failed to handle screen close'
      };
    }
  }

  /**
   * Handle screen open event
   */
  public async handleScreenOpen(
    userId: string,
    screenType: 'feed' | 'watch' | 'listen'
  ): Promise<{
    success: boolean;
    resumedSessions: string[];
    error?: string;
  }> {
    try {
      const pausedSessions = await this.getPausedSessionsForUser(userId, screenType);
      const resumedSessions: string[] = [];

      for (const session of pausedSessions) {
        await this.resumePlaybackSession(session.id);
        resumedSessions.push(session.id);
      }

      return {
        success: true,
        resumedSessions
      };
    } catch (error) {
      console.error('Error handling screen open:', error);
      return {
        success: false,
        resumedSessions: [],
        error: error instanceof Error ? error.message : 'Failed to handle screen open'
      };
    }
  }

  /**
   * Update playback progress
   */
  public async updatePlaybackProgress(
    sessionId: string,
    currentTime: number,
    duration: number
  ): Promise<void> {
    try {
      await this.updateSessionProgress(sessionId, currentTime, duration);
    } catch (error) {
      console.error('Error updating playback progress:', error);
    }
  }

  /**
   * Check if content should continue on screen close
   */
  private shouldContinueOnScreenClose(
    contentType: string,
    screenType: string
  ): boolean {
    const rule = this.getPlaybackRule(contentType, screenType);
    return rule?.shouldContinueOnScreenClose ?? false;
  }

  /**
   * Get playback rule for content type and screen
   */
  private getPlaybackRule(
    contentType: string,
    screenType: string
  ): PlaybackRule | undefined {
    return this.PLAYBACK_RULES.find(
      rule => rule.contentType === contentType && rule.screenType === screenType
    );
  }

  /**
   * Start monitoring playback session
   */
  private startPlaybackMonitoring(sessionId: string): void {
    // Monitor for background time limits and other conditions
    setInterval(async () => {
      try {
        const session = await this.getPlaybackSession(sessionId);
        if (!session) return;

        const rule = this.getPlaybackRule(session.contentType, session.screenType);
        if (!rule || !rule.maxBackgroundTime) return;

        // Check if session has been in background too long
        const backgroundTime = this.getBackgroundTime(session);
        if (backgroundTime > rule.maxBackgroundTime) {
          await this.stopPlaybackSession(sessionId);
        }
      } catch (error) {
        console.error('Error in playback monitoring:', error);
      }
    }, 60000); // Check every minute
  }

  /**
   * Get background time for session
   */
  private getBackgroundTime(session: PlaybackSession): number {
    if (session.isScreenActive) return 0;
    
    const lastActivity = new Date(session.lastActivityTime);
    const now = new Date();
    return (now.getTime() - lastActivity.getTime()) / (1000 * 60); // minutes
  }

  // Database methods (placeholders)
  private async storePlaybackSession(session: PlaybackSession): Promise<void> {
    console.log('Storing playback session:', session);
  }

  private async getActiveSessionsForUser(userId: string): Promise<PlaybackSession[]> {
    console.log('Getting active sessions for user:', userId);
    return [];
  }

  private async getPausedSessionsForUser(userId: string, screenType: string): Promise<PlaybackSession[]> {
    console.log('Getting paused sessions for user:', userId, screenType);
    return [];
  }

  private async getPlaybackSession(sessionId: string): Promise<PlaybackSession | null> {
    console.log('Getting playback session:', sessionId);
    return null;
  }

  private async stopPlaybackSession(sessionId: string): Promise<void> {
    console.log('Stopping playback session:', sessionId);
  }

  private async pausePlaybackSession(sessionId: string): Promise<void> {
    console.log('Pausing playback session:', sessionId);
  }

  private async resumePlaybackSession(sessionId: string): Promise<void> {
    console.log('Resuming playback session:', sessionId);
  }

  private async updateSessionScreenStatus(sessionId: string, isActive: boolean): Promise<void> {
    console.log('Updating session screen status:', sessionId, isActive);
  }

  private async updateSessionProgress(sessionId: string, currentTime: number, duration: number): Promise<void> {
    console.log('Updating session progress:', sessionId, currentTime, duration);
  }
}

export default SmartPlaybackControlService;
