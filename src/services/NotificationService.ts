import { Platform, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface NotificationData {
  id: string;
  title: string;
  body: string;
  type: 'wallet_influx' | 'price_alert' | 'reward_boost' | 'social_activity' | 'system_update' | 'achievement' | 'market_trend';
  priority: 'high' | 'medium' | 'low';
  data?: any;
  scheduledFor?: Date;
}

class NotificationService {
  private static instance: NotificationService;
  private isInitialized = false;
  private notificationListeners: any[] = [];

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    try {
      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Notification permission denied');
        return false;
      }

      // Configure notification channel for Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Cardano Wallet',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#3154A5',
        });

        // High priority channel for important notifications
        await Notifications.setNotificationChannelAsync('high-priority', {
          name: 'High Priority',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF6B6B',
        });
      }

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Error initializing notifications:', error);
      return false;
    }
  }

  // Send immediate notification
  async sendNotification(notification: Omit<NotificationData, 'id'>): Promise<string | null> {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initialize();
        if (!initialized) return null;
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: notification.data || {},
          sound: 'default',
          priority: notification.priority === 'high' ? Notifications.AndroidNotificationPriority.MAX : Notifications.AndroidNotificationPriority.DEFAULT,
        },
        trigger: null, // Send immediately
      });

      return notificationId;
    } catch (error) {
      console.error('Error sending notification:', error);
      return null;
    }
  }

  // Schedule notification for later
  async scheduleNotification(notification: Omit<NotificationData, 'id'>, scheduledFor: Date): Promise<string | null> {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initialize();
        if (!initialized) return null;
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: notification.data || {},
          sound: 'default',
          priority: notification.priority === 'high' ? Notifications.AndroidNotificationPriority.MAX : Notifications.AndroidNotificationPriority.DEFAULT,
        },
        trigger: {
          date: scheduledFor,
        },
      });

      return notificationId;
    } catch (error) {
      console.error('Error scheduling notification:', error);
      return null;
    }
  }

  // Cancel notification
  async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  }

  // Cancel all notifications
  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error canceling all notifications:', error);
    }
  }

  // Get notification history
  async getNotificationHistory(): Promise<NotificationData[]> {
    try {
      const notifications = await Notifications.getAllScheduledNotificationsAsync();
      return notifications.map(notification => ({
        id: notification.identifier,
        title: notification.content.title || '',
        body: notification.content.body || '',
        type: notification.content.data?.type || 'system_update',
        priority: notification.content.data?.priority || 'medium',
        data: notification.content.data,
        scheduledFor: notification.trigger ? new Date(notification.trigger.date || Date.now()) : undefined,
      }));
    } catch (error) {
      console.error('Error getting notification history:', error);
      return [];
    }
  }

  // Predefined notification templates
  async sendWalletInfluxNotification(newWalletCount: number): Promise<string | null> {
    return this.sendNotification({
      title: '🚀 HUGE INFLUX OF NEW WALLETS!',
      body: `${newWalletCount.toLocaleString()} NEW WALLETS IN THE LAST 24 HOURS! Remember to support newcomers and earn increased rewards!`,
      type: 'wallet_influx',
      priority: 'high',
      data: { walletCount: newWalletCount, timestamp: Date.now() },
    });
  }

  async sendPriceAlertNotification(coinSymbol: string, priceChange: number, currentPrice: number): Promise<string | null> {
    const isPositive = priceChange >= 0;
    const emoji = isPositive ? '📈' : '📉';
    const direction = isPositive ? 'increased' : 'decreased';
    
    return this.sendNotification({
      title: `${emoji} ${coinSymbol} Price Alert`,
      body: `${coinSymbol} has ${direction} by ${Math.abs(priceChange).toFixed(2)}% to $${currentPrice.toFixed(4)}`,
      type: 'price_alert',
      priority: 'medium',
      data: { symbol: coinSymbol, priceChange, currentPrice, timestamp: Date.now() },
    });
  }

  async sendRewardBoostNotification(boostAmount: number, reason: string): Promise<string | null> {
    return this.sendNotification({
      title: '💰 REWARD BOOST ACTIVATED!',
      body: `You're earning ${boostAmount}% more rewards! ${reason}`,
      type: 'reward_boost',
      priority: 'high',
      data: { boostAmount, reason, timestamp: Date.now() },
    });
  }

  async sendSocialActivityNotification(activityType: string, count: number): Promise<string | null> {
    return this.sendNotification({
      title: '👥 Social Activity Update',
      body: `${count} new ${activityType} in the last hour! Stay connected with the community.`,
      type: 'social_activity',
      priority: 'medium',
      data: { activityType, count, timestamp: Date.now() },
    });
  }

  async sendAchievementNotification(achievement: string, reward?: string): Promise<string | null> {
    return this.sendNotification({
      title: '🏆 Achievement Unlocked!',
      body: `${achievement}${reward ? ` - Earned ${reward}` : ''}`,
      type: 'achievement',
      priority: 'high',
      data: { achievement, reward, timestamp: Date.now() },
    });
  }

  async sendMarketTrendNotification(trend: string, percentage: number): Promise<string | null> {
    const emoji = percentage >= 0 ? '📈' : '📉';
    return this.sendNotification({
      title: `${emoji} Market Trend Alert`,
      body: `${trend} - Market ${percentage >= 0 ? 'up' : 'down'} ${Math.abs(percentage).toFixed(2)}% in 24h`,
      type: 'market_trend',
      priority: 'medium',
      data: { trend, percentage, timestamp: Date.now() },
    });
  }

  async sendSystemUpdateNotification(update: string): Promise<string | null> {
    return this.sendNotification({
      title: '🔧 System Update',
      body: update,
      type: 'system_update',
      priority: 'low',
      data: { update, timestamp: Date.now() },
    });
  }

  // Add notification listener
  addNotificationListener(listener: (notification: any) => void): void {
    this.notificationListeners.push(listener);
  }

  // Remove notification listener
  removeNotificationListener(listener: (notification: any) => void): void {
    this.notificationListeners = this.notificationListeners.filter(l => l !== listener);
  }

  // Check if notifications are enabled
  async areNotificationsEnabled(): Promise<boolean> {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error checking notification permissions:', error);
      return false;
    }
  }

  // Request notification permissions
  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  }
}

export default NotificationService;