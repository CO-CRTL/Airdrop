/**
 * Review Prompt Service
 * Manages review prompts for Google Play, Apple App Store, and Unity
 * Privacy-first: Uses AsyncStorage only, no cookies or external tracking
 */

import { Platform, Linking, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import AppOpenTrackingService from './AppOpenTrackingService';

interface ReviewPromptConfig {
  googlePlayAppId?: string;
  appleAppId?: string;
  unityStoreUrl?: string;
}

class ReviewPromptService {
  private static instance: ReviewPromptService;
  private trackingService: AppOpenTrackingService;
  private readonly NOTIFICATION_KEY_PREFIX = 'review_notification_';
  private config: ReviewPromptConfig = {};

  public static getInstance(): ReviewPromptService {
    if (!ReviewPromptService.instance) {
      ReviewPromptService.instance = new ReviewPromptService();
    }
    return ReviewPromptService.instance;
  }

  private constructor() {
    this.trackingService = AppOpenTrackingService.getInstance();
  }

  /**
   * Configure store URLs
   */
  public configure(config: ReviewPromptConfig): void {
    this.config = config;
  }

  /**
   * Get store URL for current platform
   */
  public getStoreUrl(): string | null {
    if (Platform.OS === 'android') {
      if (this.config.googlePlayAppId) {
        return `https://play.google.com/store/apps/details?id=${this.config.googlePlayAppId}`;
      }
      return 'https://play.google.com/store/apps';
    } else if (Platform.OS === 'ios') {
      if (this.config.appleAppId) {
        return `https://apps.apple.com/app/id${this.config.appleAppId}`;
      }
      return 'https://apps.apple.com';
    } else if (Platform.OS === 'web') {
      if (this.config.unityStoreUrl) {
        return this.config.unityStoreUrl;
      }
    }
    return null;
  }

  /**
   * Open store review page
   */
  public async openStoreReview(userId: string): Promise<void> {
    try {
      const url = this.getStoreUrl();
      if (!url) {
        Alert.alert('Unavailable', 'Store link not configured for this platform.');
        return;
      }

      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
        await this.trackingService.markReviewCompleted(userId);
        
        // Mark as completed in AsyncStorage
        const key = `${this.NOTIFICATION_KEY_PREFIX}${userId}_completed`;
        await AsyncStorage.setItem(key, 'true');
      } else {
        Alert.alert('Error', 'Cannot open store link.');
      }
    } catch (error) {
      console.error('Error opening store review:', error);
      Alert.alert('Error', 'Failed to open store.');
    }
  }

  /**
   * Schedule review reminder notification
   * Privacy-first: Uses local notifications only
   */
  public async scheduleReviewReminder(userId: string, daysFromNow: number = 3): Promise<void> {
    try {
      const notificationId = `${this.NOTIFICATION_KEY_PREFIX}${userId}`;
      
      // Cancel existing reminder
      try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
      } catch (e) {
        // Ignore if notification doesn't exist
      }

      // Schedule new reminder
      await Notifications.scheduleNotificationAsync({
        identifier: notificationId,
        content: {
          title: 'Enjoying the app?',
          body: 'Your feedback helps us improve! Would you mind leaving a review?',
          data: { type: 'review_reminder', userId },
        },
        trigger: {
          seconds: daysFromNow * 24 * 60 * 60,
        },
      });
    } catch (error) {
      console.error('Error scheduling review reminder:', error);
    }
  }

  /**
   * Cancel review reminder notification
   */
  public async cancelReviewReminder(userId: string): Promise<void> {
    try {
      const notificationId = `${this.NOTIFICATION_KEY_PREFIX}${userId}`;
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      
      // Also cancel recurring reminders
      for (let i = 1; i <= 4; i++) {
        const recurringId = `review_reminder_recurring_${userId}_${i}`;
        try {
          await Notifications.cancelScheduledNotificationAsync(recurringId);
        } catch (e) {
          // Ignore if doesn't exist
        }
      }
    } catch (error) {
      console.error('Error canceling review reminder:', error);
    }
  }

  /**
   * Schedule routine reminders (weekly if not reviewed)
   * Privacy-first: Uses local notifications only
   */
  public async setupRoutineReminders(userId: string): Promise<void> {
    try {
      const hasCompleted = await this.hasCompletedReview(userId);
      if (hasCompleted) {
        return; // Don't schedule if already reviewed
      }

      // Schedule recurring reminder (every 7 days)
      const reminderId = `review_reminder_recurring_${userId}`;
      
      // Cancel existing
      for (let i = 1; i <= 4; i++) {
        try {
          await Notifications.cancelScheduledNotificationAsync(`${reminderId}_${i}`);
        } catch (e) {
          // Ignore
        }
      }

      // Schedule multiple future notifications (since Expo doesn't support true recurring)
      const notifications = [];
      for (let i = 1; i <= 4; i++) {
        notifications.push({
          identifier: `${reminderId}_${i}`,
          content: {
            title: 'Your feedback matters!',
            body: 'Help us grow by leaving a review on the app store.',
            data: { type: 'review_reminder', userId },
          },
          trigger: {
            seconds: i * 7 * 24 * 60 * 60, // Every 7 days
          },
        });
      }

      for (const notification of notifications) {
        await Notifications.scheduleNotificationAsync(notification);
      }
    } catch (error) {
      console.error('Error setting up routine reminders:', error);
    }
  }

  /**
   * Check if user has completed review
   * Privacy-first: Only checks local AsyncStorage
   */
  private async hasCompletedReview(userId: string): Promise<boolean> {
    try {
      const key = `${this.NOTIFICATION_KEY_PREFIX}${userId}_completed`;
      const completed = await AsyncStorage.getItem(key);
      return completed === 'true';
    } catch (error) {
      return false;
    }
  }
}

export default ReviewPromptService;



