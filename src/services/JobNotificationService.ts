/**
 * Job Notification Service
 * 
 * Notifies users when jobs are posted with similar roles and higher pay
 * in their work vicinity
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { JobListing } from './JobMarketService';

export interface JobNotification {
  id: string;
  userId: string;
  jobId: string;
  job: JobListing;
  reason: 'similar_role_higher_pay' | 'same_location' | 'preferred_category';
  similarityScore: number; // 0-100
  payDifference: number; // Percentage increase
  distance: number; // km from user location
  notifiedAt: Date;
  read: boolean;
  dismissed: boolean;
}

export interface UserJobPreferences {
  userId: string;
  currentRole?: string;
  currentSalary?: number;
  preferredCategories: string[];
  workLocation?: {
    lat: number;
    lng: number;
    radius: number; // km
  };
  notificationSettings: {
    enabled: boolean;
    minPayIncrease: number; // Percentage
    maxDistance: number; // km
    categories: string[];
  };
}

class JobNotificationService {
  private static instance: JobNotificationService;
  private readonly NOTIFICATIONS_KEY = 'job_notifications';
  private readonly PREFERENCES_KEY = 'job_preferences';
  private notifications: Map<string, JobNotification[]> = new Map(); // userId -> notifications
  private preferences: Map<string, UserJobPreferences> = new Map();

  private constructor() {
    this.loadNotifications();
    this.loadPreferences();
  }

  public static getInstance(): JobNotificationService {
    if (!JobNotificationService.instance) {
      JobNotificationService.instance = new JobNotificationService();
    }
    return JobNotificationService.instance;
  }

  /**
   * Set user job preferences
   */
  async setPreferences(
    userId: string,
    preferences: Partial<UserJobPreferences>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const existing = this.preferences.get(userId) || {
        userId,
        preferredCategories: [],
        notificationSettings: {
          enabled: true,
          minPayIncrease: 10, // Default 10% increase
          maxDistance: 50, // Default 50km
          categories: [],
        },
      };

      const updated: UserJobPreferences = {
        ...existing,
        ...preferences,
        notificationSettings: {
          ...existing.notificationSettings,
          ...preferences.notificationSettings,
        },
      };

      this.preferences.set(userId, updated);
      await this.savePreferences();

      return { success: true };
    } catch (error) {
      console.error('Error setting preferences:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set preferences',
      };
    }
  }

  /**
   * Check new jobs and create notifications
   */
  async checkAndNotify(
    userId: string,
    newJobs: JobListing[],
    userLocation?: { lat: number; lng: number }
  ): Promise<{ notified: number; notifications: JobNotification[] }> {
    try {
      const preferences = this.preferences.get(userId);
      if (!preferences || !preferences.notificationSettings.enabled) {
        return { notified: 0, notifications: [] };
      }

      const notifications: JobNotification[] = [];

      for (const job of newJobs) {
        const shouldNotify = await this.shouldNotifyUser(userId, job, preferences, userLocation);
        
        if (shouldNotify.should) {
          const notification: JobNotification = {
            id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            userId,
            jobId: job.id,
            job,
            reason: shouldNotify.reason,
            similarityScore: shouldNotify.similarityScore,
            payDifference: shouldNotify.payDifference,
            distance: shouldNotify.distance || 0,
            notifiedAt: new Date(),
            read: false,
            dismissed: false,
          };

          notifications.push(notification);
        }
      }

      if (notifications.length > 0) {
        const existing = this.notifications.get(userId) || [];
        existing.push(...notifications);
        this.notifications.set(userId, existing);
        await this.saveNotifications();
      }

      return { notified: notifications.length, notifications };
    } catch (error) {
      console.error('Error checking and notifying:', error);
      return { notified: 0, notifications: [] };
    }
  }

  /**
   * Determine if user should be notified about a job
   */
  private async shouldNotifyUser(
    userId: string,
    job: JobListing,
    preferences: UserJobPreferences,
    userLocation?: { lat: number; lng: number }
  ): Promise<{
    should: boolean;
    reason?: JobNotification['reason'];
    similarityScore: number;
    payDifference: number;
    distance?: number;
  }> {
    // Check category match
    const categoryMatch = preferences.preferredCategories.length === 0 ||
      preferences.preferredCategories.some(cat => 
        job.title.toLowerCase().includes(cat.toLowerCase()) ||
        job.description.toLowerCase().includes(cat.toLowerCase())
      );

    if (!categoryMatch) {
      return { should: false, similarityScore: 0, payDifference: 0 };
    }

    // Check pay increase
    let payDifference = 0;
    if (preferences.currentSalary && job.salary.min) {
      payDifference = ((job.salary.min - preferences.currentSalary) / preferences.currentSalary) * 100;
      
      if (payDifference < preferences.notificationSettings.minPayIncrease) {
        return { should: false, similarityScore: 0, payDifference };
      }
    }

    // Check distance
    let distance = 0;
    if (userLocation && preferences.workLocation && job.location) {
      distance = this.calculateDistance(
        userLocation.lat,
        userLocation.lng,
        job.location.lat || 0,
        job.location.lng || 0
      );

      if (distance > preferences.notificationSettings.maxDistance) {
        return { should: false, similarityScore: 0, payDifference, distance };
      }
    }

    // Calculate similarity score
    const similarityScore = this.calculateSimilarityScore(job, preferences);

    // Determine reason
    let reason: JobNotification['reason'] = 'similar_role_higher_pay';
    if (payDifference > 0) {
      reason = 'similar_role_higher_pay';
    } else if (distance < 10) {
      reason = 'same_location';
    } else {
      reason = 'preferred_category';
    }

    return {
      should: true,
      reason,
      similarityScore,
      payDifference,
      distance,
    };
  }

  /**
   * Calculate similarity score between job and user preferences
   */
  private calculateSimilarityScore(
    job: JobListing,
    preferences: UserJobPreferences
  ): number {
    let score = 0;

    // Role similarity (if current role exists)
    if (preferences.currentRole) {
      const roleSimilarity = this.stringSimilarity(
        preferences.currentRole.toLowerCase(),
        job.title.toLowerCase()
      );
      score += roleSimilarity * 40; // 40% weight
    }

    // Category match
    const categoryMatch = preferences.preferredCategories.some(cat =>
      job.title.toLowerCase().includes(cat.toLowerCase()) ||
      job.description.toLowerCase().includes(cat.toLowerCase())
    );
    if (categoryMatch) {
      score += 30; // 30% weight
    }

    // Skills match (if available)
    if (job.requirements?.skills) {
      // This would compare with user's skills
      score += 30; // 30% weight (simplified)
    }

    return Math.min(100, Math.round(score));
  }

  /**
   * Calculate string similarity (simple Levenshtein-based)
   */
  private stringSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  /**
   * Levenshtein distance
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  /**
   * Calculate distance between two coordinates
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Get notifications for user
   */
  getNotifications(userId: string, unreadOnly: boolean = false): JobNotification[] {
    const notifications = this.notifications.get(userId) || [];
    
    if (unreadOnly) {
      return notifications.filter(n => !n.read && !n.dismissed);
    }
    
    return notifications.filter(n => !n.dismissed);
  }

  /**
   * Mark notification as read
   */
  async markAsRead(userId: string, notificationId: string): Promise<{ success: boolean }> {
    try {
      const notifications = this.notifications.get(userId) || [];
      const notification = notifications.find(n => n.id === notificationId);
      
      if (notification) {
        notification.read = true;
        this.notifications.set(userId, notifications);
        await this.saveNotifications();
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return { success: false };
    }
  }

  /**
   * Dismiss notification
   */
  async dismissNotification(userId: string, notificationId: string): Promise<{ success: boolean }> {
    try {
      const notifications = this.notifications.get(userId) || [];
      const notification = notifications.find(n => n.id === notificationId);
      
      if (notification) {
        notification.dismissed = true;
        this.notifications.set(userId, notifications);
        await this.saveNotifications();
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error dismissing notification:', error);
      return { success: false };
    }
  }

  /**
   * Get user preferences
   */
  getPreferences(userId: string): UserJobPreferences | null {
    return this.preferences.get(userId) || null;
  }

  // Storage methods
  private async loadNotifications(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.NOTIFICATIONS_KEY);
      if (stored) {
        const notificationsMap = JSON.parse(stored);
        Object.entries(notificationsMap).forEach(([userId, notifications]: [string, any[]]) => {
          this.notifications.set(
            userId,
            notifications.map(n => ({
              ...n,
              notifiedAt: new Date(n.notifiedAt),
              job: n.job, // JobListing should be serialized properly
            }))
          );
        });
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  }

  private async saveNotifications(): Promise<void> {
    try {
      const notificationsMap: Record<string, any[]> = {};
      this.notifications.forEach((notifications, userId) => {
        notificationsMap[userId] = notifications;
      });
      await AsyncStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(notificationsMap));
    } catch (error) {
      console.error('Error saving notifications:', error);
    }
  }

  private async loadPreferences(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.PREFERENCES_KEY);
      if (stored) {
        const preferencesMap = JSON.parse(stored);
        Object.entries(preferencesMap).forEach(([userId, prefs]: [string, any]) => {
          this.preferences.set(userId, prefs);
        });
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  }

  private async savePreferences(): Promise<void> {
    try {
      const preferencesMap: Record<string, any> = {};
      this.preferences.forEach((prefs, userId) => {
        preferencesMap[userId] = prefs;
      });
      await AsyncStorage.setItem(this.PREFERENCES_KEY, JSON.stringify(preferencesMap));
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
  }
}

export default JobNotificationService.getInstance();

