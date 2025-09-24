import { Platform, Alert } from 'react-native';
import { Message, ChatGroup } from '../types/chat';

export interface NotificationData {
  title: string;
  body: string;
  data?: any;
  sound?: string;
  badge?: number;
}

export class NotificationService {
  private static instance: NotificationService;
  private permissionGranted = false;
  private notificationToken: string | null = null;

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  public async requestPermission(): Promise<boolean> {
    try {
      // In a real app, you would use expo-notifications or react-native-push-notification
      // For now, we'll simulate permission request
      console.log('Requesting notification permission...');
      
      // Simulate permission request
      return new Promise((resolve) => {
        setTimeout(() => {
          this.permissionGranted = true;
          this.notificationToken = 'mock-token-' + Date.now();
          console.log('Notification permission granted');
          resolve(true);
        }, 1000);
      });
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  public async sendLocalNotification(notification: NotificationData): Promise<void> {
    if (!this.permissionGranted) {
      console.warn('Notification permission not granted');
      return;
    }

    try {
      // In a real app, you would use the appropriate notification library
      console.log('Sending local notification:', notification);
      
      // For now, we'll show an alert on web/mobile
      if (Platform.OS === 'web') {
        // Use browser notification API
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(notification.title, {
            body: notification.body,
            icon: '/icon-192x192.png', // Your app icon
            badge: notification.badge?.toString(),
            data: notification.data,
          });
        }
      } else {
        // For mobile, you would use the native notification library
        console.log('Mobile notification would be sent here');
      }
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  public async sendMessageNotification(message: Message, chat: ChatGroup, senderName: string): Promise<void> {
    const notification: NotificationData = {
      title: chat.name,
      body: `${senderName}: ${message.text.substring(0, 100)}${message.text.length > 100 ? '...' : ''}`,
      data: {
        type: 'message',
        chatId: chat.id,
        messageId: message.id,
        senderId: message.sender.id,
      },
      sound: 'default',
      badge: 1,
    };

    await this.sendLocalNotification(notification);
  }

  public async sendTypingNotification(chat: ChatGroup, username: string): Promise<void> {
    const notification: NotificationData = {
      title: chat.name,
      body: `${username} is typing...`,
      data: {
        type: 'typing',
        chatId: chat.id,
        username,
      },
    };

    await this.sendLocalNotification(notification);
  }

  public async sendReactionNotification(chat: ChatGroup, username: string, emoji: string, messageText: string): Promise<void> {
    const notification: NotificationData = {
      title: chat.name,
      body: `${username} reacted ${emoji} to "${messageText.substring(0, 50)}${messageText.length > 50 ? '...' : ''}"`,
      data: {
        type: 'reaction',
        chatId: chat.id,
        username,
        emoji,
      },
    };

    await this.sendLocalNotification(notification);
  }

  public async sendGroupUpdateNotification(chat: ChatGroup, updateType: string, details: string): Promise<void> {
    const notification: NotificationData = {
      title: chat.name,
      body: `${updateType}: ${details}`,
      data: {
        type: 'group_update',
        chatId: chat.id,
        updateType,
        details,
      },
    };

    await this.sendLocalNotification(notification);
  }

  public getNotificationToken(): string | null {
    return this.notificationToken;
  }

  public isPermissionGranted(): boolean {
    return this.permissionGranted;
  }

  public async scheduleNotification(notification: NotificationData, delay: number): Promise<void> {
    if (!this.permissionGranted) {
      console.warn('Notification permission not granted');
      return;
    }

    try {
      // In a real app, you would schedule the notification
      console.log(`Scheduling notification in ${delay}ms:`, notification);
      
      setTimeout(() => {
        this.sendLocalNotification(notification);
      }, delay);
    } catch (error) {
      console.error('Error scheduling notification:', error);
    }
  }

  public async cancelAllNotifications(): Promise<void> {
    try {
      // In a real app, you would cancel all scheduled notifications
      console.log('Cancelling all notifications');
    } catch (error) {
      console.error('Error cancelling notifications:', error);
    }
  }

  public async cancelNotification(notificationId: string): Promise<void> {
    try {
      // In a real app, you would cancel the specific notification
      console.log(`Cancelling notification: ${notificationId}`);
    } catch (error) {
      console.error('Error cancelling notification:', error);
    }
  }
}

export default NotificationService;
