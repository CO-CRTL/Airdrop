import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SmartPlaybackControlService, { PlaybackSession } from './SmartPlaybackControlService';

export interface BackgroundPlaybackSettings {
  enabled: boolean;
  allowedContentTypes: string[];
  maxBackgroundTime: number; // in minutes
  pauseOnPhoneCall: boolean;
  resumeOnAppActive: boolean;
}

export interface BackgroundPlaybackState {
  isAppInBackground: boolean;
  activeSessions: PlaybackSession[];
  pausedSessions: PlaybackSession[];
  lastAppStateChange: Date;
}

class BackgroundPlaybackManager {
  private static instance: BackgroundPlaybackManager;
  private playbackService: SmartPlaybackControlService;
  private appState: AppStateStatus = 'active';
  private backgroundState: BackgroundPlaybackState = {
    isAppInBackground: false,
    activeSessions: [],
    pausedSessions: [],
    lastAppStateChange: new Date(),
  };
  private settings: BackgroundPlaybackSettings = {
    enabled: true,
    allowedContentTypes: ['audio', 'course'],
    maxBackgroundTime: 60, // 1 hour
    pauseOnPhoneCall: true,
    resumeOnAppActive: true,
  };

  private constructor() {
    this.playbackService = SmartPlaybackControlService.getInstance();
    this.setupAppStateListener();
    this.loadSettings();
  }

  public static getInstance(): BackgroundPlaybackManager {
    if (!BackgroundPlaybackManager.instance) {
      BackgroundPlaybackManager.instance = new BackgroundPlaybackManager();
    }
    return BackgroundPlaybackManager.instance;
  }

  /**
   * Setup app state change listener
   */
  private setupAppStateListener(): void {
    AppState.addEventListener('change', this.handleAppStateChange);
  }

  /**
   * Handle app state changes
   */
  private handleAppStateChange = async (nextAppState: AppStateStatus): Promise<void> => {
    const previousAppState = this.appState;
    this.appState = nextAppState;

    console.log('App state changed:', previousAppState, '->', nextAppState);

    if (previousAppState === 'active' && nextAppState === 'background') {
      await this.handleAppGoesToBackground();
    } else if (previousAppState === 'background' && nextAppState === 'active') {
      await this.handleAppComesToForeground();
    } else if (nextAppState === 'inactive') {
      await this.handleAppBecomesInactive();
    }

    this.backgroundState.lastAppStateChange = new Date();
  };

  /**
   * Handle app going to background
   */
  private async handleAppGoesToBackground(): Promise<void> {
    if (!this.settings.enabled) return;

    console.log('App going to background - managing playback sessions');

    try {
      // Get all active sessions
      const activeSessions = await this.getActiveSessions();
      this.backgroundState.activeSessions = activeSessions;

      // Process each session based on content type and settings
      for (const session of activeSessions) {
        if (this.shouldContinueInBackground(session)) {
          console.log(`Continuing playback for session ${session.id} in background`);
          await this.continuePlaybackInBackground(session);
        } else if (this.shouldPauseInBackground(session)) {
          console.log(`Pausing playback for session ${session.id} in background`);
          await this.pausePlaybackInBackground(session);
        } else {
          console.log(`Stopping playback for session ${session.id} in background`);
          await this.stopPlaybackInBackground(session);
        }
      }

      this.backgroundState.isAppInBackground = true;
    } catch (error) {
      console.error('Error handling app going to background:', error);
    }
  }

  /**
   * Handle app coming to foreground
   */
  private async handleAppComesToForeground(): Promise<void> {
    if (!this.settings.enabled) return;

    console.log('App coming to foreground - resuming playback sessions');

    try {
      // Resume paused sessions if setting is enabled
      if (this.settings.resumeOnAppActive) {
        const pausedSessions = this.backgroundState.pausedSessions;
        for (const session of pausedSessions) {
          console.log(`Resuming playback for session ${session.id}`);
          await this.resumePlaybackFromBackground(session);
        }
      }

      this.backgroundState.isAppInBackground = false;
      this.backgroundState.pausedSessions = [];
    } catch (error) {
      console.error('Error handling app coming to foreground:', error);
    }
  }

  /**
   * Handle app becoming inactive (e.g., phone call)
   */
  private async handleAppBecomesInactive(): Promise<void> {
    if (!this.settings.enabled || !this.settings.pauseOnPhoneCall) return;

    console.log('App becoming inactive - pausing all sessions');

    try {
      const activeSessions = await this.getActiveSessions();
      for (const session of activeSessions) {
        await this.pausePlaybackInBackground(session);
      }
    } catch (error) {
      console.error('Error handling app becoming inactive:', error);
    }
  }

  /**
   * Check if session should continue in background
   */
  private shouldContinueInBackground(session: PlaybackSession): boolean {
    // Check if content type is allowed for background playback
    if (!this.settings.allowedContentTypes.includes(session.contentType)) {
      return false;
    }

    // Check if session is configured to continue on screen close
    if (!session.shouldContinueOnScreenClose) {
      return false;
    }

    // Check if session is currently playing
    if (!session.isPlaying) {
      return false;
    }

    return true;
  }

  /**
   * Check if session should pause in background
   */
  private shouldPauseInBackground(session: PlaybackSession): boolean {
    // If it shouldn't continue, check if it should pause instead of stop
    if (this.shouldContinueInBackground(session)) {
      return false;
    }

    // Pause if it's audio content or course content
    return ['audio', 'course'].includes(session.contentType);
  }

  /**
   * Continue playback in background
   */
  private async continuePlaybackInBackground(session: PlaybackSession): Promise<void> {
    try {
      // Update session to indicate it's in background
      await this.updateSessionBackgroundState(session.id, true);
      
      // Start background monitoring for this session
      this.startBackgroundMonitoring(session.id);
    } catch (error) {
      console.error('Error continuing playback in background:', error);
    }
  }

  /**
   * Pause playback in background
   */
  private async pausePlaybackInBackground(session: PlaybackSession): Promise<void> {
    try {
      await this.playbackService.pausePlaybackSession(session.id);
      this.backgroundState.pausedSessions.push(session);
    } catch (error) {
      console.error('Error pausing playback in background:', error);
    }
  }

  /**
   * Stop playback in background
   */
  private async stopPlaybackInBackground(session: PlaybackSession): Promise<void> {
    try {
      await this.playbackService.stopPlaybackSession(session.id);
    } catch (error) {
      console.error('Error stopping playback in background:', error);
    }
  }

  /**
   * Resume playback from background
   */
  private async resumePlaybackFromBackground(session: PlaybackSession): Promise<void> {
    try {
      await this.playbackService.resumePlaybackSession(session.id);
      await this.updateSessionBackgroundState(session.id, false);
    } catch (error) {
      console.error('Error resuming playback from background:', error);
    }
  }

  /**
   * Start background monitoring for a session
   */
  private startBackgroundMonitoring(sessionId: string): void {
    const interval = setInterval(async () => {
      try {
        const session = await this.playbackService.getPlaybackSession(sessionId);
        if (!session) {
          clearInterval(interval);
          return;
        }

        // Check if session should still be playing in background
        if (!this.shouldContinueInBackground(session)) {
          await this.pausePlaybackInBackground(session);
          clearInterval(interval);
          return;
        }

        // Check background time limit
        const backgroundTime = this.getBackgroundTime(session);
        if (backgroundTime > this.settings.maxBackgroundTime) {
          console.log(`Background time limit reached for session ${sessionId}`);
          await this.stopPlaybackInBackground(session);
          clearInterval(interval);
          return;
        }

        // Update session activity
        await this.updateSessionActivity(sessionId);
      } catch (error) {
        console.error('Error in background monitoring:', error);
        clearInterval(interval);
      }
    }, 30000); // Check every 30 seconds
  }

  /**
   * Get active sessions
   */
  private async getActiveSessions(): Promise<PlaybackSession[]> {
    try {
      // This would typically come from the playback service
      // For now, we'll return an empty array
      return [];
    } catch (error) {
      console.error('Error getting active sessions:', error);
      return [];
    }
  }

  /**
   * Update session background state
   */
  private async updateSessionBackgroundState(sessionId: string, isInBackground: boolean): Promise<void> {
    try {
      // Update session in storage
      const data = await AsyncStorage.getItem('playback_sessions');
      if (data) {
        const sessions = JSON.parse(data);
        const sessionIndex = sessions.findIndex((s: PlaybackSession) => s.id === sessionId);
        if (sessionIndex !== -1) {
          sessions[sessionIndex].isInBackground = isInBackground;
          sessions[sessionIndex].lastActivityTime = new Date().toISOString();
          await AsyncStorage.setItem('playback_sessions', JSON.stringify(sessions));
        }
      }
    } catch (error) {
      console.error('Error updating session background state:', error);
    }
  }

  /**
   * Update session activity
   */
  private async updateSessionActivity(sessionId: string): Promise<void> {
    try {
      const data = await AsyncStorage.getItem('playback_sessions');
      if (data) {
        const sessions = JSON.parse(data);
        const sessionIndex = sessions.findIndex((s: PlaybackSession) => s.id === sessionId);
        if (sessionIndex !== -1) {
          sessions[sessionIndex].lastActivityTime = new Date().toISOString();
          await AsyncStorage.setItem('playback_sessions', JSON.stringify(sessions));
        }
      }
    } catch (error) {
      console.error('Error updating session activity:', error);
    }
  }

  /**
   * Get background time for session
   */
  private getBackgroundTime(session: PlaybackSession): number {
    if (!session.isInBackground) return 0;
    
    const now = new Date();
    const lastActivity = new Date(session.lastActivityTime);
    return (now.getTime() - lastActivity.getTime()) / (1000 * 60); // minutes
  }

  /**
   * Load settings from storage
   */
  private async loadSettings(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem('background_playback_settings');
      if (data) {
        this.settings = { ...this.settings, ...JSON.parse(data) };
      }
    } catch (error) {
      console.error('Error loading background playback settings:', error);
    }
  }

  /**
   * Save settings to storage
   */
  public async saveSettings(settings: Partial<BackgroundPlaybackSettings>): Promise<void> {
    try {
      this.settings = { ...this.settings, ...settings };
      await AsyncStorage.setItem('background_playback_settings', JSON.stringify(this.settings));
    } catch (error) {
      console.error('Error saving background playback settings:', error);
    }
  }

  /**
   * Get current settings
   */
  public getSettings(): BackgroundPlaybackSettings {
    return { ...this.settings };
  }

  /**
   * Get current background state
   */
  public getBackgroundState(): BackgroundPlaybackState {
    return { ...this.backgroundState };
  }

  /**
   * Enable/disable background playback
   */
  public async setBackgroundPlaybackEnabled(enabled: boolean): Promise<void> {
    await this.saveSettings({ enabled });
  }

  /**
   * Add content type to allowed list
   */
  public async addAllowedContentType(contentType: string): Promise<void> {
    if (!this.settings.allowedContentTypes.includes(contentType)) {
      const allowedTypes = [...this.settings.allowedContentTypes, contentType];
      await this.saveSettings({ allowedContentTypes: allowedTypes });
    }
  }

  /**
   * Remove content type from allowed list
   */
  public async removeAllowedContentType(contentType: string): Promise<void> {
    const allowedTypes = this.settings.allowedContentTypes.filter(type => type !== contentType);
    await this.saveSettings({ allowedContentTypes: allowedTypes });
  }

  /**
   * Set maximum background time
   */
  public async setMaxBackgroundTime(minutes: number): Promise<void> {
    await this.saveSettings({ maxBackgroundTime: minutes });
  }

  /**
   * Cleanup on app shutdown
   */
  public cleanup(): void {
    AppState.removeEventListener('change', this.handleAppStateChange);
  }
}

export default BackgroundPlaybackManager;
