/**
 * App Open Tracking Service
 * Tracks app opens without cookies - uses AsyncStorage only
 * Privacy-first: All data stored locally, no external tracking
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, AppStateStatus } from 'react-native';

interface AppOpenData {
  signupDate: string | null;
  firstOpenDate: string;
  totalOpens: number;
  lastOpenDate: string;
  lastReviewPromptDate: string | null;
  reviewPromptDismissed: boolean;
  reviewCompleted: boolean;
}

class AppOpenTrackingService {
  private static instance: AppOpenTrackingService;
  private readonly STORAGE_KEY_PREFIX = 'app_open_tracking_';
  private appStateSubscription: any = null;

  public static getInstance(): AppOpenTrackingService {
    if (!AppOpenTrackingService.instance) {
      AppOpenTrackingService.instance = new AppOpenTrackingService();
    }
    return AppOpenTrackingService.instance;
  }

  private constructor() {
    this.setupAppStateListener();
  }

  /**
   * Track app open when user signs up
   * Privacy-first: Only stores locally via AsyncStorage
   */
  public async trackSignup(userId: string): Promise<void> {
    try {
      const data = await this.getTrackingData(userId);
      const now = new Date().toISOString();
      
      data.signupDate = now;
      data.firstOpenDate = data.firstOpenDate || now;
      data.lastOpenDate = now;
      data.totalOpens = data.totalOpens || 1;
      
      await this.saveTrackingData(userId, data);
    } catch (error) {
      console.error('Error tracking signup:', error);
    }
  }

  /**
   * Track app open event
   * Privacy-first: Only stores locally via AsyncStorage
   */
  public async trackAppOpen(userId: string): Promise<void> {
    try {
      const data = await this.getTrackingData(userId);
      const now = new Date().toISOString();
      
      data.firstOpenDate = data.firstOpenDate || now;
      data.lastOpenDate = now;
      data.totalOpens = (data.totalOpens || 0) + 1;
      
      await this.saveTrackingData(userId, data);
    } catch (error) {
      console.error('Error tracking app open:', error);
    }
  }

  /**
   * Check if user should see review prompt
   */
  public async shouldShowReviewPrompt(userId: string): Promise<boolean> {
    try {
      const data = await this.getTrackingData(userId);
      
      // Don't show if already completed or dismissed permanently
      if (data.reviewCompleted || (data.reviewPromptDismissed && !this.shouldRetryAfterDismissal(data))) {
        return false;
      }

      // Must have signup date
      if (!data.signupDate) {
        return false;
      }

      const signupDate = new Date(data.signupDate);
      const daysSinceSignup = (Date.now() - signupDate.getTime()) / (1000 * 60 * 60 * 24);

      // Criteria for showing review prompt:
      // 1. At least 3 days since signup OR
      // 2. At least 10 app opens OR
      // 3. Immediate show for new signups (after first session)
      const hasMinimumDays = daysSinceSignup >= 3;
      const hasMinimumOpens = (data.totalOpens || 0) >= 10;
      const isImmediateShow = daysSinceSignup < 1 && (data.totalOpens || 0) >= 2;

      // Don't show too frequently (at least 7 days between prompts)
      const lastPromptDate = data.lastReviewPromptDate 
        ? new Date(data.lastReviewPromptDate)
        : null;
      const daysSinceLastPrompt = lastPromptDate
        ? (Date.now() - lastPromptDate.getTime()) / (1000 * 60 * 60 * 24)
        : 999;

      if (daysSinceLastPrompt < 7 && !isImmediateShow) {
        return false;
      }

      return hasMinimumDays || hasMinimumOpens || isImmediateShow;
    } catch (error) {
      console.error('Error checking review prompt:', error);
      return false;
    }
  }

  /**
   * Mark review prompt as shown
   */
  public async markPromptShown(userId: string): Promise<void> {
    try {
      const data = await this.getTrackingData(userId);
      data.lastReviewPromptDate = new Date().toISOString();
      await this.saveTrackingData(userId, data);
    } catch (error) {
      console.error('Error marking prompt shown:', error);
    }
  }

  /**
   * Mark review as dismissed (user said "Maybe Later")
   */
  public async markPromptDismissed(userId: string, permanently: boolean = false): Promise<void> {
    try {
      const data = await this.getTrackingData(userId);
      data.reviewPromptDismissed = permanently;
      data.lastReviewPromptDate = new Date().toISOString();
      await this.saveTrackingData(userId, data);
    } catch (error) {
      console.error('Error marking prompt dismissed:', error);
    }
  }

  /**
   * Mark review as completed
   */
  public async markReviewCompleted(userId: string): Promise<void> {
    try {
      const data = await this.getTrackingData(userId);
      data.reviewCompleted = true;
      await this.saveTrackingData(userId, data);
    } catch (error) {
      console.error('Error marking review completed:', error);
    }
  }

  /**
   * Get tracking data
   * Privacy-first: Only reads from local AsyncStorage
   */
  private async getTrackingData(userId: string): Promise<AppOpenData> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${userId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        return JSON.parse(data);
      }
      return {
        signupDate: null,
        firstOpenDate: new Date().toISOString(),
        totalOpens: 0,
        lastOpenDate: new Date().toISOString(),
        lastReviewPromptDate: null,
        reviewPromptDismissed: false,
        reviewCompleted: false,
      };
    } catch (error) {
      console.error('Error getting tracking data:', error);
      return {
        signupDate: null,
        firstOpenDate: new Date().toISOString(),
        totalOpens: 0,
        lastOpenDate: new Date().toISOString(),
        lastReviewPromptDate: null,
        reviewPromptDismissed: false,
        reviewCompleted: false,
      };
    }
  }

  /**
   * Save tracking data
   * Privacy-first: Only stores locally via AsyncStorage, no cookies
   */
  private async saveTrackingData(userId: string, data: AppOpenData): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving tracking data:', error);
    }
  }

  /**
   * Check if we should retry after dismissal
   */
  private shouldRetryAfterDismissal(data: AppOpenData): boolean {
    if (!data.lastReviewPromptDate) return true;
    
    const lastPrompt = new Date(data.lastReviewPromptDate);
    const daysSince = (Date.now() - lastPrompt.getTime()) / (1000 * 60 * 60 * 24);
    
    // Retry after 30 days if dismissed
    return daysSince >= 30;
  }

  /**
   * Setup app state listener to track app opens
   */
  private setupAppStateListener(): void {
    let appState = AppState.currentState;
    
    this.appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (appState.match(/inactive|background/) && nextAppState === 'active') {
        // App came to foreground
        // Note: We'll call trackAppOpen manually when we have userId
      }
      appState = nextAppState;
    });
  }

  /**
   * Cleanup
   */
  public cleanup(): void {
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
    }
  }
}

export default AppOpenTrackingService;



