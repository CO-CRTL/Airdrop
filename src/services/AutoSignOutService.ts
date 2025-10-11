import { AppState, AppStateStatus } from 'react-native';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AutoSignOutConfig {
  enabled: boolean;
  timeoutMinutes: number;
  backgroundTimeoutMinutes: number;
  showWarning: boolean;
  warningMinutes: number;
}

class AutoSignOutService {
  private static instance: AutoSignOutService;
  private config: AutoSignOutConfig;
  private lastActivity: number = Date.now();
  private backgroundTime: number | null = null;
  private warningTimer: NodeJS.Timeout | null = null;
  private signOutTimer: NodeJS.Timeout | null = null;
  private isBackgrounded: boolean = false;
  private onSignOutCallback: (() => void) | null = null;

  private constructor() {
    this.config = {
      enabled: true,
      timeoutMinutes: 30, // 30 minutes of inactivity
      backgroundTimeoutMinutes: 5, // 5 minutes in background
      showWarning: true,
      warningMinutes: 5, // Show warning 5 minutes before sign out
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
   * Start tracking user activity
   */
  public startActivityTracking(): void {
    this.lastActivity = Date.now();
    this.clearTimers();
    this.startTimers();
  }

  /**
   * Update last activity time (call this on user interactions)
   */
  public updateActivity(): void {
    this.lastActivity = Date.now();
    this.clearTimers();
    this.startTimers();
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
    this.startTimers();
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
    this.startTimers();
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
    return timeRemaining > 0 && timeRemaining <= (this.config.warningMinutes * 60 * 1000);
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
    this.startTimers();
  }

  /**
   * Start warning and sign-out timers
   */
  private startTimers(): void {
    if (!this.config.enabled) return;

    const timeoutMs = this.config.timeoutMinutes * 60 * 1000;
    const warningMs = this.config.warningMinutes * 60 * 1000;

    // Start warning timer
    if (this.config.showWarning && warningMs < timeoutMs) {
      this.warningTimer = setTimeout(() => {
        this.showWarning();
      }, timeoutMs - warningMs);
    }

    // Start sign-out timer
    this.signOutTimer = setTimeout(() => {
      this.performSignOut();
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
   * Show warning before sign-out
   */
  private showWarning(): void {
    const timeRemaining = this.getTimeUntilSignOut();
    const minutesRemaining = Math.ceil(timeRemaining / (60 * 1000));
    
    Alert.alert(
      'Session Timeout Warning',
      `Your session will expire in ${minutesRemaining} minute(s) due to inactivity. Tap "Stay Logged In" to continue your session.`,
      [
        {
          text: 'Stay Logged In',
          onPress: () => {
            this.updateActivity();
          },
        },
        {
          text: 'Sign Out Now',
          onPress: () => {
            this.performSignOut();
          },
          style: 'destructive',
        },
      ],
      { cancelable: false }
    );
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
      timeoutMinutes: 30,
      backgroundTimeoutMinutes: 5,
      showWarning: true,
      warningMinutes: 5,
    };
    this.saveConfig();
  }

  /**
   * Clean up resources
   */
  public destroy(): void {
    this.clearTimers();
    AppState.removeEventListener('change', this.handleAppStateChange);
  }
}

export default AutoSignOutService.getInstance();
