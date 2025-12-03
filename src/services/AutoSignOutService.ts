import { AppState, AppStateStatus } from 'react-native';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SmartPlaybackControlService from './SmartPlaybackControlService';
import VideoStreamingService from './VideoStreamingService';

export interface AutoSignOutConfig {
  enabled: boolean;
  timeoutMinutes: number; // 1, 3, 7, or 15 minutes
  backgroundTimeoutMinutes: number;
  showWarning: boolean;
  warningSeconds: number; // 20 seconds warning countdown
}

export type TimeoutMinutesOption = 1 | 3 | 7 | 15 | 60;

class AutoSignOutService {
  private static instance: AutoSignOutService;
  private config: AutoSignOutConfig;
  private lastActivity: number = Date.now();
  private backgroundTime: number | null = null;
  private warningTimer: NodeJS.Timeout | null = null;
  private signOutTimer: NodeJS.Timeout | null = null;
  private isBackgrounded: boolean = false;
  private onSignOutCallback: (() => void) | null = null;
  private onWarningCallback: (() => void) | null = null;
  private currentUserId: string | null = null;

  private constructor() {
    this.config = {
      enabled: true,
      timeoutMinutes: 60, // 60 minutes of inactivity (default)
      backgroundTimeoutMinutes: 5, // 5 minutes in background
      showWarning: true,
      warningSeconds: 20, // Show warning 20 seconds before sign out
    };

    this.setupAppStateListener();
    this.startActivityTracking();
  }

  public static getInstance(): AutoSignOutService {
    if (!AutoSignOutService.instance) {
      AutoSignOutService.instance = new AutoSignOutService();
    }
    return AutoSignOutService.instance;
  }

  /**
   * Configure auto sign-out settings
   */
  public configure(config: Partial<AutoSignOutConfig>): void {
    this.config = { ...this.config, ...config };
    this.saveConfig();
  }

  /**
   * Set callback for when user is signed out
   */
  public setSignOutCallback(callback: () => void): void {
    this.onSignOutCallback = callback;
  }

  /**
   * Set callback for when warning should be shown
   */
  public setWarningCallback(callback: () => void): void {
    this.onWarningCallback = callback;
  }

  /**
   * Set current user ID for content playing checks
   */
  public setCurrentUserId(userId: string | null): void {
    this.currentUserId = userId;
  }

  /**
   * Check if content is currently playing
   */
  private async isContentPlaying(): Promise<boolean> {
    try {
      // Check VideoStreamingService for any playing videos
      const videoService = VideoStreamingService.getInstance();
      const playerState = videoService.getPlayerState('default');
      if (playerState.isPlaying) {
        return true;
      }

      // Check all player states (in case there are multiple players)
      // VideoStreamingService uses a Map, but we can check the default player
      // For now, checking default player is sufficient
      
      // Note: SmartPlaybackControlService doesn't expose active sessions yet
      // but this covers the main video playback use case
      return false;
    } catch (error) {
      console.error('Error checking if content is playing:', error);
      return false;
    }
  }

  /**
   * Start tracking user activity
   */
  public startActivityTracking(): void {
    this.lastActivity = Date.now();
    this.clearTimers();
    this.startTimers().catch(error => {
      console.error('Error starting timers:', error);
    });
  }

  /**
   * Update last activity time (call this on user interactions)
   */
  public updateActivity(): void {
    this.lastActivity = Date.now();
    this.clearTimers();
    this.startTimers().catch(error => {
      console.error('Error starting timers:', error);
    });
  }

  /**
   * Pause auto sign-out (e.g., during important operations)
   */
  public pause(): void {
    this.clearTimers();
  }

  /**
   * Resume auto sign-out
   */
  public resume(): void {
    this.startTimers().catch(error => {
      console.error('Error starting timers:', error);
    });
  }

  /**
   * Disable auto sign-out
   */
  public disable(): void {
    this.config.enabled = false;
    this.clearTimers();
    this.saveConfig();
  }

  /**
   * Enable auto sign-out
   */
  public enable(): void {
    this.config.enabled = true;
    this.startTimers().catch(error => {
      console.error('Error starting timers:', error);
    });
    this.saveConfig();
  }

  /**
   * Force sign out immediately
   */
  public forceSignOut(): void {
    this.clearTimers();
    this.performSignOut();
  }

  /**
   * Get current configuration
   */
  public getConfig(): AutoSignOutConfig {
    return { ...this.config };
  }

  /**
   * Get time until auto sign-out
   */
  public getTimeUntilSignOut(): number {
    if (!this.config.enabled) return -1;

    const timeoutMs = this.isBackgrounded 
      ? this.config.backgroundTimeoutMinutes * 60 * 1000
      : this.config.timeoutMinutes * 60 * 1000;
    
    const timeSinceActivity = Date.now() - this.lastActivity;
    const timeRemaining = timeoutMs - timeSinceActivity;
    
    return Math.max(0, timeRemaining);
  }

  /**
   * Check if user is about to be signed out
   */
  public isSignOutImminent(): boolean {
    const timeRemaining = this.getTimeUntilSignOut();
    return timeRemaining > 0 && timeRemaining <= (this.config.warningSeconds * 1000);
  }

  /**
   * Setup app state listener for background/foreground detection
   */
  private setupAppStateListener(): void {
    AppState.addEventListener('change', this.handleAppStateChange);
  }

  /**
   * Handle app state changes
   */
  private handleAppStateChange = (nextAppState: AppStateStatus): void => {
    if (nextAppState === 'background') {
      this.handleBackground();
    } else if (nextAppState === 'active') {
      this.handleForeground();
    }
  };

  /**
   * Handle app going to background
   */
  private handleBackground(): void {
    this.isBackgrounded = true;
    this.backgroundTime = Date.now();
    this.clearTimers();
    
    if (this.config.enabled) {
      // Start background timeout
      this.signOutTimer = setTimeout(() => {
        this.performSignOut();
      }, this.config.backgroundTimeoutMinutes * 60 * 1000);
    }
  }

  /**
   * Handle app coming to foreground
   */
  private handleForeground(): void {
    this.isBackgrounded = false;
    
    if (this.backgroundTime) {
      const backgroundDuration = Date.now() - this.backgroundTime;
      const backgroundTimeoutMs = this.config.backgroundTimeoutMinutes * 60 * 1000;
      
      // If user was in background too long, sign out immediately
      if (backgroundDuration >= backgroundTimeoutMs) {
        this.performSignOut();
        return;
      }
      
      // Update last activity to current time
      this.lastActivity = Date.now();
    }
    
    this.backgroundTime = null;
    this.clearTimers();
    this.startTimers().catch(error => {
      console.error('Error starting timers:', error);
    });
  }

  /**
   * Check if user has active nodes (ECO, LITE, OP)
   */
  private async hasActiveNodes(): Promise<boolean> {
    if (!this.currentUserId) return false;
    
    try {
      const MiningService = require('./MiningService').default;
      const miningService = MiningService.getInstance();
      const status = await miningService.getMiningStatus(this.currentUserId);
      
      return (
        (status.ecoNode?.enabled ?? false) ||
        (status.liteNode?.enabled ?? false) ||
        (status.operator?.enabled ?? false)
      );
    } catch (error) {
      console.error('Error checking active nodes:', error);
      return false;
    }
  }

  /**
   * Start warning and sign-out timers
   */
  private async startTimers(): Promise<void> {
    if (!this.config.enabled) return;

    // Check if content is playing - if so, don't start timers
    const isPlaying = await this.isContentPlaying();
    if (isPlaying) {
      console.log('Content is playing, pausing auto sign-out timer');
      return;
    }

    // Check if user has active nodes - if yes, use 60 mins, otherwise 7 mins
    const hasNodes = await this.hasActiveNodes();
    const timeoutMinutes = hasNodes ? 60 : 7;
    const timeoutMs = timeoutMinutes * 60 * 1000;
    const warningMs = this.config.warningSeconds * 1000;

    // Start warning timer (20 seconds before sign out)
    if (this.config.showWarning && warningMs < timeoutMs) {
      this.warningTimer = setTimeout(async () => {
        // Check again if content is playing before showing warning
        const stillPlaying = await this.isContentPlaying();
        if (!stillPlaying) {
          this.showWarning();
        } else {
          // Content started playing, reset timers
          this.updateActivity();
        }
      }, timeoutMs - warningMs);
    }

    // Start sign-out timer
    this.signOutTimer = setTimeout(async () => {
      // Final check before signing out
      const stillPlaying = await this.isContentPlaying();
      if (!stillPlaying) {
        this.performSignOut();
      } else {
        // Content is playing, reset timers
        this.updateActivity();
      }
    }, timeoutMs);
  }

  /**
   * Clear all timers
   */
  private clearTimers(): void {
    if (this.warningTimer) {
      clearTimeout(this.warningTimer);
      this.warningTimer = null;
    }
    
    if (this.signOutTimer) {
      clearTimeout(this.signOutTimer);
      this.signOutTimer = null;
    }
  }

  /**
   * Show warning before sign-out (triggers on-screen overlay)
   */
  private showWarning(): void {
    if (this.onWarningCallback) {
      this.onWarningCallback();
    }
  }

  /**
   * User tapped "Stay Logged In" from warning overlay
   */
  public handleStayLoggedIn(): void {
    this.updateActivity();
  }

  /**
   * Perform the actual sign-out
   */
  private performSignOut(): void {
    this.clearTimers();
    
    // Show sign-out notification
    Alert.alert(
      'Session Expired',
      'You have been automatically signed out due to inactivity.',
      [
        {
          text: 'OK',
          onPress: () => {
            if (this.onSignOutCallback) {
              this.onSignOutCallback();
            }
          },
        },
      ],
      { cancelable: false }
    );
  }

  /**
   * Save configuration to storage
   */
  private async saveConfig(): Promise<void> {
    try {
      await AsyncStorage.setItem('autoSignOutConfig', JSON.stringify(this.config));
    } catch (error) {
      console.error('Error saving auto sign-out config:', error);
    }
  }

  /**
   * Load configuration from storage
   */
  public async loadConfig(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('autoSignOutConfig');
      if (stored) {
        const config = JSON.parse(stored);
        this.config = { ...this.config, ...config };
      }
    } catch (error) {
      console.error('Error loading auto sign-out config:', error);
    }
  }

  /**
   * Reset to default configuration
   */
  public resetToDefaults(): void {
    this.config = {
      enabled: true,
      timeoutMinutes: 60,
      backgroundTimeoutMinutes: 5,
      showWarning: true,
      warningSeconds: 20,
    };
    this.saveConfig();
  }

  /**
   * Set timeout minutes (1, 3, 7, 15, or 60)
   */
  public setTimeoutMinutes(minutes: TimeoutMinutesOption): void {
    if (![1, 3, 7, 15, 60].includes(minutes)) {
      throw new Error('Timeout minutes must be 1, 3, 7, 15, or 60');
    }
    this.config.timeoutMinutes = minutes;
    this.saveConfig();
    this.updateActivity(); // Restart timers with new timeout
  }

  /**
   * Clean up resources
   */
  public destroy(): void {
    this.clearTimers();
    AppState.removeEventListener('change', this.handleAppStateChange);
  }
}

const AutoSignOutServiceInstance = AutoSignOutService.getInstance();
export default AutoSignOutServiceInstance;
