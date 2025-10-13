import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentUser } from 'aws-amplify/auth';

export interface Notification {
  id: string;
  userId: string;
  type: 'post' | 'donation' | 'viral' | 'ecommerce' | 'ai_generation' | 'livestream';
  title: string;
  message: string;
  data?: any;
  read: boolean;
  timestamp: string;
  priority: 'low' | 'medium' | 'high';
}

export interface NotificationSettings {
  userId: string;
  enablePushNotifications: boolean;
  enableEmailNotifications: boolean;
  notificationTypes: {
    posts: boolean;
    donations: boolean;
    viral: boolean;
    ecommerce: boolean;
    aiGeneration: boolean;
    livestream: boolean;
  };
  quietHours: {
    enabled: boolean;
    startTime: string; // HH:MM format
    endTime: string;   // HH:MM format
  };
}

class NotificationService {
  private static instance: NotificationService;
  private readonly STORAGE_KEY = 'notifications';
  private readonly SETTINGS_KEY = 'notification_settings';

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Send notification to user
   */
  public async sendNotification(notification: Omit<Notification, 'id' | 'userId' | 'timestamp' | 'read'>): Promise<void> {
    try {
      const user = await getCurrentUser();
      const settings = await this.getNotificationSettings();
      
      // Check if user wants this type of notification
      if (!this.shouldSendNotification(notification.type, settings)) {
        return;
      }

      // Check quiet hours
      if (this.isQuietHours(settings.quietHours)) {
        return;
      }

      const fullNotification: Notification = {
        ...notification,
        id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: user.userId,
        timestamp: new Date().toISOString(),
        read: false
      };

      await this.storeNotification(fullNotification);
      
      // Send push notification if enabled
      if (settings.enablePushNotifications) {
        await this.sendPushNotification(fullNotification);
      }
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  /**
   * Get user's notifications
   */
  public async getUserNotifications(limit: number = 50): Promise<Notification[]> {
    try {
      const user = await getCurrentUser();
      const key = `${this.STORAGE_KEY}_${user.userId}`;
      const data = await AsyncStorage.getItem(key);
      
      if (!data) return [];

      const notifications: Notification[] = JSON.parse(data);
      return notifications
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  /**
   * Mark notification as read
   */
  public async markAsRead(notificationId: string): Promise<void> {
    try {
      const user = await getCurrentUser();
      const key = `${this.STORAGE_KEY}_${user.userId}`;
      const data = await AsyncStorage.getItem(key);
      
      if (!data) return;

      const notifications: Notification[] = JSON.parse(data);
      const updatedNotifications = notifications.map(notif => 
        notif.id === notificationId ? { ...notif, read: true } : notif
      );

      await AsyncStorage.setItem(key, JSON.stringify(updatedNotifications));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  /**
   * Mark all notifications as read
   */
  public async markAllAsRead(): Promise<void> {
    try {
      const user = await getCurrentUser();
      const key = `${this.STORAGE_KEY}_${user.userId}`;
      const data = await AsyncStorage.getItem(key);
      
      if (!data) return;

      const notifications: Notification[] = JSON.parse(data);
      const updatedNotifications = notifications.map(notif => ({ ...notif, read: true }));

      await AsyncStorage.setItem(key, JSON.stringify(updatedNotifications));
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }

  /**
   * Get unread notification count
   */
  public async getUnreadCount(): Promise<number> {
    try {
      const notifications = await this.getUserNotifications();
      return notifications.filter(notif => !notif.read).length;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Get notification settings
   */
  public async getNotificationSettings(): Promise<NotificationSettings> {
    try {
      const user = await getCurrentUser();
      const key = `${this.SETTINGS_KEY}_${user.userId}`;
      const data = await AsyncStorage.getItem(key);
      
      if (data) {
        return JSON.parse(data);
      }

      // Default settings
      const defaultSettings: NotificationSettings = {
        userId: user.userId,
        enablePushNotifications: true,
        enableEmailNotifications: false,
        notificationTypes: {
          posts: true,
          donations: true,
          viral: true,
          ecommerce: true,
          aiGeneration: false,
          livestream: true
        },
        quietHours: {
          enabled: false,
          startTime: '22:00',
          endTime: '08:00'
        }
      };

      await this.updateNotificationSettings(defaultSettings);
      return defaultSettings;
    } catch (error) {
      console.error('Error getting notification settings:', error);
      throw error;
    }
  }

  /**
   * Update notification settings
   */
  public async updateNotificationSettings(settings: NotificationSettings): Promise<void> {
    try {
      const user = await getCurrentUser();
      const key = `${this.SETTINGS_KEY}_${user.userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(settings));
    } catch (error) {
      console.error('Error updating notification settings:', error);
      throw error;
    }
  }

  /**
   * Send post notification
   */
  public async sendPostNotification(postId: string, postTitle: string, creatorName: string): Promise<void> {
    await this.sendNotification({
      type: 'post',
      title: 'New Post',
      message: `${creatorName} posted: "${postTitle}"`,
      data: { postId, creatorName },
      priority: 'medium'
    });
  }

  /**
   * Send donation notification
   */
  public async sendDonationNotification(
    donationId: string, 
    amount: number, 
    currency: string, 
    donorName: string,
    contentTitle: string
  ): Promise<void> {
    await this.sendNotification({
      type: 'donation',
      title: 'Donation Received',
      message: `${donorName} donated ${amount} ${currency} for "${contentTitle}"`,
      data: { donationId, amount, currency, donorName, contentTitle },
      priority: 'high'
    });
  }

  /**
   * Send viral content notification
   */
  public async sendViralNotification(
    contentId: string, 
    contentTitle: string, 
    views: number,
    earnings: number
  ): Promise<void> {
    await this.sendNotification({
      type: 'viral',
      title: 'Content Going Viral!',
      message: `"${contentTitle}" has ${views.toLocaleString()} views and earned ${earnings} ADA`,
      data: { contentId, contentTitle, views, earnings },
      priority: 'high'
    });
  }

  /**
   * Send ecommerce notification
   */
  public async sendEcommerceNotification(
    transactionId: string,
    productName: string,
    amount: number,
    currency: string,
    buyerName: string
  ): Promise<void> {
    await this.sendNotification({
      type: 'ecommerce',
      title: 'Product Sold',
      message: `${buyerName} bought "${productName}" for ${amount} ${currency}`,
      data: { transactionId, productName, amount, currency, buyerName },
      priority: 'high'
    });
  }

  /**
   * Send AI generation notification
   */
  public async sendAIGenerationNotification(
    generationId: string,
    generationType: string,
    pointsUsed: number
  ): Promise<void> {
    await this.sendNotification({
      type: 'ai_generation',
      title: 'AI Generation Complete',
      message: `Your ${generationType} has been generated successfully (${pointsUsed} points used)`,
      data: { generationId, generationType, pointsUsed },
      priority: 'low'
    });
  }

  /**
   * Send livestream notification
   */
  public async sendLivestreamNotification(
    streamId: string,
    streamTitle: string,
    streamerName: string,
    viewers: number
  ): Promise<void> {
    await this.sendNotification({
      type: 'livestream',
      title: 'Live Stream',
      message: `${streamerName} is live: "${streamTitle}" (${viewers} viewers)`,
      data: { streamId, streamTitle, streamerName, viewers },
      priority: 'medium'
    });
  }

  /**
   * Check if notification should be sent based on settings
   */
  private shouldSendNotification(type: Notification['type'], settings: NotificationSettings): boolean {
    switch (type) {
      case 'post':
        return settings.notificationTypes.posts;
      case 'donation':
        return settings.notificationTypes.donations;
      case 'viral':
        return settings.notificationTypes.viral;
      case 'ecommerce':
        return settings.notificationTypes.ecommerce;
      case 'ai_generation':
        return settings.notificationTypes.aiGeneration;
      case 'livestream':
        return settings.notificationTypes.livestream;
      default:
        return true;
    }
  }

  /**
   * Check if current time is within quiet hours
   */
  private isQuietHours(quietHours: NotificationSettings['quietHours']): boolean {
    if (!quietHours.enabled) return false;

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    const [startHour, startMin] = quietHours.startTime.split(':').map(Number);
    const [endHour, endMin] = quietHours.endTime.split(':').map(Number);
    
    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;

    if (startTime <= endTime) {
      // Same day quiet hours (e.g., 22:00 to 08:00)
      return currentTime >= startTime || currentTime <= endTime;
    } else {
      // Overnight quiet hours (e.g., 22:00 to 08:00)
      return currentTime >= startTime || currentTime <= endTime;
    }
  }

  /**
   * Store notification locally
   */
  private async storeNotification(notification: Notification): Promise<void> {
    try {
      const user = await getCurrentUser();
      const key = `${this.STORAGE_KEY}_${user.userId}`;
      const data = await AsyncStorage.getItem(key);
      
      let notifications: Notification[] = [];
      if (data) {
        notifications = JSON.parse(data);
      }

      notifications.unshift(notification);
      
      // Keep only last 100 notifications
      if (notifications.length > 100) {
        notifications = notifications.slice(0, 100);
      }

      await AsyncStorage.setItem(key, JSON.stringify(notifications));
    } catch (error) {
      console.error('Error storing notification:', error);
    }
  }

  /**
   * Send push notification (placeholder)
   */
  private async sendPushNotification(notification: Notification): Promise<void> {
    // This would integrate with your push notification service
    console.log('Sending push notification:', notification);
  }
}

export default NotificationService;