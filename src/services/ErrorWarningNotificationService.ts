/**
 * Error and Warning Notification Service
 * 
 * Failed = error with notifications
 * Warning = warning with notifications
 */

export type NotificationPriority = 'error' | 'warning' | 'info' | 'success';

export interface ErrorWarningNotification {
  id: string;
  userId: string;
  type: 'error' | 'warning';
  priority: NotificationPriority;
  title: string;
  message: string;
  source: string; // Where it came from (e.g., 'payment', 'ai_process', 'queue')
  context?: {
    flowId?: string;
    stepId?: string;
    nodeId?: string;
    actionId?: string;
    txHash?: string;
  };
  timestamp: string;
  isRead: boolean;
  actionRequired: boolean;
  actionUrl?: string;
}

class ErrorWarningNotificationService {
  private static instance: ErrorWarningNotificationService;
  private notifications: Map<string, ErrorWarningNotification[]> = new Map(); // userId -> notifications
  private userWarningSettings: Map<string, string[]> = new Map(); // userId -> warning types to notify

  private constructor() {}

  public static getInstance(): ErrorWarningNotificationService {
    if (!ErrorWarningNotificationService.instance) {
      ErrorWarningNotificationService.instance = new ErrorWarningNotificationService();
    }
    return ErrorWarningNotificationService.instance;
  }

  /**
   * Create error notification
   */
  async createErrorNotification(
    userId: string,
    title: string,
    message: string,
    source: string,
    context?: ErrorWarningNotification['context']
  ): Promise<ErrorWarningNotification> {
    const notification: ErrorWarningNotification = {
      id: `error_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      type: 'error',
      priority: 'error',
      title,
      message,
      source,
      context,
      timestamp: new Date().toISOString(),
      isRead: false,
      actionRequired: true,
    };

    const userNotifications = this.notifications.get(userId) || [];
    userNotifications.push(notification);
    this.notifications.set(userId, userNotifications);

    // Trigger notification (push, sound, etc.)
    await this.triggerNotification(notification);

    return notification;
  }

  /**
   * Create warning notification
   */
  async createWarningNotification(
    userId: string,
    title: string,
    message: string,
    source: string,
    context?: ErrorWarningNotification['context']
  ): Promise<ErrorWarningNotification> {
    // Check if user wants notifications for this warning type
    const userWarnings = this.userWarningSettings.get(userId) || [];
    if (userWarnings.length > 0 && !userWarnings.includes(source)) {
      // User has specific warning settings and this source is not included
      return null as any; // Don't create notification
    }

    const notification: ErrorWarningNotification = {
      id: `warning_${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      type: 'warning',
      priority: 'warning',
      title,
      message,
      source,
      context,
      timestamp: new Date().toISOString(),
      isRead: false,
      actionRequired: false,
    };

    const userNotifications = this.notifications.get(userId) || [];
    userNotifications.push(notification);
    this.notifications.set(userId, userNotifications);

    // Trigger notification (push, sound, etc.)
    await this.triggerNotification(notification);

    return notification;
  }

  /**
   * Set user warning settings (e.g., 'payments', 'ai_process')
   */
  async setUserWarningSettings(userId: string, warningTypes: string[]): Promise<void> {
    this.userWarningSettings.set(userId, warningTypes);
  }

  /**
   * Get user warning settings
   */
  getUserWarningSettings(userId: string): string[] {
    return this.userWarningSettings.get(userId) || [];
  }

  /**
   * Trigger notification (push, sound, etc.)
   */
  private async triggerNotification(notification: ErrorWarningNotification): Promise<void> {
    // In production, this would:
    // - Send push notification
    // - Play sound
    // - Show in-app notification
    // - Update notification bell badge
    console.log(`Notification triggered: ${notification.type} - ${notification.title}`);
  }

  /**
   * Get notifications for user
   */
  getUserNotifications(userId: string, type?: 'error' | 'warning'): ErrorWarningNotification[] {
    const notifications = this.notifications.get(userId) || [];
    if (type) {
      return notifications.filter(n => n.type === type);
    }
    return notifications;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(userId: string, notificationId: string): Promise<boolean> {
    const notifications = this.notifications.get(userId) || [];
    const notification = notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.isRead = true;
      this.notifications.set(userId, notifications);
      return true;
    }
    return false;
  }

  /**
   * Get unread count
   */
  getUnreadCount(userId: string, type?: 'error' | 'warning'): number {
    const notifications = this.getUserNotifications(userId, type);
    return notifications.filter(n => !n.isRead).length;
  }
}

export default ErrorWarningNotificationService.getInstance();


